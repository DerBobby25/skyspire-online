// The places of the second raid, the Festering Deep: its three stretches and the spores that drift over them. Run with
// `node scripts/pixel/festeringScenes.mjs`; with a folder as argument they are also written there, enlarged.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Fine, noise, png, ramp, spike } from './lib.mjs';

const [out] = process.argv.slice(2);
const assets = new URL('../../src/assets/raids/festering/', import.meta.url);
mkdirSync(assets, { recursive: true });
const keep = (name, c) => writeFileSync(fileURLToPath(new URL(`${name}.png`, assets)), png(c.w, c.h, c.px));

const W = 480, H = 270, FLOOR = 214, S = 4 / 3;

const ROCK = ramp('#07040c', '#100a18', '#1a1126', '#271a36', '#382648');
const NEAR = ramp('#030205', '#08050c', '#0f0a16', '#181022', '#241830');
const STEM = ramp('#1c1420', '#3a2c38', '#5c4a50', '#86736a', '#b4a488');
const CAP = ramp('#1a0620', '#380e40', '#5c1c5e', '#86307a', '#b85494');
const SICK = ramp('#101c04', '#2a4408', '#4e760c', '#86b01c', '#d8f050');
const SILK = ramp('#1c1a1c', '#3a3638', '#5e585a', '#8a8484', '#bcb6ae');
const CLOTH = ramp('#14100c', '#2e241a', '#4a3a28', '#685438', '#86704c');
const GLOW = '#b8e838', HAZE = '#7a3aa0';

