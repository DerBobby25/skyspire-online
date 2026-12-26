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

/** A raised key: [bright side, face, shaded side]. Pressed in, the light falls the other way round. */
const key = (name, [light, face, shade], down = false) =>
  write(name, frame(12, 1, down ? [[EDGE, EDGE], [shade, light], [shade, face]] : [[EDGE, EDGE], [light, shade], [face, shade]], face));
const KEYS = {
  key: ['#5b6ea8', '#26345e', '#141c36'],
  'key-hover': ['#8ec8f0', '#31457a', '#1b2748'],
  'key-on': ['#d4f6ff', '#4cc4ee', '#1d6e96'],
  'key-orange': ['#ffd9a0', '#8a4a14', '#4a2406'],
  'key-orange-on': ['#fff0c8', '#f59a34', '#9a4c08'],
  'key-red': ['#ff9a70', '#8a2014', '#460a06'],
  'key-red-on': ['#ffe0a0', '#e8431c', '#8a1404'],
  'key-gold': ['#fff0a0', '#6a4a12', '#362406'],
};
for (const [name, colors] of Object.entries(KEYS)) key(name, colors);
key('key-down', KEYS.key, true);

// A check box, empty and ticked, and the handle of a slider.
const box = (name, tick) => {
  const c = frame(9, 1, [[EDGE, EDGE], ['#0a0e1c', '#46547f']], '#080c1a');
  if (tick) for (const [x, y] of [[2, 4], [3, 5], [4, 4], [5, 3], [6, 2]]) { c.set(x, y, [255, 240, 160]); c.set(x, y + 1, [232, 184, 60]); }
  write(name, c);
};
box('box', false);
box('box-on', true);
write('knob', frame(7, 1, [[EDGE, EDGE], ['#d4f6ff', '#1d6e96']], '#4cc4ee'));
