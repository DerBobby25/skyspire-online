// The scene of the Raids page: a burning sky, the thing that waits, and the chained gate in front of it.
// Run with `node scripts/pixel/raids.mjs`; the pictures land in src/assets/raids. Give a file name as argument to
// also get the scene put together there, for looking at. Raids.svelte counts on the sizes and places.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Canvas, dome, noise, png, ramp, spike } from './lib.mjs';

const W = 800, H = 400;
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const dither = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
/** One of the colours of a list for a value from 0 to 1, dithered between neighbours. */
const pick = (colors, v, x, y) => {
  const at = Math.max(0, Math.min(colors.length - 1.001, v * (colors.length - 1)));
  return colors[Math.floor(at) + (at % 1 > dither(x, y) ? 1 : 0)];
};
/** Noise that changes smoothly, for smoke. */
const smooth = (x, y, seed) => {
  const x0 = Math.floor(x), y0 = Math.floor(y), s = (t) => t * t * (3 - 2 * t), fx = s(x - x0), fy = s(y - y0);
  const a = noise(x0, y0, seed) + (noise(x0 + 1, y0, seed) - noise(x0, y0, seed)) * fx;
  const b = noise(x0, y0 + 1, seed) + (noise(x0 + 1, y0 + 1, seed) - noise(x0, y0 + 1, seed)) * fx;
  return a + (b - a) * fy;
};

const ROCK = ramp('#080203', '#160708', '#220c0c', '#341310', '#4c1f14');
const FAR = ramp('#1c0506', '#2a0808', '#340b09', '#40100b', '#4e150d');
const HIDE = ramp('#050102', '#0e0305', '#190608', '#2a0b0c', '#43140f');
const HORN = ramp('#0c0403', '#26140e', '#492818', '#754628', '#ab7240');
const STONE = ramp('#0a0406', '#241216', '#3a2024', '#573234', '#7c4a44');
const IRON = ramp('#08060a', '#241e26', '#3e3540', '#645760', '#968590');
const WOOD = ramp('#0b0405', '#1c0b0c', '#2a1210', '#3c1c15', '#53291b');

/** A line of light along every upper and outer edge, as from a fire behind. */
function rim(c, color, alpha = 255) {
  const solid = (x, y) => x >= 0 && y >= 0 && x < c.w && y < c.h && c.px[(y * c.w + x) * 4 + 3] > 0;
  const lit = [];
  for (let y = 1; y < c.h - 1; y++) for (let x = 1; x < c.w - 1; x++) {
    if (solid(x, y) && (!solid(x, y - 1) || !solid(x - 1, y) || !solid(x + 1, y))) lit.push([x, y]);
  }
  for (const [x, y] of lit) c.set(x, y, rgb(color), alpha);
}
/** Lays one picture over another. */
function over(under, top, ox = 0, oy = 0) {
  for (let y = 0; y < top.h; y++) for (let x = 0; x < top.w; x++) {
    const i = (y * top.w + x) * 4, a = top.px[i + 3];
    if (a) under.set(ox + x, oy + y, [top.px[i], top.px[i + 1], top.px[i + 2]], a);
  }
}
const ring = (c, cx, cy, r, width, colors, opts) => c.shape([cx - r, cy - r, cx + r, cy + r], (x, y) => {
  const d = Math.hypot(x - cx, y - cy), at = (d - (r - width / 2)) / (width / 2);
  if (Math.abs(at) > 1) return null;
  return [((x - cx) / d) * at, ((y - cy) / d) * at, Math.sqrt(1 - at * at)];
}, colors, opts);

