// The hall behind the skill tree: a library on the left, a place to train on the right, and between them a great
// window out onto the tower. Run with `node scripts/pixel/study.mjs`; the picture lands in src/assets/study. Give a
// file name as argument to also get it there enlarged, for looking at.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Canvas, dome, flame, noise, png, ramp, spike } from './lib.mjs';

const W = 960, H = 540, FLOOR = 414;
const c = new Canvas(W, H);

const WOOD = ramp('#0d0705', '#24140d', '#3a2116', '#573321', '#7c4c2e');
const DARKWOOD = ramp('#080403', '#170d09', '#23140d', '#341f14', '#472b1b');
const PALEWOOD = ramp('#1a0f08', '#4a2f1a', '#6e4a28', '#96693a', '#bd8f52');
const STONE = ramp('#0b0c12', '#232734', '#323848', '#465064', '#5f6b82');
const TRIM = ramp('#0b0c12', '#2e3342', '#434a5e', '#5d667e', '#7e89a2');
const IRON = ramp('#08090c', '#1d212a', '#333a48', '#545e72', '#8a96ac');
const STEEL = ramp('#141820', '#4a566a', '#7888a0', '#a8b8cc', '#e4f0fa');
const GOLD = ramp('#2a1804', '#6e460a', '#a8741a', '#dcaa38', '#ffe694');
const STRAW = ramp('#241804', '#6e5214', '#98742a', '#c29c44', '#e8c870');
const RED = ramp('#1a0508', '#4c0f16', '#701a20', '#962a2c', '#be4a3c');
const BLUE = ramp('#060c1c', '#122a54', '#1c3f78', '#2c5aa0', '#4c82c8');
const CLOTH = ramp('#241e14', '#5e5440', '#857a60', '#aca084', '#d4c8a8');
const PAGE = ramp('#3a2e1a', '#a89468', '#c8b684', '#e4d4a4', '#fbf0c8');
const BOOKS = [
  ['#1c0608', '#4c121a', '#701e24', '#962e30', '#c05048'], ['#04120c', '#10392a', '#1a5640', '#287858', '#48a078'],
  ['#080c20', '#18244e', '#253674', '#384e9c', '#5c74c4'], ['#1c1004', '#4e3010', '#764a18', '#a06a24', '#c89440'],
  ['#140820', '#36184c', '#52266e', '#723a94', '#9c60bc'], ['#14100c', '#3a302a', '#564a40', '#766858', '#9c8c78'],
].map((r) => ramp(...r));
const FIRE = ramp('#7a1c04', '#d8480f', '#ff8a1f', '#ffc44a', '#fff2b8');

const boxOn = (c, x0, y0, x1, y1, colors, opts = {}) => c.poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], colors, { round: 3, ...opts });
const box = (...args) => boxOn(c, ...args);
const flat = (...args) => flatOn(c, ...args);
const flatOn = (c, x0, y0, x1, y1, color, alpha = 255) => {
  const rgb = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) c.set(x, y, rgb, alpha);
};

// ------------------------------------------------------------------------------------------------- the library

// Panelled wood.
flat(0, 0, 410, FLOOR, '#1c110c');
for (let x = 0; x < 410; x += 26) box(x, 0, x + 25, FLOOR, DARKWOOD, { round: 4, tex: 0.5, grain: 9, seed: x, bias: (noise(x, 1) - 0.5) * 0.2 });

