// The monsters of the Crimson Court (floors 71 to 80). Run with `node scripts/pixel/crimson.mjs [preview.png]`.
import { build, dome, flame, motes, ramp, shadow, spike, wave, wing, pose } from './lib.mjs';

const WAX = ramp('#2a2018', '#7c6c50', '#aa9a78', '#d8caa4', '#f8eecc');
const SHADE = ramp('#08040c', '#1a0c24', '#2c1640', '#44245c', '#663c82');
const FIRE = ramp('#5a0e02', '#c43806', '#ff8c1a', '#ffc238', '#fff09a');
const WOOD = ramp('#180a04', '#3c1c0c', '#5e3014', '#844a20', '#ae6c30');
const GOLD = ramp('#2a1800', '#7a5006', '#b88410', '#eab82c', '#ffe880', '#fffce0');
const RED = ramp('#220208', '#56081a', '#8a1028', '#c02038', '#ec4858', '#ff8c94');
const FUR = ramp('#0e0408', '#280e18', '#421a28', '#60283a', '#84404e');
const STEEL = ramp('#16060c', '#3c1420', '#62202e', '#8c3442', '#b8545c', '#e0888a');
const SKIN = ramp('#2a1820', '#8a6470', '#b8949c', '#e0c4c4', '#fcecea');
const IVORY = ramp('#2a2418', '#8a7c5a', '#bcae84', '#e4d8ae', '#fffadc');
const HAIR = ramp('#06040a', '#120c18', '#221a2e', '#382c46', '#54445e');
const DARK = ramp('#050104', '#100408', '#240a12');

/** A candle's shadow that stood up. */
function shade(c, f) {
  const b = Math.round(wave(f) * 2), s = wave(f, 1);
  shadow(c, 64, 122, 34);
  c.glow(64, 28 + b, 34, '#ff9a30', 0.28);
  c.poly([[64, 40 + b], [84, 52 + b], [92, 84], [106 + s * 4, 110], [90, 104], [84 - s * 3, 122], [72, 108], [62 + s * 3, 122], [52, 108], [40 + s * 3, 120], [36, 102], [22 - s * 4, 108], [36, 82], [44, 52 + b]], SHADE, { round: 14, tex: 0.7, grain: 5 });
  for (const dir of [-1, 1]) {
    const hy = 80 + wave(f, dir * 1.5) * 5;
    c.tube([[64 + dir * 18, 62 + b], [64 + dir * 36, 66], [64 + dir * 38, 76], [64 + dir * 44, hy]], 7, 3, SHADE, { tex: 0.5 });
    for (const a of [20, 55, 90]) spike(c, 64 + dir * 44, hy, dir > 0 ? a : 180 - a, 14, 2.4, SHADE, { bias: 0.15 });
  }
  c.ellipse(64, 56 + b, 17, 17, DARK, { flat: 0.3 });
  for (const x of [57, 72]) { c.glow(x, 55 + b, 7, '#ff6a20', 0.7); c.eye(x, 55 + b, 3.6, '#ffb830', { pupil: false, shut: Math.floor(f) === 3 }); }
  c.tube([[55, 65 + b], [60, 70], [68, 70], [73, 65 + b]], 1.2, 1.2, FIRE, { edge: false });
  // Candle on its head, wax running down.
  c.ellipse(64, 42 + b, 15, 5, GOLD);
  c.poly([[57, 24 + b], [71, 24 + b], [72, 42 + b], [56, 42 + b]], WAX, { round: 7 });
  for (const [x, len] of [[57, 12], [62, 7], [70, 16]]) c.tube([[x, 26 + b], [x, 30], [x, 32], [x, 26 + len + b]], 2.2, 2.4, WAX);
  c.line(64, 24 + b, 64, 19 + b, '#120c18');
  flame(c, 64, 20 + b, 6, 17, f, 1, FIRE);
  motes(c, [[24, 40], [104, 34], [16, 84], [110, 80]], f, '#ff9a30', '#ffe890');
}

