// The picture of the loading screen: the Spire far off at dusk, the road that leads there and, to one side of it, the
// way down into a dungeon. Run with `node scripts/pixel/loading.mjs`; the pictures land in src/assets/loading. Give a
// folder as argument to also get them there, for looking at.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Canvas, noise, png, ramp } from './lib.mjs';

const [look] = process.argv.slice(2);
mkdirSync(new URL('../../src/assets/loading/', import.meta.url), { recursive: true });
const save = (name, c) => {
  const file = png(c.w, c.h, c.px);
  writeFileSync(fileURLToPath(new URL(`../../src/assets/loading/${name}.png`, import.meta.url)), file);
  if (look) writeFileSync(`${look}/${name}.png`, file);
};

const W = 960, H = 540;
const rgb = (color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
const hex = (v) => `#${v.map((a) => Math.round(Math.max(0, Math.min(255, a))).toString(16).padStart(2, '0')).join('')}`;
const mix = (a, b, t) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t));
const tones = (base) => ramp(mix(base, '#000000', 0.7), mix(base, '#000000', 0.38), base, mix(base, '#ffffff', 0.16), mix(base, '#ffffff', 0.38));
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const dithered = (x, y) => (BAYER[y & 3][x & 3] + 0.5) / 16;
const put = (c, x, y, color, alpha = 255) => c.set(x, y, rgb(color), alpha);
const flat = (c, x0, y0, x1, y1, color, alpha = 255) => { const v = rgb(color); for (let y = Math.round(y0); y < y1; y++) for (let x = Math.round(x0); x < x1; x++) c.set(x, y, v, alpha); };
const box = (c, x0, y0, x1, y1, colors, opts = {}) => c.poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], colors, { round: 3, ...opts });
const light = (c, x, y, r, color, strength) => { for (let d = r; d > 0; d -= 5) c.glow(x, y, d, color, strength); };
/** Fills everything below a line given by its height at each x. */
function below(c, height, color) {
  const v = rgb(color);
  for (let x = 0; x < W; x++) for (let y = Math.round(height(x)); y < H; y++) c.set(x, y, v, 255);
}
/** A ridge through the given points, roughened. */
const ridge = (points, rough, seed) => (x) => {
  let i = 1;
  while (i < points.length - 1 && points[i][0] < x) i++;
  const [a, ya] = points[i - 1], [b, yb] = points[i];
  const t = (x - a) / (b - a);
  return ya + (yb - ya) * t + (noise(Math.floor(x / 7), seed) - 0.5) * rough + (noise(Math.floor(x / 2), seed + 1) - 0.5) * rough * 0.3;
};
/** A fir: tiers of branches, with a lit side towards the Spire. */
function fir(c, x, foot, high, dark, lit) {
  const tiers = Math.max(3, Math.round(high / 14));
  flat(c, x - Math.max(1, high / 40), foot - high * 0.18, x + Math.max(1, high / 40), foot, dark);
  for (let i = 0; i < tiers; i++) {
    const top = foot - high + (i / tiers) * high * 0.82, deep = high / tiers * 1.7, half = high * (0.07 + 0.17 * ((i + 1) / tiers));
    for (let y = 0; y < deep; y++) {
      const w = (y / deep) * half + (noise(i, y, x) - 0.5) * 3;
      for (let dx = -Math.round(w); dx <= w; dx++) put(c, x + dx, Math.round(top + y), dx > w * 0.45 && noise(dx, y, i) < 0.75 ? lit : dark);
    }
  }
}

const c = new Canvas(W, H);

