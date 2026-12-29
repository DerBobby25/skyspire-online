// Sketches of the third raid, the Chained Abyss: its three stretches and the Jailer in his first and last shape. Run with
// `node scripts/pixel/abyssScenes.mjs <folder>`; the pictures are written there, enlarged. Nothing of it is in the game yet.
import { writeFileSync } from 'node:fs';
import { Fine, noise, png, ramp, spike } from './lib.mjs';

const [out] = process.argv.slice(2);
if (!out) throw new Error('Give a folder for the pictures');
const W = 480, H = 270, FLOOR = 214, S = 4 / 3;

const ROCK = ramp('#04040c', '#0c0c1c', '#161830', '#232848', '#343c66');
const FAR = ramp('#141238', '#1c1a48', '#262458', '#302e68', '#3a3878');
const IRON = ramp('#050508', '#121218', '#22222e', '#3a3a4c', '#62627a');
const HOT = ramp('#3a0802', '#8a1e04', '#d84c08', '#ff9420', '#ffe08a');
const VOID = ramp('#12022a', '#32086a', '#6a18c0', '#a850ff', '#e8c8ff');
const ROBE = ramp('#06040c', '#100a1e', '#1c1234', '#2c1e4e', '#42306e');
const SKIN = ramp('#14161c', '#262a36', '#3c4252', '#585f72', '#7c8498');
const BONE = ramp('#14120f', '#4a4236', '#6e6450', '#948a6e', '#c4ba98');
const BRASS = ramp('#1a1002', '#4a3408', '#785a14', '#a88424', '#dcb848');

const rgb = (color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
/** Bands of colour from top to bottom, dithered into one another. */
function fade(c, y0, y1, colors) {
  const list = colors.map(rgb), top = Math.round(y0 * S), bottom = Math.round(y1 * S);
  for (let y = top; y < bottom; y++) for (let x = 0; x < c.w; x++) {
    const at = ((y - top) / Math.max(1, bottom - top - 1)) * (list.length - 1), i = Math.min(list.length - 2, Math.floor(at));
    c.set(x, y, list[at - i > BAYER[(y & 3) * 4 + (x & 3)] ? i + 1 : i]);
  }
}
const glow = (c, x, y, r, color, strength, rings = 8) => { for (let i = 1; i <= rings; i++) c.glow(x, y, (r * i) / rings, color, strength); };

/** A chain from one point to another, sagging by `sag`: links seen flat and on edge in turn. */
function chain(c, x0, y0, x1, y1, size, sag = 0, colors = IRON, hot = 0) {
  const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / (size * 1.5)));
  const at = (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag];
  for (let i = 0; i < n; i++) {
    const [ax, ay] = at(i / n), [bx, by] = at((i + 1.25) / n), heat = hot && noise(i, hot) > 0.6;
    const tone = heat ? HOT : colors;
    if (heat) c.glow((ax + bx) / 2, (ay + by) / 2, size * 3, '#ff7a14', 0.4);
    if (i % 2) c.tube([[ax, ay], [ax, ay], [bx, by], [bx, by]], size * 0.32, size * 0.32, tone);
    else {
      const dx = (bx - ax) / 2, dy = (by - ay) / 2, l = Math.hypot(dx, dy) || 1, px = (-dy / l) * size * 0.6, py = (dx / l) * size * 0.6;
      for (const d of [-1, 1]) c.tube([[ax, ay], [ax + dx + px * d * 1.3, ay + dy + py * d * 1.3], [ax + dx + px * d * 1.3, ay + dy + py * d * 1.3], [bx, by]], size * 0.24, size * 0.24, tone);
    }
  }
}

