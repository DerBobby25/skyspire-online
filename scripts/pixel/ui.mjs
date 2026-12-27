// The frames of the interface: node scripts/pixel/ui.mjs
// Each is a small square that CSS stretches as a border image (ui/pixel.css): the corners stay as painted, the sides
// and the middle are drawn out. So a side looks the same all along and the middle is one plain colour.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Canvas, png } from './lib.mjs';

const out = fileURLToPath(new URL('../../src/assets/ui/', import.meta.url));
mkdirSync(out, { recursive: true });
const rgba = (c) => [1, 3, 5, 7].map((i) => (i < c.length ? parseInt(c.slice(i, i + 2), 16) : 255));

/**
 * A frame of `size` pixels with the corners stepped off by `cut`. `rings` are its colours from the outside in, each
 * as [upper left, lower right], which gives the bevel; `fill` is the middle.
 */
function frame(size, cut, rings, fill) {
  const c = new Canvas(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const fx = Math.min(x, size - 1 - x), fy = Math.min(y, size - 1 - y);
    // How far in from the outline, the cut corners included.
    const depth = Math.min(fx, fy, fx + fy - cut);
    if (depth < 0) continue;
    const ring = rings[depth];
    const lit = y < x ? (y < size - 1 - x ? 0 : 1) : (x < size - 1 - y ? 0 : 1);
    const [r, g, b, a] = rgba(ring ? ring[lit] : fill);
    c.set(x, y, [r, g, b], a);
  }
  return c;
}
/** A stud in each corner. */
function rivets(c, at, [dark, mid, light]) {
  for (const [x, y] of [[at, at], [c.w - at - 2, at], [at, c.h - at - 2], [c.w - at - 2, c.h - at - 2]]) {
    for (const [dx, dy, color] of [[0, 0, light], [1, 0, mid], [0, 1, mid], [1, 1, dark]]) {
      const [r, g, b] = rgba(color);
      c.set(x + dx, y + dy, [r, g, b]);
    }
  }
}
const write = (name, c) => writeFileSync(`${out}${name}.png`, png(c.w, c.h, c.px));

const EDGE = '#05070f';
const GOLD = ['#7a4e0c', '#e8b83c', '#fff0a0'];

// Panels: iron rim with gold studs; the middle lets the hall behind show through a little.
const panel = frame(20, 2, [[EDGE, EDGE], ['#6d7cae', '#333d66'], ['#46527e', '#262e50'], [EDGE, EDGE], ['#0a0f1e', '#1d2645']], '#121a31e6');
rivets(panel, 2, GOLD);
write('panel', panel);

// The tower's boxes for the hero, the equipment and the relics: the hall behind them shows through a little more.
const sheer = frame(20, 2, [[EDGE, EDGE], ['#6d7cae', '#333d66'], ['#46527e', '#262e50'], [EDGE, EDGE], ['#0a0f1e', '#1d2645']], '#121a31b3');
write('sheer', sheer);
// The same with a middle that lets much more through, for large areas over a landscape.
const glass = frame(20, 2, [[EDGE, EDGE], ['#6d7cae', '#333d66'], ['#46527e', '#262e50'], [EDGE, EDGE], ['#0a0f1ea0', '#1d2645a0']], '#070b1788');
rivets(glass, 2, GOLD);
write('glass', glass);
// Dialogs and everything that floats above the page: the same, solid and with a golden line.
const dialog = frame(20, 2, [[EDGE, EDGE], ['#8b9bd0', '#414d7e'], ['#566396', '#2c355c'], ['#c99a2e', '#7a5410'], [EDGE, EDGE]], '#0c1226');
rivets(dialog, 2, GOLD);
write('dialog', dialog);
// Tooltips: thin, solid.
write('tip', frame(10, 1, [[EDGE, EDGE], ['#7f91c8', '#3a4672'], [EDGE, EDGE]], '#0a0f1f'));
// Sunk into the surface: bars, inventory, fields.
write('inset', frame(10, 1, [[EDGE, EDGE], ['#0a0e1c', '#46547f']], '#080c1a'));
// The same rim alone, laid over what fills a bar.
write('rim', frame(10, 1, [[EDGE, EDGE], ['#00000066', '#ffffff30']], '#00000000'));

/**
 * A button: a flat, dark plate inside a metal trim, its corners stepped off, standing on a low foot. The colour is in the
 * trim; pressed, it sits one pixel lower and loses the foot.
 */