// ------------------------------------------------------------------------------------------------------- the sky
const SKY = [[0, '#070a1c'], [0.2, '#101540'], [0.38, '#2a1f5a'], [0.52, '#59306a'], [0.63, '#a14668'], [0.72, '#e2745c'], [0.82, '#ffb473']];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  // Banded in soft steps, dithered into each other.
  const at = Math.min(0.999, Math.max(0, (y / H) / 0.82 * 0.82));
  let i = 1;
  while (i < SKY.length - 1 && SKY[i][0] < at) i++;
  const [a, from] = SKY[i - 1], [b, to] = SKY[i];
  const t = Math.min(1, Math.max(0, (at - a) / (b - a)));
  const steps = 6, s = Math.floor(t * steps + dithered(x, y));
  put(c, x, y, mix(from, to, s / steps));
}
for (let i = 0; i < 520; i++) {
  const x = Math.floor(noise(i, 1) * W), y = Math.floor(noise(1, i) ** 1.6 * 260);
  put(c, x, y, noise(i, 7) < 0.2 ? '#ffffff' : '#a8b0e0', 120 + Math.floor(noise(7, i) * 135) - Math.floor(y * 0.3));
}
// A large pale moon, and a smaller one beside it.
light(c, 790, 92, 110, '#c8b8ff', 0.014);
c.ellipse(790, 92, 34, 34, ramp('#8a86b8', '#b4b0d8', '#d8d4f0', '#ecebfc', '#ffffff'), { flat: 0.82, tex: 0.2, edge: false });
for (const [x, y, r] of [[778, 82, 7], [800, 104, 5], [802, 78, 3], [774, 102, 3]]) c.ellipse(x, y, r, r, ramp('#9c98c4', '#b4b0d8', '#c4c0e4', '#ccc8ea', '#d8d4f0'), { edge: false });
c.ellipse(852, 148, 9, 9, ramp('#7a5a98', '#a87ab0', '#d0a0c4', '#e8c0d4', '#fff0f4'), { edge: false });
// Long clouds, lit from below by what is left of the day.
for (const [x, y, w, color] of [[120, 250, 130, '#8a4470'], [300, 292, 100, '#d0686a'], [860, 268, 120, '#9a4c70'], [720, 312, 140, '#e8886a'], [60, 318, 90, '#e8886a'], [440, 232, 70, '#6a3872']]) {
  for (let i = 0; i < 9; i++) c.ellipse(x + (noise(i, x) - 0.5) * w * 1.6, y + (noise(x, i) - 0.5) * 8, w * (0.18 + noise(i, i, y) * 0.25), 3 + noise(y, i) * 4, ramp(color, color, color, color, mix(color, '#ffd0a0', 0.4)), { edge: false, alpha: 200, flat: 0.5 });
}

// ------------------------------------------------------------------------------------------------ far mountains
below(c, ridge([[0, 330], [90, 280], [170, 326], [260, 262], [350, 330], [430, 300], [520, 350], [700, 318], [790, 258], [880, 320], [960, 286]], 9, 11), '#5a3a6a');
below(c, ridge([[0, 372], [110, 334], [220, 370], [320, 316], [420, 378], [560, 356], [680, 372], [780, 330], [860, 372], [960, 346]], 8, 17), '#3c2a5a');

