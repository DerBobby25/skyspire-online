// What is met on the way through the Chained Abyss: the things of its events, the pictures of the tales told before
// them, and the Locksmith's bench. Run with `node scripts/pixel/abyssStops.mjs`; the pictures land in
// src/assets/raids/abyss. Their names differ from the other raids', as the game looks them up by name alone. With a
// folder as argument they are also written there, enlarged. (Their coat trader is painted in ossuaryScenes.mjs.)
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Fine, noise, png, ramp, spike } from './lib.mjs';

const assets = new URL('../../src/assets/raids/abyss/', import.meta.url);
function save(name, c, zoom = 2) {
  writeFileSync(fileURLToPath(new URL(`${name}.png`, assets)), png(c.w, c.h, c.px));
  const out = process.argv[2];
  if (!out) return;
  const big = new Uint8Array(c.w * zoom * c.h * zoom * 4);
  for (let y = 0; y < c.h * zoom; y++) for (let x = 0; x < c.w * zoom; x++) {
    const s = (Math.floor(y / zoom) * c.w + Math.floor(x / zoom)) * 4;
    big.set(c.px.subarray(s, s + 4), (y * c.w * zoom + x) * 4);
  }
  writeFileSync(`${out}/${name}.png`, png(c.w * zoom, c.h * zoom, big));
}

const ROCK = ramp('#04040c', '#0c0c1c', '#161830', '#232848', '#343c66');
const STONE = ramp('#14161c', '#2a2e3a', '#444a5a', '#626a7c', '#8a92a4');
const IRON = ramp('#050508', '#121218', '#22222e', '#3a3a4c', '#62627a');
const HOT = ramp('#3a0802', '#8a1e04', '#d84c08', '#ff9420', '#ffe08a');
const VOID = ramp('#12022a', '#32086a', '#6a18c0', '#a850ff', '#e8c8ff');
const ROBE = ramp('#06040c', '#100a1e', '#1c1234', '#2c1e4e', '#42306e');
const SKIN = ramp('#1c1410', '#3c2c24', '#644c3e', '#8c705c', '#b49880');
const BONE = ramp('#14120f', '#4a4236', '#6e6450', '#948a6e', '#c4ba98');
const WOOD = ramp('#0e0906', '#221610', '#3c281a', '#5a3e28', '#7c5a3a');
const BRASS = ramp('#2a1c04', '#5c4008', '#94701c', '#c8a438', '#f4dc78');
const CLOTH = ramp('#14100c', '#2e241a', '#4a3a28', '#685438', '#86704c');
const WINE = ramp('#14040a', '#3a0a18', '#6a1a2a', '#962e3c', '#c85a58');

const limb = (c, pts, r0, r1, colors, opts) => {
  const [a, b = a] = pts, z = pts.at(-1), mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  c.tube(pts.length === 4 ? pts : pts.length === 3 ? [a, mix(a, b, 2 / 3), mix(z, b, 2 / 3), z] : [a, mix(a, z, 1 / 3), mix(a, z, 2 / 3), z], r0, r1, colors, opts);
};
const box = (c, x0, y0, x1, y1, colors, opts = {}) => c.poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], colors, { round: 3, ...opts });
const shine = (c, x, y, r = 8, color = '#a850ff', much = 0.8, core = '#e8c8ff') => { c.glow(x, y, r, color, much); c.dot(x, y, core); };
const ember = (c, x, y, r = 8) => shine(c, x, y, r, '#ff9a38', 0.8, '#ffe08a');
/** Links seen flat and on edge in turn, from one point to another. */
function chain(c, x0, y0, x1, y1, size, colors = IRON) {
  const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / (size * 1.5)));
  const at = (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
  for (let i = 0; i < n; i++) {
    const [ax, ay] = at(i / n), [bx, by] = at((i + 1.25) / n);
    if (i % 2) limb(c, [[ax, ay], [bx, by]], size * 0.32, size * 0.32, colors);
    else {
      const dx = (bx - ax) / 2, dy = (by - ay) / 2, l = Math.hypot(dx, dy) || 1, px = (-dy / l) * size * 0.6, py = (dx / l) * size * 0.6;
      for (const d of [-1, 1]) c.tube([[ax, ay], [ax + dx + px * d * 1.3, ay + dy + py * d * 1.3], [ax + dx + px * d * 1.3, ay + dy + py * d * 1.3], [bx, by]], size * 0.24, size * 0.24, colors);
    }
  }
}
const skull = (c, x, y, s) => {
  c.ellipse(x, y, 4 * s, 3.6 * s, BONE);
  box(c, x - 2 * s, y + 2 * s, x + 2 * s, y + 5 * s, BONE, { round: s });
  for (const d of [-1, 1]) c.ellipse(x + d * 1.7 * s, y + 0.4 * s, 1.3 * s, 1.2 * s, IRON, { edge: false });
};
const key = (c, x, y, s, colors = BRASS) => {
  c.ellipse(x, y, 4 * s, 4 * s, colors); c.ellipse(x, y, 1.6 * s, 1.6 * s, ROCK, { edge: false });
  box(c, x - 1.2 * s, y + 3 * s, x + 1.2 * s, y + 17 * s, colors, { round: s });
  box(c, x + s, y + 11 * s, x + 5 * s, y + 13 * s, colors, { round: s }); box(c, x + s, y + 15 * s, x + 4 * s, y + 17 * s, colors, { round: s });
};
const candle = (c, x, foot, high) => { box(c, x - 2, foot - high, x + 2, foot, BONE); c.ellipse(x, foot - high - 4, 1.6, 4, HOT, { edge: false, flat: 0.8 }); ember(c, x, foot - high - 4, 14); };