const BONE = ramp('#140c08', '#4a3a28', '#7c6644', '#ab9466', '#dcc996');
const solidAt = (c, x, y) => x >= 0 && y >= 0 && x < c.w && y < c.h && c.px[(y * c.w + x) * 4 + 3] > 0;
/** Breaks what is painted into facets of rock: every piece lit from its upper left, with cracks between. */
function facets(c, colors, cell, squash, seed, lava = 0) {
  const tones = colors.map((v) => '#' + v.map((n) => n.toString(16).padStart(2, '0')).join(''));
  const glowing = [];
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) {
    if (!solidAt(c, x, y)) continue;
    const i = Math.floor(x / cell), j = Math.floor(y / (cell * squash));
    let best = 1e9, next = 1e9, id = 0, dx = 0, dy = 0;
    for (let v = j - 1; v <= j + 1; v++) for (let u = i - 1; u <= i + 1; u++) {
      const px = (u + 0.15 + noise(u, v, seed) * 0.7) * cell, py = (v + 0.15 + noise(v, u, seed + 3) * 0.7) * cell * squash;
      const d = Math.hypot(x - px, (y - py) / squash);
      if (d < best) { next = best; best = d; id = u * 31 + v; dx = x - px; dy = y - py; }
      else if (d < next) next = d;
    }
    const crack = next - best < 1.3;
    // Lighter towards the tops, so that the mountain keeps its shape.
    const v = crack ? 0.08 : 0.46 - (y / c.h - 0.5) * 0.7 - (dx * 0.9 + dy * 0.2) / cell * 0.55 + (noise(id, 2, seed) - 0.5) * 0.2 + (noise(x, y, seed) - 0.5) * 0.14;
    c.set(x, y, rgb(pick(tones, v, x, y)));
    if (crack && lava && smooth(x / 46, y / 30, seed + 11) > 1 - lava) glowing.push([x, y]);
  }
  for (const [x, y] of glowing) {
    c.set(x, y, rgb(y % 3 ? '#e0480f' : '#ff8a2e'));
    for (const [ox, oy] of [[1, 0], [-1, 0], [0, -1]]) if (solidAt(c, x + ox, y + oy)) c.set(x + ox, y + oy, rgb('#8a2008'), 110);
  }
}
/** A skull, `s` half its width. */
function skull(c, x, y, s, horns = false) {
  if (horns) for (const d of [-1, 1]) c.tube([[x + d * s * 0.6, y - s * 0.4], [x + d * s * 1.8, y - s * 0.5], [x + d * s * 2, y - s], [x + d * s * 1.6, y - s * 2]], s * 0.34, 0.5, HORN);
  c.ellipse(x, y, s, s * 0.95, BONE);
  c.poly([[x - s * 0.62, y + s * 0.4], [x + s * 0.62, y + s * 0.4], [x + s * 0.45, y + s * 1.35], [x - s * 0.45, y + s * 1.35]], BONE, { round: 2, bias: -0.1 });
  for (const d of [-1, 1]) c.ellipse(x + d * s * 0.42, y + s * 0.1, s * 0.28, s * 0.3, ramp('#0a0304', '#0a0304', '#190806'), { edge: false });
  c.line(x, y + s * 0.4, x, y + s * 0.65, '#140806');
  for (let i = -2; i <= 2; i++) c.line(x + i * s * 0.18, y + s * 0.95, x + i * s * 0.18, y + s * 1.25, '#2a1a10');
}
/** A carved sign: a few strokes in a small square. */
const sign = (c, x, y, seed, color, alpha = 255) => {
  const at = (n, k) => (Math.floor(noise(seed, n, k) * 3) - 1) * 3;
  for (let n = 0; n < 3; n++) c.line(x + at(n, 1), y + at(n, 2), x + at(n + 1, 1), y + at(n + 1, 2), color, alpha);
  c.line(x, y - 4, x, y + 4, color, alpha);
};