const rgb = (color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
const BONE = ramp('#14120f', '#4a4236', '#6e6450', '#948a6e', '#c4ba98');
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
/** Bands of colour from top to bottom, dithered into one another. */
function fade(c, y0, y1, colors) {
  const list = colors.map(rgb), top = Math.round(y0 * S), bottom = Math.round(y1 * S);
  for (let y = top; y < bottom; y++) for (let x = 0; x < c.w; x++) {
    const at = ((y - top) / Math.max(1, bottom - top - 1)) * (list.length - 1), i = Math.min(list.length - 2, Math.floor(at));
    c.set(x, y, list[at - i > BAYER[(y & 3) * 4 + (x & 3)] ? i + 1 : i]);
  }
}

/** A mushroom as tall as a house or a finger: a bent stem, a domed cap, and gills that shine from below. */
function mushroom(c, x, base, high, wide, lean, stem, cap, light, seed) {
  const top = base - high, head = x + lean;
  c.tube([[x, base], [x - lean * 0.2, base - high * 0.35], [x + lean * 0.5, base - high * 0.7], [head, top]], wide * 0.13, wide * 0.08, stem, { tex: 0.8, seed });
  if (light) {
    for (let i = 1; i <= 6; i++) c.glow(head, top + wide * 0.14, wide * 0.1 * i, GLOW, 0.06 * light);
    c.ellipse(head, top + wide * 0.02, wide * 0.44, wide * 0.09, SICK, { edge: false, flat: 0.5 });
    for (let i = -6; i <= 6; i++) c.line(head, top - wide * 0.01, head + (i / 6) * wide * 0.43, top + wide * 0.06, '#2a4408');
  }
  const dome = Array.from({ length: 19 }, (_, i) => {
    const a = Math.PI + (i / 18) * Math.PI;
    return [head + Math.cos(a) * wide * 0.5, top + Math.sin(a) * wide * 0.3];
  });
  c.poly([...dome, [head + wide * 0.34, top + wide * 0.04], [head, top - wide * 0.03], [head - wide * 0.34, top + wide * 0.04]], cap, { round: wide * 0.12, tex: 0.8, grain: 4, seed });
  for (let i = 0; i < wide / 7; i++) {
    const px = head + (noise(i, seed) - 0.5) * wide * 0.72, py = top - wide * 0.05 - noise(i, seed + 1) * wide * 0.17 * (1 - Math.abs(px - head) / wide);
    const r = 0.8 + noise(i, seed + 2) * wide * 0.022;
    c.ellipse(px, py, r * 1.3, r * 0.8, SICK, { edge: false, alpha: light ? 230 : 110 });
  }
  // Threads that drip from the rim.
  for (let i = 0; i < wide / 14; i++) {
    const px = head + (noise(i, seed + 3) - 0.5) * wide * 0.9, len = 3 + noise(i, seed + 4) * wide * 0.2;
    c.line(px, top + 2, px, top + 2 + len, '#5c1c5e');
    c.dot(px, top + 3 + len, light ? '#d8f050' : '#4e760c');
  }
}

/** One of the flock, spun in: it hangs from the dark, and something of a body shows through. */
function cocoon(c, x, y, s, seed) {
  c.line(x, 0, x - 1, y - 20 * s, '#4a4448');
  c.line(x + 3, 0, x + 1, y - 18 * s, '#2e2a30');
  c.glow(x, y, 20 * s, GLOW, 0.18);
  c.ellipse(x, y, 8 * s, 21 * s, SILK, { tex: 0.8, grain: 2, seed });
  c.ellipse(x, y - 11 * s, 3.4 * s, 4 * s, ramp('#181418', '#221c22', '#2c242c'), { edge: false, alpha: 170 });
  c.ellipse(x, y + 2 * s, 4.4 * s, 10 * s, ramp('#181418', '#221c22', '#2c242c'), { edge: false, alpha: 130 });
  for (let i = -3; i <= 3; i++) c.line(x - 7.4 * s, y + i * 5 * s + noise(i, seed) * 3, x + 7.4 * s, y + i * 5 * s - 3 + noise(i, seed + 1) * 6, '#bcb6ae', 90);
}

function pastures() {
const c = new Fine(W, H, S);
fade(c, 0, FLOOR - 24, ['#04020a', '#0c0616', '#1a0c2a', '#2c1640', '#3e2450']);
fade(c, FLOOR - 24, H, ['#3e2450', '#14101c', '#08060c']);
// The grotto goes on: a pale light from somewhere deeper in.
for (let i = 1; i <= 16; i++) c.glow(244, 128, 10 * i, GLOW, 0.022);

// Far off, a forest of small ones in the haze.
for (let i = 0; i < 34; i++) {
  const x = (i + noise(i, 1)) * (W / 34), high = 16 + noise(i, 2) * 48;
  mushroom(c, x, FLOOR - 16, high, 10 + noise(i, 3) * 26, (noise(i, 4) - 0.5) * 12, ramp('#241636', '#2e1c42', '#38244e'), ramp('#2a1440', '#361a4e', '#44225e'), 0, i + 10);
  if (i % 3 === 0) c.glow(x, FLOOR - 16 - high, 8, GLOW, 0.35);
}
for (let i = 0; i < 10; i++) c.ellipse(noise(i, 20) * W, FLOOR - 24 + noise(i, 21) * 16, 40 + noise(i, 22) * 44, 3 + noise(i, 23) * 4, ramp('#3e2450', '#4e2e60', '#5a3a6a'), { edge: false, alpha: 80, tex: 0.9 });

// The roof of the cave, with its teeth.
for (let x = -10; x < W + 10; x += 22) c.ellipse(x + noise(x, 30) * 12, noise(x, 31) * 12 - 6, 24, 12 + noise(x, 32) * 14, ROCK, { tex: 1.2, grain: 4, seed: x, edge: false });
for (let i = 0; i < 26; i++) {
  const x = noise(i, 33) * W, len = 14 + noise(i, 34) ** 2 * 46;
  const y = 6 + noise(i, 35) * 10, r = 3 + len * 0.1;
  c.tube([[x, y], [x + (noise(i, 36) - 0.5) * 4, y + len * 0.3], [x + (noise(i, 37) - 0.5) * 4, y + len * 0.6], [x, y + len]], r, 0.5, ROCK, { tex: 1.1, grain: 2, seed: i });
}

cocoon(c, 178, 80, 1.2, 40);
cocoon(c, 156, 46, 0.7, 41);
cocoon(c, 300, 92, 1.35, 42);
cocoon(c, 280, 50, 0.75, 43);

// The great ones at the sides; the middle stays free for what is fought.
mushroom(c, 88, FLOOR + 2, 138, 112, 12, STEM, CAP, 1, 50);
mushroom(c, 394, FLOOR + 4, 160, 128, -14, STEM, CAP, 1, 51);
mushroom(c, 140, FLOOR - 4, 62, 50, -6, STEM, CAP, 0.8, 52);
mushroom(c, 338, FLOOR - 2, 48, 42, 8, STEM, CAP, 0.8, 53);
mushroom(c, 44, FLOOR + 6, 72, 54, -10, STEM, CAP, 0.9, 54);

// Ground: rock overgrown with a pale weave.
for (let x = -20; x < W + 20; x += 24) c.ellipse(x + noise(x, 60) * 14, FLOOR, 28, 6 + noise(x, 61) * 5, ROCK, { tex: 1, grain: 3, seed: x, edge: false });
fade(c, FLOOR + 1, H, ['#241a30', '#171020', '#0d0914', '#06040a']);
for (let i = 0; i < 46; i++) {
  let x = noise(i, 62) * W, y = FLOOR + 2 + noise(i, 63) ** 1.4 * (H - FLOOR - 4);
  for (let j = 0; j < 7; j++) {
    const nx = x + (noise(i, j, 64) - 0.5) * 18, ny = y + (noise(i, j, 65) - 0.5) * 5;
    c.line(x, y, nx, ny, j < 3 ? '#6a5a6e' : '#4a3a52', 190);
    x = nx; y = ny;
  }
}
// Pools of what the cave sweats.
for (const [x, y, rx] of [[174, 244, 26], [330, 258, 34], [66, 262, 20]]) {
  c.glow(x, y, rx * 1.5, GLOW, 0.22);
  c.ellipse(x, y, rx + 3, rx * 0.22 + 2, ROCK, { tex: 0.8 });
  c.ellipse(x, y, rx, rx * 0.2, SICK, { flat: 0.55, edge: false });
  c.ellipse(x + rx * 0.12, y + rx * 0.03, rx * 0.66, rx * 0.12, ramp('#101c04', '#1c3006', '#2a4408'), { edge: false });
  c.line(x - rx * 0.6, y - rx * 0.1, x - rx * 0.15, y - rx * 0.16, '#f0ffa8');
  for (let i = 0; i < 4; i++) c.ellipse(x + (noise(i, x) - 0.5) * rx * 1.4, y + (noise(i, x + 1) - 0.5) * rx * 0.2, 1.6, 1, SICK, { bias: 0.6 });
}
// What the sick left behind: a crutch, a jug and a blanket.
c.tube([[196, 232], [206, 229], [216, 227], [228, 223]], 1.6, 1.6, CLOTH, { tex: 0.8 });
c.tube([[224, 219], [227, 222], [229, 225], [233, 228]], 1.8, 1.8, CLOTH);
c.ellipse(292, 232, 6, 7, ramp('#1a0e08', '#3a2012', '#5c3620', '#80502c', '#a46e40'), { tex: 0.6 });
c.ellipse(292, 225, 3, 1.6, NEAR);
c.poly([[108, 232], [128, 224], [150, 228], [158, 236], [132, 240], [112, 239]], CLOTH, { round: 6, tex: 1.2, grain: 3 });
for (const x of [120, 134, 146]) c.line(x, 227, x + 5, 238, '#2e241a');

// Little ones along the floor.
for (let i = 0; i < 30; i++) {
  const x = noise(i, 70) * W;
  if (Math.abs(x - 240) < 60 || Math.abs(x - 174) < 34 || Math.abs(x - 330) < 42) continue;
  mushroom(c, x, FLOOR + 4 + noise(i, 71) * 36, 4 + noise(i, 72) * 11, 6 + noise(i, 73) * 10, (noise(i, 74) - 0.5) * 4, STEM, i % 3 ? CAP : SICK, 0.5, i + 80);
}

// The nearest rock frames it all.
for (const [x, d] of [[0, 1], [W, -1]]) {
  c.poly([[x, 0], [x + d * 46, 0], [x + d * 26, 46], [x + d * 16, 120], [x + d * 24, 190], [x + d * 52, H], [x, H]], NEAR, { round: 12, tex: 1.2, grain: 4 });
  for (const [y, reach] of [[34, 22], [108, 14], [172, 18]]) spike(c, x + d * 14, y, d > 0 ? 34 : 146, reach + 16, 7, NEAR);
}

// Spores in the air.
for (let i = 0; i < 170; i++) {
  const x = noise(i, 90) * W, y = 20 + noise(i, 91) * (H - 50);
  const big = noise(i, 92) > 0.86;
  c.glow(x, y, big ? 5 : 2.4, i % 7 === 0 ? HAZE : GLOW, big ? 0.6 : 0.4);
  c.dot(x, y, i % 7 === 0 ? '#e0a8f0' : '#f0ffa8');
}
return c;
}

/** Rough rock: lumps strewn along a line. */
function lumps(c, points, r, colors, seed) {
  points.forEach(([x, y], i) => c.ellipse(x + noise(i, seed) * 8 - 4, y + noise(i, seed + 1) * 8 - 4, r * (0.7 + noise(i, seed + 2) * 0.6), r * (0.6 + noise(i, seed + 3) * 0.5), colors, { tex: 1.2, grain: 4, seed: seed + i }));
}
function spores(c, count, seed, x0 = 0, x1 = W) {
  for (let i = 0; i < count; i++) {
    const x = x0 + noise(i, seed) * (x1 - x0), y = 20 + noise(i, seed + 1) * (H - 50);
    const big = noise(i, seed + 2) > 0.88;
    c.glow(x, y, big ? 5 : 2.4, GLOW, big ? 0.55 : 0.35);
    c.dot(x, y, '#f0ffa8');
  }
}
const bone = (c, x0, y0, x1, y1, r = 1.3) => {
  c.tube([[x0, y0], [(x0 * 2 + x1) / 3, (y0 * 2 + y1) / 3], [(x0 + x1 * 2) / 3, (y0 + y1 * 2) / 3], [x1, y1]], r, r, BONE);
  for (const [x, y] of [[x0, y0], [x1, y1]]) c.ellipse(x, y, r * 1.5, r * 1.3, BONE);
};
const skull = (c, x, y, k = 1) => {
  c.ellipse(x, y, 5 * k, 4.4 * k, BONE, { tex: 0.4 });
  c.ellipse(x, y + 4 * k, 3 * k, 2.2 * k, BONE);
  for (const d of [-1, 1]) c.ellipse(x + d * 2 * k, y + 0.5 * k, 1.3 * k, 1.3 * k, NEAR, { edge: false, flat: 0.1 });
};

/** A crooked line of short strokes: a root, a crack or a vein. */
function thread(c, x, y, angle, len, seed, color, alpha = 255, branch = 2) {
  for (let i = 0; i < len; i += 6) {
    const a = angle + (noise(i, seed) - 0.5) * 1.5, nx = x + Math.cos(a) * 6, ny = y + Math.sin(a) * 6;
    c.line(x, y, nx, ny, color, alpha);
    if (branch && noise(i, seed + 1) > 0.78) thread(c, nx, ny, a + (noise(i, seed + 2) > 0.5 ? 0.9 : -0.9), len * 0.3, seed + i + 3, color, alpha * 0.8, branch - 1);
    x = nx; y = ny;
  }
}
function web(c, x, y, r, dx, dy) {
  const spokes = Array.from({ length: 6 }, (_, i) => (i / 5) * (Math.PI / 2));
  for (const a of spokes) c.line(x, y, x + dx * Math.cos(a) * r, y + dy * Math.sin(a) * r, '#8a8494', 110);
  for (const at of [0.3, 0.55, 0.8]) spokes.slice(1).forEach((a, i) => c.line(x + dx * Math.cos(spokes[i]) * r * at, y + dy * Math.sin(spokes[i]) * r * at, x + dx * Math.cos(a) * r * at, y + dy * Math.sin(a) * r * at, '#8a8494', 80));
}

/** The way down: a narrow passage of wet rock, and the camp the sick left at its mouth. */
function throat() {
  const c = new Fine(W, H, S);
  fade(c, 0, H, ['#05040a', '#0e0c16', '#181422', '#241e30', '#0c0a12']);
  // The passage leads on, wall behind wall: the farthest first, each nearer one with a wider opening.
  for (let i = 1; i <= 12; i++) c.glow(240, 160, 7 * i, GLOW, 0.034);
  for (const [ring, rx, ry, cy, shade] of [
    [3, 58, 66, 164, ramp('#08060d', '#0d0a14', '#130f1c', '#1a1526')],
    [2, 96, 102, 158, ramp('#0c0a13', '#15111f', '#1f192c', '#2b233a')],
    [1, 142, 138, 152, ramp('#110d19', '#1d1729', '#2a2239', '#3b3049')],
    [0, 196, 176, 150, ramp('#0a0810', '#130f1b', '#1e1828', '#2b2238')],
  ]) {
    for (const d of [-1, 1]) {
      const edge = Array.from({ length: 19 }, (_, i) => {
        const a = -Math.PI / 2 + (i / 18) * Math.PI, jag = 0.86 + noise(i, ring, d + 3) * 0.3;
        return [240 + d * Math.cos(a) * rx * jag, Math.min(FLOOR + 6, cy + Math.sin(a) * ry * jag)];
      });
      const far = 240 + d * 270;
      c.poly([[240, -10], ...edge, [240 + d * rx * 0.8, FLOOR + 8], [far, FLOOR + 8], [far, -10]], shade, { round: 9, tex: 1.3, grain: 5, seed: ring * 7 + d });
      // Ledges and cracks, so that the rock reads as stone.
      for (let i = 2; i < 17; i += 2) {
        const [x, y] = edge[i];
        c.line(x + d * 3, y, x + d * (14 + noise(i, ring, 5) * 22), y + noise(i, ring, 6) * 14 - 7, '#05040a', 170);
        c.line(x + d * 2, y - 1, x + d * (8 + noise(i, ring, 7) * 12), y - 2, '#4a3e5c', 120);
      }
    }
  }
  // Teeth of stone above.
  for (let i = 0; i < 22; i++) {
    const x = noise(i, 120) * W, len = 10 + noise(i, 121) ** 2 * 40, y = 4 + noise(i, 122) * 14;
    c.tube([[x, y], [x + 1, y + len * 0.3], [x - 1, y + len * 0.6], [x, y + len]], 3 + len * 0.1, 0.5, ROCK, { tex: 1.1, grain: 2, seed: i });
    if (i % 4 === 0) { c.dot(x, y + len + 4, '#9ab8d8'); c.line(x, y + len + 1, x, y + len + 3, '#4a5a78'); }
  }
  // The floor, wet and trodden.
  for (let x = -20; x < W + 20; x += 24) c.ellipse(x + noise(x, 130) * 14, FLOOR, 28, 6 + noise(x, 131) * 5, ROCK, { tex: 1, grain: 3, seed: x, edge: false });
  fade(c, FLOOR + 1, H, ['#201a2a', '#16121e', '#0d0b12', '#060509']);
  c.poly([[216, FLOOR], [264, FLOOR], [316, H], [164, H]], ramp('#1a141c', '#2a2028', '#3a2e34'), { round: 10, tex: 1.3, grain: 3, edge: false, alpha: 170 });
  for (const [x, y, rx] of [[150, 252, 20], [340, 240, 16]]) {
    c.ellipse(x, y, rx, rx * 0.18, ramp('#0c1220', '#182438', '#263a56'), { edge: false });
    c.line(x - rx * 0.6, y - 1, x - rx * 0.1, y - 2, '#8aa8d0');
  }
  // The camp: a torn tent, bedrolls, jugs, crutches and a cold fire.
  c.poly([[40, FLOOR + 6], [86, 156], [104, 160], [136, FLOOR + 8]], CLOTH, { round: 6, tex: 1.3, grain: 3 });
  c.poly([[80, FLOOR + 6], [90, 172], [104, FLOOR + 7]], NEAR, { round: 3 });
  for (const [x, y] of [[62, 196], [116, 190]]) c.poly([[x - 8, y - 6], [x + 6, y - 9], [x + 9, y + 5], [x - 5, y + 8]], ramp('#201812', '#3a2c1e', '#54422c'), { round: 2, tex: 1 });
  c.line(95, 158, 98, 140, '#4a3424'); c.line(96, 158, 99, 140, '#2e2016');
  for (const [x, y, w] of [[352, 228, 40], [392, 246, 46], [142, 232, 34]]) {
    c.poly([[x, y], [x + w * 0.5, y - 6], [x + w, y - 2], [x + w + 4, y + 6], [x + w * 0.4, y + 9], [x - 3, y + 6]], CLOTH, { round: 6, tex: 1.2, grain: 3 });
    c.ellipse(x + 3, y + 1, 7, 5, ramp('#2a2420', '#4a4038', '#6a5c50'), { tex: 0.6 });
  }
  for (const [x, y] of [[322, 222], [332, 226], [126, 250]]) {
    c.ellipse(x, y, 5, 6, ramp('#1a0e08', '#3a2012', '#5c3620', '#80502c', '#a46e40'), { tex: 0.6 });
    c.ellipse(x, y - 6, 2.4, 1.4, NEAR);
  }
  for (const [x0, y0, x1, y1] of [[408, 218, 422, 160], [424, 219, 432, 164]]) {
    c.tube([[x0, y0], [x0, y0], [x1, y1], [x1, y1]], 1.6, 1.6, CLOTH, { tex: 0.8 });
    c.tube([[x1 - 6, y1 + 1], [x1 - 6, y1 + 1], [x1 + 6, y1 - 2], [x1 + 6, y1 - 2]], 2, 2, CLOTH);
  }
  for (let i = 0; i < 9; i++) c.ellipse(188 + Math.cos(i * 0.7) * 14, 240 + Math.sin(i * 0.7) * 4, 3.4, 2.4, ROCK);
  bone(c, 180, 242, 196, 236, 1.1); bone(c, 182, 236, 198, 243, 1.1);
  c.ellipse(189, 240, 8, 2, ramp('#121012', '#242022', '#3a3436'), { tex: 1 });
  // A scrap of warning hung on a post, and the first of the growth.
  c.line(372, FLOOR, 370, 150, '#4a3424'); c.line(373, FLOOR, 371, 150, '#2e2016');
  c.poly([[352, 152], [392, 148], [390, 170], [356, 174]], CLOTH, { round: 3, tex: 1 });
  c.line(362, 154, 380, 168, '#a02818'); c.line(380, 154, 362, 168, '#a02818');
  c.line(363, 154, 381, 168, '#a02818'); c.line(381, 154, 363, 168, '#a02818');
  for (const [x, base, high, wide] of [[28, 222, 26, 24], [50, 236, 12, 14], [452, 226, 34, 30], [432, 244, 14, 16], [160, 214, 10, 12], [318, 214, 14, 14], [466, 250, 16, 18]]) mushroom(c, x, base, high, wide, (noise(x, 1) - 0.5) * 6, STEM, CAP, 0.6, x);
  for (const [x, y, s, seed] of [[120, 96, 0.6, 140]]) cocoon(c, x, y, s, seed);
  // Detail: cracks, roots and moss on the rock, and shelves of fungus.
  for (let i = 0; i < 40; i++) {
    const x = noise(i, 300) * W, y = 20 + noise(i, 301) * 160;
    if (Math.hypot(x - 240, y - 150) < 92) continue;
    thread(c, x, y, Math.PI / 2 + (noise(i, 302) - 0.5) * 2, 14 + noise(i, 303) * 30, 304 + i, '#06040c', 190);
  }
  for (let i = 0; i < 18; i++) {
    const x = noise(i, 310) * W;
    thread(c, x, 0, Math.PI / 2, 20 + noise(i, 311) ** 2 * 70, 312 + i, i % 3 ? '#3a2a22' : '#56402e', 230, 1);
  }
  for (let i = 0; i < 26; i++) {
    const x = noise(i, 320) * W, y = 60 + noise(i, 321) * 140;
    if (Math.hypot(x - 240, y - 150) < 100) continue;
    for (let j = 0; j < 9; j++) c.dot(x + (noise(i, j, 322) - 0.5) * 16, y + (noise(i, j, 323) - 0.5) * 6, j % 3 ? '#2c4a1c' : '#4a6a24');
  }
  for (const [x, y, n] of [[78, 92, 4], [410, 118, 5], [352, 62, 3], [120, 150, 3]]) for (let i = 0; i < n; i++) {
    const px = x + (i % 2) * 6, py = y + i * 7, r = 9 - i;
    c.ellipse(px, py + 2, r * 0.85, r * 0.3, NEAR, { edge: false, alpha: 170 });
    c.ellipse(px, py + 1, r * 0.85, r * 0.22, SICK, { edge: false, alpha: 200 });
    c.ellipse(px, py, r, r * 0.34, CAP, { tex: 0.7 });
    c.glow(px, py + 3, r, GLOW, 0.2);
  }
  web(c, 46, 26, 46, 1, 1); web(c, 436, 30, 38, -1, 1); web(c, 392, 148, 14, -1, 1);
  // Those who came before counted their days on the wall.
  for (let g = 0; g < 4; g++) {
    const x = 150 + g * 11 - (g > 1 ? 4 : 0), y = 132 + (g % 2) * 3;
    for (let i = 0; i < 4; i++) c.line(x + i * 2, y, x + i * 2 - 1, y + 8, '#9a90a8', 190);
    if (g < 3) c.line(x - 2, y + 6, x + 8, y + 2, '#9a90a8', 190);
  }
  // The tent: seams, a patch, ropes and pegs.
  for (const x of [56, 70, 108, 122]) c.line(88, 158, x, FLOOR + 6, '#2e2218', 170);
  for (let y = 172; y < 214; y += 9) c.line(92 - (y - 158) * 0.8, y, 98 - (y - 158) * 0.5, y + 2, '#2e2218', 120);
  c.line(40, FLOOR + 6, 86, 156, '#a08858'); c.line(104, 160, 136, FLOOR + 8, '#8a7248');
  c.line(88, 158, 18, FLOOR + 12, '#6a5a4a'); c.line(100, 160, 168, FLOOR + 4, '#6a5a4a');
  for (const [x, y] of [[18, FLOOR + 12], [168, FLOOR + 4]]) c.line(x, y - 4, x + 1, y + 3, '#86704c');
  // A lantern still burning low.
  c.glow(146, 208, 22, '#ffb040', 0.28);
  c.poly([[141, 203], [151, 203], [150, 217], [142, 217]], ramp('#1a1002', '#4a3408', '#785a14', '#a88424'), { round: 2 });
  c.ellipse(146, 210, 2.4, 4, ramp('#c43c0a', '#ff7a14', '#ffc040', '#fff4c0'), { edge: false, flat: 0.6 });
  c.line(141, 203, 146, 197, '#4a3424'); c.line(146, 197, 151, 203, '#4a3424');
  // A handcart that brought them, tipped on one wheel.
  c.poly([[404, 206], [456, 198], [458, 214], [408, 222]], ramp('#140c08', '#2e1c12', '#4a2e1c', '#684428'), { round: 2, tex: 1 });
  for (const x of [414, 428, 442]) c.line(x, 205, x + 1, 219, '#140c08');
  c.line(404, 212, 380, 224, '#4a2e1c'); c.line(404, 213, 380, 225, '#2e1c12');
  for (let a = 0; a < 32; a++) c.line(446 + Math.cos(a / 32 * 6.283) * 12, 224 + Math.sin(a / 32 * 6.283) * 12, 446 + Math.cos((a + 1) / 32 * 6.283) * 12, 224 + Math.sin((a + 1) / 32 * 6.283) * 12, '#86704c');
  for (let a = 0; a < 6; a++) c.line(446, 224, 446 + Math.cos(a / 6 * 6.283) * 11, 224 + Math.sin(a / 6 * 6.283) * 11, '#5c4630');
  c.ellipse(446, 224, 2.4, 2.4, CLOTH);
  // Folds in the bedding, bandages, a bowl, a spoon and pebbles on the floor.
  for (const [x, y, w] of [[352, 228, 40], [392, 246, 46], [142, 232, 34]]) for (let i = 1; i < 4; i++) c.line(x + w * i * 0.24, y - 4, x + w * i * 0.24 + 4, y + 7, '#2e241a', 190);
  for (const [x, y] of [[112, 252], [300, 252], [378, 262]]) thread(c, x, y, 0.1, 26, x, '#b8b0a4', 220, 0);
  c.ellipse(130, 238, 6, 2.6, ramp('#1a0e08', '#3a2012', '#5c3620', '#80502c')); c.ellipse(130, 237, 4, 1.4, NEAR, { edge: false });
  for (let i = 0; i < 60; i++) {
    const x = noise(i, 330) * W, y = FLOOR + 3 + noise(i, 331) * (H - FLOOR - 5);
    c.ellipse(x, y, 0.6 + noise(i, 332) * 1.6, 0.4 + noise(i, 332) * 0.8, ROCK, { edge: false, bias: 0.15 });
  }
  skull(c, 262, 214, 0.7); bone(c, 66, 250, 82, 256, 1); bone(c, 288, 262, 306, 258, 1);
  // A rat that has stayed.
  c.ellipse(208, 258, 7, 3.6, NEAR, { bias: 0.4 }); c.ellipse(214, 256, 3, 2.4, NEAR, { bias: 0.4 });
  c.dot(215, 255, '#ff5040'); thread(c, 201, 259, 2.9, 16, 340, '#5a3a44', 255, 0);
  for (let i = 0; i < 9; i++) mushroom(c, 14 + noise(i, 350) * 60 + (i % 2) * 400, FLOOR + 8 + noise(i, 351) * 36, 5 + noise(i, 352) * 9, 7 + noise(i, 353) * 9, (noise(i, 354) - 0.5) * 5, STEM, i % 3 ? CAP : SICK, 0.5, 355 + i);

  // Walls that close in from both sides.
  for (const [x, d] of [[0, 1], [W, -1]]) {
    c.poly([[x, 0], [x + d * 74, 0], [x + d * 40, 50], [x + d * 24, 120], [x + d * 30, 190], [x + d * 62, H], [x, H]], NEAR, { round: 14, tex: 1.3, grain: 4 });
    lumps(c, [[x + d * 40, 30], [x + d * 16, 90], [x + d * 14, 150], [x + d * 26, 204]], 20, NEAR, 150 + x);
  }
  spores(c, 60, 160);
  return c;
}

const FLESH = ramp('#14040a', '#2e0a14', '#52141e', '#7e2a2e', '#ac4a44');
const DEEP = ramp('#0c0308', '#1a060e', '#2a0a16', '#3c101e');
const VEIN = ramp('#1a0620', '#380e40', '#5c1c5e', '#86307a');
const PUS = ramp('#2a2604', '#5a5408', '#94900e', '#ccd024', '#f4f880');

/** An eye in the wall that watches: a bulge, a lid and a slit. */
function eye(c, x, y, r) {
  c.ellipse(x, y, r * 1.7, r * 1.35, FLESH, { tex: 0.7 });
  c.ellipse(x, y, r, r * 0.72, PUS, { edge: false, flat: 0.55 });
  c.ellipse(x, y, r * 0.18, r * 0.66, NEAR, { edge: false, flat: 0.1 });
  c.glow(x, y, r * 2.4, '#d8e838', 0.22);
  c.dot(x - r * 0.4, y - r * 0.3, '#ffffff');
}

/** The innermost: the cave is flesh, ribbed and breathing, and behind a fence of bone the Shepherd keeps the flock. */
function womb() {
  const c = new Fine(W, H, S);
  fade(c, 0, FLOOR - 24, ['#0a0206', '#1e060e', '#3a0c18', '#541620', '#62222a']);
  fade(c, FLOOR - 24, H, ['#62222a', '#22080e', '#0c0306']);
  // The heart of it beats far in: a sac with something in it, held by veins that run into the walls.
  for (let i = 1; i <= 14; i++) c.glow(240, 104, 10 * i, '#c06030', 0.017);
  for (const [a, m, b] of [[[232, 70], [196, 40], [176, -8]], [[250, 70], [288, 46], [300, -8]], [[206, 104], [170, 92], [112, 108]], [[274, 110], [312, 122], [372, 98]], [[226, 142], [206, 176], [160, FLOOR + 4]], [[256, 140], [272, 184], [322, FLOOR + 4]]]) {
    c.tube([a, m, [(m[0] + b[0]) / 2, m[1]], b], 2.2, 5.5, VEIN, { tex: 0.8 });
  }
  c.ellipse(240, 104, 36, 48, ramp('#2a0a14', '#481420', '#6c2628', '#94482e', '#bc7a3a'), { tex: 0.9, grain: 7 });
  c.ellipse(245, 112, 15, 23, DEEP, { edge: false, alpha: 150 });
  c.ellipse(235, 88, 9, 10, DEEP, { edge: false, alpha: 140 });
  // Folds of the walls.
  for (let i = 0; i < 70; i++) {
    const x = noise(i, 200) * W, y = noise(i, 201) * (FLOOR - 30);
    if (Math.abs(x - 240) < 72 && y > 40) continue;
    c.ellipse(x, y, 14 + noise(i, 202) * 24, 8 + noise(i, 203) * 14, i % 3 ? DEEP : FLESH, { tex: 1, grain: 5, seed: i, edge: false, alpha: 150 });
  }
  for (let i = 0; i < 14; i++) {
    const x = noise(i, 204) * W, y = noise(i, 205) * 120;
    if (Math.abs(x - 240) < 80) continue;
    c.tube([[x, y], [x + 20, y + 16], [x - 14, y + 40], [x + noise(i, 206) * 30 - 15, y + 70]], 3, 0.6, VEIN, { tex: 0.8 });
  }
  eye(c, 62, 104, 9); eye(c, 414, 78, 12); eye(c, 128, 46, 5); eye(c, 366, 156, 6);
  // Ribs that arch over the way.
  for (const [reach, high, r] of [[210, 190, 7], [164, 150, 5.5], [122, 112, 4]]) for (const d of [-1, 1]) {
    c.tube([[240 + d * reach, FLOOR], [240 + d * (reach + 16), FLOOR - high * 0.6], [240 + d * reach * 0.7, FLOOR - high * 1.02], [240 + d * reach * 0.22, FLOOR - high * 0.94]], r, 1, BONE, { tex: 0.7, bias: (r - 7) * 0.1 });
  }
  // Teeth and dripping strands from above.
  for (let i = 0; i < 30; i++) {
    const x = noise(i, 210) * W, len = 8 + noise(i, 211) ** 2 * 34;
    c.tube([[x, -4], [x, len * 0.4], [x + 2, len * 0.7], [x, len]], 4 + len * 0.08, 0.7, FLESH, { tex: 0.8 });
    if (i % 3 === 0) { c.line(x, len, x, len + 8 + noise(i, 212) * 24, '#ccd024', 150); c.dot(x, len + 10 + noise(i, 212) * 24, '#f4f880'); }
  }
  cocoon(c, 108, 118, 0.9, 220); cocoon(c, 388, 128, 0.85, 221);
  // One has burst: hanging in shreds, empty.
  c.line(342, 0, 341, 52, '#4a4448');
  c.poly([[332, 52], [350, 50], [354, 72], [346, 66], [344, 86], [339, 68], [332, 82], [328, 66]], SILK, { round: 3, tex: 1.2, grain: 2 });
  // The fold: a fence of bone across the back of the way.
  for (let x = 18; x < W; x += 17) {
    if (Math.abs(x - 240) < 70) continue;
    const top = 180 + noise(x, 230) * 10;
    bone(c, x, FLOOR + 2, x + noise(x, 231) * 6 - 3, top, 2);
    if (noise(x, 232) > 0.7) skull(c, x, top - 5, 1);
  }
  for (const [x0, x1] of [[10, 168], [312, 470]]) { bone(c, x0, 196, x1, 193, 1.6); bone(c, x0, 207, x1, 209, 1.6); }
  // A shepherd's crook stands by the gap, with its bell.
  c.tube([[322, FLOOR + 6], [326, 170], [328, 130], [322, 112]], 2.4, 2, CLOTH, { tex: 0.8 });
  c.tube([[322, 112], [314, 96], [298, 102], [304, 118]], 2, 1.6, CLOTH, { tex: 0.8 });
  c.line(304, 118, 304, 126, '#3a342a');
  c.poly([[300, 126], [308, 126], [311, 138], [297, 138]], ramp('#1a1002', '#4a3408', '#785a14', '#a88424', '#dcb848'), { round: 3 });
  // The floor is soft and veined, with basins that seethe.
  for (let x = -20; x < W + 20; x += 24) c.ellipse(x + noise(x, 240) * 14, FLOOR + 2, 28, 6 + noise(x, 241) * 5, FLESH, { tex: 1, grain: 3, seed: x, edge: false });
  fade(c, FLOOR + 4, H, ['#451018', '#2a0a12', '#18050a', '#0a0205']);
  for (let i = 0; i < 24; i++) {
    let x = noise(i, 250) * W, y = FLOOR + 6 + noise(i, 251) * (H - FLOOR - 10);
    for (let j = 0; j < 6; j++) {
      const nx = x + (noise(i, j, 252) - 0.5) * 22, ny = y + (noise(i, j, 253) - 0.5) * 6;
      c.line(x, y, nx, ny, '#5c1c5e', 200);
      x = nx; y = ny;
    }
  }
  for (const [x, y, rx] of [[104, 244, 46], [386, 250, 52], [212, 266, 26]]) {
    c.glow(x, y - 2, rx * 1.3, '#d8e838', 0.24);
    c.ellipse(x, y, rx + 5, rx * 0.22 + 4, FLESH, { tex: 0.9 });
    c.ellipse(x, y, rx, rx * 0.2, PUS, { flat: 0.5, edge: false });
    c.ellipse(x + rx * 0.1, y + 1, rx * 0.64, rx * 0.11, ramp('#2a2604', '#423e06', '#5a5408'), { edge: false });
    for (let i = 0; i < 7; i++) c.ellipse(x + (noise(i, x) - 0.5) * rx * 1.6, y - 1 + (noise(i, x + 1) - 0.5) * rx * 0.24, 1 + noise(i, 3) * 2.4, 0.8 + noise(i, 3) * 1.8, PUS, { bias: 0.5 });
  }
  skull(c, 160, 238, 1.1); skull(c, 306, 254, 0.9); skull(c, 62, 224, 0.8);
  bone(c, 140, 250, 166, 246); bone(c, 320, 232, 338, 240); bone(c, 440, 228, 456, 222);
  // Detail: veins that creep over everything, blisters, clutches of eggs and teeth.
  for (let i = 0; i < 46; i++) {
    const x = noise(i, 400) * W, y = noise(i, 401) * 190;
    if (Math.hypot(x - 240, y - 110) < 70) continue;
    thread(c, x, y, noise(i, 402) * 6.283, 18 + noise(i, 403) * 34, 404 + i, i % 3 ? '#200610' : '#a0405a', 180);
  }
  for (const [x, y, seed] of [[50, 62, 410], [96, 148, 411], [440, 128, 412], [398, 44, 413], [150, 66, 414]]) for (let i = 0; i < 11; i++) {
    const px = x + (noise(i, seed) - 0.5) * 30, py = y + (noise(i, seed + 7) - 0.5) * 22, r = 1 + noise(i, seed + 9) ** 2 * 3;
    c.ellipse(px, py, r + 1, r * 0.8 + 1, DEEP, { edge: false, alpha: 190 });
    c.ellipse(px, py, r, r * 0.8, i % 4 ? FLESH : PUS, { edge: false, bias: i % 4 ? 0.2 : -0.15 });
  }
  for (const [x, y, n, seed] of [[58, 184, 9, 420], [424, 188, 11, 430], [150, 172, 5, 440]]) for (let i = 0; i < n; i++) {
    const px = x + (noise(i, seed) - 0.5) * 34, py = y + (noise(i, seed + 1) - 0.3) * 18, r = 4 + noise(i, seed + 2) * 4;
    c.glow(px, py, r * 2, '#d8e838', 0.14);
    c.ellipse(px, py, r * 0.8, r, ramp('#2a2604', '#4a4a10', '#76761c', '#a8a838', '#d8d888'), { tex: 0.6 });
    c.ellipse(px + 0.5, py + 1, r * 0.3, r * 0.5, DEEP, { edge: false, alpha: 190 });
  }
  // Gums with teeth along the edge of the floor.
  for (let x = 6; x < W; x += 9) {
    if (Math.abs(x - 240) < 40) continue;
    const len = 3 + noise(x, 450) * 5;
    spike(c, x, FLOOR + 6, 262 + noise(x, 451) * 16, len, 2 + len * 0.16, BONE, { bias: 0.1 });
  }
  // Hands pressed against the sac from inside, and a face.
  for (const [x, y] of [[222, 120], [258, 100]]) {
    c.ellipse(x, y, 3.4, 4, DEEP, { edge: false, alpha: 170 });
    for (let i = -2; i <= 2; i++) c.line(x + i * 1.6, y - 3, x + i * 2.6, y - 9 + Math.abs(i), '#2a0a16', 190);
  }
  for (const d of [-1, 1]) c.dot(235 + d * 3, 87, '#f4f880');
  // What the Shepherd kept: crooks of the lost, little bells on the fence and a ledger.
  for (const x of [52, 118, 366, 438]) {
    c.line(x, 197, x, 201, '#3a342a');
    c.poly([[x - 3, 201], [x + 3, 201], [x + 4.5, 208], [x - 4.5, 208]], ramp('#1a1002', '#4a3408', '#785a14', '#a88424', '#dcb848'), { round: 2 });
  }
  for (const [x, y, k] of [[34, 226, 1], [46, 229, 0.8], [40, 221, 0.9], [452, 240, 0.9], [440, 244, 0.7], [250, 232, 0.6]]) skull(c, x, y, k);
  for (const [x, y] of [[180, 228], [286, 224], [252, 252], [142, 264], [356, 228]]) bone(c, x, y, x + 12, y + noise(x, 1) * 6 - 3, 1);
  c.poly([[270, 236], [290, 232], [296, 244], [276, 249]], ramp('#201812', '#3a2c1e', '#54422c', '#86704c'), { round: 2, tex: 0.8 });
  for (let i = 0; i < 4; i++) c.line(276 + i, 237 + i * 3, 289 + i, 234 + i * 3, '#14100c');

  // Lips of flesh frame it.
  for (const [x, d] of [[0, 1], [W, -1]]) {
    c.poly([[x, 0], [x + d * 52, 0], [x + d * 24, 44], [x + d * 14, 120], [x + d * 22, 190], [x + d * 48, H], [x, H]], DEEP, { round: 14, tex: 1.3, grain: 4 });
    lumps(c, [[x + d * 26, 24], [x + d * 8, 80], [x + d * 6, 148], [x + d * 16, 212]], 17, FLESH, 260 + x);
  }
  spores(c, 130, 270);
  return c;
}

// Spores alone, to drift over the places; it repeats from one edge to the other.
const drift = new Fine(W, H, S);
for (let i = 0; i < 46; i++) {
  const x = 6 + noise(i, 500) * (W - 12), y = 6 + noise(i, 501) * (H - 12);
  drift.glow(x, y, noise(i, 502) > 0.85 ? 4.5 : 2.2, GLOW, 0.5);
  drift.dot(x, y, '#f0ffa8');
}
keep('spores', drift);

const zoom = 3;
for (const [name, paint] of [['throat', throat], ['pastures', pastures], ['womb', womb]]) {
  const c = paint();
  keep(name, c);
  if (!out) continue;
  const big = new Uint8Array(c.w * zoom * c.h * zoom * 4);
  for (let y = 0; y < c.h * zoom; y++) for (let x = 0; x < c.w * zoom; x++) {
    const s = (Math.floor(y / zoom) * c.w + Math.floor(x / zoom)) * 4, d = (y * c.w * zoom + x) * 4;
    big.set([c.px[s], c.px[s + 1], c.px[s + 2], 255], d);
  }
  writeFileSync(`${out}/${name}.png`, png(c.w * zoom, c.h * zoom, big));
}