/** A bookcase with its shelves full. */
function bookcase(x0, x1, top, seed) {
  box(x0 - 9, top - 14, x1 + 9, FLOOR, WOOD, { round: 5, tex: 0.45, grain: 8, seed });
  box(x0 - 14, top - 22, x1 + 14, top - 10, WOOD, { round: 4, bias: 0.12 });
  box(x0 - 11, top - 28, x1 + 11, top - 21, WOOD, { round: 3 });
  flat(x0, top, x1, FLOOR - 12, '#0e0705');
  for (let y = top, row = 0; y + 40 <= FLOOR - 12; y += 46, row++) {
    const foot = Math.min(FLOOR - 16, y + 40);
    for (let x = x0 + 2, i = 0; x < x1 - 4; i++) {
      const n = noise(i + seed, row), colors = BOOKS[Math.floor(noise(row, i + seed, 3) * BOOKS.length)];
      if (n < 0.06) {
        // A gap, with a skull, a flask or a scroll in it.
        const what = noise(i, seed, 9);
        if (what < 0.33) { c.ellipse(x + 8, foot - 7, 6, 6, PAGE); box(x + 4, foot - 4, x + 12, foot, PAGE, { round: 2 }); flat(x + 5, foot - 9, x + 7, foot - 6, '#140a06'); flat(x + 10, foot - 9, x + 12, foot - 6, '#140a06'); }
        else if (what < 0.66) { c.ellipse(x + 8, foot - 7, 6, 7, what < 0.5 ? BLUE : RED); box(x + 6, foot - 19, x + 10, foot - 12, IRON, { round: 2 }); c.dot(x + 6, foot - 10, '#dcecff'); c.glow(x + 8, foot - 7, 12, what < 0.5 ? '#4c9cff' : '#ff5a4a', 0.35); }
        else for (let k = 0; k < 3; k++) { c.ellipse(x + 3 + k * 6, foot - 4 - (k === 1 ? 6 : 0), 3.4, 3.4, PAGE); c.dot(x + 3 + k * 6, foot - 4 - (k === 1 ? 6 : 0), '#6a5630'); }
        x += 20;
        continue;
      }
      const w = 5 + Math.floor(noise(i, row + seed, 5) * 5), h = 24 + Math.floor(noise(row + seed, i, 7) * 14);
      if (n > 0.93 && x + 20 < x1) { c.poly([[x, foot], [x + 13, foot - h + 4], [x + 13 + w, foot - h + 11], [x + w, foot]], colors, { round: 3 }); x += w + 14; continue; }
      box(x, foot - h, x + w, foot, colors, { round: 3 });
      flat(x + 1, foot - h + 4, x + w, foot - h + 6, '#dcaa38', 190);
      if (w > 6) flat(x + 2, foot - Math.floor(h / 2), x + w - 1, foot - Math.floor(h / 2) + 3, '#e4d4a4', 150);
      flat(x + 1, foot - 5, x + w, foot - 4, '#dcaa38', 140);
      x += w + 1;
    }
    box(x0 - 2, foot, x1 + 2, foot + 6, WOOD, { round: 2, bias: 0.1 });
    // The shadow under the shelf above.
    flat(x0, y - 0, x1, y + 4, '#000000', 110);
  }
  box(x0 - 14, FLOOR - 14, x1 + 14, FLOOR + 2, WOOD, { round: 4, tex: 0.4 });
}
bookcase(14, 108, 96, 1);
bookcase(140, 250, 62, 40);
bookcase(282, 372, 110, 90);

// A ladder leaning on its rail.
box(132, 118, 262, 123, GOLD, { round: 2, bias: -0.15 });
for (const dx of [0, 30]) c.tube([[176 + dx, 120], [164 + dx, 220], [150 + dx, 310], [132 + dx, FLOOR + 4]], 3.6, 3.6, PALEWOOD);
for (let y = 142; y < FLOOR - 8; y += 25) { const x = 176 - ((y - 120) / 296) * 44; box(x + 2, y, x + 28, y + 5, PALEWOOD, { round: 2 }); }
for (const dx of [0, 30]) c.ellipse(176 + dx, 120, 5, 5, IRON);

/** A candle with its flame and light. */
function candle(x, y, h = 14, s = 1) {
  c.glow(x, y - h - 6, 34 * s, '#ffb04a', 0.16);
  box(x - 2.5 * s, y - h, x + 2.5 * s, y, PAGE, { round: 2 });
  flame(c, x, y - h - 1, 3.4 * s, 12 * s, 0, x, FIRE);
}
/** A lantern hanging on a chain. */
function chain(x, y0, y1) { for (let y = y0, i = 0; y < y1; y += 6, i++) c.ellipse(x, y + 3, i % 2 ? 1.4 : 3, 4, IRON); }
function chandelier(x, y) {
  chain(x - 34, 0, y - 16); chain(x + 34, 0, y - 16);
  c.glow(x, y - 8, 90, '#ffb04a', 0.1);
  c.tube([[x - 46, y - 8], [x - 30, y + 10], [x + 30, y + 10], [x + 46, y - 8]], 3, 3, GOLD);
  for (const dx of [-46, -20, 20, 46]) { const cy = y + (Math.abs(dx) > 30 ? -8 : 5); box(x + dx - 6, cy - 3, x + dx + 6, cy, GOLD, { round: 2 }); candle(x + dx, cy - 3, 9, 0.8); }
}