// The sky: dark above, burning below, with a sun behind the thing and smoke drifting across.
const sky = new Canvas(W, H);
const SKY = ['#0a0205', '#160305', '#240506', '#330808', '#440c0a', '#5a130b', '#741c0c', '#902710', '#a5300c'];
const SUN = ['#7a1608', '#a1240a', '#c8380e', '#f05416', '#ff7426', '#ff9a42', '#ffc06a', '#ffe0a0'];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const smoke = smooth(x / 70, y / 18, 3) * 0.6 + smooth(x / 24, y / 9, 9) * 0.4;
  const d = Math.hypot(x - 400, y - 150) / 168;
  const sun = 1 - d + (smoke - 0.5) * 0.18;
  sky.set(x, y, rgb(sun > 0.04 ? pick(SUN, sun * 1.05, x, y) : pick(SKY, y / H + (smoke - 0.55) * 0.42, x, y)));
}
for (let i = 0; i < 260; i++) {
  const x = Math.floor(noise(i, 1) * W), y = Math.floor(noise(i, 2) * 260);
  sky.set(x, y, rgb(noise(i, 3) < 0.8 ? '#ff7a2e' : '#ffd08a'), 90 + noise(i, 4) * 150);
}
const far = new Canvas(W, H);
far.poly([[0, 400], [0, 300], [40, 268], [70, 290], [118, 228], [150, 280], [196, 262], [250, 330], [300, 316], [300, 400]], FAR, { round: 10, tex: 0.5 });
far.poly([[800, 400], [800, 288], [756, 250], [720, 284], [668, 214], [630, 276], [592, 250], [540, 322], [500, 310], [500, 400]], FAR, { round: 10, tex: 0.5, seed: 5 });
rim(far, '#8a2410');
for (const [x0, y0, len, seed] of [[118, 232, 120, 1], [150, 282, 90, 2], [668, 218, 130, 3], [630, 278, 90, 4]]) {
  let x = x0;
  for (let y = y0; y < y0 + len && y < H; y++) {
    x += Math.round((smooth(y / 9, seed, 5) - 0.5) * 2.4);
    far.set(x, y, rgb('#ff8a2e')); far.set(x + 1, y, rgb('#d8400c'));
    far.set(x - 1, y, rgb('#8a2008'), 140); far.set(x + 2, y, rgb('#8a2008'), 140);
  }
}
const tower = (x, foot, w, h, seed) => {
  const top = foot - h;
  far.poly([[x - w, foot], [x - w * 0.8, top + 6], [x - w, top], [x - w * 0.5, top + 4], [x - w * 0.2, top - 12], [x + w * 0.2, top + 2], [x + w * 0.9, top - 3], [x + w * 0.8, top + 8], [x + w, foot]], ramp('#0e0203', '#150405', '#1d0606', '#270908'), { round: 3, tex: 0.3, seed });
  for (let i = 0; i < 7; i++) {
    const wx = Math.round(x - w * 0.5 + noise(seed, i) * w), wy = Math.round(top + 10 + noise(i, seed) * (h - 20));
    far.set(wx, wy, rgb('#ffb45a')); far.set(wx, wy + 1, rgb('#ff6a1f')); far.set(wx, wy + 2, rgb('#c8380e'));
  }
};
tower(36, 290, 11, 96, 3); tower(60, 300, 7, 62, 4); tower(236, 330, 9, 84, 5); tower(766, 276, 12, 104, 6); tower(738, 290, 7, 58, 7); tower(566, 322, 9, 80, 8);
over(sky, far);
for (let p = 0; p < 4; p++) {
  const x0 = [36, 236, 766, 566][p], y0 = [186, 240, 164, 236][p];
  for (let y = y0; y > 20; y -= 2) {
    const up = y0 - y, x = x0 + up * 0.35 + Math.sin(up / 17 + p) * 6, r = 3 + up * 0.09;
    for (let oy = -1; oy <= 0; oy++) for (let ox = -Math.round(r); ox <= r; ox++) if (smooth((x + ox) / 6, (y + oy) / 6, p) > 0.5) sky.set(x + ox, y + oy, rgb('#0c0203'), Math.max(20, 120 - up));
  }
}
for (const [x, y, k] of [[96, 74, 1.4], [132, 96, 0.9], [182, 58, 0.7], [676, 66, 1.2], [716, 100, 1.6], [640, 44, 0.6]]) {
  sky.poly([[x - 11 * k, y - 4 * k], [x - 5 * k, y - 3 * k], [x, y], [x + 5 * k, y - 3 * k], [x + 11 * k, y - 4 * k], [x + 6 * k, y + 1], [x + 2 * k, y + 1], [x, y + 4 * k], [x - 2 * k, y + 1], [x - 6 * k, y + 1]], ramp('#0a0204', '#0a0204', '#14050a'), { round: 1 });
}

// The ring of runes around the sun; it turns.
const R = 296, runes = new Canvas(R, R), MID = R / 2;
const LINE = '#ff8a3d';
const circle = (r, on, off, width = 1) => {
  for (let i = 0, n = Math.round(r * 7); i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    if (off && (i % (on + off)) >= on) continue;
    for (let k = 0; k < width; k++) runes.set(MID + Math.cos(a) * (r - k), MID + Math.sin(a) * (r - k), rgb(LINE), 150);
  }
};
circle(131, 14, 0, 2);
circle(145, 5, 12, 5);
const corner = (i) => [MID + Math.cos((i / 6) * Math.PI * 2 - Math.PI / 2) * 130, MID + Math.sin((i / 6) * Math.PI * 2 - Math.PI / 2) * 130];
for (let i = 0; i < 6; i++) runes.line(...corner(i), ...corner(i + 2), LINE, 110);
for (let i = 0; i < 16; i++) {
  const a = (i / 16) * Math.PI * 2, x = Math.round(MID + Math.cos(a) * 119), y = Math.round(MID + Math.sin(a) * 119);
  for (let s = 0; s < 4; s++) {
    const p = () => Math.floor(noise(i, s, p.n++) * 3) * 3 - 3;
    p.n = 1;
    runes.line(x + p(), y + p(), x + p(), y + p(), '#ffb45a', 190);
  }
}

