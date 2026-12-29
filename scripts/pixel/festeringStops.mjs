// What is met on the way through the Festering Deep: the things of its events, the pictures of the tales told before
// them, and the Apothecary's stall. Run with `node scripts/pixel/festeringStops.mjs`; the pictures land in
// src/assets/raids/festering. Their names differ from the first raid's, as the game looks them up by name alone.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Fine, noise, png, ramp } from './lib.mjs';

const assets = new URL('../../src/assets/raids/festering/', import.meta.url);
function save(name, c, zoom = 2) {
  writeFileSync(fileURLToPath(new URL(`${name}.png`, assets)), png(c.w, c.h, c.px));
  const out = process.argv[2];
  if (!out) return;
  const big = new Uint8Array(c.w * zoom * c.h * zoom * 4);
  for (let y = 0; y < c.h * zoom; y++) for (let x = 0; x < c.w * zoom; x++)
    big.set(c.px.subarray((Math.floor(y / zoom) * c.w + Math.floor(x / zoom)) * 4, (Math.floor(y / zoom) * c.w + Math.floor(x / zoom)) * 4 + 4), (y * c.w * zoom + x) * 4);
  writeFileSync(`${out}/${name}.png`, png(c.w * zoom, c.h * zoom, big));
}

const ROCK = ramp('#07040c', '#100a18', '#1a1126', '#271a36', '#382648');
const STEM = ramp('#1c1420', '#3a2c38', '#5c4a50', '#86736a', '#b4a488');
const CAP = ramp('#1a0620', '#380e40', '#5c1c5e', '#86307a', '#b85494');
const SICK = ramp('#101c04', '#2a4408', '#4e760c', '#86b01c', '#d8f050');
const SILK = ramp('#1c1a1c', '#3a3638', '#5e585a', '#8a8484', '#bcb6ae');
const CLOTH = ramp('#14100c', '#2e241a', '#4a3a28', '#685438', '#86704c');
const LINEN = ramp('#2a2620', '#565044', '#8a8270', '#bcb29c', '#e4dcc4');
const WOOD = ramp('#0e0906', '#221610', '#3c281a', '#5a3e28', '#7c5a3a');
const BRASS = ramp('#2a1c04', '#5c4008', '#94701c', '#c8a438', '#f4dc78');
const IRON = ramp('#08080c', '#14141c', '#242430', '#383846', '#545464');
const BONE = ramp('#14120f', '#4a4236', '#6e6450', '#948a6e', '#c4ba98');
const FLESH = ramp('#14040a', '#3a0a18', '#6a1a2a', '#962e3c', '#c85a58');
const PALE = ramp('#2a2024', '#54424a', '#84686c', '#b49890', '#e0c8b4');
const GLOW = '#b8e838', GLOWS = '#f0ffa8';

// Each piece: a tube through two, three or four points, as the curve wants four.
const limb = (c, pts, r0, r1, colors, opts) => {
  const [a, b = a] = pts, z = pts.at(-1), mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  c.tube(pts.length === 4 ? pts : pts.length === 3 ? [a, mix(a, b, 2 / 3), mix(z, b, 2 / 3), z] : [a, mix(a, z, 1 / 3), mix(a, z, 2 / 3), z], r0, r1, colors, opts);
};
const box = (c, x0, y0, x1, y1, colors, opts = {}) => c.poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], colors, { round: 3, ...opts });
const shine = (c, x, y, r = 8, color = GLOW, much = 0.8) => { c.glow(x, y, r, color, much); c.dot(x, y, GLOWS); };
const eye = (c, x, y, rx, iris = SICK) => {
  c.ellipse(x, y, rx + 2, rx * 0.75 + 2, FLESH);
  c.ellipse(x, y, rx, rx * 0.72, iris, { flat: 0.6 });
  c.ellipse(x, y, rx * 0.16, rx * 0.66, ramp('#04060a', '#04060a'), { edge: false });
  c.dot(x - rx * 0.4, y - rx * 0.3, '#ffffff');
};
const bone = (c, x0, y0, x1, y1, r) => { limb(c, [[x0, y0], [x1, y1]], r * 0.7, r * 0.7, BONE); for (const [x, y] of [[x0, y0], [x1, y1]]) c.ellipse(x, y, r, r * 0.85, BONE); };
const skull = (c, x, y, s) => {
  c.ellipse(x, y, 4 * s, 3.6 * s, BONE);
  box(c, x - 2 * s, y + 2 * s, x + 2 * s, y + 5 * s, BONE, { round: s });
  for (const d of [-1, 1]) c.ellipse(x + d * 1.7 * s, y + 0.4 * s, 1.3 * s, 1.2 * s, IRON, { edge: false });
};
function shroom(c, x, base, high, wide, cap = CAP, lit = true, seed = 3) {
  limb(c, [[x, base], [x - wide * 0.08, base - high * 0.5], [x + 1, base - high]], wide * 0.16, wide * 0.11, STEM, { tex: 0.8, seed });
  const top = base - high;
  if (lit) c.glow(x, top + 2, wide * 0.6, GLOW, 0.3);
  c.poly([...Array.from({ length: 13 }, (_, i) => [x + Math.cos(Math.PI + (i / 12) * Math.PI) * wide / 2, top + Math.sin(Math.PI + (i / 12) * Math.PI) * wide * 0.36]), [x, top + wide * 0.08]], cap, { round: wide * 0.14, tex: 0.8, grain: 3, seed });
  for (let i = 0; i < 4; i++) c.ellipse(x + (noise(i, seed) - 0.5) * wide * 0.6, top - wide * 0.08 - noise(i, seed + 1) * wide * 0.18, 1.6, 1.1, SICK, { edge: false });
}
const basket = (c, x, y, w) => {
  c.poly([[x - w, y], [x + w, y], [x + w * 0.75, y + w * 0.9], [x - w * 0.75, y + w * 0.9]], CLOTH, { round: 4, tex: 1.2, grain: 2 });
  for (let k = -w; k <= w; k += 5) c.line(x + k, y + 1, x + k * 0.76, y + w * 0.88, '#1c140c');
  c.line(x - w, y, x + w, y, '#a08860');
};