// A reading desk, what lies on it and a stool.
const desk = new Canvas(W, H);
{
  const c = desk;
boxOn(c, 276, 372, 392, 381, PALEWOOD, { round: 3, tex: 0.3 });
for (const x of [284, 376]) boxOn(c, x, 381, x + 8, FLOOR + 22, WOOD, { round: 3 });
boxOn(c, 292, 383, 376, 396, WOOD, { round: 2 }); c.ellipse(334, 390, 3, 3, GOLD);
c.poly([[302, 371], [304, 359], [320, 362], [322, 371]], PAGE, { round: 3 }); c.poly([[322, 371], [324, 362], [340, 359], [342, 371]], PAGE, { round: 3, bias: -0.08 });
for (let i = 0; i < 3; i++) { flatOn(c, 306, 363 + i * 3, 318, 364 + i * 3, '#4a3a24'); flatOn(c, 326, 363 + i * 3, 338, 364 + i * 3, '#4a3a24'); }
c.ellipse(356, 368, 5, 4, BLUE); c.tube([[357, 366], [362, 354], [368, 346], [376, 342]], 1, 2.6, CLOTH);
c.glow(289, 347, 34, '#ffb04a', 0.16); boxOn(c, 286.5, 353, 291.5, 371, PAGE, { round: 2 }); flame(c, 289, 352, 3.4, 12, 0, 289, FIRE); boxOn(c, 283, 369, 295, 373, GOLD, { round: 2 });
for (let i = 0; i < 3; i++) boxOn(c, 364 - i, 366 - i * 5, 386 + i, 371 - i * 5, BOOKS[i * 2], { round: 2 });
boxOn(c, 252, 396, 272, 402, PALEWOOD, { round: 3 }); for (const x of [254, 266]) boxOn(c, x, 402, x + 4, FLOOR + 20, WOOD, { round: 2 });

}
// Laid in a little to the left, clear of the column.
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (desk.px[i + 3]) c.set(x - 34, y, [desk.px[i], desk.px[i + 1], desk.px[i + 2]], desk.px[i + 3]); }

// Books piled on the floor, and a globe.
const pile = (x, y, n, seed) => { for (let i = 0; i < n; i++) { const w = 26 + noise(i, seed) * 14, dx = (noise(seed, i) - 0.5) * 9, col = BOOKS[Math.floor(noise(i, seed, 4) * 6)]; box(x + dx, y - (i + 1) * 8, x + dx + w, y - i * 8, col, { round: 2 }); flat(Math.round(x + dx + w - 7), y - (i + 1) * 8 + 2, Math.round(x + dx + w - 1), y - i * 8 - 1, '#e4d4a4'); } };
pile(14, FLOOR + 30, 4, 2); pile(50, FLOOR + 40, 2, 7); pile(194, FLOOR + 30, 3, 11);
c.ellipse(84, 384, 25, 25, BLUE, { tex: 0.3 });
for (const [x, y, rx, ry] of [[76, 374, 9, 7], [92, 388, 10, 6], [80, 398, 6, 4], [96, 370, 5, 4]]) c.ellipse(x, y, rx, ry, BOOKS[1], { edge: false, tex: 0.6 });
c.tube([[84, 354], [120, 362], [120, 408], [86, 414]], 2, 2, GOLD);
box(81, 410, 87, 428, WOOD, { round: 2 }); box(66, 426, 102, 433, WOOD, { round: 3 });

chandelier(126, 62);

// ------------------------------------------------------------------------------------------------- the training hall

// Masonry.
flat(550, 0, W, FLOOR, '#171a23');
for (let row = 0; row * 24 < FLOOR; row++) {
  for (let x = 540 - noise(row, 3) * 40, i = 0; x < W; i++) {
    const w = 36 + noise(i, row) * 30, y = row * 24;
    box(Math.max(550, x + 1), y + 1, x + w - 1, Math.min(FLOOR, y + 23), STONE, { tex: 0.6, grain: 4, seed: row * 31 + i, bias: (noise(row, i, 5) - 0.5) * 0.24 - 0.06 });
    x += w;
  }
}
// Timbers that hold the roof.
for (const x of [566, 946]) { box(x - 11, 0, x + 11, FLOOR, WOOD, { round: 7, tex: 0.5, grain: 9, seed: x }); for (const y of [60, 360]) { box(x - 14, y, x + 14, y + 9, IRON, { round: 3 }); c.ellipse(x, y + 4, 2, 2, GOLD); } }
box(550, 40, W, 54, WOOD, { round: 5, tex: 0.5, grain: 9 });