// The thing waiting behind it all: horns, a crowned head, shoulders like hills and arms that reach for the gate.
const titan = new Canvas(W, H);
const both = (draw) => { draw(-1, (x) => 400 - x); draw(1, (x) => 400 + x); };
titan.poly([[316, 190], [360, 168], [440, 168], [484, 190], [540, 300], [580, 400], [220, 400], [260, 300]], HIDE, { round: 30, tex: 0.5, grain: 9 });
both((dir, at) => {
  // Wings of bone and torn skin behind the shoulders.
  titan.poly([[at(80), 220], [at(150), 130], [at(232), 92], [at(206), 150], [at(230), 196], [at(188), 196], [at(200), 250], [at(156), 232], [at(146), 286]], HIDE, { round: 6, tex: 0.6, seed: 12, bias: -0.18 });
  for (const [x, y] of [[232, 92], [230, 196], [200, 250]]) titan.tube([[at(84), 214], [at(130), 150], [at(170), 120], [at(x), y]], 7, 0.8, HIDE);
  titan.ellipse(at(108), 232, 62, 50, HIDE, { tex: 0.55, grain: 8, seed: 2 + dir });
  for (const [x, y, a, l] of [[112, 188, -78, 40], [142, 198, -52, 34], [164, 222, -24, 28], [84, 186, -94, 26]]) spike(titan, at(x), y, dir > 0 ? a : 180 - a, l, 9, HORN);
  titan.tube([[at(130), 240], [at(176), 300], [at(150), 250], [at(100), 232]], 30, 17, HIDE, { tex: 0.5 });
  // The great horns, ringed.
  const horn = [[at(36), 112], [at(116), 112], [at(160), 76], [at(140), 22]];
  titan.tube(horn, 21, 1, HORN, { tex: 0.35, grain: 4 });
  titan.tube([[at(30), 90], [at(56), 62], [at(58), 56], [at(48), 34]], 9, 1, HORN);
  for (let i = 1; i < 7; i++) {
    const t = i / 9, s = 1 - t, p = (k) => s * s * s * horn[0][k] + 3 * s * s * t * horn[1][k] + 3 * s * t * t * horn[2][k] + t * t * t * horn[3][k];
    const q = (k) => 3 * s * s * (horn[1][k] - horn[0][k]) + 6 * s * t * (horn[2][k] - horn[1][k]) + 3 * t * t * (horn[3][k] - horn[2][k]);
    const n = Math.hypot(q(0), q(1)), r = 20 * (1 - t) - 1;
    titan.line(p(0) - (q(1) / n) * r, p(1) + (q(0) / n) * r, p(0) + (q(1) / n) * r, p(1) - (q(0) / n) * r, '#1c0c08', 220);
  }
});
titan.poly([[354, 112], [368, 82], [400, 72], [432, 82], [446, 112], [442, 156], [424, 190], [400, 204], [376, 190], [358, 156]], HIDE, { round: 20, tex: 0.4 });
both((dir, at) => {
  titan.poly([[at(4), 132], [at(48), 112], [at(44), 128], [at(14), 142]], HIDE, { round: 4, bias: 0.25 });
  titan.tube([[at(38), 150], [at(40), 176], [at(24), 190], [at(10), 196]], 9, 3, HIDE, { bias: 0.1 });
  spike(titan, at(20), 172, dir > 0 ? 84 : 96, 20, 4, HORN);
  spike(titan, at(9), 178, 90, 12, 3, HORN);
});
titan.poly([[386, 84], [392, 56], [400, 40], [408, 56], [414, 84], [400, 100]], HORN, { round: 5 });
// Rows of scales over its shoulders and chest.
for (let y = 196; y < H; y++) for (let x = 230; x < 570; x++) {
  if (!solidAt(titan, x, y)) continue;
  const row = Math.floor(y / 9), u = ((x + (row % 2) * 6) % 12) - 6, v = y - row * 9;
  const arc = 8 - (u * u) / 8;
  if (Math.abs(v - arc) < 0.9) titan.set(x, y, rgb('#050102'), 190);
  else if (Math.abs(v - arc + 1.6) < 0.8) titan.set(x, y, rgb('#8a3018'), 120);
}
both((dir, at) => {
  // Veins in the wings.
  for (const [x, y] of [[214, 110], [216, 186], [190, 232]]) titan.line(at(104), 196, at(x), y, '#6a1c10', 200);
  // More thorns.
  for (const [x, y, a, l] of [[62, 178, -104, 20], [130, 190, -66, 24], [178, 250, -8, 20]]) spike(titan, at(x), y, dir > 0 ? a : 180 - a, l, 5, HORN);
  // Brow, cheek and nose.
  titan.tube([[at(2), 122], [at(20), 114], [at(36), 112], [at(52), 104]], 5, 2, HIDE, { bias: 0.3 });
  titan.line(at(40), 148, at(24), 160, '#5a1c10'); titan.line(at(36), 156, at(26), 166, '#5a1c10');
  titan.line(at(3), 148, at(7), 153, '#000000'); titan.line(at(3), 149, at(7), 154, '#000000');
  // Gold rings round the great horns.
  for (const [dx, colors] of [[68, ['#1a0e03', '#4a2e08', '#7a5212', '#a87a22', '#d8ac4a']], [78, ['#1a0e03', '#4a2e08', '#7a5212', '#a87a22', '#d8ac4a']]]) titan.tube([[at(dx), 98], [at(dx + 3), 104], [at(dx + 4), 112], [at(dx + 2), 121]], 1.8, 1.8, ramp(...colors));
});
// The maw, lit from within.
titan.poly([[374, 158], [426, 158], [416, 176], [400, 180], [384, 176]], ramp('#2a0402', '#8a1c06', '#d8480f', '#ff8a2e'), { round: 8 });
for (let i = 0; i < 8; i++) {
  const x = 377 + i * 6.6, big = i === 1 || i === 6;
  spike(titan, x, 157, 90, big ? 15 : 7, 2.4, BONE);
  if (i > 0 && i < 7) spike(titan, x + 3, 178 - Math.abs(3.5 - i), 270, 6, 2, BONE);
}
// Embers glowing in the cracks of its hide.
for (const [x, y, dx, dy] of [[300, 214, 1, 1], [500, 214, -1, 1], [268, 250, 1, 0.6], [532, 250, -1, 0.6], [392, 104, 0.5, 1]]) {
  let px = x, py = y;
  for (let i = 0; i < 6; i++) {
    const nx = px + dx * (3 + noise(x, i) * 6), ny = py + dy * 3 + (noise(y, i) - 0.5) * 9;
    titan.line(px, py, nx, ny, i < 3 ? '#c8380e' : '#7a1c08');
    [px, py] = [nx, ny];
  }
}
rim(titan, '#c23c12');