// ------------------------------------------------------------------------------------------------- the Spire
const SX = 610;
// It stands on a crag of its own.
c.poly([[SX - 150, 420], [SX - 96, 372], [SX - 62, 340], [SX - 40, 322], [SX + 38, 320], [SX + 66, 346], [SX + 104, 368], [SX + 168, 420]], tones('#2a2148'), { round: 14, tex: 0.6, grain: 5 });
// Drawn a little flattened, towards the foot, so that wide windows do not cut off its crystal.
const Y = (y) => 326 - (326 - y) * 0.88;
const T = {
  set: (x, y, ...rest) => c.set(x, Math.round(Y(y)), ...rest),
  glow: (x, y, ...rest) => c.glow(x, Y(y), ...rest),
  line: (x0, y0, x1, y1, ...rest) => c.line(x0, Math.round(Y(y0)), x1, Math.round(Y(y1)), ...rest),
  ellipse: (x, y, ...rest) => c.ellipse(x, Y(y), ...rest),
  poly: (points, ...rest) => c.poly(points.map(([x, y]) => [x, Y(y)]), ...rest),
};
const STONE = tones('#4a4474'), LEDGE = tones('#6a5f94'), ROOF = tones('#2c6a8a');
light(T, SX, 180, 130, '#5ad1ff', 0.008);
/** One storey: narrower towards the top, windows lit. */
function storey(y0, y1, wide, narrow, windows, seed) {
  T.poly([[SX - wide, y1], [SX - narrow, y0], [SX + narrow, y0], [SX + wide, y1]], STONE, { round: Math.max(4, wide * 0.55), tex: 0.45, grain: 3, seed });
  for (let y = y0 + 6; y < y1 - 2; y += 6) T.line(SX - narrow - 1, y, SX + narrow + 1, y, '#322c56', 130);
  for (let row = 0; row < windows; row++) {
    const y = Math.round(y0 + 9 + row * ((y1 - y0 - 14) / windows));
    for (let dx = -narrow + 5; dx <= narrow - 6; dx += 8) {
      if (noise(dx, y, seed) < 0.3) continue;
      flat(T, SX + dx, y, SX + dx + 3, y + 6, noise(y, dx) < 0.75 ? '#ffd978' : '#8ae8ff');
      put(T, SX + dx + 1, y - 1, '#c89040');
    }
  }
  box(T, SX - wide - 5, y1 - 3, SX + wide + 5, y1 + 4, LEDGE, { round: 3 });
  for (let dx = -wide - 3; dx <= wide + 2; dx += 7) box(T, SX + dx, y1 - 7, SX + dx + 4, y1 - 3, LEDGE, { round: 1 });
}
storey(268, 326, 46, 39, 3, 1);
storey(214, 268, 36, 30, 3, 2);
storey(166, 214, 28, 23, 2, 3);
storey(124, 166, 21, 17, 2, 4);
storey(90, 124, 15, 12, 1, 5);
// Turrets at the corners of the lower storeys.
for (const [dx, base, high, w] of [[-52, 326, 58, 8], [52, 326, 70, 9], [-40, 268, 36, 6], [40, 268, 30, 6], [-31, 214, 24, 5], [31, 214, 34, 5]]) {
  box(T, SX + dx - w, base - high, SX + dx + w, base, STONE, { round: w });
  T.poly([[SX + dx - w - 3, base - high], [SX + dx, base - high - w * 2.6], [SX + dx + w + 3, base - high]], ROOF, { round: 4 });
  flat(T, SX + dx - 1, base - high + 8, SX + dx + 2, base - high + 14, '#ffd978');
}
// The crown, and the crystal that floats over it.
T.poly([[SX - 17, 90], [SX - 5, 56], [SX, 44], [SX + 5, 56], [SX + 17, 90]], ROOF, { round: 8, tex: 0.3 });
for (const s of [-1, 1]) T.poly([[SX + s * 16, 92], [SX + s * 22, 66], [SX + s * 11, 88]], ROOF, { round: 2 });
light(T, SX, 24, 46, '#8ae8ff', 0.035);
T.poly([[SX, 8], [SX + 7, 24], [SX, 40], [SX - 7, 24]], ramp('#1c5a7a', '#2c9ab8', '#5ad1ff', '#a8ecff', '#ffffff'), { round: 5 });
// Rings of stone hang about it, the far half behind and the near half in front.
for (const [y, rx, ry] of [[140, 60, 9], [240, 76, 11]]) {
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * Math.PI * 2, x = SX + Math.cos(a) * rx, yy = y + Math.sin(a) * ry;
    if (Math.sin(a) < 0 && Math.abs(x - SX) < rx * 0.55) continue;
    if (i % 9 === 4) continue;
    T.ellipse(x, yy, 3.6, Math.sin(a) > 0 ? 3.4 : 2.2, Math.sin(a) > 0 ? tones('#7a70a8') : tones('#4a4474'), { edge: Math.sin(a) > 0 });
    if (i % 9 === 0) put(T, Math.round(x), Math.round(yy), '#8ae8ff');
  }
}
// The great door.
T.poly([[SX - 11, 326], [SX - 11, 307], [SX - 6, 299], [SX, 297], [SX + 6, 299], [SX + 11, 307], [SX + 11, 326]], ramp('#c88030', '#e8a848', '#ffd078', '#ffe8a8', '#fff8e0'), { flat: 0.75, round: 4 });
light(T, SX, 318, 30, '#ffd078', 0.04);
T.line(SX, 298, SX, 326, '#a86820');

