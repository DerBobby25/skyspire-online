// The places of the third raid, the Chained Abyss: its three stretches, the camp, the arena before the portal and what
// else is seen there. Run with `node scripts/pixel/abyssScenes.mjs`; the pictures land in src/assets/raids/abyss. With
// a folder as argument they are also written there, enlarged.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Fine, noise, png, ramp, spike } from './lib.mjs';

const [out] = process.argv.slice(2);
const assets = new URL('../../src/assets/raids/abyss/', import.meta.url);
mkdirSync(assets, { recursive: true });
const W = 480, H = 270, FLOOR = 214, S = 4 / 3;

const ROCK = ramp('#04040c', '#0c0c1c', '#161830', '#232848', '#343c66');
const FAR = ramp('#141238', '#1c1a48', '#262458', '#302e68', '#3a3878');
const IRON = ramp('#050508', '#121218', '#22222e', '#3a3a4c', '#62627a');
const HOT = ramp('#3a0802', '#8a1e04', '#d84c08', '#ff9420', '#ffe08a');
const VOID = ramp('#12022a', '#32086a', '#6a18c0', '#a850ff', '#e8c8ff');
const ROBE = ramp('#06040c', '#100a1e', '#1c1234', '#2c1e4e', '#42306e');
const SKIN = ramp('#14161c', '#262a36', '#3c4252', '#585f72', '#7c8498');
const BONE = ramp('#14120f', '#4a4236', '#6e6450', '#948a6e', '#c4ba98');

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
  island(c, 240, FLOOR + 30, 452, 40, ROCK, seed);
  c.poly([[36, FLOOR], [444, FLOOR], [470, FLOOR + 31], [10, FLOOR + 31]], ROCK, { round: 3, tex: 1, grain: 5, seed: seed + 2, bias: 0.12 });
  for (let i = 1; i < 8; i++) c.line(36 + i * 51, FLOOR + 1, 10 + i * 57.5, FLOOR + 30, '#0c0c1c', 170);
  c.line(36, FLOOR, 444, FLOOR, '#6a6ab0');
  for (let i = 0; i < 24; i++) {
    let x = 40 + noise(i, seed, 2) * 400, y = FLOOR + 4 + noise(i, seed, 3) * 18;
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

/** Before the portal, where the Jailer is fought: the ring stands behind them, and nothing across it. */
function arena() {
  const c = new Fine(W, H, S);
  deep(c, 100);
  portal(c, 240, 108, 112, 0.1);
  slab(c, 24);
  for (const x of [30, 450]) {
    c.poly([[x - 22, FLOOR + 4], [x - 13, 60], [x, 44], [x + 13, 60], [x + 22, FLOOR + 4]], ROCK, { round: 9, tex: 1, grain: 4, seed: x, bias: 0.1 });
    for (let i = 0; i < 4; i++) { c.glow(x, 82 + i * 30, 6, '#a850ff', 0.7); c.line(x - 2, 80 + i * 30, x + 2, 84 + i * 30, '#e8c8ff'); }
    chain(c, x, 70, x + (x < 240 ? 70 : -70), -8, 5, 0, IRON, x);
  }
  return c;
}
/** Another world seen through a round opening: sky, far mountains, hills and a way leading in. */
function view(c, cx, cy, r) {
  const sky = ['#3a6ab8', '#5a94d8', '#8ac4f0', '#c4e8ff', '#fff4d0'].map(rgb);
  for (let py = Math.floor((cy - r) * S); py < (cy + r) * S; py++) for (let px = Math.floor((cx - r) * S); px < (cx + r) * S; px++) {
    const x = px / S, y = py / S, far = Math.hypot(x - cx, y - cy);
    if (far > r - noise(px, py) * 3) continue;
    const at = Math.max(0, Math.min(0.999, (y - (cy - r)) / (r * 1.1))) * (sky.length - 1), i = Math.floor(at);
    let color = sky[at - i > BAYER[(py & 3) * 4 + (px & 3)] ? Math.min(sky.length - 1, i + 1) : i];
    const peak = cy + 6 - Math.max(0, 30 - Math.abs(x - cx + 24) * 1.1) - Math.max(0, 22 - Math.abs(x - cx - 30)) + noise(Math.floor(x / 3), 1) * 3;
    const hill = cy + 18 + Math.sin((x - cx) / 17) * 6, near = cy + 34 + Math.sin((x - cx) / 23 + 2) * 7;
    if (y > peak) color = rgb(y < peak + 6 ? '#eaf4ff' : '#6a78b8');
    if (y > hill) color = rgb(noise(px, py) > 0.7 ? '#4ea034' : '#3c8a28');
    if (y > near) color = rgb(noise(px, py) > 0.7 ? '#2e7020' : '#245a18');
    // The way in, narrowing towards the hills.
    if (y > hill + 2 && Math.abs(x - cx - Math.sin((y - cy) / 9) * 8) < (y - hill) * 0.22) color = rgb('#d8b878');
    c.set(px, py, color);
  }
  c.ellipse(cx + 22, cy - 30, 8, 8, ramp('#ffd860', '#fff0a0', '#ffffe0'), { edge: false, flat: 0.9 });
}
/** Behind the fallen Jailer: the portal stands open, and another world lies in it. */
function beyond() {
  const c = new Fine(W, H, S);
  deep(c, 100);
  portal(c, 240, 108, 112, 1);
  view(c, 240, 108, 66);
  glow(c, 240, 108, 90, '#ffffff', 0.025);
  slab(c, 24);
  embers(c, 90, 94);
  return c;
}
/** The camp on a rock of its own: a tent of sailcloth, a fire bowl and room for the anvil. */
function camp() {
  const c = new Fine(W, H, S);
  deep(c, 110);
  for (const x of [70, 410]) chain(c, x, FLOOR + 6, x + (x < 240 ? -60 : 60), -10, 8, 0, IRON, x);
  slab(c, 25);
  const CLOTH = ramp('#14101c', '#261e34', '#3a2e4c', '#524268', '#6e5a88');
  c.poly([[52, FLOOR + 6], [108, 138], [164, FLOOR + 6]], CLOTH, { round: 6, tex: 1.1, grain: 3 });
  c.poly([[92, FLOOR + 6], [108, 166], [124, FLOOR + 6]], ramp('#040308', '#08060e', '#0e0a18'), { round: 2 });
  c.line(108, 138, 108, 126, '#948a6e'); c.poly([[108, 126], [128, 131], [108, 137]], ramp('#30081a', '#4c1028', '#6a1c38'), { round: 2 });
  // Those who sat here before left their things.
  c.ellipse(168, FLOOR + 8, 9, 10, ramp('#1a0e08', '#3a2012', '#5c3620', '#80502c'), { tex: 0.6 });
  for (const [x, y] of [[262, FLOOR + 22], [138, FLOOR + 24]]) c.tube([[x, y], [x + 8, y - 2], [x + 16, y - 1], [x + 24, y - 5]], 1.8, 1.8, BONE, { tex: 0.5 });
  glow(c, 200, FLOOR + 6, 80, '#ff7a14', 0.035);
  c.poly([[176, FLOOR + 12], [224, FLOOR + 12], [216, FLOOR + 24], [184, FLOOR + 24]], IRON, { round: 4, tex: 0.5 });
  embers(c, 70, 95);
  return c;
}
/** What is seen of the whole abyss before the first step into it. */
function splash() {
  const c = new Fine(W, H, S);
  deep(c, 96);
  portal(c, 240, 92, 52, 0.35);
  for (let i = 0; i < 15; i++) {
    const t = i / 14, x = 60 + t * 172 + Math.sin(i * 1.7) * 10, y = 250 - t * 118;
    island(c, x, y, 62 - t * 46, 16 - t * 9, t < 0.45 ? ROCK : FAR, i + 60, t < 0.3);
  }
  cell(c, 372, 84, 1.3, 7); cell(c, 428, 156, 1, 8); cell(c, 318, 46, 0.6, 9); cell(c, 92, 70, 0.8, 10);
  for (const [x0, y0, x1, y1] of [[-10, 40, 192, 96], [490, -10, 290, 94], [-10, 150, 196, 112], [490, 210, 284, 114]]) chain(c, x0, y0, x1, y1, 4, 14, IRON, x0 + y0 + 50);
  embers(c, 200, 96);
  return c;
}
/** One cell more has been filled. */
function gameover() {
  const c = new Fine(W, H, S);
  fade(c, 0, H, ['#010104', '#08061a', '#160c38', '#080418', '#010104']);
  for (let i = 0; i < 9; i++) { const x = 20 + noise(i, 80) * 440; chain(c, x, -10, x, 30 + noise(i, 81) * 190, 3, 0, FAR); }
  cell(c, 240, 150, 2.4, 11);
  for (const x of [96, 388]) cell(c, x, 74, 0.9, x);
  embers(c, 60, 97);
  return c;
}
/** Sparks and motes that drift over every place, on nothing. */
function drift() {
  const c = new Fine(W, H, S);
  embers(c, 70, 98);
  return c;
}
/** A length of chain straight down, for what is lowered into a fight. */
function hanging() {
  const c = new Fine(14, 270, S);
  chain(c, 7, -4, 7, 274, 5);
  return c;
}
/** The anvil at the camp, with its hammer. */
function anvil() {
  const c = new Fine(56, 44, S);
  c.poly([[5, 14], [50, 14], [45, 23], [34, 25], [39, 40], [14, 40], [19, 25], [12, 22]], IRON, { round: 4, tex: 0.4, bias: 0.15 });
  c.line(7, 14, 48, 14, '#b4b4cc');
  c.tube([[18, 11], [27, 8], [35, 5], [43, 3]], 1.6, 1.6, BONE);
  c.poly([[38, 0], [52, 6], [48, 13], [34, 7]], IRON, { round: 3, bias: 0.3 });
  return c;
}
/** The way on: a few steps adrift. */
function road() {
  const c = new Fine(64, 48, S);
  for (const [x, y, wide, seed] of [[18, 34, 30, 1], [36, 22, 24, 2], [50, 10, 16, 3]]) island(c, x, y, wide, 8, ROCK, seed, true);
  return c;
}
/** A warder who sat down for good, the map still in their lap. */
function mapfind() {
  const c = new Fine(96, 72, S);
  c.poly([[20, 66], [30, 30], [44, 22], [58, 30], [70, 66]], ramp('#08060e', '#161028', '#261c42', '#3a2c60'), { round: 8, tex: 1, grain: 3 });
  c.ellipse(44, 22, 11, 12, BONE, { tex: 0.4 });
  for (const d of [-1, 1]) c.ellipse(44 + d * 4.4, 23, 2.6, 2.8, ramp('#020106', '#04030a', '#06040e'), { edge: false });
  c.tube([[34, 40], [32, 52], [40, 56], [48, 52]], 2.4, 2, BONE);
  c.poly([[46, 46], [70, 40], [74, 50], [50, 57]], ramp('#3a2a14', '#6a5030', '#9a7c4c', '#c8a870'), { round: 3, tex: 0.6 });
  chain(c, 6, 62, 90, 68, 4);
  return c;
}

// ---- what the Jailer's four blows are made of ----
const BRASS = ramp('#3a2404', '#7a5008', '#c08a18', '#f0c040', '#fff0a8');
/** One jaw of a shackle large enough for a giant, open to the right; flipped, it is the other. */
function cuff() {
  const c = new Fine(130, 250, S);
  const curve = Array.from({ length: 9 }, (_, i) => { const a = Math.PI / 2 + (i / 8) * Math.PI; return [122 + Math.cos(a) * 92, 125 + Math.sin(a) * 110]; });
  c.tube(curve, 17, 17, IRON, { tex: 0.7, grain: 3 });
  c.tube(curve.map(([x, y]) => [x + 5, y]), 5, 5, IRON, { tex: 0.3 });
  for (let i = 0; i < 9; i++) {
    const [x, y] = curve[i];
    c.ellipse(x, y, 6, 6, BRASS);
    if (i && i < 8) spike(c, x + (x - 122) * 0.12, y + (y - 125) * 0.1, (Math.atan2(125 - y, x - 122) * 180) / Math.PI, 26, 8, IRON);
  }
  for (const y of [15, 235]) { c.poly([[104, y - 16], [128, y - 10], [128, y + 10], [104, y + 16]], IRON, { round: 6 }); c.ellipse(118, y, 6, 6, BRASS); }
  c.glow(36, 125, 34, '#a850ff', 0.45);
  return c;
}
/** A chain as thick as a man, straight down. */
function bigchain() {
  const c = new Fine(46, 300, S);
  chain(c, 23, -10, 23, 310, 17, 0, IRON, 7);
  return c;
}
/** What hangs at the end of one: a ball of iron, all thorns. */
function weight() {
  const c = new Fine(80, 86, S);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 360; spike(c, 40 + Math.cos((a * Math.PI) / 180) * 24, 46 - Math.sin((a * Math.PI) / 180) * 24, a, 18, 10, IRON); }
  c.ellipse(40, 46, 26, 26, IRON, { tex: 1, grain: 3 });
  c.ellipse(40, 16, 8, 9, BRASS);
  for (const d of [-1, 1]) { c.glow(40 + d * 9, 42, 8, '#ff7a14', 0.9); c.ellipse(40 + d * 9, 42, 4, 3, HOT, { edge: false }); }
  return c;
}
/** The cage that is the sentence. */
function bigcage() {
  const c = new Fine(300, 260, S);
  c.poly([[20, 56], [90, 22], [150, 8], [210, 22], [280, 56]], IRON, { round: 10, tex: 0.8 });
  c.ellipse(150, 8, 14, 10, BRASS);
  for (let x = 34; x <= 266; x += 29) { c.tube([[x, 58], [x, 120], [x, 190], [x, 244]], 5, 5, IRON, { tex: 0.5 }); spike(c, x, 246, 270, 14, 9, IRON); }
  for (const y of [58, 232]) c.poly([[18, y - 8], [282, y - 8], [282, y + 8], [18, y + 8]], IRON, { round: 4, tex: 0.6 });
  for (let x = 34; x <= 266; x += 29) for (const y of [58, 232]) c.ellipse(x, y, 4, 4, BRASS);
  return c;
}
/** The lock that shuts it, its keyhole burning. */
function biglock() {
  const c = new Fine(110, 130, S);
  c.tube([[30, 62], [30, 18], [80, 18], [80, 62]], 10, 10, IRON, { tex: 0.4, bias: 0.2 });
  c.poly([[12, 54], [98, 54], [102, 112], [84, 126], [26, 126], [8, 112]], BRASS, { round: 14, tex: 0.8, grain: 3 });
  for (const [x, y] of [[20, 64], [90, 64], [22, 112], [88, 112]]) c.ellipse(x, y, 4, 4, BRASS, { bias: 0.3 });
  c.glow(55, 84, 26, '#c56bff', 1);
  c.ellipse(55, 80, 10, 10, VOID, { edge: false, flat: 0.8 });
  c.poly([[50, 82], [60, 82], [65, 108], [45, 108]], VOID, { flat: 0.8, edge: false });
  return c;
}
/** The world torn open: a jagged wound full of the void. */
function rift() {
  const c = new Fine(480, 190, S);
  const edge = (sign, grow) => Array.from({ length: 21 }, (_, i) => {
    const t = i / 20, wide = Math.sin(t * Math.PI);
    return [t * 480, 95 + Math.sin(t * 9) * 12 + sign * (wide * (38 + noise(i, sign + 40) * 36) + (i % 2) * wide * 16 + grow)];
  });
  const shape = (grow) => [...edge(-1, grow), ...edge(1, grow).reverse()];
  c.poly(shape(10), VOID, { round: 10, tex: 2, grain: 6, bias: 0.35 });
  c.poly(shape(0), ramp('#000000', '#04010c', '#0c0222', '#1c0648', '#3a0c80'), { round: 30, tex: 1.6, grain: 9, edge: false });
  for (let i = 0; i < 90; i++) c.glow(40 + noise(i, 60) * 400, 70 + noise(i, 61) * 52, 1.5 + noise(i, 62) * 3, '#d8b0ff', 0.9);
  for (const [x, y] of [[196, 92], [284, 92]]) { glow(c, x, y, 34, '#c56bff', 0.4, 5); c.poly([[x - 20, y - 2], [x, y - 9], [x + 20, y + (x < 240 ? 6 : -6)], [x, y + 5]], VOID, { flat: 0.95, bias: 0.6, edge: false }); }
  return c;
}
/** A hand of the void on its way out of it, reaching to the left. */
function claw() {
  const c = new Fine(150, 90, S);
  c.tube([[152, 46], [110, 30], [80, 58], [56, 46]], 13, 9, VOID, { tex: 1, grain: 3 });
  for (const [i, [x, y]] of [[8, 14], [2, 40], [6, 66], [34, 82]].entries()) c.tube([[58, 46], [42, 30 + i * 14], [26, y - 4], [x, y]], 7, 0.8, VOID, { tex: 0.6 });
  c.ellipse(56, 46, 15, 14, VOID, { bias: 0.2 });
  c.glow(56, 46, 22, '#c56bff', 0.7);
  return c;
}
/** A broken piece of a link, to be thrown about. */
function shard() {
  const c = new Fine(22, 16, S);
  c.tube([[3, 12], [5, 3], [15, 2], [19, 8]], 3, 1.6, IRON, { bias: 0.35 });
  return c;
}

