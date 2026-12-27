// The rooms of a dungeon besides its fights: a background for each, and what moves in front of them. Run with
// `node scripts/pixel/rooms.mjs`; the pictures land in src/assets/rooms. Give a folder as argument to also get them
// there enlarged, for looking at.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Canvas, noise, png, ramp } from './lib.mjs';

const [look] = process.argv.slice(2);
mkdirSync(new URL('../../src/assets/rooms/', import.meta.url), { recursive: true });

function save(name, c, zoom = 1) {
  writeFileSync(fileURLToPath(new URL(`../../src/assets/rooms/${name}.png`, import.meta.url)), png(c.w, c.h, c.px));
  if (!look) return;
  const big = new Uint8Array(c.w * zoom * c.h * zoom * 4);
  for (let y = 0; y < c.h * zoom; y++) for (let x = 0; x < c.w * zoom; x++) { const s = (Math.floor(y / zoom) * c.w + Math.floor(x / zoom)) * 4; big.set(c.px.subarray(s, s + 4), (y * c.w * zoom + x) * 4); }
  writeFileSync(`${look}/${name}.png`, png(c.w * zoom, c.h * zoom, big));
}

const rgb = (color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
const hex = (v) => `#${v.map((a) => Math.round(Math.max(0, Math.min(255, a))).toString(16).padStart(2, '0')).join('')}`;
const mix = (a, b, t) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t));
const flat = (c, x0, y0, x1, y1, color, alpha = 255) => { const v = rgb(color); for (let y = Math.round(y0); y < y1; y++) for (let x = Math.round(x0); x < x1; x++) c.set(x, y, v, alpha); };
const box = (c, x0, y0, x1, y1, colors, opts = {}) => c.poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], colors, { round: 3, ...opts });
/** Five colours, from the edge to the light, around one tone. */
const tones = (base) => ramp(mix(base, '#000000', 0.75), mix(base, '#000000', 0.4), base, mix(base, '#ffffff', 0.18), mix(base, '#ffffff', 0.42));

const WOOD = tones('#4a2d18'), IRON = tones('#2c2f42'), GOLD = tones('#a8801e'), BONE = tones('#b0a684'), RED = tones('#7a1c26'), CLOTH = tones('#3a2450');

// The rooms are 640 by 480; what matters stands on the floor line, in the middle.
const W = 640, H = 480, FLOOR = 330, MID = 320;

/** Masonry or rock down to the floor, darker towards the sides. */
function wall(c, base, { bh = 24, bw = 40, rough = 0, seed = 1 } = {}) {
  const colors = tones(base);
  flat(c, 0, 0, W, FLOOR, mix(base, '#000000', 0.7));
  for (let row = 0; row * bh < FLOOR; row++) {
    for (let x = -noise(row, seed) * bw, i = 0; x < W; i++) {
      const w = bw * (0.8 + noise(i, row, seed) * 0.7), y = row * bh;
      const dim = -0.1 - Math.abs((x + w / 2) / W - 0.5) * 0.45 - Math.max(0, 0.5 - y / FLOOR) * 0.25;
      if (rough) c.ellipse(x + w / 2, y + bh / 2, w * 0.62, bh * 0.75, colors, { tex: 0.7, grain: 5, seed: seed + row * 31 + i, bias: dim + (noise(row, i, 5) - 0.5) * 0.2, edge: false });
      else box(c, x + 1, y + 1, x + w - 1, Math.min(FLOOR, y + bh - 1), colors, { tex: 0.55, grain: 4, seed: seed + row * 31 + i, bias: dim + (noise(row, i, 5) - 0.5) * 0.2 });
      x += w;
    }
  }
}
/** Flags that widen towards the viewer. */
function ground(c, base, seed = 9) {
  const colors = tones(base);
  flat(c, 0, FLOOR, W, H, mix(base, '#000000', 0.65));
  for (let row = 0, y = FLOOR; y < H; row++) {
    const high = 12 + row * 5, wide = 46 + row * 20;
    for (let x = MID - Math.ceil(360 / wide) * wide + (row % 2 ? wide / 2 : 0), i = 0; x < W; x += wide, i++) box(c, x + 1, y + 1, x + wide - 1, Math.min(H + 4, y + high - 1), colors, { tex: 0.5, grain: 6, seed: seed + row * 17 + i, bias: (noise(i, row, 9) - 0.5) * 0.18 - 0.14 - Math.abs((x + wide / 2) / W - 0.5) * 0.3 });
    y += high;
  }
  flat(c, 0, FLOOR, W, FLOOR + 3, '#000000', 150);
}
const light = (c, x, y, r, color, strength = 0.05) => { for (let d = r; d > 0; d -= 6) c.glow(x, y, d, color, strength); };
const arch = (cx, top, half, foot) => [[cx - half, foot], [cx - half, top + half], ...Array.from({ length: 17 }, (_, i) => { const a = Math.PI + (i / 16) * Math.PI; return [cx + Math.cos(a) * half, top + half + Math.sin(a) * half]; }), [cx + half, foot]];
const FIRE = ramp('#7a1c04', '#d8480f', '#ff8a1f', '#ffc44a', '#fff2b8');
function torch(c, x, y) {
  c.tube([[x, y + 28], [x, y + 18], [x, y + 10], [x, y]], 2.5, 4, WOOD);
  box(c, x - 6, y - 2, x + 6, y + 4, IRON, { round: 2 });
  light(c, x, y - 10, 70, '#ff9a3a', 0.035);
  c.ellipse(x, y - 9, 5, 10, FIRE, { edge: false, flat: 0.8 });
  c.ellipse(x, y - 7, 2.5, 5, FIRE, { edge: false, flat: 1 });
}
function skull(c, x, y, s = 1) {
  c.ellipse(x, y, 9 * s, 8 * s, BONE); box(c, x - 5 * s, y + 5 * s, x + 5 * s, y + 11 * s, BONE, { round: 2 });
  for (const d of [-4, 4]) c.ellipse(x + d * s, y + 1, 2.6 * s, 3 * s, tones('#141008'), { edge: false, flat: 0.1 });
}
function candle(c, x, y, h = 14) {
  light(c, x, y - h - 6, 30, '#ffb04a', 0.05);
  box(c, x - 2.5, y - h, x + 2.5, y, BONE, { round: 2 });
  c.ellipse(x, y - h - 5, 2.6, 5, FIRE, { edge: false, flat: 0.9 });
}
function coins(c, x, y, wide, high) {
  for (let i = 0; i < wide * high * 0.06; i++) {
    const dx = (noise(i, x) - 0.5) * 2, dy = noise(x, i) ** 0.6;
    c.ellipse(x + dx * wide, y - (1 - Math.abs(dx)) * high * (1 - dy), 4, 2, GOLD, { bias: noise(i, i) * 0.25 - 0.1 });
  }
}