/** The things to be clicked, each on its own picture of 96 by 112, standing on its lower edge. */
const prop = (draw) => { const c = new Fine(96, 112, 4 / 3); draw(c); c.draw = draw; return c; };
const things = {
  patient: prop((c) => {
    for (const x of [14, 80]) limb(c, [[x, 92], [x, 111]], 2.5, 2.5, IRON);
    limb(c, [[8, 66], [8, 92]], 3, 3, IRON);
    box(c, 8, 88, 88, 96, WOOD);
    c.ellipse(20, 79, 12, 9, LINEN, { tex: 0.5 });
    c.ellipse(27, 72, 9, 9, PALE, { tex: 0.5 });
    c.line(23, 71, 27, 72, '#2a1418'); c.line(30, 72, 33, 71, '#2a1418'); c.line(25, 77, 30, 77, '#4a2428');
    c.poly([[32, 76], [54, 68], [74, 76], [88, 80], [88, 92], [30, 92]], CLOTH, { round: 9, tex: 1.2, grain: 3 });
    limb(c, [[44, 82], [52, 80], [60, 84]], 2.4, 1.6, PALE);
    for (const [x, y] of [[58, 70], [66, 74], [38, 77]]) c.ellipse(x, y, 3, 2.2, SICK, { edge: false });
    shine(c, 62, 66, 9, GLOW, 0.4);
  }),
  cocoon: prop((c) => {
    c.line(48, 0, 48, 18, '#8a8484'); c.line(40, 0, 46, 20, '#5e585a'); c.line(58, 0, 51, 20, '#5e585a');
    c.ellipse(48, 58, 21, 42, SILK, { tex: 1.3, grain: 3 });
    for (let y = 26; y < 96; y += 9) limb(c, [[30, y], [48, y + 7], [66, y - 1]], 1.2, 1.2, SILK, { bias: 0.25 });
    c.glow(48, 56, 16, GLOW, 0.35); c.ellipse(46, 54, 5, 9, SICK, { alpha: 150, edge: false });
    for (const x of [40, 52, 58]) c.line(x, 96, x - 1, 104 + noise(x, 4) * 6, '#8a8484');
    c.ellipse(46, 109, 14, 3, SILK, { edge: false });
  }),
  remains: prop((c) => {
    c.ellipse(48, 102, 36, 10, SILK, { tex: 1.2, grain: 3 });
    bone(c, 18, 108, 46, 96, 3); bone(c, 52, 106, 80, 100, 2.6); skull(c, 66, 92, 2);
    for (const x of [28, 40, 56]) c.ellipse(x, 104, 5, 3, SICK, { edge: false });
    c.ellipse(38, 92, 6, 8, ramp('#0c2830', '#145058', '#2a8088', '#6ac8c0', '#d0fff4')); box(c, 36, 80, 40, 85, BRASS);
    shine(c, 38, 90, 9, '#a8fff0', 0.5);
  }),
  bowls: prop((c) => {
    box(c, 18, 90, 78, 98, WOOD); for (const x of [24, 72]) limb(c, [[x, 96], [x, 111]], 3, 3, WOOD);
    c.poly([[38, 90], [42, 56], [54, 56], [58, 90]], WOOD, { round: 7, tex: 1, grain: 2 });
    c.ellipse(48, 50, 8, 9, WOOD); c.poly([[36, 46], [60, 46], [54, 41], [52, 33], [44, 33], [42, 41]], WOOD, { round: 3 });
    for (const d of [-1, 1]) c.dot(48 + d * 3, 50, '#c8f040');
    limb(c, [[62, 90], [62, 44], [62, 34], [70, 36]], 1.6, 1.4, WOOD);
    for (const x of [27, 69]) { c.ellipse(x, 87, 9, 4, BRASS); for (let i = 0; i < 4; i++) c.ellipse(x - 5 + i * 3.4, 84 - (i % 2) * 2, 2.6, 1.8, BRASS, { bias: 0.3 }); }
    for (const x of [34, 62]) { box(c, x - 2, 78, x + 2, 90, LINEN); shine(c, x, 74, 8, '#ffb040', 0.9); }
  }),
  puffball: prop((c) => {
    c.glow(48, 84, 40, GLOW, 0.2);
    c.ellipse(48, 82, 30, 29, LINEN, { tex: 0.9, grain: 4 });
    for (const [x, y, r] of [[34, 70, 3], [58, 66, 4], [66, 88, 3], [38, 96, 2.5], [50, 80, 2]]) c.ellipse(x, y, r, r * 0.8, SICK, { edge: false });
    c.line(46, 54, 50, 62, '#2a2620'); c.line(50, 62, 46, 70, '#2a2620'); c.line(50, 62, 58, 58, '#2a2620');
    shroom(c, 14, 111, 14, 14, CAP, false, 8); shroom(c, 84, 111, 20, 16, CAP, false, 9);
    for (let i = 0; i < 14; i++) c.dot(20 + noise(i, 41) * 58, 34 + noise(i, 42) * 26, i % 3 ? '#86b01c' : GLOWS);
  }),
  nurse: prop((c) => {
    c.poly([[32, 110], [38, 58], [58, 58], [66, 110]], CLOTH, { round: 9, tex: 1, grain: 3 });
    c.poly([[40, 66], [56, 66], [59, 108], [38, 108]], LINEN, { round: 6, tex: 0.8 });
    for (const [x, y] of [[46, 84], [52, 96], [43, 100]]) c.ellipse(x, y, 3, 4, FLESH, { edge: false, alpha: 200 });
    c.ellipse(48, 46, 10, 12, PALE);
    c.poly([[34, 46], [38, 30], [48, 25], [58, 30], [62, 46], [56, 38], [48, 36], [40, 38]], LINEN, { round: 5 });
    c.line(48, 28, 48, 34, '#a02830'); c.line(45, 31, 51, 31, '#a02830');
    for (const d of [-1, 1]) { c.line(48 + d * 6, 45, 48 + d * 2, 45, '#1c0c10'); }
    c.line(44, 52, 52, 52, '#4a2428');
    limb(c, [[37, 64], [24, 74], [22, 62]], 4, 2.6, CLOTH); c.ellipse(22, 60, 3, 3, PALE);
    c.line(22, 57, 22, 50, '#545464'); box(c, 17, 40, 27, 52, IRON); box(c, 19, 43, 25, 50, SICK, { edge: false }); shine(c, 22, 46, 18, GLOW, 0.6);
    limb(c, [[59, 64], [70, 80], [66, 86]], 4, 2.6, CLOTH); basket(c, 70, 88, 11);
  }),
  herbbasket: prop((c) => {
    limb(c, [[26, 84], [28, 50], [68, 50], [70, 84]], 3, 3, CLOTH, { tex: 1.2 });
    basket(c, 48, 82, 30);
    c.poly([[30, 82], [46, 76], [52, 88], [40, 98], [28, 90]], LINEN, { round: 4, tex: 0.6 });
    c.line(38, 82, 38, 92, '#a02830'); c.line(33, 87, 43, 87, '#a02830');
    for (const [x, k] of [[54, 0], [64, 1]]) { c.ellipse(x, 74, 6, 9, k ? SICK : ramp('#0c2830', '#145058', '#2a8088', '#6ac8c0', '#d0fff4'), { flat: 0.4 }); box(c, x - 2, 61, x + 2, 66, CLOTH); }
    shine(c, 54, 72, 10, '#a8fff0', 0.5);
  }),
  eyewall: prop((c) => {
    c.ellipse(48, 72, 38, 40, FLESH, { tex: 1.3, grain: 4 });
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; limb(c, [[48 + Math.cos(a) * 20, 70 + Math.sin(a) * 18], [48 + Math.cos(a + 0.3) * 36, 72 + Math.sin(a + 0.3) * 36]], 2.4, 0.8, FLESH, { bias: 0.2 }); }
    eye(c, 48, 70, 19);
    limb(c, [[26, 64], [48, 46], [70, 64]], 4, 4, FLESH, { bias: 0.1 });
    c.glow(48, 70, 30, GLOW, 0.2);
    for (const [x, y] of [[22, 96], [74, 92], [66, 46]]) eye(c, x, y, 4);
  }),
  lamb: prop((c) => {
    for (const [x, dx] of [[34, -8], [40, -4], [48, 0], [54, 4], [60, 8]]) limb(c, [[x, 90], [x + dx * 0.4, 100], [x + dx, 111]], 2.4, 1.2, PALE);
    c.ellipse(48, 86, 20, 13, LINEN, { tex: 1.6, grain: 2 });
    for (let i = 0; i < 9; i++) c.ellipse(32 + noise(i, 51) * 32, 76 + noise(i, 52) * 16, 5, 4, LINEN, { edge: false, tex: 1 });
    c.ellipse(68, 76, 9, 10, PALE); for (const d of [-1, 1]) c.ellipse(68 + d * 10, 70, 5, 2.4, PALE);
    for (const [x, y] of [[65, 73], [71, 73], [68, 69]]) shine(c, x, y, 4, GLOW, 1);
    c.line(62, 84, 74, 84, '#a02830'); c.poly([[65, 85], [71, 85], [73, 92], [63, 92]], BRASS, { round: 2 }); c.dot(68, 93, '#2a1c04');
  }),
  cabinet: prop((c) => {
    for (const x of [28, 68]) limb(c, [[x, 104], [x, 111]], 3, 3, WOOD);
    box(c, 22, 44, 74, 106, WOOD, { round: 4, tex: 0.8 });
    box(c, 26, 48, 70, 102, IRON, { round: 2 });
    for (const y of [66, 84]) box(c, 26, y, 70, y + 3, WOOD);
    for (const [x, y, k] of [[32, 66, 0], [42, 66, 1], [60, 66, 2], [34, 84, 2], [52, 84, 0], [62, 84, 1], [40, 102, 1]]) {
      c.ellipse(x, y - 6, 4, 6, [SICK, ramp('#0c2830', '#145058', '#2a8088', '#6ac8c0'), BRASS][k], { flat: 0.4 }); box(c, x - 2, y - 14, x + 2, y - 11, CLOTH);
    }
    c.poly([[74, 46], [88, 40], [88, 100], [74, 106]], WOOD, { round: 3, tex: 0.8 });
    c.line(81, 50, 81, 66, '#a02830'); c.line(76, 58, 86, 58, '#a02830');
    shroom(c, 30, 104, 9, 11, CAP, true, 12);
  }),
  journal: prop((c) => {
    box(c, 26, 92, 70, 111, WOOD, { round: 4 });
    c.poly([[16, 70], [46, 76], [46, 94], [18, 88]], LINEN, { round: 3, tex: 0.4 });
    c.poly([[80, 70], [50, 76], [50, 94], [78, 88]], LINEN, { round: 3, tex: 0.4 });
    c.line(48, 77, 48, 95, '#4a2e1c');
    for (let i = 0; i < 4; i++) { c.line(21, 75 + i * 4, 42, 79 + i * 4, '#4a3a28'); c.line(54, 79 + i * 4, 75, 75 + i * 4, '#4a3a28'); }
    limb(c, [[62, 88], [74, 60]], 1.4, 0.4, LINEN);
    box(c, 30, 56, 36, 72, LINEN); shine(c, 33, 50, 14, '#ffb040', 0.8);
  }),
  bilepool: prop((c) => {
    c.ellipse(48, 98, 40, 12, ramp('#2a1c04', '#6a5008', '#a89018', '#d8d038', '#f8ff90'), { flat: 0.5 });
    for (let i = 0; i < 15; i++) { const a = (i / 15) * Math.PI * 2; c.ellipse(48 + Math.cos(a) * 41, 98 + Math.sin(a) * 12, 7, 5, ROCK, { tex: 1, grain: 2, seed: i }); }
    c.glow(48, 92, 34, '#d8f050', 0.35);
    for (const [x, y, r] of [[34, 94, 3.5], [58, 100, 2.5], [66, 92, 4], [46, 86, 1.8]]) c.ellipse(x, y, r, r * 0.9, ramp('#6a5008', '#d8d038', '#f8ff90'), { flat: 0.3 });
    for (const [x, y] of [[42, 98], [50, 102], [56, 94]]) { c.ellipse(x, y, 3.4, 2, BRASS, { bias: 0.3 }); c.dot(x - 1, y - 1, '#fff6c0'); }
    bone(c, 74, 82, 86, 62, 2.4);
  }),
  stalkbell: prop((c) => {
    limb(c, [[30, 111], [20, 70], [30, 24], [60, 26]], 6, 2.6, STEM, { tex: 0.8 });
    for (const y of [96, 70]) shroom(c, 34, y + 8, 10, 13, CAP, false, y);
    c.line(60, 28, 60, 42, '#8a8484');
    c.glow(60, 58, 26, '#f4dc78', 0.25);
    c.poly([[54, 42], [66, 42], [70, 62], [76, 72], [44, 72], [50, 62]], BRASS, { round: 6, tex: 0.4 });
    c.line(46, 68, 74, 68, '#5c4008'); c.ellipse(60, 76, 3.5, 3.5, IRON);
    c.dot(54, 50, '#fff6c0'); c.dot(54, 52, '#fff6c0');
  }),
  hollow: prop((c) => {
    c.ellipse(48, 76, 40, 37, ROCK, { tex: 1.3, grain: 4 });
    c.ellipse(48, 80, 25, 26, ramp('#030205', '#08050c', '#0f0a16'), { flat: 0.5 });
    c.glow(48, 84, 24, GLOW, 0.3);
    for (const d of [-1, 1]) c.dot(48 + d * 6, 78, '#c8f040');
    for (const [x, y] of [[62, 40], [74, 28], [30, 34]]) { c.ellipse(x, y, 3.4, 2.6, SICK, { flat: 0.6 }); c.line(x + 3, y, x + 3, y - 12, '#d8f050'); c.line(x + 3, y - 12, x + 8, y - 8, '#d8f050'); }
    for (const x of [18, 76]) shroom(c, x, 111, 14, 15, CAP, true, x);
  }),
  ratnest: prop((c) => {
    for (let i = 0; i < 40; i++) limb(c, [[20 + noise(i, 61) * 56, 96 + noise(i, 62) * 14], [12 + noise(i, 63) * 72, 90 + noise(i, 64) * 18]], 1.4, 0.8, i % 3 ? CLOTH : STEM);
    c.ellipse(48, 100, 24, 8, CLOTH, { tex: 1.8, grain: 2 });
    for (const [x, y] of [[40, 96], [48, 99], [56, 95]]) { c.ellipse(x, y, 3.4, 2, BRASS, { bias: 0.3 }); c.dot(x - 1, y - 1, '#fff6c0'); }
    for (const [x, y, d] of [[24, 90, -1], [72, 92, 1]]) {
      c.ellipse(x, y, 11, 8, STEM, { tex: 1.4, grain: 2 }); c.ellipse(x - d * 9, y - 4, 6, 5, STEM); c.ellipse(x - d * 8, y - 10, 2.6, 3, PALE);
      shine(c, x - d * 11, y - 5, 4, '#ff5040', 1);
      limb(c, [[x + d * 9, y + 2], [x + d * 18, y + 12], [x + d * 8, y + 17]], 1.6, 0.6, PALE);
    }
  }),
  herbs: prop((c) => {
    c.ellipse(48, 104, 40, 9, WOOD, { tex: 1.4, grain: 2 });
    const BLUE = ramp('#06102a', '#0c2a66', '#1c58b0', '#48a0e8', '#b4ecff');
    for (const [x, y, h, w] of [[24, 104, 20, 18], [48, 108, 34, 26], [72, 104, 24, 20], [36, 110, 12, 12], [62, 110, 14, 13]]) shroom(c, x, y, h, w, BLUE, false, x);
    c.glow(48, 80, 30, '#48a0e8', 0.3);
    box(c, 6, 88, 10, 110, WOOD); box(c, 2, 80, 16, 90, WOOD);
  }),
  coffin: prop((c) => {
    c.ellipse(48, 104, 42, 8, ROCK, { tex: 1.4, grain: 3 });
    c.poly([[10, 90], [24, 78], [80, 82], [90, 92], [80, 102], [22, 104]], WOOD, { round: 5, tex: 0.9, grain: 2 });
    c.poly([[14, 86], [26, 74], [80, 77], [87, 86], [78, 91], [24, 92]], WOOD, { round: 3, bias: 0.2, tex: 0.6 });
    c.line(30, 83, 66, 84, '#c8a438'); c.line(40, 78, 40, 90, '#c8a438');
    limb(c, [[76, 78], [76, 48]], 2.5, 2.5, WOOD); limb(c, [[76, 50], [76, 40], [66, 40], [68, 48]], 2, 1.6, WOOD);
    for (const [x, y] of [[16, 100], [22, 106], [86, 104]]) { c.line(x, y, x, y - 7, '#4a5a3a'); c.ellipse(x, y - 8, 2.4, 2.4, LINEN); }
  }),
  spring: prop((c) => {
    c.poly([[56, 40], [84, 46], [92, 108], [60, 108]], ROCK, { round: 12, tex: 1.2, grain: 3 });
    c.ellipse(72, 60, 6, 4, ramp('#030205', '#08050c'), { edge: false });
    limb(c, [[72, 60], [54, 58], [46, 74], [44, 100]], 2.6, 4, ramp('#0c2830', '#145058', '#2a8088', '#6ac8c0', '#d0fff4'), { tex: 0.8, grain: 2 });
    c.ellipse(42, 101, 30, 9, ramp('#0c2830', '#145058', '#2a8088', '#6ac8c0', '#d0fff4'), { flat: 0.5 });
    for (let i = 0; i < 13; i++) { const a = (i / 13) * Math.PI * 2; c.ellipse(42 + Math.cos(a) * 31, 101 + Math.sin(a) * 9, 6, 4, ROCK, { tex: 1, grain: 2, seed: i }); }
    c.glow(44, 92, 30, '#a8fff0', 0.4);
    for (const [x, y] of [[30, 99], [50, 103]]) c.line(x, y, x + 9, y - 1, '#d0fff4');
    for (const [x, y] of [[40, 88], [50, 92], [46, 68]]) c.dot(x, y, '#ffffff');
  }),
  deeproad: prop((c) => {
    c.poly([[34, 72], [62, 72], [90, 111], [6, 111]], ramp('#140e18', '#241a28', '#3a2c38', '#54424a'), { round: 8, tex: 1.4, grain: 3 });
    for (let i = 0; i < 16; i++) c.ellipse(30 + noise(i, 71) * 36, 76 + noise(i, 72) * 32, 3, 1.8, ROCK, { edge: false });
    shroom(c, 16, 96, 20, 18, CAP, true, 21); shroom(c, 82, 90, 14, 14, CAP, true, 22);
    for (let i = 1; i <= 5; i++) c.glow(48, 68, 6 * i, GLOW, 0.07);
    limb(c, [[48, 60], [48, 68]], 0.6, 0.6, SICK);
  }),
};
for (const [name, c] of Object.entries(things)) save(name, c, 3);