function torch(x, y) {
  c.glow(x, y - 16, 52, '#ff8a2a', 0.17);
  box(x - 3, y, x + 3, y + 26, DARKWOOD, { round: 2 });
  box(x - 7, y - 4, x + 7, y + 3, IRON, { round: 2 });
  flame(c, x, y - 2, 8, 26, 0, x, FIRE);
  box(x - 5, y + 16, x + 5, y + 20, IRON, { round: 2 });
}
torch(604, 190); torch(912, 190);

/** A banner with crossed swords on it. */
function banner(x, colors) {
  box(x - 30, 72, x + 30, 79, IRON, { round: 2 });
  c.poly([[x - 24, 78], [x + 24, 78], [x + 24, 188], [x, 172], [x - 24, 188]], colors, { round: 6, tex: 0.3 });
  for (const d of [-1, 1]) { c.tube([[x + d * 14, 140], [x + d * 4, 126], [x - d * 6, 112], [x - d * 14, 100]], 2.2, 1.4, GOLD); box(x + d * 12 - 5, 132, x + d * 12 + 5, 136, GOLD, { round: 2 }); }
  flat(x - 22, 82, x + 22, 85, '#dcaa38');
}
banner(646, RED); banner(872, BLUE);

const sword = (x, y, len, down = false) => {
  const s = down ? -1 : 1;
  c.poly([[x - 3, y], [x + 3, y], [x + 2.4, y - s * len], [x, y - s * (len + 7)], [x - 2.4, y - s * len]], STEEL, { round: 2.5 });
  c.line(x, y - s * 3, x, y - s * len, '#e4f0fa', 200);
  box(x - 8, y - 2, x + 8, y + 2, GOLD, { round: 2 }); box(x - 2, y + (down ? -15 : 2), x + 2, y + (down ? -2 : 15), DARKWOOD, { round: 2 }); c.ellipse(x, y + s * 17, 3, 3, GOLD);
};
const axe = (x, y0, y1) => {
  box(x - 2.4, y0, x + 2.4, y1, PALEWOOD, { round: 2 });
  for (const d of [-1, 1]) c.poly([[x + d * 2, y0 + 6], [x + d * 17, y0 - 4], [x + d * 21, y0 + 12], [x + d * 17, y0 + 28], [x + d * 2, y0 + 18]], STEEL, { round: 5 });
  box(x - 4, y0 + 7, x + 4, y0 + 17, IRON, { round: 2 });
};
const spear = (x, y0, y1) => { box(x - 1.8, y0, x + 1.8, y1, PALEWOOD, { round: 1.5 }); spike(c, x, y0 + 1, 270, 19, 5, STEEL); box(x - 3.5, y0, x + 3.5, y0 + 5, IRON, { round: 2 }); flat(x - 2, y0 + 6, x + 3, y0 + 12, '#962a2c'); };

// The weapon rack in the middle of the wall.
for (const x of [693, 815]) box(x, 196, x + 9, 372, DARKWOOD, { round: 3 });
for (const y of [218, 320]) box(686, y, 832, y + 9, WOOD, { round: 3, tex: 0.3 });
spear(710, 190, 370); sword(734, 300, 74); axe(764, 224, 362); sword(794, 300, 66); spear(810, 204, 370);
box(684, 368, 834, 380, WOOD, { round: 3 });

/** A round shield on the wall. */
function shield(x, y, r, colors) {
  c.ellipse(x, y, r, r, IRON);
  c.ellipse(x, y, r - 4, r - 4, colors, { tex: 0.25 });
  c.line(x - r + 5, y, x + r - 5, y, '#0b0c12'); c.line(x, y - r + 5, x, y + r - 5, '#0b0c12');
  c.ellipse(x, y, 6, 6, GOLD);
  for (let i = 0; i < 8; i++) c.ellipse(x + Math.cos(i * 0.785) * (r - 2), y + Math.sin(i * 0.785) * (r - 2), 1.6, 1.6, STEEL);
}
shield(712, 130, 24, RED); shield(808, 130, 24, BLUE);
sword(752, 154, 62); sword(768, 92, 62, true); shield(760, 124, 19, PALEWOOD);

