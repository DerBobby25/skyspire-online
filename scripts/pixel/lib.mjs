// What the painting scripts share: the painter, writing PNG files and building blocks of figures.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
import { Canvas, noise, ramp } from '../../src/ui/pixel/paint.mjs';

export { Canvas, noise, ramp };

/**
 * A canvas of finer pixels that is still drawn on in the measures of a coarser one: every shape is `S` times as large
 * in pixels, so it keeps its place and size on screen and gains room for detail.
 */
export class Fine extends Canvas {
  constructor(w, h, S, pad = 0) {
    super(Math.ceil(w * S), Math.ceil(h * S), Math.round(pad * S));
    this.S = S;
    /** Where the drawing's own corner lies, for a figure that reaches beyond the measures it was drawn in. */
    this.dx = 0;
    this.dy = 0;
    /** While set to [x, y, radians], what is drawn is turned about that point. Ellipses only move, they stay upright. */
    this.turn = null;
  }
  P(x, y) {
    if (this.turn) {
      const [cx, cy, a] = this.turn, cos = Math.cos(a), sin = Math.sin(a);
      [x, y] = [cx + (x - cx) * cos - (y - cy) * sin, cy + (x - cx) * sin + (y - cy) * cos];
    }
    return [(x + this.dx) * this.S, (y + this.dy) * this.S];
  }
  dot(x, y, color) { super.dot(...this.P(x, y), color); }
  line(x0, y0, x1, y1, color, alpha) { super.line(...this.P(x0, y0), ...this.P(x1, y1), color, alpha); }
  glow(x, y, r, color, strength) { super.glow(...this.P(x, y), r * this.S, color, strength); }
  ellipse(x, y, rx, ry, colors, opts = {}) { const S = this.S; super.ellipse(...this.P(x, y), rx * S, ry * S, colors, { ...opts, grain: (opts.grain ?? 5) * S }); }
  tube(points, r0, r1, colors, opts = {}) { const S = this.S; super.tube(points.map(([x, y]) => this.P(x, y)), r0 * S, r1 * S, colors, { ...opts, grain: (opts.grain ?? 5) * S }); }
  poly(points, colors, opts = {}) { const S = this.S; super.poly(points.map(([x, y]) => this.P(x, y)), colors, { ...opts, round: (opts.round ?? 4) * S, grain: (opts.grain ?? 5) * S }); }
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

// A figure has eight frames, and its time `f` runs from 0 to 4 through them in halves. What moves takes `f` as it
// is; what switches, such as a blink or a flicker, goes by Math.floor(f).

/** A swing from -1 to 1 over one strip. */
export const wave = (f, at = 0) => Math.sin((f / 4) * Math.PI * 2 + at);
/** A movement given as four poses, gliding from each to the next. */
export const pose = (poses, f) => poses[Math.floor(f) % 4] + (poses[(Math.floor(f) + 1) % 4] - poses[Math.floor(f) % 4]) * (f % 1);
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

/** The room around every figure; PixelMonster.svelte counts on it too. */
const PAD = 12;

/**
 * Draws each figure [name, painter, width, height] and writes its strip of frames to src/assets/monsters/<area>.
 * With a file name on the command line it also writes a contact sheet there for looking at, enlarged; with a
 * figure's name after that, the frames of that one.
 */
export function build(area, figures, scale = 1) {
  const made = figures.map(([name, draw, width, height]) => {
    const blank = () => (scale === 1 ? new Canvas(width, height, PAD) : new Fine(width, height, scale, PAD));
    const { w, h } = blank();
    const sheet = new Canvas(w * FRAMES, h);
    const frames = Array.from({ length: FRAMES }, (_, f) => {
      const c = blank();
      draw(c, (f * 4) / FRAMES);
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
const FRAMES = 8;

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
    const t = i / 5, k = i === 5 ? 0 : (noise(i, Math.floor(f), x0 + y1) - 0.5) * 12;
    const nx = x0 + (x1 - x0) * t + k, ny = y0 + (y1 - y0) * t - k * 0.4;
    c.line(px + 1, py, nx + 1, ny, color, 140);
    c.line(px, py, nx, ny, '#ffffff');
    px = nx; py = ny;
  }
  c.glow(x1, y1, 6, color, 0.7);
};