function key(name, [trim, shade, face], down = false) {
  const S = 16, c = new Canvas(S, S);
  const top = down ? 1 : 0;
  const plate = (x, y, w, h, color) => {
    const [r, g, b] = rgba(color);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      // Two steps off each corner.
      if (Math.min(i, w - 1 - i) + Math.min(j, h - 1 - j) < 2) continue;
      c.set(x + i, y + j, [r, g, b]);
    }
  };
  plate(0, top, S, S - top, EDGE);
  if (!down) plate(1, 2, S - 2, S - 3, shade);
  plate(1, top + 1, S - 2, S - 3, trim);
  // The lower half of the trim is in shadow.
  for (let y = S / 2; y < S; y++) for (let x = 0; x < S; x++) if (c.px[(y * S + x) * 4 + 3] && y < top + S - 2 && (x === 1 || x === S - 2 || y === top + S - 3)) c.set(x, y, rgba(shade).slice(0, 3));
  plate(2, top + 2, S - 4, S - 5, EDGE);
  plate(3, top + 3, S - 6, S - 7, face);
  // A glint in the upper corners.
  for (const x of [3, S - 4]) c.set(x, top + 3, rgba(trim).slice(0, 3));
  write(name, c);
}
/** Trim, its shaded side and the plate: at rest, under the pointer, and chosen. */
const KEYS = {
  key: [['#6b7db8', '#3a4672', '#1a2342'], ['#a8bdf5', '#56689f', '#26325a']],
  'key-on': [['#7fe0ff', '#2489b4', '#14597a'], ['#c4f2ff', '#3aa8d6', '#1a7096']],
  'key-orange': [['#d98a35', '#7d4712', '#2b1a10'], ['#ffc070', '#a8641c', '#422712']],
  'key-orange-on': [['#ffd58a', '#c06a14', '#8a4a10'], ['#ffe9bc', '#e0861e', '#a65a14']],
  'key-red': [['#d0462c', '#7a1c0e', '#2a100d'], ['#ff7a58', '#a82c14', '#431711']],
  'key-red-on': [['#ff9a6a', '#c0300f', '#8a200c'], ['#ffc09c', '#e04418', '#a82a10']],
  'key-gold': [['#e8b83c', '#7a5410', '#2c2210'], ['#fff0a0', '#a87a1c', '#443416']],
};
for (const [name, [rest, hover]] of Object.entries(KEYS)) {
  key(name, rest);
  key(`${name}-hover`, hover);
  key(`${name}-down`, rest, true);
}

// A check box, empty and ticked, and the handle of a slider.
const box = (name, tick) => {
  const c = frame(9, 1, [[EDGE, EDGE], ['#0a0e1c', '#46547f']], '#080c1a');
  if (tick) for (const [x, y] of [[2, 4], [3, 5], [4, 4], [5, 3], [6, 2]]) { c.set(x, y, [255, 240, 160]); c.set(x, y + 1, [232, 184, 60]); }
  write(name, c);
};
box('box', false);
box('box-on', true);
write('knob', frame(7, 1, [[EDGE, EDGE], ['#d4f6ff', '#1d6e96']], '#4cc4ee'));

// The logo's sign, hanging from the top left corner of the page: the panels' rim along its foot and up a stair that
// slants away. CSS stretches only the middle, so the left end with its stud and the stair stay as painted.
{
  const W = 52, H = 36;
  const sign = new Canvas(W, H);
  /** Where each row ends: a step of three pixels every four rows. */
  const inside = (x, y) => y < H && x < W - 3 * Math.floor(y / 4);
  const rim = [EDGE, '#6d7cae', '#46527e', EDGE, '#0a0f1e'];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!inside(x, y)) continue;
    // How far from the foot or the stair; above and to the left the sign leaves the page.
    let depth = 0;
    while (depth < rim.length && [-1, 0, 1].every((dx) => inside(x + dx * (depth + 1), y + depth + 1)) && inside(x + depth + 1, y)) depth++;
    const [r, g, b, a] = rgba(rim[depth] ?? '#121a31f2');
    sign.set(x, y, [r, g, b], a);
  }
  // Studs on the rim, at both ends of the foot.
  for (const [x, y] of [[3, H - 3], [W - 3 * Math.floor((H - 1) / 4) - 4, H - 3]]) {
    for (const [dx, dy, color] of [[0, 0, GOLD[2]], [1, 0, GOLD[1]], [0, 1, GOLD[1]], [1, 1, GOLD[0]]]) {
      const [r, g, b] = rgba(color);
      sign.set(x + dx, y + dy, [r, g, b]);
    }
  }
  write('logo', sign);
}
