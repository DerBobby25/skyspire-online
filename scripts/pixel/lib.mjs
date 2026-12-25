// A small pixel-art painter: shapes are lit from the upper left, shaded in a few fixed colours with a touch of
// dithering, and each part gets a dark edge of its own.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/** Colours from darkest to lightest; the first one is also the edge. */
export const ramp = (...colors) => colors.map(hex);

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);
const LIGHT = (() => { const v = [-0.55, -0.65, 0.52]; const n = Math.hypot(...v); return v.map((a) => a / n); })();

export const noise = (x, y, seed = 0) => {
  const v = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
/** Noise that changes smoothly over `size` pixels, for blotches and grain. */
const blotch = (x, y, size, seed) => {
  const gx = x / size, gy = y / size, x0 = Math.floor(gx), y0 = Math.floor(gy);
  const s = (a) => a * a * (3 - 2 * a), fx = s(gx - x0), fy = s(gy - y0);
  const mix = (a, b, t) => a + (b - a) * t;
  return mix(mix(noise(x0, y0, seed), noise(x0 + 1, y0, seed), fx), mix(noise(x0, y0 + 1, seed), noise(x0 + 1, y0 + 1, seed), fx), fy);
};

export class Canvas {
  /** `pad` leaves room on every side for what reaches beyond the `w` by `h` a figure is drawn in. */
  constructor(w, h, pad = 0) {
    this.pad = pad;
    this.w = w + pad * 2;
    this.h = h + pad * 2;
    this.px = new Uint8Array(this.w * this.h * 4);
  }

  set(x, y, rgb, alpha = 255) {
    x = Math.round(x) + this.pad; y = Math.round(y) + this.pad;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4;
    if (alpha >= 255 || !this.px[i + 3]) {
      this.px.set([rgb[0], rgb[1], rgb[2], alpha], i);
      return;
    }
    // Laid over what is there, so that two thin layers make a thicker one.
    const a = alpha / 255, under = (this.px[i + 3] / 255) * (1 - a), sum = a + under;
    for (let c = 0; c < 3; c++) this.px[i + c] = Math.round((rgb[c] * a + this.px[i + c] * under) / sum);
    this.px[i + 3] = Math.round(sum * 255);
  }

  dot(x, y, color) { this.set(x, y, hex(color)); }

  /** Paints the pixels `hit` accepts; it returns the surface normal there. */
  shape(box, hit, colors, { edge = true, tex = 0, grain = 5, seed = 1, bias = 0, flat, alpha = 255 } = {}) {
    const [x0, y0, x1, y1] = [Math.floor(box[0]) - 1, Math.floor(box[1]) - 1, Math.ceil(box[2]) + 1, Math.ceil(box[3]) + 1];
    const inside = new Map();
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const n = hit(x, y);
      if (n) inside.set(y * 4096 + x, [x, y, n]);
    }
    if (edge) for (const [x, y] of inside.values()) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (!inside.has((y + dy) * 4096 + x + dx)) this.set(x + dx, y + dy, colors[0], alpha);
      }
    }
    const top = colors.length - 1;
    for (const [x, y, [nx, ny, nz]] of inside.values()) {
      const lit = flat ?? Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]);
      let v = 0.14 + lit * 0.86 + bias;
      if (tex) v += (blotch(x, y, grain, seed) - 0.5) * tex + (noise(x, y, seed) - 0.5) * tex * 0.35;
      const step = v * (top - 1) + BAYER[(y & 3) * 4 + (x & 3)] * 0.55;
      this.set(x, y, colors[1 + Math.max(0, Math.min(top - 1, Math.round(step)))], alpha);
    }
  }

  ellipse(cx, cy, rx, ry, colors, opts = {}) {
    const a = ((opts.angle ?? 0) * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a), r = Math.max(rx, ry);
    this.shape([cx - r, cy - r, cx + r, cy + r], (x, y) => {
      const u = ((x - cx) * cos + (y - cy) * sin) / rx, v = (-(x - cx) * sin + (y - cy) * cos) / ry, d = u * u + v * v;
      if (d > 1) return null;
      return [u * cos - v * sin, u * sin + v * cos, Math.sqrt(1 - d)];
    }, colors, opts);
  }

  /** A round limb along a curve (start, two handles, end) whose thickness runs from `r0` to `r1`. */
  tube([p0, p1, p2, p3], r0, r1, colors, opts = {}) {
    const points = Array.from({ length: 90 }, (_, i) => {
      const t = i / 89, s = 1 - t;
      const at = (k) => s * s * s * p0[k] + 3 * s * s * t * p1[k] + 3 * s * t * t * p2[k] + t * t * t * p3[k];
      return [at(0), at(1), r0 + (r1 - r0) * t];
    });
    const xs = points.flatMap(([x, , r]) => [x - r, x + r]), ys = points.flatMap(([, y, r]) => [y - r, y + r]);
    this.shape([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], (x, y) => {
      let best = null, depth = 1;
      for (const [px, py, r] of points) {
        const d = Math.hypot(x - px, y - py) / Math.max(r, 0.6);
        if (d < depth) { depth = d; best = [(x - px) / Math.max(r, 0.6), (y - py) / Math.max(r, 0.6)]; }
      }
      return best && [best[0], best[1], Math.sqrt(Math.max(0, 1 - depth * depth))];
    }, colors, opts);
  }

  /** A flat-sided shape whose rim is rounded off over `round` pixels. */
  poly(points, colors, opts = {}) {
    const round = opts.round ?? 4;
    const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
    this.shape([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], (x, y) => {
      let inside = false, near = Infinity, out = [0, 0];
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [ax, ay] = points[i], [bx, by] = points[j];
        if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
        const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)));
        const dx = ax + (bx - ax) * t - x, dy = ay + (by - ay) * t - y, d = Math.hypot(dx, dy);
        if (d < near) { near = d; out = [dx / (d || 1), dy / (d || 1)]; }
      }
      if (!inside) return null;
      const lean = Math.max(0, 1 - near / round) * 0.85;
      return [out[0] * lean, out[1] * lean, Math.sqrt(1 - lean * lean)];
    }, colors, opts);
  }

  line(x0, y0, x1, y1, color, alpha = 255) {
    const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1, rgb = hex(color);
    for (let i = 0; i <= n; i++) this.set(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, rgb, alpha);
  }

  /** A soft light around a point, only over what is already there and empty space nearby. */
  glow(cx, cy, r, color, strength = 0.6) {
    const rgb = hex(color);
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const d = Math.hypot(x - cx, y - cy) / r;
      if (d >= 1) continue;
      // In a few hard steps, as pixel art does it.
      const a = Math.round((1 - d) * 4) / 4 * strength;
      if (a > 0) this.set(x, y, rgb, Math.round(a * 255));
    }
  }

  /** A glowing eye: dark socket, bright iris, one white glint. */
  eye(x, y, r, iris, { pupil = true, shut = false } = {}) {
    this.ellipse(x, y, r + 1.2, r + 1.2, ramp('#06090d', '#06090d', '#0b1118'), { edge: false });
    if (shut) { this.line(x - r, y, x + r, y, iris); return; }
    this.glow(x, y, r * 2.6, iris, 0.45);
    this.ellipse(x, y, r, r * 0.85, ramp(iris, iris, '#fff6c8'), { edge: false, flat: 0.45 });
    if (pupil) for (let dy = -r * 0.6; dy <= r * 0.6; dy++) this.dot(x, y + dy, '#140c05');
    this.dot(x - r * 0.45, y - r * 0.4, '#ffffff');
  }
}