// ------------------------------------------------------------------------------------------------------ treasure

{
  const c = new Canvas(W, H);
  wall(c, '#3a3040', { seed: 3 });
  c.poly(arch(MID, 70, 120, FLOOR), tones('#584858'), { round: 8, tex: 0.3 });
  c.poly(arch(MID, 88, 102, FLOOR), tones('#1c1420'), { round: 3 });
  light(c, MID, 250, 130, '#c89030');
  for (const x of [150, 490]) { box(c, x - 16, 40, x + 16, FLOOR, tones('#4c3e50'), { round: 12, tex: 0.3 }); box(c, x - 22, 30, x + 22, 46, tones('#584858')); box(c, x - 22, FLOOR - 14, x + 22, FLOOR + 4, tones('#584858')); }
  torch(c, 100, 190); torch(c, 540, 190);
  ground(c, '#3c3038');
  c.ellipse(MID, FLOOR + 30, 130, 22, tones('#5c1c28'), { tex: 0.3, flat: 0.45 });
  coins(c, 170, FLOOR + 26, 60, 42); coins(c, 478, FLOOR + 34, 66, 48); coins(c, 90, FLOOR + 52, 36, 22); coins(c, 558, FLOOR + 18, 30, 26);
  skull(c, 228, FLOOR + 40, 0.9);
  save('bg-treasure', c, 2);
}

// The chest, shut and open: wood for the common one, gilded for an elite's.
function chest(name, body, band) {
  for (const [suffix, open] of [['', false], ['-open', true]]) {
    const c = new Canvas(120, 110);
    if (open) {
      // The lid thrown back, and the light from inside.
      c.poly([[16, 44], [20, 8], [34, 2], [86, 2], [100, 8], [104, 44]], body, { round: 9, tex: 0.3 });
      c.poly([[24, 42], [27, 14], [93, 14], [96, 42]], tones('#241008'), { round: 3 });
      for (const x of [32, 82]) box(c, x, 3, x + 7, 44, band, { round: 2 });
      c.ellipse(60, 52, 44, 12, ramp('#a86000', '#ffc030', '#ffe070', '#fff2b0', '#ffffff'), { flat: 0.9 });
      for (const [x, y] of [[40, 48], [56, 44], [74, 47], [84, 52], [32, 53]]) c.ellipse(x, y, 7, 3.5, GOLD, { bias: 0.25 });
    } else {
      c.poly([[12, 56], [14, 36], [30, 24], [90, 24], [106, 36], [108, 56]], body, { round: 11, tex: 0.3 });
      for (const x of [28, 84]) box(c, x, 24, x + 8, 56, band, { round: 2 });
    }
    box(c, 12, 56, 108, 104, body, { round: 5, tex: 0.35, grain: 7 });
    for (const x of [28, 84]) box(c, x, 56, x + 8, 104, band, { round: 2 });
    box(c, 8, 52, 112, 62, band, { round: 3 }); box(c, 10, 98, 110, 106, band, { round: 3 });
    box(c, 50, 56, 70, 78, band, { round: 4 }); c.ellipse(60, 66, 3.5, 4, tones('#100804'), { flat: 0.2 }); box(c, 58.5, 67, 61.5, 74, tones('#100804'), { round: 1 });
    save(`${name}${suffix}`, c, 3);
  }
}
chest('chest', WOOD, IRON);
chest('chest-gold', tones('#7a1c2c'), GOLD);

// ------------------------------------------------------------------------------------------------------ the shop