// Its eyes, on their own so that they can glare.
const eyes = new Canvas(W, H);
both((dir, at) => {
  eyes.glow(at(24), 138, 17, '#ff6a00', 0.55);
  eyes.poly([[at(42), 128], [at(10), 138], [at(16), 146], [at(36), 140]], ramp('#ff7a14', '#ffb42e', '#ffe27a'), { round: 3, flat: 0.9 });
  eyes.line(at(24), 137, at(22), 143, '#3a0a00');
  eyes.line(at(10), 120, at(3), 128, '#ffd45a');
  eyes.line(at(11), 120, at(4), 128, '#ff8a1f');
});

// The gate and what stands before the thing.
const front = new Canvas(W, H);
const cliffs = new Canvas(W, H);
cliffs.poly([[-10, 410], [-10, 262], [44, 228], [70, 246], [128, 162], [166, 222], [196, 198], [244, 298], [266, 288], [306, 364], [306, 410]], ROCK, { round: 14, tex: 0.8, grain: 8 });
cliffs.poly([[810, 410], [810, 252], [770, 222], [740, 246], [684, 152], [644, 218], [618, 198], [566, 288], [546, 274], [494, 358], [494, 410]], ROCK, { round: 14, tex: 0.8, grain: 8, seed: 6 });
facets(cliffs, ROCK, 19, 2.6, 4, 0.22);
rim(cliffs, '#a4300f');
// Stakes with what became of those who came before.
for (const [x, y, h] of [[58, 244, 42], [92, 214, 30], [736, 244, 40], [704, 196, 28]]) {
  cliffs.poly([[x - 2, y - h], [x + 2, y - h], [x + 3, y + 8], [x - 3, y + 8]], WOOD, { round: 2 });
  skull(cliffs, x, y - h - 3, 5);
}
over(front, cliffs);