/** A piece of the world adrift: flat on top, torn off below. */
function island(c, x, y, wide, deep, colors, seed, runes = false) {
  const under = Array.from({ length: 9 }, (_, i) => {
    const t = i / 8;
    return [x + wide / 2 - t * wide, y + 6 + Math.sin(t * Math.PI) * deep * (0.6 + noise(i, seed) * 0.6)];
  });
  c.poly([[x - wide / 2, y], [x + wide / 2, y], ...under], colors, { round: 8, tex: 1.2, grain: 4, seed });
  c.poly([[x - wide / 2 - 3, y - 2], [x + wide / 2 + 3, y - 2], [x + wide / 2, y + 6], [x - wide / 2, y + 6]], colors, { round: 3, bias: 0.2, tex: 0.8, seed: seed + 1 });
  if (runes) for (let i = 0; i < wide / 26; i++) {
    const px = x - wide / 2 + 12 + i * 26;
    c.glow(px, y + 11, 5, '#a850ff', 0.55); c.line(px - 2, y + 9, px + 2, y + 13, '#e8c8ff'); c.line(px + 2, y + 9, px - 1, y + 12, '#a850ff');
  }
}

/** The void all three stretches hang in. */
function deep(c, heart = 120) {
  fade(c, 0, H, ['#02020a', '#0a0820', '#181044', '#2a1660', '#12082c', '#020106']);
  glow(c, 240, heart, 190, '#6a18c0', 0.045, 14);
  for (let i = 0; i < 220; i++) {
    const x = noise(i, 1) * W, y = noise(i, 2) * H;
    c.dot(x, y, noise(i, 3) > 0.8 ? '#e8c8ff' : '#6a68a8');
  }
  // Far islands and the chains that hold them.
  for (let i = 0; i < 16; i++) {
    const x = noise(i, 4) * W, y = 60 + noise(i, 5) * 130, wide = 14 + noise(i, 6) * 46;
    island(c, x, y, wide, wide * 0.5, FAR, i + 7);
    chain(c, x, y, x + (noise(i, 8) - 0.5) * 60, -8, 2, 0, FAR);
  }
}
/** Sparks of hot iron and motes of the void. */
function embers(c, count, seed) {
  for (let i = 0; i < count; i++) {
    const x = noise(i, seed) * W, y = 20 + noise(i, seed + 1) * (H - 40), hot = i % 3 === 0;
    c.glow(x, y, noise(i, seed + 2) > 0.9 ? 5 : 2.4, hot ? '#ff7a14' : '#a850ff', 0.45);
    c.dot(x, y, hot ? '#ffe08a' : '#e8c8ff');
  }
}
/** The ground that is fought on: a broad slab, broken at both ends. */
function slab(c, seed) {
  island(c, 240, FLOOR + 2, 430, 70, ROCK, seed);
  for (let i = 0; i < 24; i++) {
    let x = 40 + noise(i, seed, 2) * 400, y = FLOOR + 4 + noise(i, seed, 3) * 14;
    for (let j = 0; j < 4; j++) {
      const nx = x + (noise(i, j, seed) - 0.5) * 14, ny = y + noise(i, j, seed + 1) * 6;
      c.line(x, y, nx, ny, j < 2 ? '#a850ff' : '#6a18c0', 170);
      x = nx; y = ny;
    }
  }
}

/** The first stretch: what is left of the stair, adrift. */
function brokenStair() {
  const c = new Fine(W, H, S);
  deep(c, 90);
  // The stair winds up into the dark, a step here and a step there.
  for (let i = 0; i < 13; i++) {
    const x = 150 + i * 17 + Math.sin(i) * 6, y = 186 - i * 13, wide = 46 - i * 2.4;
    island(c, x, y, wide, 9, FAR, i + 40);
    if (i % 3 === 1) chain(c, x, y + 4, x + 20, -8, 2.4, 0);
  }
  glow(c, 380, 18, 46, '#e8c8ff', 0.09);
  for (const [x, y, wide, seed] of [[62, 150, 110, 11], [424, 128, 120, 12]]) {
    island(c, x, y, wide, 60, ROCK, seed, true);
    for (const d of [-1, 1]) chain(c, x + d * wide * 0.4, y, x + d * wide * 0.62, -10, 5, 0, IRON, seed);
    // A broken pillar and a banner of those who climbed.
    c.poly([[x - 14, y], [x - 12, y - 58], [x - 6, y - 52], [x + 2, y - 68], [x + 6, y - 46], [x + 12, y - 50], [x + 14, y]], ROCK, { round: 5, tex: 1, grain: 3, seed, bias: 0.12 });
    c.poly([[x + 16, y - 40], [x + 34, y - 40], [x + 31, y - 6], [x + 26, y - 14], [x + 21, y - 2], [x + 17, y - 16]], ramp('#140408', '#30081a', '#4c1028', '#6a1c38', '#8a2c48'), { round: 4, tex: 1, grain: 3 });
    c.line(x + 14, y - 42, x + 36, y - 42, '#62627a');
  }
  slab(c, 21);
  chain(c, -10, 30, 100, FLOOR, 8, 40, IRON, 5);
  chain(c, 490, 10, 396, FLOOR, 8, 46, IRON, 6);
  embers(c, 130, 90);
  return c;
}