// ------------------------------------------------------------------------------------------------ the foreland
const hills = ridge([[0, 398], [120, 376], [230, 408], [350, 390], [470, 406], [560, 414], [680, 416], [780, 384], [880, 398], [960, 376]], 6, 23);
below(c, hills, '#241c44');
for (let i = 0; i < 260; i++) {
  const x = Math.floor(noise(i, 41) * W), y = hills(x) + 4 + noise(41, i) * 16;
  if (Math.abs(x - SX) < 46) continue;
  fir(c, x, y, 14 + noise(i, i) * 18, '#181434', '#33265a');
}
// The meadow, darker towards the viewer.
for (let y = 414; y < H; y++) for (let x = 0; x < W; x++) {
  const t = (y - 414) / (H - 414);
  const s = Math.floor(t * 5 + dithered(x, y));
  if (y > 414 + (noise(Math.floor(x / 23), 3) - 0.5) * 10) put(c, x, y, mix('#2c3050', '#0e1420', s / 5));
}
for (let i = 0; i < 700; i++) {
  const x = Math.floor(noise(i, 51) * W), y = Math.floor(420 + noise(51, i) ** 1.2 * 118), h = 2 + Math.floor((y - 410) / 26);
  for (let k = 0; k < h; k++) put(c, x + (k > h / 2 ? 1 : 0), y - k, noise(i, 5) < 0.3 ? '#4a5a6a' : '#223042', 220);
}

// ---------------------------------------------------------------------------------------------------- the road
/** The road's middle and half width, from the viewer to the door of the Spire. */
const WAY = [[430, 560, 92], [500, 500, 60], [430, 468, 40], [500, 444, 29], [600, 428, 19], [648, 408, 12], [590, 388, 8], [628, 368, 6], [600, 348, 4], [610, 326, 3]];
const at = (i, t) => {
  const p = (k) => WAY[Math.max(0, Math.min(WAY.length - 1, k))];
  return [0, 1, 2].map((d) => {
    const [a, b, c0, e] = [p(i - 1)[d], p(i)[d], p(i + 1)[d], p(i + 2)[d]];
    return 0.5 * (2 * b + (c0 - a) * t + (2 * a - 5 * b + 4 * c0 - e) * t * t + (3 * b - a - 3 * c0 + e) * t * t * t);
  });
};
const road = [];
for (let i = 0; i < WAY.length - 1; i++) for (let t = 0; t < 1; t += 0.02) road.push(at(i, t));
for (const [edge, color] of [[1.18, '#1a1830'], [1, '#6a5468'], [0.62, '#7c6474']]) {
  for (const [x, y, half] of road) {
    for (let dx = -Math.round(half * edge); dx <= half * edge; dx++) for (let dy = 0; dy < 3; dy++) {
      const px = Math.round(x + dx), py = Math.round(y + dy);
      put(c, px, py, noise(Math.floor(px / 3), Math.floor(py / 2), 9) < 0.18 ? mix(color, '#000000', 0.22) : color);
    }
  }
}
for (let i = 0; i < 420; i++) {
  const [x, y, half] = road[Math.floor(noise(i, 61) * road.length)];
  if (half < 8) continue;
  c.ellipse(x + (noise(61, i) - 0.5) * half * 1.6, y + 1, 1 + half / 22, 1 + half / 60, tones(noise(i, 3) < 0.5 ? '#8a7488' : '#5a4860'), { edge: false });
}
// Lanterns along it, burning.
for (const [x, y, s] of [[336, 506, 1.4], [396, 456, 1], [560, 446, 0.8], [668, 418, 0.55], [574, 394, 0.4]]) {
  flat(c, x - s * 1.5, y - 30 * s, x + s * 1.5, y, '#0c0a16');
  light(c, x, y - 34 * s, 40 * s, '#ffb04a', 0.035);
  box(c, x - 6 * s, y - 42 * s, x + 6 * s, y - 28 * s, tones('#2a2438'), { round: 2 });
  flat(c, x - 3.5 * s, y - 39 * s, x + 3.5 * s, y - 31 * s, '#ffd978');
  c.poly([[x - 8 * s, y - 42 * s], [x, y - 49 * s], [x + 8 * s, y - 42 * s]], tones('#2a2438'), { round: 2 });
}