const GX = 400, GY = 284;
const arch = (rx, ry) => [[GX - rx, 410], ...dome(GX, GY, rx, ry, 30), [GX + rx, 410]];
// The frame: stones laid around the arch, and pillars of blocks below.
front.poly(arch(116, 114), STONE, { round: 5, tex: 0.5 });
for (let i = 0; i < 11; i++) {
  const a0 = Math.PI * (1 + i / 11), a1 = Math.PI * (1 + (i + 1) / 11), at = (a, r) => [GX + Math.cos(a) * r, GY + Math.sin(a) * r * 0.985];
  front.poly([at(a0, 116), at((a0 + a1) / 2, 117), at(a1, 116), at(a1, 92), at(a0, 92)], STONE, { round: 5, tex: 0.6, seed: i });
}
for (let y = GY; y < 400; y += 29) for (const x of [GX - 116, GX + 92]) front.poly([[x, y], [x + 24, y], [x + 24, y + 29], [x, y + 29]], STONE, { round: 5, tex: 0.6, seed: y + x });
// Cracks in the stones, and the skull that crowns the arch.
for (const [x, y] of [[300, 250], [494, 270], [352, 196], [452, 194], [292, 352], [500, 344]]) {
  let px = x, py = y;
  for (let i = 0; i < 4; i++) {
    const nx = px + (noise(x, i) - 0.5) * 9, ny = py + 3 + noise(y, i) * 3;
    front.line(px, py, nx, ny, '#14080a'); front.line(px + 1, py, nx + 1, ny, '#8a544c', 150);
    [px, py] = [nx, ny];
  }
}
// Two doors of dark wood, bound in iron.
front.poly(arch(92, 90), WOOD, { round: 8, tex: 0.3 });
const inDoor = (x, y) => Math.abs(x - GX) < 90 && (y >= GY || ((x - GX) / 90) ** 2 + ((y - GY) / 88) ** 2 < 1);
for (let x = GX - 90; x <= GX + 90; x += 18) for (let y = 190; y < H; y++) if (inDoor(x, y)) { front.dot(x, y, '#0b0405'); if (inDoor(x + 1, y)) front.dot(x + 1, y, '#53291b'); }
for (const y of [236, 300, 372]) {
  let half = 90;
  while (!inDoor(GX - half + 1, y)) half--;
  front.poly([[GX - half, y - 5], [GX + half, y - 5], [GX + half, y + 5], [GX - half, y + 5]], IRON, { round: 3 });
  for (let x = GX - half + 6; x < GX + half - 3; x += 13) front.ellipse(x, y, 2, 2, IRON, { bias: 0.2 });
}
// Grain and knots in the wood.
for (let i = 0; i < 340; i++) {
  const x = Math.round(GX - 86 + noise(i, 21) * 172), y = Math.round(200 + noise(i, 22) * 196);
  if (inDoor(x, y) && (x - (GX - 90)) % 18 > 2) front.line(x, y, x, y + 3 + noise(i, 23) * 8, noise(i, 24) < 0.6 ? '#160708' : '#643022', 170);
}
// Hinges of wrought iron that curl across the doors.
both((dir, at) => {
  for (const y of [262, 338]) {
    front.tube([[at(90), y], [at(66), y], [at(48), y - 4], [at(34), y - 14]], 4, 1.4, IRON);
    front.tube([[at(68), y], [at(56), y + 4], [at(48), y + 16], [at(62), y + 16]], 2.6, 1, IRON);
    front.tube([[at(34), y - 14], [at(26), y - 22], [at(38), y - 26], [at(42), y - 18]], 1.6, 1, IRON);
    spike(front, at(34), y - 14, dir > 0 ? 140 : 40, 10, 2.5, IRON);
    front.ellipse(at(84), y, 2.5, 2.5, IRON, { bias: 0.25 });
  }
});
front.line(GX, GY - 88, GX, H, '#050102'); front.line(GX - 1, GY - 88, GX - 1, H, '#050102');
skull(front, GX, 180, 13, true);
// Claws over the arch.
both((dir, at) => {
  front.ellipse(at(108), 222, 22, 17, HIDE, { tex: 0.4 });
  for (const [x, y, tx, ty] of [[96, 214, 66, 222], [100, 226, 76, 248], [112, 232, 100, 262], [124, 228, 126, 254]]) {
    front.tube([[at(x), y], [at((x + tx) / 2), y - 6], [at(tx), y], [at(tx), ty]], 7, 4, HIDE);
    spike(front, at(tx), ty, dir > 0 ? 102 : 78, 13, 4, HORN);
  }
});
// Chains from rock to rock, crossing before the doors.
const chain = (x0, y0, x1, y1) => {
  const len = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / len, uy = (y1 - y0) / len, angle = (Math.atan2(uy, ux) * 180) / Math.PI;
  for (let d = 0, i = 0; d < len; d += 11, i++) {
    const x = x0 + ux * d, y = y0 + uy * d;
    if (i % 2) front.ellipse(x, y, 8, 3, IRON, { angle });
    else {
      const a = Math.atan2(uy, ux);
      front.shape([x - 10, y - 10, x + 10, y + 10], (px, py) => {
        const u = ((px - x) * Math.cos(a) + (py - y) * Math.sin(a)) / 9, v = (-(px - x) * Math.sin(a) + (py - y) * Math.cos(a)) / 6.5, q = Math.hypot(u, v);
        return q <= 1 && q >= 0.45 ? [u * 0.6, v * 0.6, 0.6] : null;
      }, IRON);
    }
  }
};
const PYLONS = [250, 550], HIGH = 226, LOW = 366;
for (const x of PYLONS) {
  const pylon = new Canvas(W, H);
  pylon.poly([[x - 17, 410], [x - 14, 208], [x, 186], [x + 14, 208], [x + 17, 410]], STONE, { round: 9, tex: 0.6, seed: x });
  for (let y = 244; y < H; y += 27) { pylon.line(x - 15, y, x + 15, y, '#12070a'); pylon.line(x - 15, y + 1, x + 15, y + 1, '#8a544c', 140); }
  for (const y of [258, 286, 312, 340]) sign(pylon, x, y, x + y, '#10060a');
  rim(pylon, '#a4300f', 200);
  over(front, pylon);
  skull(front, x, 205, 7, true);
  for (const y of [HIGH, LOW]) {
    front.poly([[x - 18, y - 8], [x + 18, y - 8], [x + 18, y + 8], [x - 18, y + 8]], IRON, { round: 4 });
    for (const dx of [-13, 13]) front.ellipse(x + dx, y, 2.6, 2.6, HORN, { bias: 0.2 });
  }
}
chain(PYLONS[0], HIGH, PYLONS[1], LOW);
chain(PYLONS[1], HIGH, PYLONS[0], LOW);
// The bolts and rings that hold the chains' ends.
for (const x of PYLONS) for (const y of [HIGH, LOW]) {
  front.ellipse(x, y, 6, 6, IRON);
  ring(front, x, y, 10, 4, IRON);
  front.ellipse(x, y, 2.6, 2.6, HORN, { bias: 0.3 });
}
// Bones heaped at the foot of it all.
for (let i = 0; i < 46; i++) {
  const side = i % 2 ? 1 : -1, x = 400 + side * (128 + noise(i, 31) * 130), y = 374 + noise(i, 32) * 18;
  if (i % 5 < 2) skull(front, x, y, 4 + noise(i, 33) * 3);
  else {
    const a = (noise(i, 34) - 0.5) * 2, dx = Math.cos(a) * 9, dy = Math.sin(a) * 5;
    front.tube([[x - dx, y - dy], [x - dx / 3, y - dy / 3], [x + dx / 3, y + dy / 3], [x + dx, y + dy]], 1.6, 1.6, BONE, { bias: -0.15 });
    for (const k of [-1, 1]) front.ellipse(x + dx * k, y + dy * k, 2, 2, BONE, { bias: -0.15 });
  }
}
ring(front, GX, 306, 34, 9, IRON);
front.ellipse(GX, 306, 28, 28, ramp('#0a0304', '#170709', '#230b0d', '#321012', '#451815'), { tex: 0.3 });
for (let i = 0; i < 8; i++) front.ellipse(GX + Math.cos((i / 8) * 6.283) * 30, 306 + Math.sin((i / 8) * 6.283) * 30, 2, 2, HORN, { bias: 0.2 });
// Braziers on pillars.
for (const x of [180, 620]) {
  front.poly([[x - 12, 338], [x + 12, 338], [x + 16, 410], [x - 16, 410]], STONE, { round: 8, tex: 0.5 });
  front.poly([[x - 26, 318], [x + 26, 318], [x + 16, 340], [x - 16, 340]], IRON, { round: 6 });
  front.poly([[x - 28, 314], [x + 28, 314], [x + 28, 320], [x - 28, 320]], HORN, { round: 3 });
  for (const y of [354, 374]) front.poly([[x - 16, y], [x + 16, y], [x + 16, y + 5], [x - 16, y + 5]], IRON, { round: 2 });
  skull(front, x, 328, 6);
  for (const dx of [-24, -12, 12, 24]) spike(front, x + dx, 316, 270 + dx, 8, 2.5, IRON);
  front.glow(x, 312, 20, '#ff6a1f', 0.45);
}