/** A treasure chest with an appetite. */
function chest(c, f) {
  const open = pose([10, 20, 26, 16], f), lift = Math.floor(f) === 2 ? -3 : 0, top = 74 - open + lift;
  shadow(c, 64, 122, 50);
  for (const x of [30, 98]) c.tube([[x, 108 + lift], [x + (x > 64 ? 6 : -6), 112], [x, 118], [x + (x > 64 ? 8 : -8), 121]], 5, 3.5, FUR);
  // Inside.
  c.poly([[22, top + 4], [106, top + 4], [106, 84 + lift], [22, 84 + lift]], DARK, { flat: 0.3 });
  c.glow(64, 76 + lift, 26, '#c02038', 0.6);
  for (const x of [50, 76]) { c.eye(x, top + 14, 5, '#ffd030', { shut: Math.floor(f) === 3 }); }
  // Lid.
  const lid = dome(64, top, 46, 30);
  c.poly(lid, WOOD, { round: 16, tex: 0.5, grain: 2 });
  for (const x of [28, 64, 100]) c.tube([[x, top - (x === 64 ? 30 : 20)], [x, top - 14], [x, top - 8], [x, top]], 4, 4, GOLD);
  c.poly([[18, top - 4], [110, top - 4], [110, top + 4], [18, top + 4]], GOLD, { round: 3 });
  for (let x = 24; x <= 100; x += 9) spike(c, x + 2, top + 3, 90, 9 + (x % 2) * 3, 3.6, IVORY);
  // Box.
  c.poly([[20, 84 + lift], [108, 84 + lift], [104, 114 + lift], [24, 114 + lift]], WOOD, { round: 8, tex: 0.5, grain: 2, seed: 4 });
  for (const y of [94, 104]) c.line(22, y + lift, 106, y + lift, '#3c1c0c');
  for (const x of [28, 100]) c.poly([[x - 4, 84 + lift], [x + 4, 84 + lift], [x + 4, 114 + lift], [x - 4, 114 + lift]], GOLD, { round: 3 });
  c.poly([[18, 80 + lift], [110, 80 + lift], [110, 87 + lift], [18, 87 + lift]], GOLD, { round: 3 });
  for (let x = 28; x <= 96; x += 9) spike(c, x + 2, 82 + lift, 270, 8, 3.4, IVORY);
  c.ellipse(64, 96 + lift, 9, 10, GOLD); c.ellipse(64, 94 + lift, 3, 3, DARK, { edge: false }); spike(c, 64, 95 + lift, 90, 7, 2.6, DARK);
  // Tongue hanging out, and coins.
  c.tube([[68, 78 + lift], [86, 74], [90, 92], [84 + wave(f) * 4, 104 + lift]], 8, 5, RED, { tex: 0.2 });
  c.line(72, 79 + lift, 86, 92 + lift, '#56081a');
  for (const [x, y] of [[12, 119], [20, 121], [112, 120], [105, 122], [44, 121]]) c.ellipse(x, y, 5, 2.4, GOLD);
  motes(c, [[14, 60], [112, 54], [30, 32], [98, 28]], f, '#ffd860');
}