/** The things to be clicked, each on its own picture of 96 by 112, standing on its lower edge. */
const prop = (draw) => { const c = new Fine(96, 112, 4 / 3); draw(c); c.draw = draw; return c; };
const things = {
  prisoner: prop((c) => {
    c.ellipse(48, 106, 34, 6, ROCK, { tex: 1, grain: 2 });
    c.poly([[28, 108], [34, 66], [48, 56], [62, 66], [70, 108]], CLOTH, { round: 10, tex: 1.3, grain: 3 });
    c.ellipse(48, 44, 11, 12, SKIN, { tex: 0.4 });
    c.poly([[38, 48], [58, 48], [55, 68], [48, 76], [41, 68]], STONE, { round: 5, tex: 1.4, grain: 2 });
    for (const d of [-1, 1]) c.line(48 + d * 6, 43, 48 + d * 2, 44, '#1c0c10');
    for (const d of [-1, 1]) {
      limb(c, [[48 + d * 14, 68], [48 + d * 26, 84], [48 + d * 12, 92]], 4.5, 3, CLOTH);
      c.ellipse(48 + d * 10, 93, 3.4, 3, SKIN);
      box(c, 48 + d * 13 - 3, 87, 48 + d * 13 + 3, 97, IRON, { round: 2 });
      chain(c, 48 + d * 16, 94, 48 + d * 44, 108, 3);
    }
  }),
  bench: prop((c) => {
    box(c, 8, 78, 88, 86, WOOD, { bias: 0.2, tex: 0.6 });
    for (const x of [16, 80]) limb(c, [[x, 86], [x, 111]], 3.5, 3.5, WOOD);
    box(c, 14, 28, 82, 33, WOOD);
    for (let i = 0; i < 6; i++) { c.line(20 + i * 11, 32, 20 + i * 11, 38, '#62627a'); key(c, 20 + i * 11, 41, 0.9 + noise(i, 3) * 0.3, i % 3 ? BRASS : IRON); }
    box(c, 54, 66, 78, 78, IRON, { round: 3 }); box(c, 60, 58, 64, 68, IRON); box(c, 68, 58, 72, 68, IRON); box(c, 56, 56, 76, 60, BRASS);
    box(c, 16, 62, 42, 78, WOOD, { round: 4 }); box(c, 16, 68, 42, 71, IRON); c.ellipse(29, 70, 2.5, 3, BRASS);
    candle(c, 48, 78, 12);
  }),
  soullamp: prop((c) => {
    chain(c, 48, -4, 48, 34, 4);
    c.glow(48, 68, 44, '#a850ff', 0.45);
    c.poly([[26, 46], [48, 30], [70, 46]], IRON, { round: 5, tex: 0.5 });
    c.ellipse(48, 68, 15, 19, VOID, { flat: 0.6 });
    c.ellipse(48, 66, 7, 9, VOID, { bias: 0.45, edge: false });
    for (const d of [-1, 1]) c.ellipse(48 + d * 4, 66, 1.6, 2.4, ROCK, { edge: false });
    for (const x of [-20, -9, 9, 20]) limb(c, [[48 + x * 0.9, 46], [48 + x, 68], [48 + x * 0.8, 92]], 1.6, 1.6, IRON);
    box(c, 28, 90, 68, 97, IRON, { bias: 0.15 }); c.ellipse(48, 101, 5, 4, BRASS);
  }),
  tally: prop((c) => {
    c.poly([[10, 111], [14, 40], [30, 22], [60, 18], [82, 34], [88, 111]], STONE, { round: 9, tex: 1.4, grain: 4, seed: 9 });
    for (let row = 0; row < 5; row++) for (let g = 0; g < 4; g++) {
      if (row === 4 && g > 1) break;
      const x = 20 + g * 16, y = 36 + row * 14;
      for (let i = 0; i < 4; i++) c.line(x + i * 3, y, x + i * 3, y + 9, '#e4dcc4');
      c.line(x - 2, y + 7, x + 11, y + 2, '#e4dcc4');
    }
    for (let i = 0; i < 3; i++) c.line(52 + i * 3, 92, 52 + i * 3, 101, '#ff9420');
  }),
  emptycage: prop((c) => {
    chain(c, 40, -4, 40, 22, 4);
    c.poly([[14, 34], [40, 20], [66, 34]], IRON, { round: 5 });
    for (let x = 16; x <= 64; x += 9.6) limb(c, [[x, 34], [x, 102]], 1.7, 1.7, IRON);
    for (const y of [32, 100]) box(c, 12, y, 68, y + 6, IRON, { bias: 0.15 });
    c.poly([[18, 92], [60, 90], [64, 101], [16, 101]], CLOTH, { round: 5, tex: 1.2, grain: 2 });
    for (let i = 0; i < 22; i++) c.line(18 + noise(i, 5) * 44, 100, 14 + noise(i, 6) * 52, 90 + noise(i, 7) * 8, '#c8a438');
    // The door, swung wide.
    for (let i = 0; i < 4; i++) limb(c, [[68 + i * 7, 38 - i * 2], [68 + i * 7, 104 + i * 2]], 1.6, 1.6, IRON);
    limb(c, [[66, 36], [90, 30]], 2.4, 2.4, IRON); limb(c, [[66, 102], [90, 110]], 2.4, 2.4, IRON);
  }),
  wardtable: prop((c) => {
    box(c, 10, 74, 86, 81, WOOD, { bias: 0.2, tex: 0.6 });
    for (const x of [20, 76]) limb(c, [[x, 80], [x, 111]], 3.5, 3.5, WOOD);
    c.poly([[20, 74], [22, 54], [27, 48], [27, 40], [35, 40], [35, 48], [40, 54], [42, 74]], WINE, { round: 6 });
    c.ellipse(31, 40, 5, 2, CLOTH);
    for (const [x, y] of [[50, 72], [58, 72], [54, 69], [64, 71]]) c.ellipse(x, y, 4.4, 2.2, BRASS, { bias: 0.2 });
    c.poly([[44, 60], [52, 60], [50, 66], [49, 72], [52, 74], [44, 74], [47, 72], [46, 66]], BRASS, { round: 2 });
    candle(c, 75, 74, 20);
  }),
  hearth: prop((c) => {
    c.glow(42, 80, 46, '#ff7a14', 0.4);
    c.poly([[12, 111], [16, 72], [68, 72], [72, 111]], STONE, { round: 6, tex: 1.4, grain: 3 });
    c.poly([[28, 111], [30, 88], [42, 80], [54, 88], [56, 111]], IRON, { round: 8 });
    for (let i = 0; i < 16; i++) c.ellipse(20 + noise(i, 11) * 44, 68 + noise(i, 12) * 8, 3 + noise(i, 13) * 3, 2.4, HOT, { edge: false });
    for (let i = 0; i < 4; i++) c.tube([[28 + i * 9, 70], [24 + i * 10, 56], [34 + i * 8, 52], [30 + i * 9, 40 - (i % 2) * 9]], 4, 0.4, HOT, { edge: false });
    for (const [x, y] of [[80, 104], [86, 96], [76, 92]]) { c.ellipse(x, y, 7, 5, IRON); c.ellipse(x, y, 3.6, 2.2, ROCK, { edge: false }); }
    chain(c, 76, 90, 88, 60, 3);
  }),
  scales: prop((c) => {
    box(c, 30, 104, 66, 111, BRASS); limb(c, [[48, 104], [48, 26]], 3.5, 2.5, BRASS);
    limb(c, [[12, 40], [48, 28], [84, 20]], 2.2, 2.2, BRASS); c.ellipse(48, 27, 5, 5, BRASS);
    for (const [x, y, drop] of [[14, 40, 40], [82, 21, 34]]) {
      for (const d of [-1, 1]) c.line(x, y, x + d * 12, y + drop, '#94701c');
      c.poly([[x - 15, y + drop], [x + 15, y + drop], [x + 9, y + drop + 7], [x - 9, y + drop + 7]], BRASS, { round: 3 });
    }
    for (let i = 0; i < 12; i++) c.ellipse(6 + noise(i, 15) * 16, 77 - noise(i, 16) * 8, 4, 2.2, BRASS, { bias: 0.25 });
    for (const x of [76, 88]) { c.poly([[x - 4, 55], [x - 2, 46], [x + 2, 46], [x + 4, 55]], IRON, { round: 2 }); c.ellipse(x, 44, 3, 3, IRON); }
    shine(c, 14, 70, 10, '#f4dc78', 0.5, '#ffffff');
  }),
  climber: prop((c) => {
    c.poly([[14, 111], [24, 96], [72, 94], [84, 111]], ROCK, { round: 5, tex: 1.2, grain: 3 });
    for (const d of [-1, 1]) limb(c, [[46 + d * 5, 72], [46 + d * 12, 86], [46 + d * 14, 98]], 5.5, 4, STONE, { tex: 0.9, grain: 3 });
    c.poly([[36, 74], [38, 48], [56, 44], [58, 74]], STONE, { round: 8, tex: 1, grain: 3 });
    c.ellipse(46, 36, 9, 10, STONE, { tex: 0.8 });
    for (const d of [-1, 1]) c.dot(46 + d * 3, 35, '#0c0c1c');
    limb(c, [[53, 50], [68, 34], [74, 10]], 4.5, 2.8, STONE, { tex: 0.8 });
    for (let i = -2; i <= 2; i++) limb(c, [[74, 10], [74 + i * 4, 1 + Math.abs(i)]], 1.3, 0.8, STONE);
    limb(c, [[40, 52], [30, 66], [34, 78]], 4.5, 2.8, STONE);
    c.ellipse(32, 70, 9, 11, CLOTH, { tex: 1, grain: 2 }); c.line(32, 60, 50, 48, '#4a3a28'); c.ellipse(31, 66, 2, 2, BRASS);
  }),
  chainpull: prop((c) => {
    c.poly([[2, 111], [6, 90], [40, 86], [52, 96], [46, 111]], ROCK, { round: 5, tex: 1.2, grain: 3 });
    chain(c, 2, 60, 62, 84, 7); chain(c, 62, 84, 70, 122, 7);
    box(c, 14, 66, 22, 92, IRON, { bias: 0.15 }); c.ellipse(18, 66, 7, 5, BRASS);
    c.glow(70, 108, 30, '#a850ff', 0.5);
    for (let i = 0; i < 8; i++) shine(c, 56 + noise(i, 19) * 36, 70 + noise(i, 20) * 40, 4);
  }),
  crack: prop((c) => {
    c.poly([[6, 111], [10, 46], [34, 26], [46, 111]], ROCK, { round: 7, tex: 1.4, grain: 3, seed: 2 });
    c.poly([[90, 111], [86, 40], [60, 22], [50, 111]], ROCK, { round: 7, tex: 1.4, grain: 3, seed: 6 });
    c.glow(48, 68, 44, '#a850ff', 0.55);
    c.poly([[46, 24], [54, 44], [50, 58], [60, 74], [52, 90], [56, 111], [40, 111], [44, 90], [36, 76], [46, 60], [40, 44]], VOID, { flat: 0.9, edge: false });
    // The other side: sky and grass.
    c.poly([[46, 54], [52, 70], [48, 86], [42, 74]], ramp('#2a8088', '#6ac8c0', '#a8f0e0', '#e8ffff'), { flat: 0.8, edge: false });
    c.poly([[43, 78], [52, 76], [48, 88]], ramp('#1d4a2c', '#549046', '#8ab85a'), { flat: 0.6, edge: false });
    for (let i = 0; i < 9; i++) shine(c, 30 + noise(i, 23) * 40, 20 + noise(i, 24) * 80, 4);
  }),
  keyring: prop((c) => {
    chain(c, 48, -4, 48, 24, 4);
    c.tube([[20, 50], [14, 18], [82, 18], [76, 50]], 4, 4, IRON, { bias: 0.15 });
    c.tube([[20, 50], [30, 70], [66, 70], [76, 50]], 4, 4, IRON, { bias: 0.15 });
    for (const [x, y, s, colors] of [[24, 62, 2, BRASS], [38, 70, 2.3, BRASS], [54, 72, 2.1, ramp('#383846', '#8a8aa0', '#c8c8dc', '#ffffff')], [68, 64, 2, BRASS]]) key(c, x, y, s, colors);
    shine(c, 54, 88, 14, '#c8d8ff', 0.6, '#ffffff');
  }),
};
/** Choices that have no tale of their own, only something to click. */
const extras = {
  weights: prop((c) => {
    c.ellipse(48, 106, 36, 6, ROCK, { tex: 1, grain: 2 });
    for (const [x, foot, s] of [[26, 108, 1.1], [68, 108, 0.95], [46, 110, 1.5]]) {
      c.poly([[x - 12 * s, foot], [x - 8 * s, foot - 26 * s], [x + 8 * s, foot - 26 * s], [x + 12 * s, foot]], IRON, { round: 6 * s, tex: 0.6 });
      c.ellipse(x, foot - 33 * s, 8 * s, 8 * s, IRON, { bias: 0.15 });
      for (const d of [-1, 1]) c.dot(x + d * 3 * s, foot - 34 * s, '#e8c8ff');
      box(c, x - 9 * s, foot - 16 * s, x + 9 * s, foot - 12 * s, BRASS, { round: 1 });
    }
  }),
  echo: prop((c) => {
    c.glow(48, 74, 40, '#a850ff', 0.4);
    c.poly([[24, 111], [30, 96], [66, 96], [72, 111]], ROCK, { round: 5, tex: 1.2, grain: 3 });
    // A shell of stone with the other side's voice in it.
    for (let i = 0; i < 5; i++) c.ellipse(48 - i * 3, 72 + i * 2.4, 24 - i * 4.4, 22 - i * 4, i % 2 ? VOID : STONE, { tex: 0.5 });
    for (const r of [30, 37, 44]) for (let a = -0.6; a < 0.6; a += 0.08) c.dot(48 + Math.cos(a) * r, 72 + Math.sin(a) * r, '#c8a0ff');
  }),
};
for (const [name, c] of Object.entries({ ...things, ...extras })) save(name, c);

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
/** The void, with far rocks and the chains that hold them. */
function sky(c, wide, high, seed) {
  fade(c, 0, high, ['#02020a', '#0a0820', '#181044', '#2a1660', '#12082c', '#020106']);
  for (let i = 1; i <= 9; i++) c.glow(wide / 2, high * 0.5, wide * 0.05 * i, '#6a18c0', 0.04);
  for (let i = 0; i < wide / 3; i++) c.dot(noise(i, seed) * wide, noise(i, seed + 1) * high, noise(i, seed + 2) > 0.8 ? '#e8c8ff' : '#6a68a8');
  const FAR = ramp('#141238', '#1c1a48', '#262458', '#302e68', '#3a3878');
  for (let i = 0; i < 7; i++) {
    const x = noise(i, seed + 3) * wide, y = high * (0.2 + noise(i, seed + 4) * 0.5), w = wide * (0.05 + noise(i, seed + 5) * 0.14);
    c.poly([[x - w / 2, y], [x + w / 2, y], [x + w * 0.2, y + w * 0.3], [x, y + w * 0.55], [x - w * 0.25, y + w * 0.3]], FAR, { round: 4, tex: 0.8, grain: 3, seed: seed + i });
    chain(c, x, y, x + (noise(i, seed + 6) - 0.5) * 20, -4, 1.3, FAR);
  }
}
/** A ledge a tale plays on, among hanging chains. */
function ledge(seed, gap = 30, floor = 82) {
  const c = new Fine(TW, TH, 10 / 3);
  sky(c, TW, TH, seed);
  c.poly([[-6, floor - 2], [TW + 6, floor - 2], [TW + 6, floor + 12], [TW * 0.7, TH + 4], [TW * 0.3, TH + 4], [-6, floor + 12]], ROCK, { round: 6, tex: 1.3, grain: 3, seed });
  c.line(0, floor - 2, TW, floor - 2, '#6a6ab0');
  for (let i = 0; i < 16; i++) { const x = noise(i, seed + 7) * TW, y = floor + 2 + noise(i, seed + 8) * 8; c.line(x, y, x + (noise(i, seed + 9) - 0.5) * 16, y + 4, i % 2 ? '#a850ff' : '#6a18c0', 170); }
  for (let i = 0; i < 8; i++) {
    const side = i % 2 ? 1 : -1, x = TW / 2 + side * (gap + 16 + noise(i, seed + 10) * 56);
    chain(c, x, -4, x + side * noise(i, seed + 11) * 8, 14 + noise(i, seed + 12) ** 2 * 58, 2 + noise(i, seed + 13) * 1.6, i % 3 ? IRON : HOT);
  }
  for (let i = 0; i < 20; i++) shine(c, noise(i, seed + 14) * TW, noise(i, seed + 15) * floor, 3, i % 3 ? '#a850ff' : '#ff9a38', 0.6);
  return c;
}
/** Raised, so that what a picture shows stands clear of the lines told below it. */
function raise(c, by = 18) {
  c.px.copyWithin(0, Math.round(by * c.S) * c.w * 4);
  fade(c, TH - by, TH, ['#0c0c1c', '#020106']);
  return c;
}
// Each is first seen from a distance, then close before one.
Object.keys(things).forEach((name, i) => {
  const far = ledge(231 + i * 7, 30);
  stamp(far, things[name], i % 2 ? 112 : 82, 90, 0.48);
  save(`tale-${name}-1`, raise(far), 1);
  const near = ledge(237 + i * 11, 40);
  stamp(near, things[name], 96, 108, 0.92);
  save(`tale-${name}-2`, raise(near), 1);
});
// The stage for what comes of a choice: the game puts the thing on it.
save('tale-abyssafter', raise(ledge(411, 52)), 1);