/** A dummy of straw and sacking on a post, much beaten. */
function dummy(x, y, helmet) {
  for (const d of [-1, 1]) c.tube([[x, y - 24], [x + d * 8, y - 14], [x + d * 16, y - 6], [x + d * 24, y + 2]], 4, 4, DARKWOOD);
  box(x - 5, y - 96, x + 5, y, WOOD, { round: 3 });
  box(x - 34, y - 92, x + 34, y - 84, WOOD, { round: 3 });
  for (const d of [-1, 1]) for (let k = -2; k <= 2; k++) c.line(x + d * 33, y - 88, x + d * (42 + Math.abs(k)), y - 88 + k * 4, '#c29c44');
  c.poly([[x - 17, y - 100], [x + 17, y - 100], [x + 20, y - 72], [x + 14, y - 42], [x - 14, y - 42], [x - 20, y - 72]], STRAW, { round: 11, tex: 0.9, grain: 3, seed: x });
  for (const py of [y - 76, y - 52]) box(x - 19, py, x + 19, py + 5, DARKWOOD, { round: 2 });
  c.ellipse(x, y - 116, 13, 15, CLOTH, { tex: 0.5 });
  for (const d of [-5, 5]) { c.line(x + d - 2, y - 120, x + d + 2, y - 116, '#241e14'); c.line(x + d + 2, y - 120, x + d - 2, y - 116, '#241e14'); }
  c.line(x - 4, y - 108, x + 4, y - 108, '#241e14');
  if (helmet) { c.poly(dome(x, y - 120, 16, 15), IRON, { round: 6 }); box(x - 17, y - 122, x + 17, y - 117, IRON, { round: 2, bias: 0.15 }); spike(c, x, y - 134, 270, 9, 3, GOLD); }
  // Cuts and a stuck arrow.
  c.line(x - 10, y - 88, x + 6, y - 66, '#4a340c'); c.line(x - 9, y - 88, x + 7, y - 66, '#f4dc90', 170);
  for (let k = 0; k < 6; k++) c.line(x - 14 + k * 5, y - 43, x - 16 + k * 5 + noise(k, x) * 4, y - 34, '#c29c44');
}
dummy(636, 428, true);
dummy(872, 446, false);
c.tube([[874, 362], [884, 357], [896, 352], [908, 346]], 1.1, 1.1, PALEWOOD); for (const d of [-4, 4]) c.line(908, 346, 914, 346 + d, '#d4c8a8');

/** An archery target on its stand. */
function target(x, y, r) {
  for (const d of [-1, 1]) c.tube([[x, y], [x + d * 8, y + 20], [x + d * 16, y + 40], [x + d * 24, FLOOR + 8]], 3, 3, WOOD);
  c.ellipse(x, y, r, r, STRAW, { tex: 0.8, grain: 3 });
  for (const [k, colors] of [[0.8, CLOTH], [0.6, RED], [0.4, CLOTH], [0.2, RED]]) c.ellipse(x, y, r * k, r * k, colors, { flat: 0.55 });
  for (const [dx, dy] of [[3, -2], [-9, 8], [13, 12]]) { c.tube([[x + dx, y + dy], [x + dx + 6, y + dy - 4], [x + dx + 12, y + dy - 8], [x + dx + 19, y + dy - 12]], 1, 1, PALEWOOD); for (const k of [-3, 3]) c.line(x + dx + 19, y + dy - 12, x + dx + 24, y + dy - 12 + k, '#4c82c8'); }
}
target(912, 316, 28);

// A rack of weights and a bench.
for (const x of [704, 738]) { c.ellipse(x, 402, 12, 12, IRON); c.ellipse(x, 402, 4, 4, STONE); box(x - 3, 383, x + 3, 392, IRON, { round: 2 }); }
box(766, 396, 826, 402, PALEWOOD, { round: 3 }); for (const x of [770, 816]) box(x, 402, x + 6, FLOOR + 6, WOOD, { round: 2 });
c.poly([[774, 396], [780, 386], [806, 386], [812, 396]], CLOTH, { round: 5, tex: 0.4 });

// ------------------------------------------------------------------------------------------------- the window between