{
  const c = new Canvas(W, H);
  wall(c, '#2e3a30', { bh: 30, bw: 46, rough: 1, seed: 11 });
  light(c, MID, 240, 190, '#c88a30', 0.035);
  ground(c, '#3a3428', 21);
  // A cart with a roof of cloth, hung with wares.
  for (const x of [202, 438]) box(c, x - 6, 96, x + 6, FLOOR + 10, WOOD, { round: 4, tex: 0.3 });
  for (let i = 0; i < 9; i++) { const x = 182 + i * 31, colors = i % 2 ? tones('#2a6a50') : tones('#c0a868'); box(c, x, 84, x + 31, 116, colors, { round: 4, tex: 0.25 }); c.ellipse(x + 15.5, 116, 15.5, 9, colors, { tex: 0.25 }); }
  box(c, 176, 76, 466, 88, WOOD, { round: 3 });
  for (const [x, len, what] of [[226, 34, 0], [262, 56, 1], [384, 46, 2], [414, 28, 0]]) {
    for (let y = 122; y < 122 + len; y += 6) c.ellipse(x, y, 1.6, 3.5, IRON);
    if (what === 0) c.ellipse(x, 128 + len, 8, 10, tones(x < MID ? '#7a1c26' : '#1c5a7a'));
    else if (what === 1) { c.tube([[x - 9, 128 + len], [x, 118 + len], [x, 118 + len], [x + 9, 128 + len]], 2, 2, IRON); light(c, x, 134 + len, 34, '#ffb04a', 0.07); box(c, x - 7, 126 + len, x + 7, 144 + len, IRON, { round: 3 }); box(c, x - 4, 129 + len, x + 4, 141 + len, FIRE, { round: 3, bias: 0.3 }); }
    else for (let k = 0; k < 4; k++) c.ellipse(x + (k - 1.5) * 5, 126 + len + (k % 2) * 6, 4, 7, tones('#5a7a2c'));
  }
  // Crates and sacks beside it.
  for (const [x, y, s] of [[118, FLOOR + 14, 1], [142, FLOOR - 16, 0.8], [508, FLOOR + 10, 1.1]]) {
    box(c, x - 24 * s, y - 34 * s, x + 24 * s, y, WOOD, { round: 3, tex: 0.4 });
    c.line(x - 22 * s, y - 32 * s, x + 22 * s, y - 2, '#241208'); c.line(x + 22 * s, y - 32 * s, x - 22 * s, y - 2, '#241208');
    box(c, x - 25 * s, y - 36 * s, x + 25 * s, y - 30 * s, WOOD, { round: 2 });
  }
  for (const [x, y] of [[548, FLOOR + 34], [96, FLOOR + 40]]) { c.ellipse(x, y - 16, 20, 20, tones('#7a6a40'), { tex: 0.6 }); c.ellipse(x, y - 36, 8, 6, tones('#7a6a40')); box(c, x - 9, y - 34, x + 9, y - 31, RED, { round: 1 }); }
  save('bg-shop', c, 2);
}
// The counter stands in front of the peddler.
{
  const c = new Canvas(280, 80);
  box(c, 6, 14, 274, 76, WOOD, { round: 5, tex: 0.35, grain: 9 });
  for (let x = 20; x < 260; x += 40) box(c, x, 26, x + 30, 68, tones('#3a2210'), { round: 4, tex: 0.4 });
  box(c, 0, 6, 280, 20, tones('#6a4424'), { round: 4, tex: 0.3 });
  for (const [x, col] of [[34, '#7a1c26'], [56, '#1c5a7a'], [232, '#2a6a30']]) { c.ellipse(x, -0 + 2, 7, 7, tones(col)); box(c, x - 2, -8, x + 2, -3, BONE, { round: 1 }); }
  save('counter', c, 3);
}
// The peddler: a broad hat, round glasses that catch the light, a long beard.
{
  const c = new Canvas(130, 140);
  const COAT = tones('#4a5a24'), HAT = tones('#6a3a1c');
  c.ellipse(96, 66, 30, 40, tones('#7a6a40'), { tex: 0.6 });
  c.poly([[20, 140], [30, 86], [50, 72], [80, 72], [102, 86], [112, 140]], COAT, { round: 18, tex: 0.3 });
  c.ellipse(65, 54, 23, 24, tones('#b07a54'));
  c.poly([[46, 62], [65, 56], [84, 62], [78, 92], [65, 108], [52, 92]], tones('#b8b4ac'), { round: 10, tex: 0.5 });
  c.tube([[50, 62], [58, 58], [62, 60], [65, 64]], 3, 4, tones('#d0ccc4')); c.tube([[80, 62], [72, 58], [68, 60], [65, 64]], 3, 4, tones('#d0ccc4'));
  c.ellipse(65, 58, 6, 6, tones('#b07a54'));
  for (const x of [55, 75]) { c.ellipse(x, 49, 7.5, 7.5, GOLD); c.ellipse(x, 49, 5, 5, tones('#1c2a30'), { flat: 0.3 }); }
  box(c, 62, 47, 68, 50, GOLD, { round: 1 });
  // The hat is its own picture over the same spot, so that he can lift it.
  const hat = new Canvas(130, 50);
  hat.ellipse(65, 34, 44, 10, HAT, { tex: 0.3 });
  hat.poly([[42, 34], [48, 10], [66, 2], [84, 12], [88, 34]], HAT, { round: 10, tex: 0.3 });
  box(hat, 43, 26, 87, 33, RED, { round: 2 }); hat.tube([[80, 26], [92, 14], [100, 8], [108, 10]], 2.5, 1, tones('#2a8a7a'));
  save('hat', hat, 4);
  for (const s of [-1, 1]) { c.tube([[65 + s * 36, 90], [65 + s * 48, 110], [65 + s * 42, 130], [65 + s * 20, 130]], 11, 9, COAT); c.ellipse(65 + s * 15, 130, 9, 8, tones('#b07a54')); }
  save('peddler', c, 4);
}

// ---------------------------------------------------------------------------------------------------- the camp