// ---- the pictures of the tales ----
const TW = 192, TH = 108;
/** Puts one of the things into a picture: the middle of it and its foot, and how large. */
function stamp(c, thing, x, foot, size = 1) {
  const p = new Fine(96, 112, c.S * size);
  thing.draw(p);
  const dx = Math.round(x * c.S - 48 * p.S), dy = Math.round(foot * c.S - 112 * p.S);
  for (let py = 0; py < p.h; py++) for (let px = 0; px < p.w; px++) {
    const from = (py * p.w + px) * 4, a = p.px[from + 3] / 255, tx = px + dx, ty = py + dy;
    if (!a || tx < 0 || ty < 0 || tx >= c.w || ty >= c.h) continue;
    const to = (ty * c.w + tx) * 4;
    for (let k = 0; k < 3; k++) c.px[to + k] = Math.round(p.px[from + k] * a + c.px[to + k] * (1 - a));
    c.px[to + 3] = 255;
  }
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
function fade(c, y0, y1, colors) {
  const list = colors.map((color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16))), top = Math.round(y0 * c.S), bottom = Math.round(y1 * c.S);
  for (let y = top; y < bottom; y++) for (let x = 0; x < c.w; x++) {
    const at = ((y - top) / Math.max(1, bottom - top - 1)) * (list.length - 1), i = Math.min(list.length - 2, Math.floor(at));
    c.set(x, y, list[at - i > BAYER[(y & 3) * 4 + (x & 3)] ? i + 1 : i]);
  }
}
/** A cavern a tale plays in: rock all round, a clear floor, and the light of what grows there. */
function cavern(seed, gap = 30, floor = 82) {
  const c = new Fine(TW, TH, 10 / 3);
  fade(c, 0, floor, ['#05040a', '#100c18', '#1e1830', '#2c2440']);
  fade(c, floor, TH, ['#2a2030', '#18121e', '#0c0912']);
  for (let i = 1; i <= 8; i++) c.glow(TW / 2, floor - 16, 9 * i, GLOW, 0.035);
  for (let i = 0; i < 22; i++) {
    const side = i % 2 ? 1 : -1, y = noise(i, seed) * floor, x = TW / 2 + side * (gap + 30 + noise(i, seed + 1) * 60);
    c.ellipse(x, y, 16 + noise(i, seed + 2) * 14, 11 + noise(i, seed + 3) * 9, ROCK, { tex: 1.2, grain: 3, seed: seed + i });
  }
  for (let i = 0; i < 18; i++) {
    const x = noise(i, seed + 4) * TW, len = 5 + noise(i, seed + 5) ** 2 * 22;
    limb(c, [[x, -2], [x + 1, len]], 2 + len * 0.1, 0.4, ROCK, { tex: 1, grain: 2, seed: i });
  }
  for (let i = 0; i < 12; i++) c.ellipse(noise(i, seed + 6) * TW, floor + noise(i, seed + 7) * 6, 20, 4, ROCK, { tex: 1.4, grain: 3, seed: i, edge: false });
  for (let i = 0; i < 7; i++) {
    const x = noise(i, seed + 8) * TW;
    if (Math.abs(x - TW / 2) > gap) shroom(c, x, floor + 2 + noise(i, seed + 9) * 6, 6 + noise(i, seed + 10) * 20, 8 + noise(i, seed + 11) * 14, CAP, true, seed + i);
  }
  for (let i = 0; i < 18; i++) shine(c, noise(i, seed + 12) * TW, noise(i, seed + 13) * floor, 3, GLOW, 0.6);
  return c;
}
/** Raised, so that what a picture shows stands clear of the lines told below it. */
function raise(c, by = 18) {
  c.px.copyWithin(0, Math.round(by * c.S) * c.w * 4);
  fade(c, TH - by, TH, ['#0c0912', '#050408']);
  return c;
}
// Each is first seen from a distance, then close before one.
['patient', 'cocoon', 'bowls', 'puffball', 'nurse', 'eyewall', 'lamb', 'cabinet', 'bilepool', 'stalkbell', 'hollow', 'ratnest', 'herbs', 'coffin'].forEach((name, i) => {
  const far = cavern(131 + i * 7, 30);
  stamp(far, things[name], i % 2 ? 112 : 82, 90, 0.48);
  save(`tale-${name}-1`, raise(far), 1);
  const near = cavern(137 + i * 11, 40);
  stamp(near, things[name], 96, 108, 0.92);
  save(`tale-${name}-2`, raise(near), 1);
});
// The stage for what comes of a choice: the game puts the thing on it.
save('tale-deepafter', raise(cavern(311, 52)), 1);