// The light that seeps through the seam and burns in the seal; it swells and fades.
const glow = new Canvas(W, H);
for (let y = GY - 86; y < H; y++) {
  if (Math.hypot(0, y - 306) < 33) continue;
  glow.set(GX, y, rgb('#ffd08a')); glow.set(GX - 1, y, rgb('#ffb45a'));
  for (const [dx, a] of [[1, 170], [-2, 170], [2, 90], [-3, 90], [3, 40], [-4, 40]]) glow.set(GX + dx, y, rgb('#ff6a1f'), a);
}
glow.glow(GX, 306, 30, '#ff6a1f', 0.5);
glow.poly([[GX, 286], [GX + 6, 300], [GX + 20, 306], [GX + 6, 312], [GX, 326], [GX - 6, 312], [GX - 20, 306], [GX - 6, 300]], ramp('#c8380e', '#ff8a1f', '#ffb45a', '#ffe0a0'), { round: 4 });

for (const x of [250, 550]) for (const y of [258, 286, 312, 340]) sign(glow, x, y, x + y, '#ff8a2e', 230);
for (let i = 1; i < 10; i++) {
  if (i === 5) continue;
  const a = Math.PI * (1 + (i + 0.5) / 11);
  sign(glow, Math.round(GX + Math.cos(a) * 104), Math.round(GY + Math.sin(a) * 103), i + 7, '#ff8a2e', 220);
}
for (let i = 0; i < 12; i++) glow.dot(Math.round(GX + Math.cos((i / 12) * 6.283) * 23), Math.round(306 + Math.sin((i / 12) * 6.283) * 23), '#ffb45a');
for (const d of [-1, 1]) glow.glow(GX + d * 5, 181, 4, '#ff6a1f', 0.8);

