// The Aether shop: the stall, the keeper behind its counter and an Aether crystal. Run with `node scripts/pixel/shop.mjs`;
// the pictures land in src/assets/shop. Give a folder as argument to also get them there enlarged, for looking at.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Canvas, noise, png, ramp } from './lib.mjs';

const [look] = process.argv.slice(2);
mkdirSync(new URL('../../src/assets/shop/', import.meta.url), { recursive: true });

function save(name, c, zoom = 1) {
  writeFileSync(fileURLToPath(new URL(`../../src/assets/shop/${name}.png`, import.meta.url)), png(c.w, c.h, c.px));
  if (!look) return;
  const big = new Uint8Array(c.w * zoom * c.h * zoom * 4);
  for (let y = 0; y < c.h * zoom; y++) for (let x = 0; x < c.w * zoom; x++) { const s = (Math.floor(y / zoom) * c.w + Math.floor(x / zoom)) * 4; big.set(c.px.subarray(s, s + 4), (y * c.w * zoom + x) * 4); }
  writeFileSync(`${look}/${name}.png`, png(c.w * zoom, c.h * zoom, big));
}

const rgb = (color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
const flat = (c, x0, y0, x1, y1, color, alpha = 255) => { const v = rgb(color); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) c.set(x, y, v, alpha); };
const box = (c, x0, y0, x1, y1, colors, opts = {}) => c.poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], colors, { round: 3, ...opts });

const WOOD = ramp('#0e0704', '#2a170c', '#432715', '#5e3a1f', '#85572f');
const DARKWOOD = ramp('#080403', '#180d07', '#271509', '#392010', '#4f2f19');
const STONE = ramp('#05090b', '#0f1d22', '#182d33', '#234047', '#345a60');
const GOLD = ramp('#1c1004', '#4e3608', '#7a5610', '#ae8222', '#e8c25a');
const IRON = ramp('#05050a', '#161724', '#26283a', '#3e4158', '#646a88');
const AETHER = ramp('#04202a', '#0b5566', '#1590a0', '#3fd0d8', '#c8fff6');
const RED = ramp('#1a0508', '#4a0f18', '#701a24', '#9a2a32', '#c84a48');
const PURPLE = ramp('#12081c', '#2c1446', '#43206a', '#5e3292', '#8656c0');
const GREEN = ramp('#06140a', '#10381c', '#1a5a2c', '#2a843e', '#56bc64');
const GLASS = ramp('#0a1a20', '#1c3c48', '#2e5c68', '#4c8c96', '#a4e0e0');
const PAGE = ramp('#3a2e1a', '#a89468', '#c8b684', '#e4d4a4', '#fbf0c8');
const COLOURS = [RED, PURPLE, GREEN, AETHER, GOLD];

// ------------------------------------------------------------------------------------------------------- the stall

const W = 960, H = 540, COUNTER = 398;
const hall = new Canvas(W, H);
flat(hall, 0, 0, W, H, '#081114');
for (let row = 0; row * 26 < H; row++) {
  for (let x = -noise(row, 3) * 50, i = 0; x < W; i++) {
    const w = 40 + noise(i, row) * 34, y = row * 26;
    box(hall, x + 1, y + 1, x + w - 1, y + 25, STONE, { tex: 0.55, grain: 5, seed: row * 29 + i, bias: (noise(row, i, 5) - 0.5) * 0.2 - 0.18 - Math.abs((x + w / 2) / W - 0.5) * 0.25 });
    x += w;
  }
}
for (let r = 210; r > 0; r -= 7) hall.glow(480, 240, r, '#1a8a90', 0.035);