/** A bat of the court with a ruffled collar. */
function courtbat(c, f) {
  const flap = pose([16, 2, -13, 2], f), y = 66 - flap * 0.35;
  shadow(c, 64, 122, 26);
  for (const dir of [-1, 1]) wing(c, 64 + dir * 10, y - 4, dir, 52, flap, RED, FUR);
  c.ellipse(64, y + 10, 16, 21, FUR, { tex: 0.7, grain: 2 });
  c.poly([[56, y + 2], [72, y + 2], [68, y + 26], [60, y + 26]], DARK, { round: 4 });
  for (const yy of [8, 14, 20]) c.ellipse(64, y + yy, 1.6, 1.6, GOLD, { edge: false });
  for (const dir of [-1, 1]) {
    for (const a of [65, 90, 115]) spike(c, 64 + dir * 8, y + 29, a, 9, 1.6, IVORY);
    c.poly([[64 + dir * 2, y - 2], [64 + dir * 24, y - 14], [64 + dir * 20, y + 6]], RED, { round: 5 });
  }
  c.ellipse(64, y - 14, 16, 14, FUR, { tex: 0.6, grain: 2 });
  for (const dir of [-1, 1]) {
    c.poly([[64 + dir * 5, y - 24], [64 + dir * 24, y - 46], [64 + dir * 18, y - 14]], FUR, { round: 5 });
    c.poly([[64 + dir * 10, y - 23], [64 + dir * 20, y - 38], [64 + dir * 16, y - 18]], RED, { edge: false, round: 3 });
    c.eye(64 + dir * 7, y - 16, 4.2, '#ffd030', { shut: Math.floor(f) === 3 });
    c.line(64 + dir * 2, y - 20, 64 + dir * 13, y - 24, '#0e0408');
  }
  c.ellipse(64, y - 9, 3, 2.4, RED);
  c.poly([[55, y - 5], [73, y - 5], [69, y + 2], [59, y + 2]], DARK, { flat: 0.3 });
  spike(c, 59, y - 5, 90, 8, 1.8, IVORY); spike(c, 69, y - 5, 90, 8, 1.8, IVORY);
  c.ellipse(64, y + 2, 4, 3.4, GOLD); c.ellipse(64, y + 2, 2, 1.8, RED, { edge: false, bias: 0.25 });
}

/** An imp that drinks more than is good for it. */
function bloodimp(c, f) {
  const hop = pose([0, -3, -5, -2], f), y = 70 + hop, s = wave(f, 1);
  shadow(c, 64, 122, 30);
  for (const dir of [-1, 1]) wing(c, 64 + dir * 10, y - 2, dir, 38, pose([4, 9, -3, 2], f), FUR, RED);
  c.tube([[70, y + 24], [100, y + 34], [110, y + 14], [98 + s * 3, y + 2]], 3.6, 1.4, RED);
  spike(c, 98 + s * 3, y + 3, 250, 13, 6, RED);
  for (const dir of [-1, 1]) {
    c.tube([[64 + dir * 8, y + 22], [64 + dir * 24, y + 26], [64 + dir * 12, y + 38], [64 + dir * 17, 119]], 6, 2.8, RED);
    c.poly([[64 + dir * 12, 116], [64 + dir * 26, 122], [64 + dir * 11, 123]], DARK, { round: 3 });
  }
  c.ellipse(64, y + 14, 16, 17, RED, { tex: 0.35, grain: 3 });
  c.ellipse(64, y + 19, 10, 10, SKIN, { edge: false, alpha: 130 });
  c.ellipse(64, y - 14, 23, 19, RED, { tex: 0.3 });
  for (const dir of [-1, 1]) {
    c.tube([[64 + dir * 13, y - 28], [64 + dir * 28, y - 32], [64 + dir * 30, y - 42], [64 + dir * 24, y - 50]], 5.5, 0.8, DARK, { bias: 0.3 });
    c.poly([[64 + dir * 19, y - 20], [64 + dir * 40, y - 20], [64 + dir * 20, y - 8]], RED, { round: 4 });
    c.eye(64 + dir * 10, y - 17, 5.6, '#e8ff40', { shut: Math.floor(f) === 2 });
    c.line(64 + dir * 2, y - 21, 64 + dir * 18, y - 28, '#220208');
  }
  c.poly([[47, y - 8], [56, y - 4], [72, y - 4], [81, y - 8], [73, y + 3], [55, y + 3]], DARK, { flat: 0.3 });
  for (const x of [53, 59, 65, 71]) spike(c, x + 1, y - 5, 90, x === 53 || x === 71 ? 7 : 4, 1.8, IVORY);
  // A goblet, and the other hand raised.
  c.tube([[50, y + 8], [36, y + 14], [30, y + 10], [28, y + 2]], 4.6, 3, RED);
  c.poly(dome(26, y - 8, 10, -10).concat([[36, y - 12], [16, y - 12]]), GOLD, { round: 5 });
  c.ellipse(26, y - 12, 10, 3, RED, { bias: 0.2 });
  c.tube([[26, y + 1], [26, y + 3], [26, y + 6], [26, y + 9]], 2, 2, GOLD); c.ellipse(26, y + 10, 6, 2.6, GOLD);
  c.ellipse(28, y + 2, 4, 3.6, RED);
  c.tube([[78, y + 8], [90, y + 8], [94, y - 2], [96, y - 8 + s * 3]], 4.6, 3, RED);
  for (const a of [-130, -90, -50]) spike(c, 96, y - 8 + s * 3, a, 9, 2, RED);
  c.ellipse(16, y - 4 + (f % 4) * 6, 1.8, 2.8, RED, { bias: 0.2 });
}