const MID = 480, SPRING = 176;
flat(398, 0, 562, FLOOR, '#171a23');
for (let row = 0; row * 24 < FLOOR; row++) for (let x = 398 - (row % 2) * 20; x < 562; x += 40) box(Math.max(398, x + 1), row * 24 + 1, Math.min(562, x + 39), Math.min(FLOOR, row * 24 + 23), STONE, { tex: 0.6, grain: 4, seed: row * 7 + x, bias: -0.14 + (noise(row, x, 5) - 0.5) * 0.2 });
const arch = (hw, rise) => [[MID - hw, FLOOR], ...dome(MID, SPRING, hw, rise, 32), [MID + hw, FLOOR]];
c.poly(arch(92, 132), TRIM, { round: 9, tex: 0.6 });
for (let i = 0; i < 13; i++) { const a = Math.PI * (1 + i / 13); c.line(MID + Math.cos(a) * 76, SPRING + Math.sin(a) * 114, MID + Math.cos(a) * 92, SPRING + Math.sin(a) * 132, '#0b0c12'); }
// The evening sky outside.
const SKY = ['#0c1030', '#162050', '#243470', '#3a4a8c', '#5c609c', '#8a70a0', '#c08494', '#eaa486'];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const inside = (x, y) => Math.abs(x - MID) < 76 && y < FLOOR - 24 && (y >= SPRING || ((x - MID) / 76) ** 2 + ((y - SPRING) / 114) ** 2 < 1);
for (let y = SPRING - 116; y < FLOOR - 24; y++) for (let x = MID - 76; x <= MID + 76; x++) {
  if (!inside(x, y)) continue;
  const at = Math.max(0, Math.min(SKY.length - 1.001, ((y - 62) / 328) * (SKY.length - 1)));
  c.dot(x, y, SKY[Math.floor(at) + (at % 1 > BAYER[(y & 3) * 4 + (x & 3)] ? 1 : 0)]);
}
for (let i = 0; i < 40; i++) { const x = Math.round(MID - 74 + noise(i, 1) * 148), y = Math.round(70 + noise(i, 2) * 130); if (inside(x, y)) c.dot(x, y, noise(i, 3) < 0.7 ? '#c8d4ff' : '#ffffff'); }
c.glow(516, 130, 22, '#fff0c8', 0.35); c.ellipse(516, 130, 10, 10, PAGE, { flat: 0.95 });
// Far mountains, and the spire among the clouds.
const FAR = ramp('#20244c', '#2a2e5c', '#343868', '#3e4274', '#4c5084');
c.poly([[404, 392], [404, 322], [428, 292], [446, 316], [470, 298], [504, 330], [528, 286], [556, 318], [556, 392]], FAR, { round: 8, tex: 0.3, edge: false });
const SPIRE = ramp('#14163a', '#22264e', '#343a68', '#4c5486', '#7078a8');
for (const [y0, y1, hw] of [[300, 390, 15], [236, 300, 12], [184, 236, 9], [146, 184, 6]]) {
  box(462 - hw, y0, 462 + hw, y1, SPIRE, { round: 5 });
  box(462 - hw - 3, y0 - 3, 462 + hw + 3, y0 + 2, SPIRE, { round: 2, bias: 0.2 });
  for (let y = y0 + 10; y < y1 - 6; y += 16) flat(461, y, 464, y + 4, '#ffd98a');
}
spike(c, 462, 144, 270, 30, 5, SPIRE); c.glow(462, 112, 9, '#8ae0ff', 0.8); c.dot(462, 112, '#ffffff');
for (const [x, y, rx] of [[440, 246, 30], [492, 228, 24], [500, 340, 38], [430, 368, 36], [470, 384, 50]]) for (let i = 0; i < 3; i++) {
  const cx = x + (i - 1) * rx * 0.55, cy = y - (i === 1 ? 3 : 0);
  for (let oy = -7; oy <= 5; oy++) for (let ox = -rx; ox <= rx; ox++) if ((ox / (rx * 0.6)) ** 2 + (oy / 6) ** 2 < 1 && inside(Math.round(cx + ox), Math.round(cy + oy))) c.set(Math.round(cx + ox), Math.round(cy + oy), oy < -1 ? [176, 150, 184] : [120, 108, 160], 120);
}
// The bars of the window, its sill and two columns.
for (const x of [MID - 38, MID, MID + 38]) box(x - 1.5, x === MID ? 62 : 77, x + 1.5, FLOOR - 24, IRON, { round: 1.5 });
for (const y of [178, 286]) box(MID - 77, y, MID + 77, y + 3, IRON, { round: 1.5 });
box(MID - 88, FLOOR - 26, MID + 88, FLOOR - 14, TRIM, { round: 4 });
box(MID - 80, FLOOR - 14, MID + 80, FLOOR, TRIM, { round: 3, bias: -0.2 });
for (const x of [MID - 102, MID + 102]) {
  box(x - 14, 34, x + 14, FLOOR, TRIM, { round: 12, tex: 0.5, seed: x });
  for (const [y, hw, hh] of [[22, 22, 9], [31, 18, 7], [FLOOR - 18, 18, 8], [FLOOR - 10, 23, 14]]) box(x - hw, y, x + hw, y + hh, TRIM, { round: 4 });
  for (const dx of [-5, 3]) c.line(x + dx, 44, x + dx, FLOOR - 22, '#0b0c12', 120);
}
box(0, 0, W, 16, DARKWOOD, { round: 5, tex: 0.5, grain: 10 });