// Shelves with flasks, books, scrolls and crystals.
function flask(x, y, s, colors) {
  hall.ellipse(x, y - 8 * s, 7 * s, 8 * s, colors, { tex: 0.15 });
  box(hall, x - 2.5 * s, y - 20 * s, x + 2.5 * s, y - 14 * s, GLASS, { round: 2 });
  box(hall, x - 3.5 * s, y - 23 * s, x + 3.5 * s, y - 20 * s, WOOD, { round: 1 });
  hall.dot(Math.round(x - 3 * s), Math.round(y - 11 * s), '#ffffff');
  hall.glow(x, y - 8 * s, 18 * s, '#8affe8', 0.06);
}
function shelf(x0, x1, y, seed) {
  box(hall, x0 - 6, y, x1 + 6, y + 9, WOOD, { round: 3, tex: 0.3, grain: 8, seed });
  for (const x of [x0 + 8, x1 - 8]) hall.poly([[x - 3, y + 9], [x + 3, y + 9], [x + 3, y + 26]], IRON, { round: 2 });
  for (let x = x0 + 12, i = 0; x < x1 - 10; i++) {
    const what = noise(i, seed, 2), colors = COLOURS[Math.floor(noise(seed, i, 3) * COLOURS.length)];
    if (what < 0.45) { flask(x, y, 0.9 + noise(i, seed, 4) * 0.5, colors); x += 24; }
    else if (what < 0.75) { for (let k = 0; k < 3; k++, x += 9) { const h = 22 + noise(k, i, seed) * 14; box(hall, x - 4, y - h, x + 4, y, COLOURS[(i + k) % 3], { round: 2 }); flat(hall, x - 3, Math.round(y - h + 5), x + 3, Math.round(y - h + 7), '#e8c25a'); } x += 8; }
    else if (what < 0.9) { box(hall, x - 10, y - 8, x + 10, y, PAGE, { round: 4 }); box(hall, x - 6, y - 15, x + 12, y - 8, PAGE, { round: 4 }); x += 30; }
    else { hall.poly([[x, y - 26], [x + 7, y - 13], [x, y], [x - 7, y - 13]], AETHER, { round: 5 }); hall.glow(x, y - 13, 24, '#3fd0d8', 0.14); x += 22; }
  }
}
for (const [y, seed] of [[118, 3], [186, 7], [254, 11], [322, 13]]) {
  shelf(24, 300, y, seed);
  shelf(660, 936, y, seed + 40);
}
// The arch of the stall, behind the keeper.
const arch = (half, top, foot) => [[480 - half, foot], [480 - half, top + half], ...Array.from({ length: 19 }, (_, i) => { const a = Math.PI + (i / 18) * Math.PI; return [480 + Math.cos(a) * half, top + half + Math.sin(a) * half]; }), [480 + half, foot]];
hall.poly(arch(132, 92, COUNTER), WOOD, { round: 8, tex: 0.35, seed: 9 });
hall.poly(arch(112, 112, COUNTER), ramp('#02080a', '#05161a', '#08242a', '#0c3238', '#124448'), { round: 3 });
for (let r = 110; r > 0; r -= 6) hall.glow(480, 270, r, '#2ac8c0', 0.035);
for (let i = 0; i < 60; i++) hall.set(380 + noise(i, 1) * 200, 160 + noise(1, i) * 200, rgb(noise(i, 7) < 0.3 ? '#e0fffa' : '#5ab8b4'), 210);
// The awning.
for (let i = 0; i < 16; i++) {
  const x = i * 60, colors = i % 2 ? RED : PAGE;
  hall.poly([[x, 0], [x + 60, 0], [x + 60, 46], [x, 46]], colors, { round: 6, tex: 0.25, seed: i, bias: -0.2 });
  hall.ellipse(x + 30, 46, 30, 16, colors, { tex: 0.25, seed: i, bias: -0.25 });
}
box(hall, 0, 0, 960, 12, DARKWOOD, { round: 3 });
for (const x of [318, 642]) {
  box(hall, x - 9, 40, x + 9, COUNTER, DARKWOOD, { round: 6, tex: 0.3, grain: 10, seed: x });
  for (let y = 52; y < 92; y += 6) hall.ellipse(x + (x < 480 ? 26 : -26), y, (y / 6) % 2 ? 1.4 : 3, 4, IRON);
}
// The counter.
box(hall, 0, COUNTER, W, COUNTER + 18, WOOD, { round: 5, tex: 0.35, grain: 9, seed: 21 });
flat(hall, 0, COUNTER + 18, W, H, '#150b05');
for (let x = 0, i = 0; x < W; x += 48, i++) box(hall, x + 2, COUNTER + 22, x + 46, H + 4, DARKWOOD, { round: 5, tex: 0.4, grain: 12, seed: i });
box(hall, 0, COUNTER + 40, W, COUNTER + 46, GOLD, { round: 2, bias: -0.25 });
// A cloth with the sign of the crystal hangs over its middle.
hall.poly([[408, COUNTER + 2], [552, COUNTER + 2], [552, COUNTER + 92], [480, COUNTER + 122], [408, COUNTER + 92]], ramp('#04161c', '#0a2c36', '#104450', '#18606c', '#2a8a90'), { round: 7, tex: 0.25 });
hall.poly([[480, COUNTER + 28], [498, COUNTER + 58], [480, COUNTER + 94], [462, COUNTER + 58]], AETHER, { round: 9 });
for (const [a, b] of [[408, COUNTER + 92], [552, COUNTER + 92]]) hall.line(a, b, 480, COUNTER + 122, '#e8c25a');
// What lies on it: coins, a pair of scales, a ledger.
for (const [x, n] of [[350, 4], [362, 6], [374, 3], [606, 5]]) for (let i = 0; i < n; i++) hall.ellipse(x, COUNTER - 2 - i * 3, 7, 3, GOLD);
box(hall, 578, COUNTER - 36, 581, COUNTER, IRON, { round: 1 }); box(hall, 560, COUNTER - 38, 599, COUNTER - 35, GOLD, { round: 1 });
for (const x of [562, 597]) { hall.line(x, COUNTER - 36, x - 7, COUNTER - 16, '#ae8222'); hall.line(x, COUNTER - 36, x + 7, COUNTER - 16, '#ae8222'); hall.ellipse(x, COUNTER - 15, 9, 3, GOLD); }
box(hall, 392, COUNTER - 9, 428, COUNTER, PURPLE, { round: 3 }); box(hall, 395, COUNTER - 8, 425, COUNTER - 4, PAGE, { round: 1 });
save('hall', hall, 2);