/** A knight of the court in armour the colour of old wine. */
function guard(c, f) {
  const b = Math.round(wave(f)), s = wave(f, 1);
  shadow(c, 64, 122, 40);
  c.poly([[44, 52 + b], [84, 52 + b], [100 + s * 3, 112], [86, 106], [78, 116], [50, 116], [42, 106], [28 - s * 3, 112]], RED, { round: 10, tex: 0.3, bias: -0.15 });
  for (const x of [54, 76]) {
    c.tube([[x, 86 + b], [x, 98], [x, 106], [x, 116]], 8, 6.5, STEEL);
    c.ellipse(x, 98, 7.5, 6, STEEL); c.ellipse(x, 98, 2, 2, GOLD, { edge: false });
    c.poly([[x - 11, 123], [x - 7, 113], [x + 7, 113], [x + 9, 123]], STEEL, { round: 4 });
  }
  c.poly([[45, 52 + b], [83, 52 + b], [78, 76 + b], [72, 90 + b], [56, 90 + b], [50, 76 + b]], STEEL, { round: 14 });
  c.line(64, 56 + b, 64, 86 + b, '#3c1420'); c.line(65, 56 + b, 65, 86 + b, '#e0888a', 150);
  c.poly([[64, 62 + b], [70, 70 + b], [64, 80 + b], [58, 70 + b]], GOLD, { round: 4 });
  c.ellipse(64, 70 + b, 2.6, 3.4, RED, { bias: 0.2, edge: false });
  c.poly([[52, 86 + b], [76, 86 + b], [80, 96 + b], [66, 92 + b], [64, 98 + b], [62, 92 + b], [48, 96 + b]], GOLD, { round: 3 });
  // Great helm with plume.
  c.tube([[64, 20 + b], [78, 2], [96, 14 + s * 3], [98 + s * 4, 34]], 8, 1.5, RED, { tex: 0.7, grain: 2 });
  c.poly([[50, 28 + b], [56, 19 + b], [72, 19 + b], [78, 28 + b], [77, 50 + b], [64, 56 + b], [51, 50 + b]], STEEL, { round: 12 });
  c.poly([[52, 33 + b], [76, 33 + b], [75, 39 + b], [53, 39 + b]], DARK, { flat: 0.2 });
  for (const x of [58, 70]) { c.glow(x, 36 + b, 6, '#ff3040', 0.8); c.ellipse(x, 36 + b, 2.6, Math.floor(f) === 3 ? 0.6 : 1.8, FIRE, { edge: false, bias: 0.2 }); }
  c.line(64, 39 + b, 64, 53 + b, '#eab82c');
  for (const x of [56, 60, 68, 72]) c.line(x, 43 + b, x, 49 + b, '#16060c');
  c.tube([[50, 26 + b], [64, 21], [64, 21], [78, 26 + b]], 2.4, 2.4, GOLD);
  // Pauldrons, shield and halberd.
  c.tube([[102, 6 + b], [102, 40], [102, 80], [102, 121]], 2.4, 2.4, WOOD);
  c.poly([[102, 14 + b], [118, 10 + b], [114, 24 + b], [118, 38 + b], [102, 32 + b]], STEEL, { round: 4, bias: 0.2 });
  spike(c, 102, 14 + b, 270, 13, 4, GOLD); spike(c, 100, 24 + b, 180, 9, 4, STEEL);
  for (const dir of [-1, 1]) {
    c.ellipse(64 + dir * 24, 55 + b, 13, 11, STEEL, { angle: dir * 24 });
    spike(c, 64 + dir * 28, 48 + b, 270 + dir * 35, 13, 4.5, GOLD);
  }
  c.tube([[86, 58 + b], [96, 66], [92, 72], [102, 72 + b]], 6, 4.5, STEEL);
  c.ellipse(102, 72 + b, 5.5, 6, STEEL);
  c.tube([[42, 58 + b], [32, 66], [30, 72], [32, 78 + b]], 6, 4.5, STEEL);
  c.poly([[14, 58 + b], [46, 58 + b], [46, 88 + b], [30, 106 + b], [14, 88 + b]], GOLD, { round: 6 });
  c.poly([[18, 62 + b], [42, 62 + b], [42, 86 + b], [30, 100 + b], [18, 86 + b]], RED, { round: 10 });
  c.poly([[30, 68 + b], [34, 78 + b], [38, 74 + b], [30, 92 + b], [22, 74 + b], [26, 78 + b]], GOLD, { round: 2 });
}