{
  const c = new Canvas(W, H);
  // A cave mouth with the night outside.
  for (let y = 0; y < FLOOR; y++) flat(c, 0, y, W, y + 1, mix('#05061a', '#1a2448', y / FLOOR));
  for (let i = 0; i < 130; i++) c.set(noise(i, 1) * W, noise(1, i) * 230, rgb(noise(i, 7) < 0.25 ? '#ffffff' : '#8a9ad0'), 230);
  c.ellipse(432, 96, 24, 24, tones('#d8d4b8'), { tex: 0.35, flat: 0.75 });
  light(c, 432, 96, 70, '#8a90c0', 0.03);
  c.poly([[0, FLOOR], [70, 214], [150, 262], [250, 190], [340, 268], [436, 204], [530, 256], [640, 208], [640, FLOOR]], tones('#141a30'), { round: 10, tex: 0.25 });
  for (let i = 0; i < 26; i++) { const x = noise(i, 21) * W, y = 268 + noise(21, i) * 44, s = 0.7 + noise(i, i, 4) * 0.8; c.poly([[x, y - 34 * s], [x + 11 * s, y + 8], [x - 11 * s, y + 8]], tones('#0c1420'), { round: 4 }); }
  // The rock all around the opening.
  const rock = tones('#2c2428');
  for (let i = 0; i < 200; i++) {
    const a = Math.PI * (0.02 + noise(i, 31) * 0.96) + Math.PI, r = 260 + noise(31, i) * 190;
    const x = MID + Math.cos(a) * r * 1.02, y = FLOOR + Math.sin(a) * r * 1.0;
    c.ellipse(x, y, 30 + noise(i, 3) * 30, 24 + noise(3, i) * 26, rock, { tex: 0.7, grain: 5, seed: i, bias: -0.2 + (r < 300 ? 0.2 : 0) });
  }
  for (let i = 0; i < 16; i++) { const x = 100 + i * 29 + noise(i, 5) * 12, len = 14 + noise(5, i) * 34; c.poly([[x - 9, 60], [x + 9, 60], [x, 66 + len]], rock, { round: 5, tex: 0.5 }); }
  ground(c, '#322a26', 41);
  light(c, MID, FLOOR + 6, 190, '#ff7a1f', 0.03);
  // A tent, a bedroll and a pack.
  c.poly([[62, FLOOR + 24], [140, FLOOR - 70], [222, FLOOR + 14]], tones('#5a4a2c'), { round: 8, tex: 0.35 });
  c.poly([[118, FLOOR + 20], [141, FLOOR - 62], [166, FLOOR + 17]], tones('#1c140c'), { round: 3 });
  c.line(140, FLOOR - 70, 140, FLOOR - 86, '#8a6a40');
  c.tube([[452, FLOOR + 34], [480, FLOOR + 30], [510, FLOOR + 32], [532, FLOOR + 30]], 11, 11, tones('#5a2430'), { tex: 0.3 });
  c.ellipse(532, FLOOR + 30, 11, 11, tones('#8a5a50'));
  c.ellipse(560, FLOOR + 4, 20, 24, tones('#4a3a1c'), { tex: 0.5 }); box(c, 544, FLOOR - 16, 576, FLOOR - 6, tones('#6a4a24'), { round: 4 });
  c.tube([[434, FLOOR + 12], [440, FLOOR - 24], [446, FLOOR - 56], [450, FLOOR - 74]], 2.5, 2.5, tones('#8a8ea8')); box(c, 430, FLOOR - 40, 456, FLOOR - 35, GOLD, { round: 1 });
  save('bg-camp', c, 2);
}
// Logs and stones of the fire, in front of the flames.
{
  const c = new Canvas(120, 44);
  c.tube([[14, 14], [44, 22], [76, 30], [104, 32]], 7, 7, WOOD, { tex: 0.5 });
  c.tube([[106, 14], [76, 22], [44, 30], [16, 32]], 7, 7, WOOD, { tex: 0.5 });
  c.ellipse(104, 32, 5, 7, tones('#c08a50')); c.ellipse(16, 32, 5, 7, tones('#c08a50'));
  for (let i = 0; i < 9; i++) c.ellipse(12 + i * 12, 36 + Math.sin((i / 8) * Math.PI) * 3, 8, 6, tones('#5a5660'), { tex: 0.6, seed: i });
  save('logs', c, 4);
}
// The flames, a strip of eight frames.
{
  const FW = 64, FH = 88, FRAMES = 8, sheet = new Canvas(FW * FRAMES, FH);
  const layers = ['#8a2004', '#e0520f', '#ff9a1f', '#ffd24a', '#fff6c8'].map(rgb);
  for (let f = 0; f < FRAMES; f++) {
    const p = (f / FRAMES) * Math.PI * 2;
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
      const up = (FH - 4 - y) / (FH - 12);
      if (up < -0.05 || up > 1.1) continue;
      // Three tongues side by side, the middle one the tallest.
      let best = -1;
      for (const [cx, tall, half, at] of [[32, 1, 20, 0], [18, 0.66, 12, 2], [47, 0.72, 13, 4]]) {
        const u = up / tall;
        if (u > 1) continue;
        const sway = (Math.sin(p + u * 5 + at) * 5 + Math.sin(p * 2 - u * 9 + at) * 2) * u * u;
        const wide = half * Math.sqrt(Math.max(0, u < 0.25 ? 1 - ((0.25 - u) / 0.34) ** 2 : 1 - (u - 0.25) / 0.75));
        const d = Math.abs(x + 0.5 - cx - sway - Math.sin(p * 2 + u * 13 + at) * 2 * u) / Math.max(0.01, wide);
        if (d <= 1) best = Math.max(best, (1 - d) * (1.2 - u * 0.85));
      }
      if (best < 0) continue;
      const heat = best + (noise(x, y, f) - 0.5) * 0.1;
      sheet.set(f * FW + x, y, layers[heat < 0.1 ? 0 : heat < 0.28 ? 1 : heat < 0.52 ? 2 : heat < 0.76 ? 3 : 4]);
    }
  }
  save('fire', sheet, 2);
}

// ---------------------------------------------------------------------------------------------------- events