// ------------------------------------------------------------------------------------------------- the floor

/** Boards on the left, flagstones and sand on the right, both running towards the window. */
flat(0, FLOOR, MID, H, '#170d09');
flat(MID, FLOOR, W, H, '#232734');
for (let y = FLOOR, row = 0, h = 9; y < H; y += h, h += 5, row++) {
  const near = 1 + (y - FLOOR) / 80;
  for (let i = -19; i < 19; i++) {
    const at = (k, far) => MID + k * 44 * (far ? near + h / 80 : near);
    const left = i < 0;
    const colors = left ? WOOD : STONE, shift = left ? 0 : (row % 2) * 0.5;
    c.poly([[at(i + shift, false) + 1, y], [at(i + 1 + shift, false) - 1, y], [at(i + 1 + shift, true) - 1, y + h - 1], [at(i + shift, true) + 1, y + h - 1]], colors, { round: 2, tex: 0.6, grain: left ? 9 : 4, seed: row * 40 + i, bias: (noise(row, i, 9) - 0.5) * 0.2 - 0.08 });
  }
}
box(0, FLOOR - 3, 402, FLOOR + 4, DARKWOOD, { round: 3 }); box(558, FLOOR - 3, W, FLOOR + 4, TRIM, { round: 3 });
// Sand strewn where one falls.
for (let i = 0; i < 2600; i++) {
  const x = 760 + (noise(i, 41) - 0.5) * 340 * Math.sqrt(noise(i, 44)), y = 462 + (noise(i, 42) - 0.5) * 68 * Math.sqrt(noise(i, 45));
  c.set(x, y, noise(i, 43) < 0.5 ? [150, 118, 70] : [116, 90, 54], 200);
}
// A rug before the desk.
c.poly([[96, 456], [350, 456], [384, 510], [52, 510]], RED, { round: 4, tex: 0.3 });
c.poly([[112, 462], [336, 462], [362, 502], [80, 502]], GOLD, { round: 2, bias: -0.2 });
c.poly([[120, 466], [328, 466], [348, 498], [96, 498]], RED, { round: 2, bias: -0.1, tex: 0.3 });
for (let x = 150; x <= 300; x += 50) c.poly([[x, 482], [x + 14, 473], [x + 28, 482], [x + 14, 491]], BLUE, { round: 3 });
// The last light of day falls in through the window.
c.poly([[430, FLOOR + 6], [530, FLOOR + 6], [590, H], [370, H]], ramp('#eaa486', '#eaa486', '#f4bc94'), { edge: false, alpha: 26, flat: 0.5 });
// Books by the desk, a dropped sword and a helmet on the sand.
pile(396, 474, 3, 23); c.poly([[672, 478], [742, 470], [750, 473], [742, 477]], STEEL, { round: 2 }); box(664, 472, 670, 486, GOLD, { round: 2 }); box(650, 477, 664, 482, DARKWOOD, { round: 2 });
c.poly(dome(800, 492, 15, 14), IRON, { round: 6 }); box(784, 490, 816, 496, IRON, { round: 2 });

writeFileSync(fileURLToPath(new URL('../../src/assets/study/hall.png', import.meta.url)), png(W, H, c.px));
const [out] = process.argv.slice(2);
if (out) {
  const Z = 2, big = new Uint8Array(W * Z * H * Z * 4);
  for (let y = 0; y < H * Z; y++) for (let x = 0; x < W * Z; x++) { const s = (Math.floor(y / Z) * W + Math.floor(x / Z)) * 4; big.set(c.px.subarray(s, s + 4), (y * W * Z + x) * 4); }
  writeFileSync(out, png(W * Z, H * Z, big));
}