// ---- the Apothecary ----
const W = 480, H = 270, FLOOR = 214;
const ROBE = ramp('#06080a', '#10161a', '#1c262a', '#2c3a3c', '#3e5050');
/** Their head with the long beak of those who tended the plague, and two round glasses. */
function beaked(c, x, y, s) {
  c.ellipse(x, y, 16 * s, 18 * s, ROBE);
  c.poly([[x - 10 * s, y - 2 * s], [x + 10 * s, y - 2 * s], [x + 5 * s, y + 22 * s], [x, y + 36 * s], [x - 5 * s, y + 22 * s]], LINEN, { round: 7 * s, tex: 0.5 });
  c.line(x, y + 2 * s, x, y + 34 * s, '#565044');
  for (let k = 8; k < 24; k += 5) for (const d of [-1, 1]) c.dot(x + d * 3 * s, y + k * s, '#2a2620');
  for (const d of [-1, 1]) { c.ellipse(x + d * 8 * s, y - 3 * s, 5.4 * s, 5.4 * s, BRASS); c.ellipse(x + d * 8 * s, y - 3 * s, 3.6 * s, 3.6 * s, SICK, { flat: 0.6 }); c.glow(x + d * 8 * s, y - 3 * s, 9 * s, GLOW, 0.7); c.dot(x + d * 8 * s - s, y - 4 * s, '#ffffff'); }
  c.poly([[x - 30 * s, y - 11 * s], [x + 30 * s, y - 11 * s], [x + 22 * s, y - 16 * s], [x - 22 * s, y - 16 * s]], ROBE, { round: 3 * s, bias: 0.15 });
  c.poly([[x - 14 * s, y - 15 * s], [x - 11 * s, y - 32 * s], [x + 11 * s, y - 32 * s], [x + 14 * s, y - 15 * s]], ROBE, { round: 6 * s });
  box(c, x - 14 * s, y - 20 * s, x + 14 * s, y - 16 * s, FLESH, { round: s });
}
function apothecary(c, x, foot, s) {
  const p = (dx, dy) => [x + dx * s, foot + dy * s];
  c.poly([p(-42, 0), p(-34, -66), p(-18, -84), p(18, -84), p(34, -66), p(42, 0)], ROBE, { round: 16 * s, tex: 0.9, grain: 4 });
  for (const d of [-1, 1]) limb(c, [p(d * 26, -66), p(d * 50, -48), p(d * 42, -28), p(d * 30, -22)], 9 * s, 6 * s, ROBE);
  for (const d of [-1, 1]) { c.ellipse(...p(d * 28, -21), 6 * s, 5 * s, WOOD); for (let i = 0; i < 4; i++) limb(c, [p(d * (27 - i * 3), -20), p(d * (25 - i * 3), -13)], 1.3 * s, 0.8 * s, WOOD); }
  limb(c, [p(-20, -74), p(0, -54), p(20, -74)], 1.6 * s, 1.6 * s, WOOD);
  for (const dx of [-10, 0, 10]) c.ellipse(...p(dx, -58 - Math.abs(dx) * 0.5), 3 * s, 4 * s, dx ? SICK : BRASS, { flat: 0.4 });
  beaked(c, x, foot - 100 * s, s);
}
/** The stall between two ribs. The wares on it are the game's own to place, at the height of the table. */
function deepshop() {
  const c = new Fine(W, H, 4 / 3);
  fade(c, 0, H, ['#05040a', '#100c18', '#1c2018', '#14101a', '#060509']);
  for (let i = 0; i < 30; i++) c.ellipse(noise(i, 81) < 0.5 ? noise(i, 82) * 110 : 370 + noise(i, 82) * 110, noise(i, 83) * FLOOR, 30 + noise(i, 84) * 24, 22 + noise(i, 85) * 18, ROCK, { tex: 1.2, grain: 4, seed: i });
  c.glow(240, 150, 150, GLOW, 0.08);
  for (const d of [-1, 1]) limb(c, [[240 + d * 172, FLOOR + 14], [240 + d * 180, 60], [240 + d * 90, 26], [240 + d * 12, 40]], 9, 3, BONE, { tex: 0.9, grain: 3 });
  fade(c, FLOOR, H, ['#2a2030', '#18121e', '#08060c']);
  for (let i = 0; i < 120; i++) c.ellipse(noise(i, 86) * W, FLOOR + 3 + noise(i, 87) * 52, 2 + noise(i, 88) * 4, 1.6, ROCK, { edge: false });
  // Shelves of jars with what swims in them.
  for (const y of [110, 144]) for (const [x0, x1] of [[116, 190], [290, 364]]) {
    box(c, x0, y, x1, y + 4, WOOD);
    for (let i = 0, x = x0 + 10; x < x1 - 4; i++, x += 17) {
      const what = Math.floor(noise(i, x0 + y) * 3), high = 10 + noise(i, y) * 6;
      c.ellipse(x, y - high * 0.6, 6, high * 0.6, ramp('#06140c', '#10301c', '#205434', '#48a060', '#a0f0b0'), { flat: 0.5, alpha: 200 });
      box(c, x - 4, y - high - 5, x + 4, y - high - 1, CLOTH, { round: 1 });
      if (what === 0) eye(c, x, y - high * 0.55, 3); else if (what === 1) limb(c, [[x - 2, y - 3], [x + 3, y - 7], [x - 2, y - high + 2]], 1.6, 0.8, PALE); else skull(c, x, y - high * 0.6, 0.8);
    }
  }
  // Bundles of herbs hung up to dry.
  for (let x = 130, i = 0; x < 360; x += 34, i++) {
    c.line(x, 34, x, 52 + (i % 2) * 8, '#4a3a28');
    for (let k = -2; k <= 2; k++) limb(c, [[x, 52 + (i % 2) * 8], [x + k * 4, 68 + (i % 2) * 8]], 1.4, 0.6, i % 3 ? ramp('#101c04', '#2a4408', '#4e760c') : CLOTH);
  }
  apothecary(c, 240, 190, 1);
  // The table: an old door laid over two crates.
  box(c, 128, 180, 176, FLOOR + 14, WOOD, { round: 5, tex: 0.9 }); box(c, 304, 180, 352, FLOOR + 14, WOOD, { round: 5, tex: 0.9 });
  box(c, 108, 168, 372, 182, WOOD, { round: 4, bias: 0.2, tex: 0.6 });
  for (let x = 130; x < 372; x += 38) c.line(x, 170, x, 180, '#221610');
  c.poly([[196, 182], [284, 182], [276, 204], [240, 196], [204, 204]], LINEN, { round: 4, tex: 0.9 });
  c.line(240, 185, 240, 195, '#a02830'); c.line(235, 190, 245, 190, '#a02830');
  for (const x of [116, 364]) { box(c, x - 3, 152, x + 3, 168, LINEN); shine(c, x, 147, 20, '#ffb040', 0.6); }
  for (const x of [80, 400]) { c.line(x, 40, x, 90, '#545464'); box(c, x - 9, 90, x + 9, 114, IRON); box(c, x - 6, 94, x + 6, 110, SICK, { edge: false }); c.glow(x, 102, 40, GLOW, 0.4); }
  for (const [x, w, h] of [[40, 40, 46], [66, 24, 24], [438, 44, 54], [412, 22, 20]]) shroom(c, x, FLOOR + 26, h, w, CAP, true, x);
  return c;
}
save('deepshop', deepshop());
const seen = cavern(409, 44);
seen.glow(96, 62, 46, GLOW, 0.22);
apothecary(seen, 96, 82, 0.34);
box(seen, 70, 72, 122, 78, WOOD); box(seen, 76, 78, 116, 86, WOOD);
for (const x of [70, 122]) { seen.line(x, 46, x, 56, '#545464'); box(seen, x - 3, 56, x + 3, 64, IRON); shine(seen, x, 60, 12, GLOW, 0.7); }
save('tale-apothecary', raise(seen), 1);