// ------------------------------------------------------------------------------------- the way into a dungeon
const DX = 800, DY = 476;
const rock = tones('#332a46');
for (let i = 0; i < 54; i++) {
  const a = Math.PI * (1 + noise(i, 71) * 1), r = 20 + noise(71, i) * 76;
  c.ellipse(DX + 6 + Math.cos(a) * r * 1.25, DY + Math.sin(a) * r, 16 + noise(i, 2) * 20, 13 + noise(2, i) * 16, rock, { tex: 0.7, grain: 4, seed: i });
}
// An arch of hewn stones about the dark.
const hole = [[DX - 34, DY], [DX - 34, DY - 40], ...Array.from({ length: 13 }, (_, i) => { const a = Math.PI + (i / 12) * Math.PI; return [DX + Math.cos(a) * 34, DY - 40 + Math.sin(a) * 34]; }), [DX + 34, DY]];
c.poly(hole, ramp('#04020a', '#08040e', '#0c0614', '#120a1c', '#1a0e26'), { flat: 0.3 });
light(c, DX, DY - 18, 34, '#c03a8a', 0.06);
for (let i = 0; i < 5; i++) flat(c, DX - 30 + i * 5, DY - 4 - i * 6, DX + 30 - i * 5, DY - 1 - i * 6, mix('#4a3660', '#140a20', i / 5));
for (let i = 0; i <= 10; i++) {
  const a = Math.PI + (i / 10) * Math.PI;
  c.ellipse(DX + Math.cos(a) * 40, DY - 40 + Math.sin(a) * 40, 9, 8, tones(i === 5 ? '#8a7a9a' : '#6a5c7c'), { tex: 0.5, seed: i });
}
for (const s of [-1, 1]) for (let y = DY - 30; y <= DY - 2; y += 13) box(c, DX + s * 40 - 9, y - 6, DX + s * 40 + 9, y + 6, tones('#6a5c7c'), { tex: 0.5 });
// A skull over the keystone.
c.ellipse(DX, DY - 90, 10, 9, tones('#b0a684'));
box(c, DX - 6, DY - 85, DX + 6, DY - 78, tones('#b0a684'), { round: 2 });
for (const s of [-1, 1]) { c.ellipse(DX + s * 4, DY - 89, 2.8, 3.2, ramp('#14060c', '#14060c', '#2a0c14', '#2a0c14', '#2a0c14'), { edge: false }); put(c, DX + s * 4, DY - 89, '#ff5a6a'); }
// The torches' posts; their flames are a picture of their own.
for (const s of [-1, 1]) {
  flat(c, DX + s * 56 - 2, DY - 40, DX + s * 56 + 2, DY - 6, '#20121c');
  box(c, DX + s * 56 - 7, DY - 46, DX + s * 56 + 7, DY - 39, tones('#3a3448'), { round: 2 });
  light(c, DX + s * 56, DY - 52, 52, '#ff8a30', 0.022);
}
// Its own path leaves the road.
for (let t = 0; t <= 1; t += 0.012) {
  const x = 512 + (DX - 512) * t, y = 500 - Math.sin(t * Math.PI) * 16 + (DY + 4 - 500) * t;
  for (let k = 0; k < 7; k++) c.ellipse(x + (noise(k, t * 900) - 0.5) * 16, y + (noise(t * 900, k) - 0.5) * 8, 2.4, 1.4, tones('#5a4860'), { edge: false, alpha: 190 });
}
for (const [x, y] of [[742, 488], [868, 486]]) { c.ellipse(x, y, 5, 4.5, tones('#b0a684')); put(c, x - 2, y, '#14060c'); put(c, x + 2, y, '#14060c'); }

// A signpost where the paths part.
flat(c, 544, 448, 548, 486, '#2a1a14');
c.poly([[522, 448], [556, 448], [562, 454], [556, 460], [522, 460]], tones('#6a4424'), { round: 2, tex: 0.3 });
c.poly([[570, 464], [538, 464], [532, 469], [538, 474], [570, 474]], tones('#5a3820'), { round: 2, tex: 0.3 });
for (const [x0, x1, y] of [[527, 550, 454], [542, 564, 469]]) for (let x = x0; x < x1; x += 3) put(c, x, y + (noise(x, y) < 0.5 ? 0 : 1), '#e8d0a0');

