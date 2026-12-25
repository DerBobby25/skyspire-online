// The pixel painter itself, free of anything from Node so that the game can paint with it too. Shapes are lit from the
// upper left, shaded in a few fixed colours with a touch of dithering, and each part gets a dark edge of its own.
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
    const px = this.px, i = (y * this.w + x) * 4;
    if (alpha >= 255 || !px[i + 3]) {
      px[i] = rgb[0]; px[i + 1] = rgb[1]; px[i + 2] = rgb[2]; px[i + 3] = alpha;
      return;
    }
    // Laid over what is there, so that two thin layers make a thicker one.
    const a = alpha / 255, under = (px[i + 3] / 255) * (1 - a), sum = a + under;
    for (let c = 0; c < 3; c++) px[i + c] = Math.round((rgb[c] * a + px[i + c] * under) / sum);
    px[i + 3] = Math.round(sum * 255);
  }

  dot(x, y, color) { this.set(x, y, hex(color)); }

  /** Paints the pixels `hit` accepts; it returns the surface normal there. */
  shape(box, hit, colors, { edge = true, tex = 0, grain = 5, seed = 1, bias = 0, flat, alpha = 255 } = {}) {
    const [x0, y0, x1, y1] = [Math.floor(box[0]) - 1, Math.floor(box[1]) - 1, Math.ceil(box[2]) + 1, Math.ceil(box[3]) + 1];
    // One cell of room around the box, so that every neighbour of a hit pixel has a cell to look at.
    const wide = x1 - x0 + 3, inside = new Uint8Array(wide * (y1 - y0 + 3)), hits = [];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const n = hit(x, y);
      if (n) { inside[(y - y0 + 1) * wide + x - x0 + 1] = 1; hits.push([x, y, n]); }
    }
    if (edge) for (const [x, y] of hits) {
      const i = (y - y0 + 1) * wide + x - x0 + 1;
      if (!inside[i + 1]) this.set(x + 1, y, colors[0], alpha);
      if (!inside[i - 1]) this.set(x - 1, y, colors[0], alpha);
      if (!inside[i + wide]) this.set(x, y + 1, colors[0], alpha);
      if (!inside[i - wide]) this.set(x, y - 1, colors[0], alpha);
    }
    const top = colors.length - 1;
    for (const [x, y, [nx, ny, nz]] of hits) {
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
    const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    // Each point of the curve marks the pixels it is nearest to, which is far cheaper than asking every pixel of
    // the box about every point.
    const left = Math.floor(box[0]) - 1, up = Math.floor(box[1]) - 1, wide = Math.ceil(box[2]) + 2 - left, high = Math.ceil(box[3]) + 2 - up;
    const depth = new Float64Array(wide * high).fill(1), nearest = new Int16Array(wide * high);
    points.forEach(([px, py, r], i) => {
      const reach = Math.max(r, 0.6);
      for (let y = Math.max(up, Math.ceil(py - reach)); y <= Math.min(up + high - 1, Math.floor(py + reach)); y++) {
        for (let x = Math.max(left, Math.ceil(px - reach)); x <= Math.min(left + wide - 1, Math.floor(px + reach)); x++) {
          const d = Math.hypot(x - px, y - py) / reach, at = (y - up) * wide + x - left;
          if (d < depth[at]) { depth[at] = d; nearest[at] = i; }
        }
      }
    });
    this.shape(box, (x, y) => {
      const at = (y - up) * wide + x - left, d = depth[at];
      if (d >= 1) return null;
      const [px, py, r] = points[nearest[at]];
      return [(x - px) / Math.max(r, 0.6), (y - py) / Math.max(r, 0.6), Math.sqrt(Math.max(0, 1 - d * d))];
    }, colors, opts);
  }

  /** A flat-sided shape whose rim is rounded off over `round` pixels. */
  poly(points, colors, opts = {}) {
    const round = opts.round ?? 4;
    const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
    // What each side needs for every pixel, worked out once.
    const sides = points.map(([bx, by], i) => {
      const [ax, ay] = points.at(i - 1);
      // The side runs from this point back to the one before it.
      return { ax: bx, ay: by, by: ay, ex: ax - bx, ey: ay - by, long: (ax - bx) ** 2 + (ay - by) ** 2 || 1 };
    });
    this.shape([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], (x, y) => {
      let inside = false;
      for (const s of sides) if ((s.ay > y) !== (s.by > y) && x < (s.ex * (y - s.ay)) / s.ey + s.ax) inside = !inside;
      if (!inside) return null;
      // How far the nearest side is, and which way; only needed for the pixels within.
      let near = Infinity, limit = Infinity, ox = 0, oy = 0;
      for (const s of sides) {
        let t = ((x - s.ax) * s.ex + (y - s.ay) * s.ey) / s.long;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const dx = s.ax + s.ex * t - x, dy = s.ay + s.ey * t - y;
        // The exact distance is costly, so only for sides that may be the nearest.
        if (dx * dx + dy * dy > limit) continue;
        const d = Math.hypot(dx, dy);
        if (d < near) { near = d; limit = d * d * 1.000001; ox = dx / (d || 1); oy = dy / (d || 1); }
      }
      const lean = Math.max(0, 1 - near / round) * 0.85;
      return [ox * lean, oy * lean, Math.sqrt(1 - lean * lean)];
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