/** A cell hung on its chain, with one who gave up in it. */
function cell(c, x, y, k, seed) {
  chain(c, x, -10, x, y - 26 * k, 4 * k);
  glow(c, x, y, 30 * k, '#a850ff', 0.05);
  // The one inside sits with the head on the knees.
  c.ellipse(x, y + 10 * k, 8 * k, 10 * k, ROBE, { tex: 0.6, bias: 0.15 });
  c.ellipse(x + 2 * k, y - 1 * k, 5 * k, 5 * k, ROBE, { bias: 0.25 });
  c.tube([[x - 7 * k, y + 14 * k], [x - 6 * k, y + 4 * k], [x + 2 * k, y + 2 * k], [x + 5 * k, y + 16 * k]], 2.4 * k, 1.8 * k, SKIN);
  for (let i = -3; i <= 3; i++) c.tube([[x + i * 5.4 * k, y - 18 * k], [x + i * 5.8 * k, y - 4 * k], [x + i * 5.8 * k, y + 8 * k], [x + i * 5.4 * k, y + 22 * k]], 0.9 * k, 0.9 * k, IRON);
  c.poly([[x - 19 * k, y - 18 * k], [x, y - 30 * k], [x + 19 * k, y - 18 * k]], IRON, { round: 4 * k, tex: 0.5, seed });
  for (const py of [-18, 22]) c.poly([[x - 19 * k, y + py * k], [x + 19 * k, y + py * k], [x + 19 * k, y + (py + 4) * k], [x - 19 * k, y + (py + 4) * k]], IRON, { round: 2 * k, bias: 0.15 });
}

/** The second stretch: the cells of those who would climb no more. */
function hangingCells() {
  const c = new Fine(W, H, S);
  deep(c, 110);
  for (let i = 0; i < 14; i++) {
    const x = 110 + noise(i, 30) * 260, y = 46 + noise(i, 31) * 96;
    chain(c, x, -6, x, y, 2, 0, FAR);
    c.ellipse(x, y + 8, 5, 8, FAR, { tex: 0.6 });
    c.dot(x, y + 5, '#a850ff');
  }
  cell(c, 176, 76, 0.75, 1); cell(c, 310, 62, 0.65, 2);
  cell(c, 66, 120, 1.5, 3); cell(c, 420, 100, 1.7, 4); cell(c, 120, 62, 1, 5); cell(c, 366, 158, 0.9, 6);
  slab(c, 22);
  // Braziers where irons are heated.
  for (const x of [46, 434]) {
    glow(c, x, FLOOR - 26, 56, '#ff7a14', 0.06);
    c.poly([[x - 14, FLOOR - 24], [x + 14, FLOOR - 24], [x + 8, FLOOR - 12], [x - 8, FLOOR - 12]], IRON, { round: 3, tex: 0.5 });
    for (const d of [-1, 0, 1]) c.tube([[x + d * 6, FLOOR - 14], [x + d * 9, FLOOR], [x + d * 11, FLOOR + 4], [x + d * 12, FLOOR + 6]], 1.4, 1.4, IRON);
    for (let i = -2; i <= 2; i++) spike(c, x + i * 5, FLOOR - 24, 270 + i * 8, 10 + noise(i, x) * 14, 4, HOT, { edge: false });
  }
  // An anvil, and the hammer left on it.
  c.poly([[322, 208], [366, 208], [362, 216], [350, 218], [354, 230], [334, 230], [338, 218], [330, 215]], IRON, { round: 4, tex: 0.4, bias: 0.1 });
  c.line(324, 208, 364, 208, '#9a9ab4');
  c.tube([[340, 204], [348, 200], [356, 196], [364, 192]], 1.4, 1.4, BONE);
  c.poly([[360, 186], [372, 192], [368, 200], [356, 194]], IRON, { round: 3, bias: 0.25 });
  embers(c, 110, 91);
  return c;
}