/** A PNG file from raw RGBA pixels. */
export function png(w, h, px) {
  const table = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = 0xffffffff; for (const v of b) c = table[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => {
    const out = Buffer.alloc(12 + data.length);
    out.writeUInt32BE(data.length, 0); out.write(type, 4); data.copy(out, 8);
    out.writeUInt32BE(crc(out.subarray(4, 8 + data.length)), 8 + data.length);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head.set([8, 6, 0, 0, 0], 8);
  const rows = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) rows.set(px.subarray(y * w * 4, (y + 1) * w * 4), y * (w * 4 + 1) + 1);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// What the figures of several areas share.
export const MOSS = ramp('#0c1f16', '#1d4a2c', '#2f6b37', '#549046', '#8ab85a');

/** A swing from -1 to 1 over the four frames. */
export const wave = (f, at = 0) => Math.sin((f / 4) * Math.PI * 2 + at);
export const moss = (c, spots) => spots.forEach(([x, y, rx, ry], i) => c.ellipse(x, y, rx, ry, MOSS, { tex: 0.9, grain: 3, seed: 7 + i, edge: false }));
/** A strand hanging down, swaying. */
export const weed = (c, x, y, len, f, at, colors = MOSS) =>
  c.tube([[x, y], [x + wave(f, at) * 3, y + len * 0.35], [x - wave(f, at) * 3, y + len * 0.7], [x + wave(f, at + 1) * 4, y + len]], 1.8, 0.7, colors);
export const bubbles = (c, spots, f) => spots.forEach(([x, y], i) => {
  const rise = ((f + i) % 4) * 4, r = 1.5 + (i % 3);
  for (let a = 0; a < 12; a++) c.dot(x + Math.cos(a / 12 * 6.283) * r, y - rise + Math.sin(a / 12 * 6.283) * r, '#9fe4dc');
  c.dot(x - r * 0.4, y - rise - r * 0.4, '#ffffff');
});
export const shadow = (c, x, y, rx) => c.ellipse(x, y, rx, 4, ramp('#04080a', '#04080a', '#060c10'), { edge: false, alpha: 110 });

const FRAMES = 4;
/** The room around every figure; PixelMonster.svelte counts on it too. */
const PAD = 12;

/**
 * Draws each figure [name, painter, width, height] and writes its strip of frames to src/assets/monsters/<area>.
 * With a file name on the command line it also writes a contact sheet there for looking at, enlarged; with a
 * figure's name after that, the frames of that one.
 */
export function build(area, figures) {
  const made = figures.map(([name, draw, width, height]) => {
    const w = width + PAD * 2, h = height + PAD * 2;
    const sheet = new Canvas(w * FRAMES, h);
    const frames = Array.from({ length: FRAMES }, (_, f) => {
      const c = new Canvas(width, height, PAD);
      draw(c, f);
      for (let y = 0; y < h; y++) sheet.px.set(c.px.subarray(y * w * 4, (y + 1) * w * 4), (y * w * FRAMES + f * w) * 4);
      return c;
    });
    writeFileSync(fileURLToPath(new URL(`../../src/assets/monsters/${area}/${name}.png`, import.meta.url)), png(sheet.w, sheet.h, sheet.px));
    return { name, w, h, frames };
  });

  const [out, only] = process.argv.slice(2);
  if (!out) return;
  const one = made.find((m) => m.name === only);
  const items = one ? one.frames.map((c) => ({ c, w: one.w, h: one.h })) : made.map((m) => ({ c: m.frames[0], w: m.w, h: m.h }));
  const ZOOM = one ? 4 : 2, cols = 4, cw = one ? one.w : Math.max(...made.map((m) => m.w)), ch = one ? one.h : Math.max(...made.map((m) => m.h));
  const W = cw * cols * ZOOM, H = ch * Math.ceil(items.length / cols) * ZOOM;
  const big = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) big.set([24, 52, 56, 255], i * 4);
  items.forEach(({ c, w, h }, i) => {
    const ox = ((i % cols) * cw + (cw - w) / 2) * ZOOM, oy = (Math.floor(i / cols) * ch + (ch - h)) * ZOOM;
    for (let y = 0; y < h * ZOOM; y++) for (let x = 0; x < w * ZOOM; x++) {
      const s = (Math.floor(y / ZOOM) * w + Math.floor(x / ZOOM)) * 4, a = c.px[s + 3] / 255, d = ((oy + y) * W + ox + x) * 4;
      for (let k = 0; k < 3; k++) big[d + k] = Math.round(c.px[s + k] * a + big[d + k] * (1 - a));
    }
  });
  writeFileSync(out, png(W, H, big));
}

// Building blocks for the later areas.
const DARK = ramp('#06060a', '#0a0a10', '#12121a');
const rad = (a) => (a * Math.PI) / 180;

/** The points of a half ellipse standing on the line `y`, for shells, caps and skulls. */
export const dome = (cx, y, rx, ry, n = 22) => Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos(Math.PI + (i / n) * Math.PI) * rx, y + Math.sin(Math.PI + (i / n) * Math.PI) * ry]);
/** A pointed thing growing from (x, y) towards `angle`: spike, tooth, claw, ray. */
export const spike = (c, x, y, angle, len, width, colors, opts = {}) => {
  const dx = Math.cos(rad(angle)), dy = Math.sin(rad(angle));
  c.poly([[x - dy * width, y + dx * width], [x + dx * len, y + dy * len], [x + dy * width, y - dx * width]], colors, { round: width, ...opts });
};
/** A faceted crystal: a lit half, a shaded half and a bright edge. */
export const crystal = (c, x, y, angle, len, width, colors) => {
  const dx = Math.cos(rad(angle)), dy = Math.sin(rad(angle)), px = -dy, py = dx;
  const at = (l, w) => [x + dx * len * l + px * width * w, y + dy * len * l + py * width * w];
  c.poly([at(0, -0.7), at(0.7, -1), at(1, 0), at(0.7, 1), at(0, 0.7)], colors, { round: 3 });
  c.poly([at(0, 0), at(0.7, 0), at(1, 0), at(0.7, -1), at(0, -0.7)], colors, { edge: false, round: 2, bias: 0.22 });
  c.line(...at(0.05, 0), ...at(0.92, 0), '#f4ffff', 170);
};
/** A skin wing on finger bones, spread from a shoulder. \`dir\` is -1 for left, 1 for right; \`flap\` lifts it. */
export const wing = (c, x, y, dir, span, flap, skin, bone) => {
  const k = span / 50, at = (u, v) => [x + dir * u * k, y + v * k - flap * (u / 50)];
  c.poly([at(0, 0), at(14, -20), at(34, -30), at(54, -24), at(46, -10), at(52, 8), at(38, 6), at(36, 22), at(24, 14), at(14, 26), at(0, 14)], skin, { round: 6, tex: 0.4, grain: 6 });
  for (const tip of [at(54, -24), at(52, 8), at(36, 22), at(14, 26)]) c.tube([at(2, 2), at(12, -18), at(24, -24), tip], 1.8 * k + 0.4, 0.6, bone);
  c.tube([at(0, 2), at(8, -12), at(14, -20), at(30, -30)], 3 * k + 0.5, 1.6, bone);
};
/** A wing of feathers in three rows. */
export const plume = (c, x, y, dir, span, flap, colors, tips = colors) => {
  const k = span / 50;
  [[1, tips, 0], [0.72, colors, 4], [0.45, colors, 8]].forEach(([reach, col, drop], row) => {
    for (let i = 6; i >= 0; i--) {
      const u = (i / 6) * 44 * reach + 8, v = -18 * Math.sin((i / 6) * 2.3) * reach + drop - flap * (u / 50);
      const bx = x + dir * u * k, by = y + v * k, a = dir > 0 ? 100 - i * 13 : 80 + i * 13;
      spike(c, bx, by, a, (22 - row * 5) * k, (5.5 - row) * k, col, { tex: 0.3, grain: 2 });
    }
  });
  c.tube([[x, y], [x + dir * 12 * k, y - 14 * k], [x + dir * 30 * k, y - (22 + flap / 3) * k], [x + dir * 50 * k, y - (6 + flap) * k]], 4 * k + 0.5, 1.6, colors);
};
/** A flame rising from (x, y). */
export const flame = (c, x, y, w, h, f, at, colors) => {
  c.tube([[x, y], [x + w * 0.5, y - h * 0.45], [x - w * 0.6 + wave(f, at) * w * 0.5, y - h * 0.6], [x + wave(f, at + 1.3) * w * 0.7, y - h]], w, 0.5, colors, { edge: false });
};
/** Sparks or motes drifting upwards. */
export const motes = (c, spots, f, color, core = '#ffffff') => spots.forEach(([x, y], i) => {
  const rise = ((f + i) % 4) * 3;
  c.glow(x + wave(f, i) * 2, y - rise, 4, color, 0.55);
  c.dot(x + wave(f, i) * 2, y - rise, core);
});
/** A toothed wheel, seen from the front. */
export const gear = (c, x, y, r, teeth, turn, colors) => {
  const pts = [];
  for (let i = 0; i < teeth; i++) {
    for (const [at, k] of [[0.05, 1], [0.4, 1], [0.55, 0.78], [0.9, 0.78]]) {
      const a = rad(turn) + ((i + at) / teeth) * Math.PI * 2;
      pts.push([x + Math.cos(a) * r * k, y + Math.sin(a) * r * k]);
    }
  }
  c.poly(pts, colors, { round: 2.5, tex: 0.25 });
  c.ellipse(x, y, r * 0.45, r * 0.45, colors, { bias: -0.12 });
  c.ellipse(x, y, r * 0.18, r * 0.18, DARK, { edge: false });
};
/** A short lightning bolt from one point to another. */
export const bolt = (c, x0, y0, x1, y1, f, color = '#fff6b0') => {
  let px = x0, py = y0;
  for (let i = 1; i <= 5; i++) {
    const t = i / 5, k = i === 5 ? 0 : (noise(i, f, x0 + y1) - 0.5) * 12;
    const nx = x0 + (x1 - x0) * t + k, ny = y0 + (y1 - y0) * t - k * 0.4;
    c.line(px + 1, py, nx + 1, ny, color, 140);
    c.line(px, py, nx, ny, '#ffffff');
    px = nx; py = ny;
  }
  c.glow(x1, y1, 6, color, 0.7);
};