const zoom = 2;
for (const [name, c] of Object.entries({ stair: brokenStair(), cells: hangingCells(), threshold: threshold(), arena: arena(), opened: beyond(), abysscamp: camp(), abysssplash: splash(), abyssgameover: gameover(), motes: drift(), hanging: hanging(), anvil: anvil(), abyssroad: road(), mapfind: mapfind(), 'blow-cuff': cuff(), 'blow-chain': bigchain(), 'blow-weight': weight(), 'blow-cage': bigcage(), 'blow-lock': biglock(), 'blow-rift': rift(), 'blow-claw': claw(), 'blow-shard': shard() })) {
  writeFileSync(fileURLToPath(new URL(`${name}.png`, assets)), png(c.w, c.h, c.px));
  if (!out) continue;
  const big = new Uint8Array(c.w * zoom * c.h * zoom * 4);
  for (let y = 0; y < c.h * zoom; y++) for (let x = 0; x < c.w * zoom; x++) {
    const s = (Math.floor(y / zoom) * c.w + Math.floor(x / zoom)) * 4;
    big.set(c.px.subarray(s, s + 4), (y * c.w * zoom + x) * 4);
  }
  writeFileSync(`${out}/place-${name}.png`, png(c.w * zoom, c.h * zoom, big));
}