/** The great ring of the way out, or of the way onward. */
function portal(c, x, y, r, open) {
  glow(c, x, y, r * (1.5 + open * 0.5), '#a850ff', 0.04 + open * 0.035, 12);
  c.ellipse(x, y, r, r, ROCK, { tex: 1.2, grain: 4, bias: 0.15 });
  c.ellipse(x, y, r * 0.8, r * 0.8, VOID, { edge: false, flat: 0.12 + open * 0.3, tex: 1.4, grain: 9, seed: 5 });
  // The arms of what turns inside.
  for (let arm = 0; arm < 5; arm++) for (let i = 0; i < 46; i++) {
    const t = i / 46, a = arm * 1.2566 + t * 3.4, d = t * r * 0.77;
    c.glow(x + Math.cos(a) * d, y + Math.sin(a) * d, 2 + t * r * 0.05, '#e8c8ff', (0.08 + open * 0.14) * (1 - t * 0.5));
  }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 6.2832, px = x + Math.cos(a) * r * 0.9, py = y + Math.sin(a) * r * 0.9;
    c.glow(px, py, r * 0.07, '#a850ff', 0.4 + open * 0.4);
    c.line(px - 2, py - 3, px + 2, py + 3, '#e8c8ff'); c.line(px - 2, py + 1, px + 2, py - 1, '#a850ff');
  }
}

/** The third stretch: before the portal, which the chains hold shut. */
function threshold() {
  const c = new Fine(W, H, S);
  deep(c, 100);
  portal(c, 240, 108, 96, 0);
  for (const [x0, y0, x1, y1] of [[-10, -10, 330, 190], [490, -10, 150, 190], [-10, 130, 330, 40], [490, 130, 150, 40]]) chain(c, x0, y0, x1, y1, 7, 8, IRON, x0 + y0 + 40);
  // The lock where they cross.
  glow(c, 240, 110, 30, '#ff7a14', 0.07);
  c.tube([[226, 108], [226, 80], [254, 80], [254, 108]], 4.5, 4.5, IRON);
  c.poly([[218, 104], [262, 104], [266, 136], [240, 146], [214, 136]], IRON, { round: 8, tex: 0.6, bias: 0.1 });
  c.ellipse(240, 118, 5, 5, HOT, { edge: false }); c.poly([[238, 120], [242, 120], [244, 134], [236, 134]], HOT, { edge: false, round: 1 });
  slab(c, 23);
  // Watchers of stone at both ends, their heads bowed.
  for (const x of [56, 424]) {
    c.poly([[x - 30, FLOOR], [x - 22, 120], [x - 10, 96], [x + 10, 96], [x + 22, 120], [x + 30, FLOOR]], ROCK, { round: 10, tex: 1, grain: 4, seed: x, bias: 0.1 });
    c.ellipse(x, 92, 12, 14, ROCK, { tex: 0.8, bias: 0.2 });
    c.ellipse(x, 98, 7, 8, ramp('#020206', '#04040a', '#06060e'), { edge: false });
    for (const d of [-3, 3]) c.glow(x + d, 97, 3, '#a850ff', 0.9);
    chain(c, x - 24, 134, x + 24, 134, 4, 26);
  }
  embers(c, 150, 92);
  return c;
}

