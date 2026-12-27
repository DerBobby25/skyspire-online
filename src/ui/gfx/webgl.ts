// The painter for the graphics card.
import { triangles } from './outline';
import type { Painter, Picture, Sprite } from './scene';

const VERTEX = `#version 300 es
in vec2 at; in vec2 uv; uniform vec2 size; out vec2 coord;
void main() { coord = uv; gl_Position = vec4(at.x / size.x * 2.0 - 1.0, 1.0 - at.y / size.y * 2.0, 0.0, 1.0); }`;
const FRAGMENT = `#version 300 es
precision highp float;
in vec2 coord; uniform sampler2D picture; uniform float alpha; uniform float hue; uniform bool cut; out vec4 colour;
void main() {
  vec4 c = texture(picture, coord);
  if (cut && (coord.x < 0.0 || coord.x > 1.0 || coord.y < 0.0 || coord.y > 1.0)) discard;
  if (hue != 0.0) { // as CSS hue-rotate does it; the columns of its matrix
    float cs = cos(hue), sn = sin(hue);
    mat3 turn = mat3(
      0.213 + 0.787 * cs - 0.213 * sn, 0.213 - 0.213 * cs + 0.143 * sn, 0.213 - 0.213 * cs - 0.787 * sn,
      0.715 - 0.715 * cs - 0.715 * sn, 0.715 + 0.285 * cs + 0.140 * sn, 0.715 - 0.715 * cs + 0.715 * sn,
      0.072 - 0.072 * cs + 0.928 * sn, 0.072 - 0.072 * cs - 0.283 * sn, 0.072 + 0.928 * cs + 0.072 * sn);
    c.rgb = clamp(turn * c.rgb, 0.0, c.a);
  }
  colour = c * alpha;
}`;

/** The corners of a sprite's triangles as [x, y, u, v] in turn: of its rectangle, or of its outline cut from that. */
function corners({ image, x, y, w, h, from, angle = 0, flip, clip }: Sprite): number[] {
  const [sx, sy, sw, sh] = from ?? [0, 0, image.width, image.height];
  const u = (share: number) => (sx + (flip ? 1 - share : share) * sw) / image.width, v = (share: number) => (sy + share * sh) / image.height;
  if (clip) {
    return triangles(clip).flatMap((i) => [clip[i * 2]!, clip[i * 2 + 1]!, u((clip[i * 2]! - x) / w), v((clip[i * 2 + 1]! - y) / h)]);
  }
  const cos = Math.cos(angle), sin = Math.sin(angle), cx = x + w / 2, cy = y + h / 2;
  return [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].flatMap(([i, j]) => {
    const dx = (i! - 0.5) * w, dy = (j! - 0.5) * h;
    return [cx + dx * cos - dy * sin, cy + dx * sin + dy * cos, u(i!), v(j!)];
  });
}

/** Returns nothing if the canvas cannot be had for WebGL. */
export function webglPainter(canvas: HTMLCanvasElement): Painter | null {
  const context = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false });
  if (!context) return null;
  const gl: WebGL2RenderingContext = context;
  let textures = new WeakMap<Picture, { texture: WebGLTexture; version: number | undefined }>();
  const made: WebGLTexture[] = [];
  let uniforms: Record<'size' | 'alpha' | 'hue' | 'cut', WebGLUniformLocation | null>;

  function setUp() {
    const program = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    for (const [name, offset] of [['at', 0], ['uv', 8]] as const) {
      const at = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 16, offset);
    }
    uniforms = { size: gl.getUniformLocation(program, 'size'), alpha: gl.getUniformLocation(program, 'alpha'), hue: gl.getUniformLocation(program, 'hue'), cut: gl.getUniformLocation(program, 'cut') };
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  }

  // The browser may take the context away, for instance when the graphics driver restarts. Everything on the card is
  // then gone and made again once it is back.
  const lost = (event: Event) => event.preventDefault();
  const restored = () => {
    textures = new WeakMap();
    made.length = 0;
    setUp();
  };
  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', restored);
  setUp();

  function texture({ image, version }: Sprite) {
    let found = textures.get(image);
    const fresh = !found;
    if (!found) {
      found = { texture: gl.createTexture()!, version };
      made.push(found.texture);
      textures.set(image, found);
    }
    gl.bindTexture(gl.TEXTURE_2D, found.texture);
    if (fresh || found.version !== version) {
      found.version = version;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    }
  }

  return {
    paint(sprites, width, height, ratio) {
      const w = Math.round(width * ratio), h = Math.round(height * ratio);
      if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uniforms.size, width, height);
      // Neighbours that share a picture and its look go to the card in one call.
      let data: number[] = [], first: Sprite | undefined;
      const flush = () => {
        if (!first) return;
        texture(first);
        const filter = first.smooth ? gl.LINEAR : gl.NEAREST, wrap = first.tile ? gl.REPEAT : gl.CLAMP_TO_EDGE;
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
        gl.uniform1f(uniforms.alpha, first.alpha ?? 1);
        gl.uniform1f(uniforms.hue, first.hue ?? 0);
        gl.uniform1i(uniforms.cut, first.clip ? 1 : 0);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STREAM_DRAW);
        gl.drawArrays(gl.TRIANGLES, 0, data.length / 4);
        data = [];
      };
      for (const s of sprites) {
        if (first && (s.image !== first.image || s.alpha !== first.alpha || s.hue !== first.hue || s.smooth !== first.smooth || s.tile !== first.tile || !s.clip !== !first.clip)) flush();
        if (!data.length) first = s;
        for (const value of corners(s)) data.push(value);
      }
      flush();
    },
    destroy() {
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
      for (const t of made) gl.deleteTexture(t);
      // A page may only hold a handful of these at once. One whose canvas is gone is given back right away, and not
      // whenever memory is next tidied, or it would push out one that is still in use.
      queueMicrotask(() => {
        if (!canvas.isConnected) gl.getExtension('WEBGL_lose_context')?.loseContext();
      });
    },
  };
}