// ---- the Locksmith ----
const W = 480, H = 270, FLOOR = 214;
/** Very old, bent over, a lens over one eye and keys hung all about. */
function locksmith(c, x, foot, s) {
  const p = (dx, dy) => [x + dx * s, foot + dy * s];
  c.poly([p(-44, 0), p(-40, -58), p(-22, -86), p(14, -90), p(38, -68), p(44, 0)], ROBE, { round: 18 * s, tex: 1, grain: 4 });
  chain(c, ...p(-34, -66), ...p(30, -34), 5 * s);
  c.ellipse(...p(0, -96), 17 * s, 18 * s, SKIN, { tex: 0.5 });
  c.poly([p(-24, -100), p(-16, -122), p(6, -128), p(22, -112), p(24, -96), p(14, -108), p(-12, -108)], ROBE, { round: 8 * s });
  c.poly([p(-15, -90), p(15, -90), p(11, -62), p(2, -44), p(-9, -64)], STONE, { round: 8 * s, tex: 1.5, grain: 2 });
  c.ellipse(...p(0, -93), 3 * s, 5 * s, SKIN, { bias: 0.2 });
  c.line(...p(-11, -99), ...p(-4, -98), '#1c0c10');
  c.ellipse(...p(8, -99), 7 * s, 7 * s, BRASS); c.ellipse(...p(8, -99), 4.6 * s, 4.6 * s, VOID, { flat: 0.6 }); c.glow(...p(8, -99), 12 * s, '#a850ff', 0.7); c.dot(...p(6, -101), '#ffffff');
  for (const d of [-1, 1]) { limb(c, [p(d * 28, -66), p(d * 52, -46), p(d * 40, -24), p(d * 26, -20)], 8 * s, 5 * s, ROBE); c.ellipse(...p(d * 24, -20), 6 * s, 4.6 * s, SKIN); for (let i = 0; i < 4; i++) limb(c, [p(d * (23 - i * 3), -19), p(d * (21 - i * 3), -13)], 1.2 * s, 0.7 * s, SKIN); }
  for (const [dx, k] of [[-30, 0], [-18, 1], [22, 2], [34, 3]]) key(c, ...p(dx, -52 + (k % 2) * 6), s * 1.1, k % 2 ? BRASS : IRON);
}
/** The bench on a rock of its own. The wares on it are the game's own to place, at the height of the table. */
function abyssshop() {
  const c = new Fine(W, H, 4 / 3);
  sky(c, W, H, 501);
  c.poly([[40, FLOOR - 2], [440, FLOOR - 2], [460, FLOOR + 18], [360, H + 8], [120, H + 8], [20, FLOOR + 18]], ROCK, { round: 8, tex: 1.3, grain: 5, seed: 8 });
  c.line(40, FLOOR - 2, 440, FLOOR - 2, '#6a6ab0');
  // A frame of old timber hung with keys.
  for (const x of [120, 360]) box(c, x - 6, 30, x + 6, FLOOR, WOOD, { tex: 1, grain: 3 });
  box(c, 104, 30, 376, 42, WOOD, { bias: 0.15 });
  for (let i = 0; i < 17; i++) { const x = 136 + i * 13, len = 8 + noise(i, 503) * 26; c.line(x, 42, x, 42 + len, '#62627a'); key(c, x, 46 + len, 0.9 + noise(i, 504) * 0.6, i % 4 ? BRASS : IRON); }
  for (const x of [134, 346]) chain(c, x, 30, x + (x < 240 ? -60 : 60), -10, 6);
  locksmith(c, 240, 190, 1);
  for (const x of [134, 346]) box(c, x - 18, 180, x + 18, FLOOR + 14, ROCK, { round: 5, tex: 1.2 });
  box(c, 108, 168, 372, 182, WOOD, { round: 4, bias: 0.2, tex: 0.6 });
  for (let x = 130; x < 372; x += 38) c.line(x, 170, x, 180, '#221610');
  c.poly([[196, 182], [284, 182], [276, 206], [240, 198], [204, 206]], CLOTH, { round: 4, tex: 0.9 });
  key(c, 240, 186, 1);
  for (const x of [116, 364]) candle(c, x, 168, 16);
  // Strongboxes and a heap of broken irons.
  for (const [x, y, w] of [[58, FLOOR + 6, 26], [44, FLOOR - 14, 18], [420, FLOOR + 10, 30]]) { box(c, x - w, y - w, x + w, y, WOOD, { round: 4 }); box(c, x - w, y - w * 0.62, x + w, y - w * 0.45, IRON); c.ellipse(x, y - w * 0.4, 3, 4, BRASS); }
  for (let i = 0; i < 14; i++) { const x = 390 + noise(i, 505) * 70, y = FLOOR + 12 + noise(i, 506) * 14; c.ellipse(x, y, 8, 5, IRON); c.ellipse(x, y, 4, 2.2, ROCK, { edge: false }); }
  for (let i = 0; i < 60; i++) shine(c, noise(i, 507) * W, noise(i, 508) * FLOOR, 3, i % 3 ? '#a850ff' : '#ff9a38', 0.45);
  return c;
}
save('abyssshop', abyssshop());
const seen = ledge(509, 44);
seen.glow(96, 62, 46, '#ff9a38', 0.2);
locksmith(seen, 96, 82, 0.36);
box(seen, 70, 72, 122, 78, WOOD); box(seen, 76, 78, 116, 86, ROCK);
candle(seen, 116, 72, 6);
for (const x of [72, 120]) chain(seen, x, -4, x, 46, 2);
for (const x of [72, 120]) key(seen, x, 46, 0.8);
save('tale-locksmith', raise(seen), 1);