// ------------------------------------------------------------------------------------------------------ the keeper

// A hooded trader without a face: two lights in the dark of the hood.
const keeper = new Canvas(160, 170);
const CLOAK = ramp('#05121a', '#0d2a36', '#153e4c', '#1f5664', '#307a86');
keeper.poly([[20, 170], [32, 112], [52, 88], [108, 88], [128, 112], [140, 170]], CLOAK, { round: 20, tex: 0.25, grain: 9 });
keeper.ellipse(80, 62, 40, 46, CLOAK, { tex: 0.2, grain: 8 });
keeper.poly([[56, 24], [80, 2], [104, 24]], CLOAK, { round: 8 });
keeper.ellipse(80, 70, 27, 32, ramp('#010304', '#02080a', '#030c10', '#051216', '#08181e'), { flat: 0.4 });
keeper.tube([[52, 90], [62, 112], [98, 112], [108, 90]], 4, 4, GOLD);
keeper.ellipse(80, 112, 9, 11, GOLD); keeper.ellipse(80, 112, 5, 7, AETHER, { bias: 0.2 });
// Arms folded onto the counter, with gloved hands.
for (const s of [-1, 1]) {
  keeper.tube([[80 + s * 44, 108], [80 + s * 60, 140], [80 + s * 46, 158], [80 + s * 20, 156]], 13, 10, CLOAK);
  keeper.ellipse(80 + s * 14, 157, 11, 8, DARKWOOD);
  box(keeper, 80 + s * 26 - 4, 147, 80 + s * 26 + 4, 166, GOLD, { round: 3 });
}
save('keeper', keeper, 4);

// ------------------------------------------------------------------------------------------------------- a crystal

const crystal = new Canvas(24, 36);
crystal.poly([[12, 1], [22, 13], [12, 35], [2, 13]], AETHER, { round: 6 });
crystal.line(12, 2, 12, 33, '#c8fff6', 150);
crystal.line(3, 13, 21, 13, '#c8fff6', 110);
save('crystal', crystal, 6);