// Forgotten Shrine: a standing stone with a carved eye, between broken pillars.
{
  const c = new Canvas(W, H);
  wall(c, '#243848', { bh: 32, bw: 52, seed: 51 });
  light(c, MID, 200, 180, '#3ab8d8', 0.04);
  for (const [x, top] of [[130, 90], [190, 170], [450, 150], [510, 70]]) { box(c, x - 16, top, x + 16, FLOOR, tones('#4a6070'), { round: 11, tex: 0.5 }); box(c, x - 22, top - 8, x + 22, top + 6, tones('#5a7080'), { round: 4, tex: 0.4 }); box(c, x - 22, FLOOR - 12, x + 22, FLOOR + 6, tones('#5a7080'), { round: 4 }); }
  ground(c, '#2c3c40', 57);
  for (const [w, y] of [[104, FLOOR + 18], [82, FLOOR + 4], [60, FLOOR - 10]]) box(c, MID - w, y - 14, MID + w, y, tones('#52687a'), { round: 5, tex: 0.4 });
  c.poly([[282, FLOOR - 24], [290, 150], [320, 118], [350, 150], [358, FLOOR - 24]], tones('#465868'), { round: 16, tex: 0.5, grain: 8 });
  c.ellipse(MID, 188, 18, 10, tones('#2ab8c8'), { bias: 0.3 }); c.ellipse(MID, 188, 6, 7, tones('#e0ffff'), { flat: 0.95 });
  for (let i = 0; i < 4; i++) { const y = 214 + i * 18; c.line(306, y, 334, y, '#5ae8f0'); c.line(312 + (i % 2) * 8, y - 6, 320 + (i % 2) * 8, y + 6, '#5ae8f0'); }
  for (const x of [236, 404]) { candle(c, x, FLOOR + 8, 16); candle(c, x + (x < MID ? -14 : 14), FLOOR + 14, 10); }
  save('bg-shrine', c, 2);
}
// Clear Spring: water in a mossy basin, fed from a cleft in the rock.
{
  const c = new Canvas(W, H);
  wall(c, '#24423c', { bh: 30, bw: 44, rough: 1, seed: 61 });
  light(c, MID, 130, 190, '#8ae0c0', 0.035);
  c.poly([[302, 0], [338, 0], [330, 96], [310, 96]], tones('#0c1c1c'), { round: 4 });
  c.poly([[312, 90], [328, 90], [334, FLOOR], [306, FLOOR]], tones('#4ab8c8'), { round: 8, alpha: 200 });
  for (let i = 0; i < 40; i++) { const x = 308 + noise(i, 3) * 24, y = 96 + noise(3, i) * 222; c.line(x, y, x, y + 8, '#d8ffff', 170); }
  ground(c, '#2e3e34', 67);
  c.ellipse(MID, FLOOR + 24, 168, 40, tones('#56685c'), { tex: 0.6 });
  c.ellipse(MID, FLOOR + 20, 146, 30, tones('#1c6878'), { flat: 0.6, tex: 0.2 });
  c.ellipse(MID, FLOOR + 16, 112, 18, tones('#2c8c98'), { flat: 0.65, edge: false });
  for (let i = 0; i < 44; i++) { const a = (i / 44) * Math.PI * 2; c.ellipse(MID + Math.cos(a) * 158 + noise(i, 9) * 6, FLOOR + 24 + Math.sin(a) * 36, 11, 7, tones(noise(9, i) < 0.4 ? '#3a6a34' : '#5a6660'), { tex: 0.8, seed: i }); }
  for (let i = 0; i < 30; i++) { const x = i < 15 ? 40 + noise(i, 71) * 150 : 450 + noise(i, 71) * 150, y = FLOOR + 6 + noise(71, i) * 60; for (let k = -2; k <= 2; k++) c.line(x, y, x + k * 4, y - 12 - noise(i, k) * 10, '#4a8a44'); if (i % 3 === 0) c.ellipse(x, y - 18, 3, 3, tones('#c8a0e8')); }
  save('bg-spring', c, 2);
}
// Cursed Crossing: a rope bridge over a chasm that glows with a hex.
{
  const c = new Canvas(W, H);
  wall(c, '#261a38', { bh: 34, bw: 50, rough: 1, seed: 73 });
  c.poly(arch(MID, 60, 74, FLOOR - 40), tones('#4c3868'), { round: 8, tex: 0.3 });
  c.poly(arch(MID, 74, 60, FLOOR - 40), tones('#0c0614'), { round: 3 });
  light(c, MID, 200, 90, '#8a48d8');
  // The near and far edges of the chasm.
  flat(c, 0, FLOOR - 42, W, H, '#05020c');
  light(c, MID, 470, 260, '#7a30c8', 0.035);
  const rock = tones('#3a2c48');
  c.poly([[0, FLOOR - 44], [250, FLOOR - 40], [228, FLOOR - 8], [150, FLOOR + 6], [0, FLOOR - 4]], rock, { round: 12, tex: 0.6 });
  c.poly([[390, FLOOR - 40], [640, FLOOR - 44], [640, FLOOR - 4], [500, FLOOR + 8], [412, FLOOR - 6]], rock, { round: 12, tex: 0.6 });
  c.poly([[0, H], [0, FLOOR + 70], [130, FLOOR + 56], [240, FLOOR + 84], [256, H]], rock, { round: 16, tex: 0.6 });
  c.poly([[640, H], [640, FLOOR + 64], [520, FLOOR + 58], [404, FLOOR + 86], [384, H]], rock, { round: 16, tex: 0.6 });
  // Planks, narrowing into the distance, two of them gone.
  for (let i = 0; i < 12; i++) {
    const t = i / 11, y = FLOOR - 40 + t * t * 160, half = 34 + t * t * 80;
    if (i !== 6 && i !== 9) box(c, MID - half, y, MID + half, y + 4 + t * 9, WOOD, { round: 2, tex: 0.5, seed: i });
  }
  for (const s of [-1, 1]) {
    c.tube([[MID + s * 40, FLOOR - 66], [MID + s * 60, FLOOR - 10], [MID + s * 90, FLOOR + 50], [MID + s * 126, FLOOR + 76]], 1.6, 3, tones('#8a7450'));
    for (const [dx, y0, y1] of [[40, FLOOR - 66, FLOOR - 38], [62, FLOOR - 20, FLOOR + 14], [124, FLOOR + 72, FLOOR + 122]]) box(c, MID + s * dx - 3, y0 - 6, MID + s * dx + 3, y1, WOOD, { round: 2 });
  }
  skull(c, 168, FLOOR - 24); skull(c, 492, FLOOR - 30, 0.9);
  save('bg-crossing', c, 2);
}
// Collapsing Floor: a hall that breaks apart.
{
  const c = new Canvas(W, H);
  wall(c, '#44342a', { bh: 26, bw: 42, seed: 81 });
  for (const [x, lean] of [[150, -10], [490, 16]]) c.poly([[x - 20 + lean, 20], [x + 20 + lean, 20], [x + 18, FLOOR], [x - 18, FLOOR]], tones('#5a4638'), { round: 11, tex: 0.6 });
  const crack = (x, y, dx, dy, n, seed) => { for (let i = 0; i < n; i++) { const nx = x + dx + (noise(i, seed) - 0.5) * 22, ny = y + dy + (noise(seed, i) - 0.5) * 18; c.line(x, y, nx, ny, '#0c0604'); c.line(x + 1, y, nx + 1, ny, '#0c0604'); if (i % 3 === 1) c.line(x, y, x + (noise(i, 9) - 0.5) * 40, y + 16, '#0c0604'); x = nx; y = ny; } };
  crack(236, 0, 6, 22, 9, 2); crack(430, 20, -8, 24, 8, 5); crack(150, 80, 14, 16, 5, 8);
  ground(c, '#46362a', 87);
  c.poly([[232, FLOOR + 18], [284, FLOOR + 6], [350, FLOOR + 22], [412, FLOOR + 12], [436, FLOOR + 48], [384, FLOOR + 80], [312, FLOOR + 66], [250, FLOOR + 84], [214, FLOOR + 50]], tones('#0e0806'), { round: 4 });
  light(c, MID, FLOOR + 50, 70, '#d8581a', 0.05);
  crack(230, FLOOR + 40, -24, 6, 6, 11); crack(430, FLOOR + 36, 26, 8, 6, 13); crack(316, FLOOR + 4, 2, -3, 3, 15);
  for (let i = 0; i < 26; i++) { const x = 60 + noise(i, 91) * 520, y = FLOOR + 4 + noise(91, i) * 90; if (x > 224 && x < 430 && y < FLOOR + 76) continue; c.ellipse(x, y, 5 + noise(i, i) * 11, 4 + noise(i, 2) * 6, tones('#5e4a3a'), { tex: 0.6, seed: i }); }
  save('bg-collapse', c, 2);
}
// A loose stone, for what falls.
{
  const c = new Canvas(24, 22);
  c.poly([[4, 8], [12, 2], [20, 6], [22, 15], [13, 20], [3, 16]], tones('#6a5444'), { round: 6, tex: 0.7 });
  save('stone', c, 6);
}
// Blood Altar: a slab with channels, red banners and many candles.
{
  const c = new Canvas(W, H);
  wall(c, '#38181e', { seed: 93 });
  c.poly(arch(MID, 56, 96, FLOOR), tones('#4c2830'), { round: 8, tex: 0.3 });
  c.poly(arch(MID, 72, 80, FLOOR), tones('#16060a'), { round: 3 });
  light(c, MID, 190, 150, '#c01828', 0.045);
  // A horned head carved above.
  c.ellipse(MID, 130, 24, 28, tones('#2a1418'), { tex: 0.4 });
  for (const s of [-1, 1]) { c.tube([[MID + s * 18, 114], [MID + s * 52, 108], [MID + s * 58, 82], [MID + s * 48, 64]], 9, 1.5, BONE); c.ellipse(MID + s * 9, 128, 5, 3.5, tones('#ff3040'), { flat: 0.9 }); }
  for (const x of [140, 500]) { box(c, x - 30, 44, x + 30, 52, GOLD, { round: 2 }); c.poly([[x - 24, 52], [x + 24, 52], [x + 24, 220], [x, 198], [x - 24, 220]], RED, { round: 6, tex: 0.35 }); c.ellipse(x, 110, 11, 15, tones('#1c0408')); }
  ground(c, '#34181c', 97);
  c.poly([[240, FLOOR + 14], [256, FLOOR - 34], [384, FLOOR - 34], [400, FLOOR + 14]], tones('#4a3a44'), { round: 10, tex: 0.5 });
  box(c, 232, FLOOR - 52, 408, FLOOR - 32, tones('#5c4856'), { round: 5, tex: 0.4 });
  box(c, 250, FLOOR - 52, 390, FLOOR - 47, tones('#8a0c18'), { round: 2 });
  for (const x of [268, 318, 366]) { c.tube([[x, FLOOR - 46], [x, FLOOR - 24], [x + 2, FLOOR - 10], [x + 1, FLOOR - 2 + noise(x, 1) * 12]], 2.6, 1.4, tones('#8a0c18')); }
  c.ellipse(MID, FLOOR + 30, 92, 12, tones('#5a0810'), { flat: 0.45 });
  for (const [x, y, h] of [[212, 16, 22], [196, 30, 14], [226, 34, 10], [428, 16, 24], [446, 30, 15], [414, 36, 10], [120, 26, 18], [520, 28, 18], [534, 40, 11], [104, 40, 12]]) candle(c, x, FLOOR + y, h);
  skull(c, 168, FLOOR + 46); skull(c, 476, FLOOR + 52, 0.85);
  save('bg-altar', c, 2);
}
// Hooded Stranger: a narrow passage in the mist, one lamp.
{
  const c = new Canvas(W, H);
  wall(c, '#202c3a', { seed: 101 });
  c.poly(arch(MID, 70, 110, FLOOR), tones('#34445a'), { round: 8, tex: 0.3 });
  for (let i = 0; i < 5; i++) c.poly(arch(MID, 88 + i * 16, 92 - i * 15, FLOOR), tones(mix('#141e2c', '#000000', i * 0.2)), { round: 3 });
  ground(c, '#242c34', 103);
  box(c, 446, 96, 452, FLOOR + 14, IRON, { round: 2 }); c.tube([[449, 100], [436, 88], [424, 92], [424, 108]], 2.5, 2.5, IRON);
  light(c, 424, 124, 90, '#e8b04a', 0.045); box(c, 414, 110, 434, 138, IRON, { round: 4 }); box(c, 418, 115, 430, 133, FIRE, { round: 4, bias: 0.35 });
  for (const [x, y] of [[180, FLOOR + 6], [200, FLOOR + 24]]) { box(c, x - 14, y - 34, x + 14, y, WOOD, { round: 8, tex: 0.4 }); for (const dy of [8, 26]) box(c, x - 15, y - 34 + dy, x + 15, y - 31 + dy, IRON, { round: 1 }); }
  save('bg-stranger', c, 2);
}
// The stranger: a long cloak, nothing of a face but the eyes, one open hand.
{
  const c = new Canvas(110, 170);
  const CLOAK = tones('#2c2440');
  c.poly([[14, 168], [30, 70], [42, 52], [68, 52], [80, 70], [96, 168]], CLOAK, { round: 18, tex: 0.3 });
  c.ellipse(55, 40, 27, 32, CLOAK, { tex: 0.25 }); c.poly([[38, 16], [55, 0], [72, 16]], CLOAK, { round: 6 });
  c.ellipse(55, 46, 17, 21, tones('#06040a'), { flat: 0.3 });
  for (const x of [48, 62]) c.ellipse(x, 44, 2.6, 1.6, tones('#ffd860'), { flat: 1, edge: false });
  c.tube([[76, 74], [96, 92], [96, 108], [80, 110]], 9, 7, CLOAK);
  c.ellipse(76, 110, 8, 5, tones('#a89888'));
  c.line(30, 168, 44, 90, '#141020'); c.line(78, 168, 66, 96, '#141020');
  save('stranger', c, 3);
}
// Wandering Smith: a camp forge under a rock shelf, with anvil and tools.
{
  const c = new Canvas(W, H);
  wall(c, '#3a2a26', { bh: 30, bw: 46, rough: 1, seed: 107 });
  // The forge with its hood.
  c.poly([[112, 90], [186, 90], [220, 196], [78, 196]], tones('#4a4048'), { round: 10, tex: 0.4 });
  box(c, 128, 0, 170, 92, tones('#3c343c'), { round: 6, tex: 0.4 });
  box(c, 84, 196, 214, FLOOR + 10, tones('#5a3428'), { round: 6, tex: 0.6 });
  box(c, 108, 224, 190, 276, tones('#1c0a04'), { round: 8 });
  light(c, 149, 254, 100, '#ff6a14', 0.05);
  c.ellipse(149, 264, 34, 12, FIRE, { tex: 0.6, bias: 0.25 });
  // Tools on the wall.
  box(c, 430, 108, 560, 114, WOOD, { round: 2 });
  for (const [x, len, head] of [[446, 56, 0], [478, 70, 1], [510, 50, 2], [542, 64, 0]]) { box(c, x - 2, 114, x + 2, 114 + len, WOOD, { round: 1 }); if (head === 0) box(c, x - 10, 108 + len, x + 10, 122 + len, IRON); else if (head === 1) c.poly([[x, 110 + len], [x + 14, 118 + len], [x + 2, 132 + len]], IRON, { round: 3 }); else c.ellipse(x, 116 + len, 8, 8, IRON); }
  ground(c, '#3a2c24', 109);
  // A quenching barrel and the anvil on its stump.
  box(c, 470, FLOOR - 34, 514, FLOOR + 18, WOOD, { round: 10, tex: 0.4 }); for (const y of [FLOOR - 26, FLOOR + 6]) box(c, 468, y, 516, y + 4, IRON, { round: 1 }); c.ellipse(492, FLOOR - 34, 21, 6, tones('#1c5a6a'), { flat: 0.6 });
  box(c, 250, FLOOR - 2, 290, FLOOR + 34, WOOD, { round: 7, tex: 0.6 });
  c.poly([[230, FLOOR - 26], [304, FLOOR - 26], [304, FLOOR - 14], [288, FLOOR - 10], [282, FLOOR - 1], [256, FLOOR - 1], [252, FLOOR - 13]], tones('#4c5270'), { round: 4 });
  c.poly([[304, FLOOR - 26], [326, FLOOR - 23], [304, FLOOR - 16]], tones('#4c5270'), { round: 3 });
  box(c, 250, FLOOR - 31, 290, FLOOR - 26, FIRE, { round: 2 });
  save('bg-smith', c, 2);
}
// The smith, without the arm that swings; and that arm with its hammer, turned about its shoulder at (20, 60).
{
  const c = new Canvas(120, 150);
  const SKIN = tones('#a8704c'), APRON = tones('#5a3a24');
  for (const x of [46, 78]) { box(c, x - 9, 104, x + 9, 146, tones('#2c2620'), { round: 5 }); box(c, x - 11, 138, x + 11, 149, tones('#181008'), { round: 4 }); }
  c.ellipse(62, 82, 33, 38, tones('#6a3020'), { tex: 0.3 });
  c.poly([[44, 66], [80, 66], [86, 124], [38, 124]], APRON, { round: 8, tex: 0.4 });
  c.ellipse(60, 36, 21, 22, SKIN);
  c.poly([[40, 40], [60, 36], [80, 40], [74, 66], [60, 76], [46, 66]], tones('#7a3418'), { round: 9, tex: 0.6 });
  for (const x of [52, 68]) c.ellipse(x, 32, 2.5, 2.5, tones('#140c08'), { flat: 0.2 });
  c.ellipse(60, 39, 5, 5, SKIN);
  box(c, 38, 18, 82, 25, RED, { round: 3 }); c.ellipse(60, 18, 20, 11, SKIN, { bias: -0.05 });
  c.tube([[32, 68], [16, 82], [18, 102], [38, 108]], 11, 8, SKIN); c.ellipse(40, 108, 9, 8, SKIN);
  save('smith', c, 3);
}
{
  const c = new Canvas(90, 90);
  const SKIN = tones('#a8704c');
  c.tube([[20, 60], [32, 66], [44, 60], [52, 48]], 11, 7, SKIN);
  box(c, 50, 20, 56, 52, WOOD, { round: 2 }); box(c, 36, 8, 72, 26, IRON, { round: 4 });
  c.ellipse(53, 47, 8, 8, SKIN);
  save('arm', c, 4);
}
// Sealed Chest: a bare vault, one shaft of light on a chest wound with chains.
{
  const c = new Canvas(W, H);
  wall(c, '#2a2a3a', { seed: 113 });
  for (const x of [120, 520]) { c.poly(arch(x, 120, 48, FLOOR), tones('#3c3c50'), { round: 6, tex: 0.3 }); c.poly(arch(x, 132, 36, FLOOR), tones('#0e0e16'), { round: 3 }); for (let dx = -24; dx <= 24; dx += 12) box(c, x + dx - 2, 140, x + dx + 2, FLOOR, IRON, { round: 1 }); }
  ground(c, '#2e2c36', 117);
  c.poly([[292, 0], [348, 0], [428, FLOOR + 30], [212, FLOOR + 30]], tones('#b8b8d8'), { edge: false, alpha: 26, flat: 0.5 });
  c.ellipse(MID, FLOOR + 30, 108, 18, tones('#6a6a88'), { flat: 0.55, alpha: 90, edge: false });
  for (const [x, y] of [[214, FLOOR + 50], [424, FLOOR + 42]]) skull(c, x, y, 0.85);
  for (const s of [-1, 1]) for (let i = 0; i < 14; i++) { const t = i / 13; c.ellipse(MID + s * (70 + t * 130), FLOOR + 6 + Math.sin(t * Math.PI) * 14 + t * 24, i % 2 ? 5 : 7, i % 2 ? 5 : 4, IRON); }
  save('bg-sealed', c, 2);
}