// ---- the chains laid over a sword art or a flask ----
// A strip that repeats sideways: eight to a link, sixteen to a pair, and it starts and ends off the picture.
const strip = new Fine(48, 16, 2);
chain(strip, -16, 8, 64, 8, 16 / 3, ramp('#0c0a12', '#2c2838', '#524c66', '#857e9c', '#cac4dc'));
save('bind-chain', strip, 4);
const padlock = new Fine(32, 36, 2);
padlock.tube([[8, 20], [6, 0], [26, 0], [24, 20]], 2.6, 2.6, IRON, { bias: 0.25 });
box(padlock, 4, 16, 28, 34, BRASS, { round: 6, tex: 0.7 });
box(padlock, 6, 19, 26, 21, BRASS, { round: 1, bias: -0.25 });
padlock.ellipse(16, 25, 3, 3, ROCK, { edge: false });
box(padlock, 14.8, 25, 17.2, 31, ROCK, { round: 1, edge: false });
save('bind-lock', padlock, 4);

// ---- the crest over the Portalkeeper's banner ----
// A great lock with a violet eye in a ring of iron, horned and spiked, with chains slung out to both sides.
const crest = new Fine(200, 80, 2);
crest.glow(100, 42, 46, '#a850ff', 0.6);
for (let i = 0; i < 15; i++) {
  // Spikes fanned over the upper half, long and short in turn.
  const a = Math.PI * (1.04 + (i / 14) * 0.92), long = i % 2 ? 36 : 46;
  const at = (r, off) => [100 + Math.cos(a + off) * r, 46 + Math.sin(a + off) * r * 0.9];
  crest.poly([at(20, -0.09), at(long, 0), at(20, 0.09)], IRON, { round: 2, bias: 0.3 });
}
for (const d of [-1, 1]) {
  chain(crest, 100 + d * 22, 50, 100 + d * 62, 62, 7);
  chain(crest, 100 + d * 62, 62, 100 + d * 104, 48, 7);
  // The horns, as the Jailer wears them.
  crest.tube([[100 + d * 15, 30], [100 + d * 38, 30], [100 + d * 48, 18], [100 + d * 44, 2]], 6, 0.6, IRON, { bias: 0.35 });
  key(crest, 100 + d * 62, 60, 0.9);
}
crest.ellipse(100, 46, 25, 25, IRON, { bias: 0.2 });
crest.ellipse(100, 46, 20, 20, ROCK, { edge: false });
for (let i = 0; i < 8; i++) crest.ellipse(100 + Math.cos((i / 8) * Math.PI * 2) * 22.5, 46 + Math.sin((i / 8) * Math.PI * 2) * 22.5, 2, 2, BRASS);
crest.tube([[91, 42], [89, 22], [111, 22], [109, 42]], 3.4, 3.4, IRON, { bias: 0.4 });
box(crest, 86, 39, 114, 64, BRASS, { round: 8, tex: 0.7 });
crest.glow(100, 49, 16, '#c070ff', 0.95);
crest.ellipse(100, 48, 5, 5, VOID, { bias: 0.3 });
box(crest, 97.6, 49, 102.4, 59, VOID, { round: 1, bias: 0.3 });
crest.ellipse(100, 48, 1.8, 3.4, ROCK, { edge: false });
save('bind-crest', crest, 4);