// ------------------------------------------------------------------------------------------- one on their way
{
  const x = 466, y = 488;
  c.ellipse(x, y + 2, 17, 4, ramp('#0a0814', '#0a0814', '#0a0814', '#0a0814', '#0a0814'), { alpha: 150, edge: false });
  for (const s of [-1, 1]) box(c, x + s * 6 - 4, y - 18, x + s * 6 + 4, y + 1, tones('#2a2030'), { round: 3 });
  c.poly([[x - 13, y - 46], [x + 13, y - 46], [x + 18, y - 10], [x + 6, y - 14], [x, y - 8], [x - 8, y - 13], [x - 17, y - 9]], tones('#8a2438'), { round: 8, tex: 0.3 });
  c.ellipse(x, y - 54, 9, 10, tones('#6a3c20'), { tex: 0.5 });
  c.ellipse(x, y - 47, 11, 4, tones('#8a2438'));
  // The sword across the back.
  c.tube([[x + 14, y - 58], [x + 4, y - 44], [x - 6, y - 30], [x - 16, y - 16]], 2.6, 1.6, tones('#8a90b8'));
  c.tube([[x + 9, y - 55], [x + 12, y - 52], [x + 16, y - 48], [x + 19, y - 46]], 2, 2, tones('#c89830'));
  c.tube([[x + 14, y - 58], [x + 17, y - 62], [x + 19, y - 64], [x + 21, y - 67]], 2.4, 2.4, tones('#4a2a18'));
}

// ------------------------------------------------------------------------------------------- what stands near
for (const [x, foot, h] of [[34, 520, 230], [98, 548, 180], [-6, 556, 270], [158, 532, 110], [208, 556, 80], [930, 526, 210], [972, 556, 280], [884, 556, 120], [716, 420, 40], [920, 424, 46], [300, 424, 40], [262, 436, 52]]) {
  fir(c, x, foot, h, foot > 500 ? '#0a0c1a' : '#141630', foot > 500 ? '#1a1c38' : '#2a2650');
}
for (let i = 0; i < 26; i++) {
  const x = 150 + noise(i, 81) * 760, y = 512 + noise(81, i) * 30;
  if (x > 340 && x < 560) continue;
  c.ellipse(x, y, 6 + noise(i, i) * 14, 5 + noise(i, 8) * 8, tones('#222238'), { tex: 0.7, seed: i });
}
for (let i = 0; i < 90; i++) {
  const x = Math.floor(noise(i, 91) * W), y = Math.floor(470 + noise(91, i) * 68);
  if (x > 340 && x < 580) continue;
  put(c, x, y, ['#c8a0e8', '#8ae8ff', '#ffd978'][i % 3]); put(c, x, y + 1, '#2a4a3a');
}
save('road', c);

// Clouds that drift about the Spire.
{
  const m = new Canvas(W, 120);
  for (const [x, y, w] of [[470, 66, 90], [720, 54, 76], [590, 92, 120], [120, 40, 80], [900, 84, 70]]) {
    for (let i = 0; i < 14; i++) m.ellipse(x + (noise(i, x) - 0.5) * w * 1.7, y + (noise(x, i) - 0.5) * 10, w * (0.14 + noise(i, y) * 0.22), 4 + noise(y, i) * 8, ramp('#6a4a80', '#6a4a80', '#8a5c8c', '#b87890', '#e0a0a0'), { edge: false, alpha: 120, flat: 0.55 });
  }
  save('clouds', m);
}
// The flames of the torches: a strip of eight frames.
{
  const FW = 20, FH = 30, f = new Canvas(FW * 8, FH);
  const layers = ['#b02c04', '#f0600f', '#ff9a1f', '#ffd24a', '#fff6c8'];
  for (let n = 0; n < 8; n++) for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    const u = (FH - 3 - y) / (FH - 5);
    if (u < -0.08 || u > 1) continue;
    const p = (n / 8) * Math.PI * 2;
    const wide = 7 * Math.sqrt(Math.max(0, u < 0.25 ? 1 - ((0.25 - u) / 0.34) ** 2 : 1 - (u - 0.25) / 0.75));
    const d = Math.abs(x + 0.5 - FW / 2 - Math.sin(p + u * 6) * 3 * u * u - Math.sin(p * 2 + u * 11) * u) / Math.max(0.01, wide);
    if (d > 1) continue;
    const heat = (1 - d) * (1.2 - u * 0.85) + (noise(x, y, n) - 0.5) * 0.1;
    put(f, n * FW + x, y, layers[heat < 0.1 ? 0 : heat < 0.28 ? 1 : heat < 0.52 ? 2 : heat < 0.76 ? 3 : 4]);
  }
  save('torch', f);
}