// ---- the camp ----
/** A dry nook under a cap as broad as a roof, where somebody has made a fire before. The flames are the game's own. */
function deepcamp() {
  const c = new Fine(W, H, 4 / 3);
  fade(c, 0, H, ['#05040a', '#100c18', '#1c1a2a', '#141018', '#060509']);
  for (let i = 0; i < 46; i++) c.ellipse(noise(i, 171) < 0.5 ? noise(i, 172) * 150 : 330 + noise(i, 172) * 150, noise(i, 173) * FLOOR, 28 + noise(i, 174) * 28, 20 + noise(i, 175) * 20, ROCK, { tex: 1.2, grain: 4, seed: i });
  for (let i = 0; i < 24; i++) { const x = noise(i, 176) * W, len = 8 + noise(i, 177) ** 2 * 34; limb(c, [[x, -4], [x + 2, len]], 2 + len * 0.1, 0.5, ROCK, { tex: 1, grain: 2, seed: i }); }
  // Warm light round the fire.
  for (let i = 1; i <= 9; i++) c.glow(200, FLOOR, 20 * i, '#ff9a38', 0.03);
  // The great cap over the sleeping place.
  limb(c, [[66, FLOOR + 6], [52, 160], [74, 120], [96, 84]], 17, 11, STEM, { tex: 0.9, grain: 3 });
  c.glow(100, 92, 70, GLOW, 0.16);
  c.poly([...Array.from({ length: 21 }, (_, i) => [108 + Math.cos(Math.PI + (i / 20) * Math.PI) * 100, 90 + Math.sin(Math.PI + (i / 20) * Math.PI) * 52]), [108, 100]], CAP, { round: 18, tex: 0.9, grain: 5, seed: 4 });
  for (let i = 0; i < 14; i++) c.ellipse(30 + noise(i, 178) * 156, 50 + noise(i, 179) * 34, 3 + noise(i, 180) * 4, 2 + noise(i, 181) * 2, SICK, { edge: false });
  for (let x = 26; x < 196; x += 13) c.line(x, 90, x + (x - 108) * 0.05, 98, '#2a0a30');
  fade(c, FLOOR, H, ['#2a2030', '#18121e', '#08060c']);
  for (let i = 0; i < 130; i++) c.ellipse(noise(i, 182) * W, FLOOR + 3 + noise(i, 183) * 52, 2 + noise(i, 184) * 4, 1.6, ROCK, { edge: false });
  // Bedroll and pack under the cap.
  c.poly([[74, 224], [150, 220], [156, 240], [70, 244]], CLOTH, { round: 9, tex: 1.3, grain: 3 });
  c.ellipse(78, 232, 11, 11, CLOTH, { tex: 0.6 }); c.ellipse(78, 232, 4, 4, ROCK, { edge: false });
  for (let x = 96; x < 150; x += 14) c.line(x, 222, x + 2, 242, '#1c140c');
  c.ellipse(48, 218, 18, 17, ramp('#1a0e08', '#3a2012', '#5e361c', '#84522a'), { tex: 1, grain: 3 });
  box(c, 36, 206, 60, 214, CLOTH);
  // The ring of stones, and dry stalks stacked for later.
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; c.ellipse(200 + Math.cos(a) * 32, FLOOR + 22 + Math.sin(a) * 8, 7, 5, ROCK, { tex: 1, grain: 2, seed: i, bias: 0.15 }); }
  for (let i = 0; i < 7; i++) limb(c, [[244 + (i % 3) * 4, 234 - (i >> 1) * 6], [286 + (i % 3) * 3, 232 - (i >> 1) * 6]], 3, 2.6, STEM, { tex: 1, grain: 2, seed: i });
  // A blanket on a line, and somebody's days scratched into the rock.
  c.line(318, 112, 404, 104, '#8a8270');
  c.poly([[332, 111], [372, 108], [374, 150], [362, 144], [350, 154], [334, 146]], CLOTH, { round: 4, tex: 1.4, grain: 3 });
  for (let g = 0; g < 3; g++) { for (let i = 0; i < 4; i++) c.line(424 + g * 16 + i * 3, 122, 424 + g * 16 + i * 3, 138, '#8a8270'); c.line(422 + g * 16, 135, 436 + g * 16, 124, '#8a8270'); }
  for (const x of [316, 406]) limb(c, [[x, x < 360 ? 112 : 104], [x, FLOOR + 4]], 2.5, 3, WOOD);
  for (const [x, w, h] of [[14, 30, 34], [176, 14, 16], [430, 52, 66], [468, 30, 36], [306, 16, 18]]) shroom(c, x, FLOOR + 30, h, w, CAP, true, x);
  for (let i = 0; i < 30; i++) shine(c, noise(i, 185) * W, noise(i, 186) * FLOOR, 3, GLOW, 0.45);
  return c;
}
save('deepcamp', deepcamp());