// The fire of a brazier: four frames side by side, standing on the lower edge.
const FW = 56, FH = 64, flames = new Canvas(FW * 4, FH);
for (let f = 0; f < 4; f++) {
  const c = new Canvas(FW, FH), sway = [0, 1, 0, -1][f];
  const tongue = (dx, h, w, colors) => c.tube([[28 + dx, 60], [28 + dx + 8 * sway, 60 - h * 0.35], [28 + dx - 9 * sway, 60 - h * 0.7], [28 + dx + 5 * sway + dx * 0.2, 60 - h]], w, 0.5, colors, { edge: false, flat: 0.6 });
  tongue(-10, 34 + 5 * (f % 2), 9, ramp('#b42008', '#d8340c', '#f05416'));
  tongue(11, 40 - 6 * (f % 2), 9, ramp('#b42008', '#d8340c', '#f05416'));
  tongue(0, 56 - 4 * ((f + 1) % 3), 14, ramp('#c8380e', '#ff5a1f', '#ff7a2e'));
  tongue(-2, 34 + 3 * ((f + 2) % 3), 9, ramp('#ff8a1f', '#ffa62b', '#ffc04a'));
  tongue(1, 20 + 3 * (f % 2), 6, ramp('#ffd45a', '#ffe68a', '#fff4c4'));
  for (let i = 0; i < 5; i++) c.dot(14 + noise(f, i, 2) * 28, 4 + noise(f, i, 3) * 24, '#ffb45a');
  over(flames, c, f * FW, 0);
}

const save = (name, c) => writeFileSync(fileURLToPath(new URL(`../../src/assets/raids/${name}.png`, import.meta.url)), png(c.w, c.h, c.px));
for (const [name, c] of Object.entries({ sky, runes, titan, eyes, gate: front, glow, flames })) save(name, c);

const [out] = process.argv.slice(2);
if (out) {
  const all = new Canvas(W, H);
  over(all, sky); over(all, runes, 400 - MID, 150 - MID); over(all, titan); over(all, eyes); over(all, front); over(all, glow);
  const first = new Canvas(FW, FH);
  for (let y = 0; y < FH; y++) first.px.set(flames.px.subarray(y * flames.w * 4, (y * flames.w + FW) * 4), y * FW * 4);
  for (const x of [180, 620]) over(all, first, x - FW / 2, 316 - 60);
  const Z = 2, big = new Uint8Array(W * Z * H * Z * 4);
  for (let y = 0; y < H * Z; y++) for (let x = 0; x < W * Z; x++) big.set(all.px.subarray((Math.floor(y / Z) * W + Math.floor(x / Z)) * 4, (Math.floor(y / Z) * W + Math.floor(x / Z)) * 4 + 4), (y * W * Z + x) * 4);
  writeFileSync(out, png(W * Z, H * Z, big));
}