/** A key of the Jailer's ring. */
function key(c, x, y, len, angle, colors = BRASS) {
  const dx = Math.cos(angle), dy = Math.sin(angle), at = (l, w = 0) => [x + dx * len * l - dy * w, y + dy * len * l + dx * w];
  c.ellipse(...at(0), len * 0.18, len * 0.18, colors, { tex: 0.4 });
  c.ellipse(...at(0), len * 0.08, len * 0.08, IRON, { edge: false });
  c.tube([at(0.16), at(0.4), at(0.7), at(1)], len * 0.06, len * 0.06, colors);
  for (const l of [0.78, 0.94]) c.tube([at(l), at(l, len * 0.1), at(l, len * 0.14), at(l, len * 0.2)], len * 0.045, len * 0.045, colors);
}

/**
 * The Jailer, as wide as the whole field. In the first shape he stands hooded with his chains gathered in both fists; in
 * the last his chest has burst, the portal burns in it and the chains fly loose, glowing.
 */
function jailer(last) {
  const c = new Fine(W, H, S);
  deep(c, 100);
  portal(c, 240, 98, 108, last ? 1 : 0.15);
  const hot = last ? 9 : 0;
  // Chains out to the four ends of the world.
  for (const [x, y, sag] of [[-12, 6, 30], [-12, 112, 26], [492, 6, 30], [492, 112, 26]]) {
    const hand = x < 240 ? [86, 140] : [394, 140];
    if (last) chain(c, hand[0], hand[1], x, y + (y < 50 ? 34 : -10), 7, -sag, IRON, hot);
    else chain(c, hand[0], hand[1], x, y, 7, sag * 0.4);
  }
  // Pauldrons like the gates of a keep, and the cloak that falls from them.
  c.poly([[132, 96], [348, 96], [372, 150], [356, 200], [392, 262], [334, 240], [316, 268], [278, 236], [240, 266], [202, 236], [164, 268], [146, 240], [88, 262], [124, 200], [108, 150]], ROBE, { round: 18, tex: 0.9, grain: 7, seed: 2 });
  for (let i = 0; i < 12; i++) c.line(150 + i * 16, 150 + noise(i, 4) * 20, 140 + i * 18 + noise(i, 5) * 8, 236 + noise(i, 6) * 18, '#06040c', 200);
  // Arms: thick as pillars, reaching wide.
  for (const d of [-1, 1]) {
    const sx = 240 + d * 92, hx = 240 + d * 154;
    c.tube([[sx, 112], [240 + d * 142, 100], [240 + d * 172, 122], [hx, 140]], 23, 15, SKIN, { tex: 0.7, grain: 4 });
    for (const [px, py] of [[240 + d * 130, 108], [240 + d * 156, 122]]) c.tube([[px - 6, py - 14], [px - 2, py - 6], [px + 2, py + 8], [px + 6, py + 16]], 4.5, 4.5, IRON);
    // The fist closed about the chains.
    c.ellipse(hx, 142, 19, 17, SKIN, { tex: 0.6 });
    for (let f = 0; f < 4; f++) c.tube([[hx - 14, 132 + f * 7], [hx - 4, 130 + f * 7], [hx + 6, 131 + f * 7], [hx + 14, 134 + f * 7]], 3.6, 3, SKIN, { bias: 0.1 });
    c.tube([[hx - d * 20, 130], [hx - d * 16, 138], [hx - d * 16, 148], [hx - d * 20, 156]], 5, 5, IRON);
    // Shoulder of plate with its row of spikes.
    for (let i = 0; i < 4; i++) spike(c, 240 + d * (70 + i * 20), 76 + i * 5, 270 + d * (8 + i * 12), 30 - i * 3, 7, IRON, { bias: 0.1 });
    const at = (u, v) => [240 + d * u, v];
    for (const [lift, out, bias] of [[24, 16, -0.08], [12, 8, 0.04], [0, 0, 0.16]]) {
      c.poly([at(52, 88 + lift), at(74, 68 + lift), at(108 + out, 66 + lift), at(138 + out, 84 + lift), at(150 + out, 108 + lift), at(128 + out, 102 + lift), at(104, 106 + lift), at(76, 100 + lift), at(54, 108 + lift)], IRON, { round: 9, tex: 0.6, grain: 4, seed: d + 3 + lift, bias });
      c.line(...at(75, 70 + lift), ...at(108 + out, 68 + lift), '#9a9ab4');
      c.line(...at(108 + out, 68 + lift), ...at(137 + out, 85 + lift), '#9a9ab4');
      for (const u of [66, 92, 118]) c.ellipse(...at(u, 97 + lift), 2, 2, BRASS, { bias: 0.3 });
    }
    // A face of iron is set into each.
    c.ellipse(...at(96, 84), 9, 10, ROCK, { tex: 0.5, bias: 0.25 });
    for (const e of [-3.5, 3.5]) c.glow(240 + d * 96 + e, 82, 3.5, '#ff7a14', 0.9);
    c.line(240 + d * 96 - 4, 89, 240 + d * 96 + 4, 89, '#050508');
    // A lantern with a soul in it hangs from each.
    const lx = 240 + d * 122;
    chain(c, lx, 116, lx, 168, 3.4);
    glow(c, lx, 180, 26, '#a850ff', 0.09);
    c.ellipse(lx, 180, 8, 11, VOID, { flat: 0.8, edge: false });
    for (const k of [-8, -3, 3, 8]) c.tube([[lx + k * 0.7, 168], [lx + k * 1.1, 175], [lx + k * 1.1, 185], [lx + k * 0.7, 192]], 0.8, 0.8, IRON);
    for (const py of [167, 192]) c.poly([[lx - 9, py], [lx + 9, py], [lx + 7, py + 4], [lx - 7, py + 4]], IRON, { round: 1.5, bias: 0.2 });
  }
  // The breast: a cage of ribs in iron.
  c.ellipse(240, 140, 50, 56, ROBE, { tex: 0.6, bias: -0.1 });
  if (last) {
    glow(c, 240, 138, 96, '#a850ff', 0.07, 12);
    c.ellipse(240, 138, 36, 42, VOID, { edge: false, flat: 0.85, tex: 1.2, grain: 7 });
    c.ellipse(240, 138, 15, 18, ramp('#e8c8ff', '#f4e8ff', '#ffffff'), { edge: false });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.2832;
      c.line(240 + Math.cos(a) * 30, 138 + Math.sin(a) * 36, 240 + Math.cos(a) * (60 + noise(i, 8) * 40), 138 + Math.sin(a) * (62 + noise(i, 9) * 40), '#e8c8ff', 150);
    }
    // The ribs torn outward.
    for (const d of [-1, 1]) for (let i = 0; i < 4; i++) c.tube([[240 + d * 46, 108 + i * 20], [240 + d * 58, 104 + i * 21], [240 + d * 70, 108 + i * 24], [240 + d * 74, 98 + i * 27]], 4.6, 1.4, IRON, { bias: 0.15 });
  } else {
    for (let i = 0; i < 5; i++) for (const d of [-1, 1]) c.tube([[240 + d * 46, 104 + i * 18], [240 + d * 34, 118 + i * 18], [240 + d * 16, 120 + i * 18], [240 + d * 3, 114 + i * 18]], 4.6, 3, IRON, { bias: 0.12 });
    c.tube([[240, 100], [240, 130], [240, 160], [240, 196]], 4.4, 4.4, IRON);
    // The heart behind them is a lock.
    glow(c, 240, 138, 34, '#ff7a14', 0.09);
    c.tube([[231, 136], [231, 118], [249, 118], [249, 136]], 3, 3, BRASS);
    c.poly([[226, 134], [254, 134], [256, 154], [240, 160], [224, 154]], BRASS, { round: 6, tex: 0.5 });
    c.ellipse(240, 143, 3.4, 3.4, HOT, { edge: false }); c.poly([[238.6, 144], [241.4, 144], [243, 153], [237, 153]], HOT, { edge: false, round: 1 });
  }
  // The ring of keys at his belt.
  chain(c, 180, 190, 300, 190, 6, 14);
  for (const d of [-1, 1]) {
    const x = 240 + d * 44, y = 214;
    chain(c, x, 196, x, y - 10, 4);
    for (let a = 0; a < 24; a++) c.tube([[x + Math.cos(a / 24 * 6.2832) * 11, y + Math.sin(a / 24 * 6.2832) * 11], [x + Math.cos((a + 0.35) / 24 * 6.2832) * 11, y + Math.sin((a + 0.35) / 24 * 6.2832) * 11], [x + Math.cos((a + 0.7) / 24 * 6.2832) * 11, y + Math.sin((a + 0.7) / 24 * 6.2832) * 11], [x + Math.cos((a + 1) / 24 * 6.2832) * 11, y + Math.sin((a + 1) / 24 * 6.2832) * 11]], 1.8, 1.8, BRASS);
    for (let i = -1; i <= 1; i++) key(c, x + i * 11, y + 14 - Math.abs(i) * 4, 32 - Math.abs(i) * 5, 1.5708 - i * 0.34);
  }
  // The hood, and in it nothing but a face of iron.
  c.poly([[240, 18], [268, 34], [282, 68], [278, 104], [258, 96], [240, 106], [222, 96], [202, 104], [198, 68], [212, 34]], ROBE, { round: 14, tex: 0.6, grain: 5, seed: 6, bias: 0.15 });
  c.ellipse(240, 66, 25, 32, ramp('#020106', '#04030a', '#06040e'), { edge: false });
  c.poly([[223, 54], [240, 46], [257, 54], [255, 80], [240, 94], [225, 80]], IRON, { round: 7, tex: 0.6 });
  c.line(240, 48, 240, 92, '#050508');
  for (const d of [-1, 1]) {
    const tone = last ? '#e8c8ff' : '#ffb040';
    glow(c, 240 + d * 9, 63, last ? 18 : 11, last ? '#a850ff' : '#ff7a14', 0.16);
    c.poly([[240 + d * 3, 63], [240 + d * 14, 58], [240 + d * 13, 65], [240 + d * 5, 67]], last ? VOID : HOT, { edge: false, round: 1, bias: 0.4 });
    c.dot(240 + d * 9, 63, tone);
  }
  for (let i = -2; i <= 2; i++) c.line(240 + i * 4.6, 76, 240 + i * 4, 86, '#050508');
  // The crown is keys that stand upright.
  for (let i = -3; i <= 3; i++) key(c, 240 + i * 10, 32 + Math.abs(i) * 3, 30 - Math.abs(i) * 3, -1.5708 + i * 0.17, last ? HOT : BRASS);
  if (last) for (let i = 0; i < 14; i++) {
    // Lengths of burst chain, flung away from the breast.
    const a = (i / 14) * 6.2832 + 0.2, far = 150 + noise(i, 70) * 80, long = 18 + noise(i, 71) * 22;
    const x = 240 + Math.cos(a) * far, y = 130 + Math.sin(a) * far * 0.55;
    chain(c, x, y, x + Math.cos(a + 0.5) * long, y + Math.sin(a + 0.5) * long, 3.6 + noise(i, 72) * 2, 3, IRON, i + 3);
  }
  embers(c, last ? 220 : 90, 93);
  return c;
}

const zoom = 2;
for (const [name, c] of [['1-broken-stair', brokenStair()], ['2-hanging-cells', hangingCells()], ['3-threshold', threshold()], ['4-jailer', jailer(false)], ['5-jailer-phase4', jailer(true)]]) {
  const big = new Uint8Array(c.w * zoom * c.h * zoom * 4);
  for (let y = 0; y < c.h * zoom; y++) for (let x = 0; x < c.w * zoom; x++) {
    const s = (Math.floor(y / zoom) * c.w + Math.floor(x / zoom)) * 4;
    big.set(c.px.subarray(s, s + 4), (y * c.w * zoom + x) * 4);
  }
  writeFileSync(`${out}/abyss-${name}.png`, png(c.w * zoom, c.h * zoom, big));
}