// ---- the first sight of the deep ----
/** The way down opens, and far in stands somebody very tall with a crook, waiting up for the last of his flock. */
function deepsplash() {
  const c = new Fine(W, H, 2);
  fade(c, 0, H, ['#030207', '#0a0812', '#17201a', '#2a3a14', '#100c16', '#040306']);
  for (let i = 1; i <= 12; i++) c.glow(240, 104, 13 * i, GLOW, 0.04);
  const SHADE = ramp('#030305', '#06060a', '#0a0a10', '#101018');
  // Him: a broad hat, a long cloak, the crook with its bell.
  c.poly([[196, 208], [208, 128], [222, 100], [258, 100], [272, 128], [284, 208]], SHADE, { round: 14, edge: false });
  c.ellipse(240, 88, 17, 20, SHADE, { edge: false });
  c.poly([[202, 82], [278, 82], [262, 74], [218, 74]], SHADE, { round: 4, edge: false });
  c.poly([[224, 76], [228, 52], [252, 52], [256, 76]], SHADE, { round: 8, edge: false });
  limb(c, [[196, 208], [192, 110], [190, 44], [214, 50]], 4, 3, SHADE, { edge: false });
  c.line(213, 52, 213, 66, '#101018');
  c.poly([[208, 66], [218, 66], [222, 78], [204, 78]], BRASS, { round: 3 });
  c.glow(213, 76, 14, '#f4dc78', 0.6);
  for (const d of [-1, 1]) { c.glow(240 + d * 7, 89, 9, GLOW, 1); c.ellipse(240 + d * 7, 89, 2.4, 2, SICK, { flat: 0.9, edge: false }); }
  // The flock at his feet, only eyes and rounded backs.
  for (let i = 0; i < 16; i++) {
    const x = 120 + noise(i, 91) * 240, y = 198 + noise(i, 92) * 18;
    c.ellipse(x, y, 11, 8, SHADE, { edge: false });
    if (i % 2) for (const d of [-1, 1]) shine(c, x + d * 3, y - 2, 4, GLOW, 0.8);
  }
  // The walls of the way down, nearer and nearer.
  for (let i = 0; i < 46; i++) {
    const side = i % 2 ? 1 : -1;
    c.ellipse(240 + side * (168 + noise(i, 93) * 110), noise(i, 94) * H, 30 + noise(i, 95) * 34, 24 + noise(i, 96) * 26, ROCK, { tex: 1.2, grain: 4, seed: i });
  }
  for (let i = 0; i < 26; i++) { const x = noise(i, 97) * W, len = 12 + noise(i, 98) ** 2 * 52; limb(c, [[x, -4], [x + 2, len]], 3 + len * 0.1, 0.5, ROCK, { tex: 1, grain: 2, seed: i }); }
  fade(c, 224, H, ['#141018', '#040306']);
  for (const [x, w, h] of [[42, 62, 84], [96, 30, 38], [132, 18, 20], [446, 70, 96], [392, 34, 44], [352, 18, 18]]) shroom(c, x, H - 6, h, w, CAP, true, x);
  for (let i = 0; i < 90; i++) shine(c, noise(i, 99) * W, noise(i, 100) * H, 3, GLOW, 0.55);
  return c;
}
save('deepsplash', deepsplash(), 1);