// ---------------------------------------------------------------------------------------------------- the end

// Won: daylight through a great gate at the head of a stair.
{
  const c = new Canvas(W, H);
  wall(c, '#3a3450', { seed: 121 });
  c.poly(arch(MID, 40, 124, FLOOR - 36), tones('#6a5a78'), { round: 9, tex: 0.3 });
  c.poly(arch(MID, 58, 106, FLOOR - 36), tones('#f0c060'), { round: 6, flat: 0.85 });
  c.poly(arch(MID, 92, 70, FLOOR - 36), tones('#ffe8a8'), { edge: false, flat: 0.95 });
  light(c, MID, 190, 250, '#ffd870', 0.03);
  for (const x of [130, 510]) { box(c, x - 34, 36, x + 34, 46, GOLD, { round: 2 }); c.poly([[x - 26, 46], [x + 26, 46], [x + 26, 230], [x, 208], [x - 26, 230]], tones('#2a4a8a'), { round: 6, tex: 0.3 }); c.poly([[x, 84], [x + 14, 116], [x, 148], [x - 14, 116]], GOLD, { round: 6 }); }
  ground(c, '#453a48', 127);
  for (const [w, y] of [[190, FLOOR + 12], [164, FLOOR - 4], [138, FLOOR - 20], [112, FLOOR - 36]]) box(c, MID - w, y, MID + w, y + 16, tones('#7a6880'), { round: 4, tex: 0.4 });
  c.poly([[286, FLOOR - 36], [354, FLOOR - 36], [396, H], [244, H]], RED, { round: 4, tex: 0.3 });
  coins(c, 110, FLOOR + 44, 46, 30); coins(c, 530, FLOOR + 44, 46, 30);
  save('bg-victory', c, 2);
}
// Lost: a sword stuck in the ground among bones.
{
  const c = new Canvas(W, H);
  wall(c, '#201c26', { bh: 30, bw: 46, rough: 1, seed: 131 });
  light(c, MID, 130, 170, '#6a70a0', 0.035);
  ground(c, '#24202a', 137);
  c.poly([[302, 0], [338, 0], [400, FLOOR + 40], [240, FLOOR + 40]], tones('#9898c0'), { edge: false, alpha: 20, flat: 0.5 });
  c.ellipse(MID, FLOOR + 34, 74, 14, tones('#2c2630'), { tex: 0.6 });
  c.poly([[312, FLOOR - 96], [328, FLOOR - 96], [326, FLOOR + 18], [320, FLOOR + 30], [314, FLOOR + 18]], tones('#8a90b0'), { round: 4 });
  c.line(320, FLOOR - 90, 320, FLOOR + 20, '#4a5070');
  box(c, 292, FLOOR - 104, 348, FLOOR - 94, GOLD, { round: 3 }); box(c, 315, FLOOR - 136, 325, FLOOR - 104, WOOD, { round: 2 }); c.ellipse(320, FLOOR - 140, 8, 8, GOLD);
  c.tube([[292, FLOOR - 98], [268, FLOOR - 80], [280, FLOOR - 44], [262, FLOOR - 14]], 4, 2.5, RED);
  skull(c, 246, FLOOR + 30); skull(c, 404, FLOOR + 40, 0.9); skull(c, 130, FLOOR + 24, 0.8);
  for (const [x, y, dx] of [[220, 56, 30], [412, 24, 28], [150, 50, -26], [480, 52, 34]]) { c.tube([[x, FLOOR + y], [x + dx * 0.3, FLOOR + y - 3], [x + dx * 0.7, FLOOR + y + 3], [x + dx, FLOOR + y]], 3, 3, BONE); for (const e of [0, dx]) c.ellipse(x + e, FLOOR + y, 4, 4, BONE); }
  save('bg-defeat', c, 2);
}