/** A portrait that watches you, and does not care to stay inside its frame. */
function portrait(c, f) {
  const lift = Math.round(wave(f) * 3), y = 60 + lift, look = pose([-2, 0, 2, 0], f);
  shadow(c, 64, 122, 30);
  c.glow(64, y, 56, '#c02038', 0.18);
  c.poly([[30, y - 44], [98, y - 44], [98, y + 46], [30, y + 46]], GOLD, { round: 9, tex: 0.4, grain: 2 });
  c.poly([[39, y - 35], [89, y - 35], [89, y + 37], [39, y + 37]], DARK, { round: 4, tex: 0.6 });
  for (const [x, yy] of [[34, -40], [94, -40], [34, 42], [94, 42], [64, -46], [64, 48], [28, 1], [100, 1]]) {
    c.ellipse(x, y + yy, 6, 6, GOLD);
    c.ellipse(x, y + yy, 2.4, 2.4, RED, { bias: 0.2 });
  }
  c.poly([[44, y + 37], [48, y + 16], [64, y + 10], [80, y + 16], [84, y + 37]], FUR, { round: 8, edge: false });
  c.poly([[54, y + 14], [64, y + 30], [74, y + 14]], SKIN, { round: 3, edge: false });
  c.ellipse(64, y - 4, 15, 19, SKIN, { bias: -0.08 });
  c.poly([[46, y + 4], [48, y - 22], [64, y - 30], [80, y - 22], [82, y + 4], [74, y - 14], [66, y - 18], [52, y - 10]], HAIR, { round: 5 });
  for (const dir of [-1, 1]) {
    c.ellipse(64 + dir * 6.5, y - 6, 5, 4, IVORY, { edge: false, bias: 0.2 });
    c.ellipse(64 + dir * 6.5 + look, y - 6, 2.4, 3, RED, { edge: false, bias: 0.25 });
    c.dot(64 + dir * 6.5 + look, y - 6, '#050104');
    c.line(64 + dir * 2, y - 11, 64 + dir * 12, y - 13, '#120c18');
  }
  c.line(64, y - 4, 63, y + 3, '#8a6470');
  c.tube([[56, y + 7], [60, y + 11], [70, y + 11], [74, y + 6]], 1.6, 1.2, RED, { edge: false });
  spike(c, 60, y + 10, 90, 4, 1.2, IVORY); spike(c, 70, y + 10, 90, 4, 1.2, IVORY);
  // Paint running over the frame, and pale hands reaching out.
  for (const [x, len] of [[46, 9], [70, 14], [86, 6]]) c.tube([[x, y + 40], [x, y + 43], [x, y + 46], [x, y + 46 + len + (f % 2) * 2]], 2, 2.6, RED);
  for (const dir of [-1, 1]) {
    const hy = y + 18 + wave(f, dir * 2) * 4;
    c.tube([[64 + dir * 24, y + 24], [64 + dir * 40, y + 30], [64 + dir * 46, y + 26], [64 + dir * 50, hy]], 5, 3.4, SKIN);
    for (const a of [-100, -60, -20, 20]) spike(c, 64 + dir * 50, hy, dir > 0 ? a : 180 - a, 11, 1.8, SKIN);
  }
}