// ---- what flanks the Portalkeeper's name over their life ----
// The left one, the right is its mirror image: a horned stud with a violet eye, and a chain trailing away from it.
const wing = new Fine(96, 36, 2);
chain(wing, 70, 20, 40, 24, 6, ramp('#14101c', '#38304c', '#5e5478', '#8e84ac', '#d4cce8'));
chain(wing, 40, 24, 2, 16, 5, ramp('#100c18', '#2c2640', '#4c4466', '#746a94', '#b4aacc'));
wing.tube([[78, 14], [62, 16], [50, 10], [50, 1]], 4.4, 0.5, IRON, { bias: 0.5 });
wing.tube([[78, 27], [66, 29], [58, 32], [52, 35]], 3, 0.4, IRON, { bias: 0.4 });
for (const [x, y] of [[94, 8], [95, 32], [68, 8]]) wing.poly([[80, 16], [x, y], [84, 24]], IRON, { round: 2, bias: 0.4 });
wing.ellipse(80, 20, 11, 11, IRON, { bias: 0.4 });
wing.ellipse(80, 20, 7, 7, BRASS);
wing.ellipse(80, 20, 4.4, 4.4, VOID, { bias: 0.3 });
wing.ellipse(80, 20, 1.2, 3.4, ROCK, { edge: false });
save('bind-wing', wing, 4);
const dangle = new Fine(12, 34, 2);
chain(dangle, 6, -2, 6, 13, 4, ramp('#14101c', '#38304c', '#5e5478', '#8e84ac', '#d4cce8'));
key(dangle, 5, 16, 0.95);
save('bind-dangle', dangle, 4);