/** The Red Countess, in all her finery. */
function countess(c, f) {
  const b = Math.round(wave(f) * 2), s = wave(f, 1), cx = 96;
  shadow(c, cx, 170, 66);
  c.glow(cx, 76 + b, 92, '#ff2848', 0.18);
  // Great wings of the night.
  for (const dir of [-1, 1]) wing(c, cx + dir * 22, 76 + b, dir, 66, wave(f) * 14, DARK, RED);
  // Collar standing high.
  c.poly([[cx - 14, 70 + b], [cx - 44, 24 + b], [cx - 24, 34 + b], [cx - 18, 20 + b], [cx - 6, 56 + b], [cx + 6, 56 + b], [cx + 18, 20 + b], [cx + 24, 34 + b], [cx + 44, 24 + b], [cx + 14, 70 + b]], RED, { round: 8, bias: -0.2 });
  // Gown.
  c.poly([[cx - 16, 92 + b], [cx + 16, 92 + b], [cx + 40, 118], [cx + 68, 166 + s], [cx + 44, 160], [cx + 28, 171], [cx + 10, 162], [cx - 10, 171], [cx - 28, 160], [cx - 46, 171], [cx - 68, 166 - s], [cx - 40, 118]], RED, { round: 20, tex: 0.3, grain: 9 });
  c.poly([[cx - 8, 98 + b], [cx + 8, 98 + b], [cx + 22, 164], [cx - 22, 164]], DARK, { round: 8, tex: 0.4 });
  for (const x of [-46, -30, 30, 46]) c.tube([[cx + x * 0.3, 104 + b], [cx + x * 0.7, 126], [cx + x * 0.9, 142], [cx + x + s, 162]], 1.4, 1.4, DARK, { edge: false, alpha: 200 });
  for (let x = -60; x <= 60; x += 12) c.ellipse(cx + x, 163 + Math.abs(x % 24) / 6, 3, 3.4, GOLD);
  for (const y of [112, 128, 144]) { c.ellipse(cx, y, 3.4, 4, GOLD); c.ellipse(cx, y, 1.6, 2, RED, { edge: false, bias: 0.25 }); }
  // Bodice.
  c.poly([[cx - 20, 68 + b], [cx + 20, 68 + b], [cx + 12, 92 + b], [cx + 15, 100 + b], [cx, 108 + b], [cx - 15, 100 + b], [cx - 12, 92 + b]], HAIR, { round: 10 });
  c.poly([[cx - 14, 68 + b], [cx + 14, 68 + b], [cx, 82 + b]], SKIN, { round: 5 });
  for (const y of [86, 92, 98]) { c.line(cx - 6, y + b - 3, cx + 6, y + b + 2, '#eab82c'); c.line(cx + 6, y + b - 3, cx - 6, y + b + 2, '#eab82c'); }
  c.ellipse(cx, 76 + b, 4, 5, RED, { bias: 0.25 }); c.glow(cx, 76 + b, 10, '#ff3050', 0.6);
  // Arms: a glass of red in one hand, the other beckoning.
  for (const dir of [-1, 1]) c.ellipse(cx + dir * 22, 70 + b, 11, 9, RED, { angle: dir * 25 });
  c.tube([[cx + 24, 72 + b], [cx + 44, 82], [cx + 40, 100], [cx + 52, 94 + b]], 6, 2.8, HAIR);
  c.ellipse(cx + 54, 92 + b, 4, 4.5, SKIN);
  c.poly(dome(cx + 56, 74 + b, 10, -13).concat([[cx + 66, 66 + b], [cx + 46, 66 + b]]), WAX, { round: 5, alpha: 190 });
  c.poly(dome(cx + 56, 76 + b, 8, -9), RED, { round: 4, bias: 0.15 });
  c.tube([[cx + 56, 86 + b], [cx + 56, 90], [cx + 55, 92], [cx + 54, 96 + b]], 1.4, 1.4, GOLD);
  c.tube([[cx - 24, 72 + b], [cx - 46, 84], [cx - 44, 96], [cx - 58, 86 + b + s * 3]], 6, 2.8, HAIR);
  c.ellipse(cx - 60, 84 + b + s * 3, 4.5, 4, SKIN);
  for (const a of [-160, -125, -90, -55]) spike(c, cx - 62, 83 + b + s * 3, a, 12, 1.6, SKIN);
  c.glow(cx - 62, 66 + b, 14, '#ff2040', 0.7);
  c.ellipse(cx - 62, 66 + b, 6 + s, 6 + s, RED, { bias: 0.2 });
  // Head: piled black hair, pale face, crown.
  c.ellipse(cx, 34 + b, 23, 21, HAIR, { tex: 0.3 });
  c.ellipse(cx, 18 + b, 14, 12, HAIR, { tex: 0.3 });
  for (const dir of [-1, 1]) c.tube([[cx + dir * 17, 34 + b], [cx + dir * 28, 48], [cx + dir * 16, 62], [cx + dir * 24, 74 + b + s * dir]], 7, 2, HAIR);
  c.ellipse(cx, 45 + b, 14, 17, SKIN);
  c.poly([[cx - 16, 44 + b], [cx - 15, 28 + b], [cx, 24 + b], [cx + 15, 28 + b], [cx + 16, 44 + b], [cx + 9, 33 + b], [cx, 37 + b], [cx - 9, 33 + b]], HAIR, { round: 4 });
  for (const dir of [-1, 1]) {
    c.glow(cx + dir * 6.5, 43 + b, 6, '#ff2040', 0.7);
    c.eye(cx + dir * 6.5, 43 + b, 3.6, '#ff3850', { shut: Math.floor(f) === 3 });
    c.line(cx + dir * 2, 39 + b, cx + dir * 12, 36 + b, '#120c18'); c.line(cx + dir * 10, 43 + b, cx + dir * 14, 40 + b, '#120c18');
    c.ellipse(cx + dir * 14.5, 52 + b, 2, 3.4, RED, { bias: 0.2 });
  }
  c.line(cx, 45 + b, cx - 1, 50 + b, '#8a6470');
  c.tube([[cx - 6, 54 + b], [cx - 2, 58], [cx + 2, 58], [cx + 6, 54 + b]], 2, 2, RED);
  spike(c, cx - 3.5, 56 + b, 90, 5, 1.2, IVORY); spike(c, cx + 3.5, 56 + b, 90, 5, 1.2, IVORY);
  c.poly([[cx - 14, 20 + b], [cx - 18, 4 + b], [cx - 8, 12 + b], [cx, 0 + b], [cx + 8, 12 + b], [cx + 18, 4 + b], [cx + 14, 20 + b]], GOLD, { round: 4 });
  for (const [x, y] of [[0, 12], [-10, 16], [10, 16]]) c.ellipse(cx + x, y + b, 2.4, 3, RED, { bias: 0.2 });
  motes(c, [[14, 140], [178, 132], [30, 36], [166, 30], [20, 108], [172, 96]], f, '#ff4860', '#ffc0c8');
}

build('crimson', [
  ['shade', shade, 128, 128],
  ['chest', chest, 128, 128],
  ['bat', courtbat, 128, 128],
  ['imp', bloodimp, 128, 128],
  ['guard', guard, 128, 128],
  ['portrait', portrait, 128, 128],
  ['countess', countess, 192, 184],
]);
