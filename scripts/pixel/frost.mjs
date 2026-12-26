// The monsters of Frostveil (floors 21 to 30). Run with `node scripts/pixel/frost.mjs [preview.png]`.
import { build, crystal, dome, motes, plume, ramp, shadow, spike, wave, pose } from './lib.mjs';

const SNOW = ramp('#2c4260', '#8aa8c8', '#b4cce4', '#d8e8f6', '#f4faff', '#ffffff');
const FROST = ramp('#14284a', '#3a6a9c', '#5c96c0', '#8cc4de', '#c4eaf4', '#f0ffff');
const ICE = ramp('#0c2448', '#1e5898', '#3490cc', '#68c4ea', '#b8f0fc', '#f4ffff');
const DEEP = ramp('#0a1230', '#1a2a62', '#2a4690', '#4470ba', '#74a4da');
const FOX = ramp('#1c2c4c', '#5c7ca4', '#86a8cc', '#b4d0e8', '#e0f0fc', '#ffffff');
const BEAK = ramp('#2a1c06', '#8a6010', '#c89420', '#f0c440', '#ffec9a');
const JELLY = ramp('#12204e', '#2c5a9e', '#4a8cc8', '#7cc0e8', '#b8ecf8', '#f0ffff');
const SKIN = ramp('#101c30', '#34506e', '#507494', '#749cb8', '#a0c6da');
const MAW = ramp('#04060e', '#0a1024', '#18244a');
const ROBE = ramp('#0c1440', '#1c2c74', '#2c48a6', '#4870cc', '#76a4e8', '#b0d4f8');
const flakes = (c, spots, f) => spots.forEach(([x, y], i) => {
  const fall = ((f + i) % 4) * 4, px = x + wave(f, i) * 2;
  c.dot(px, y + fall, '#ffffff');
  if (i % 2) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) c.dot(px + dx, y + fall + dy, '#b8e4f8');
});

/** A fox with a coat of rime and a great brush of a tail. */
function fox(c, f) {
  const b = Math.round(wave(f)), s = wave(f, 1);
  shadow(c, 66, 122, 44);
  c.tube([[88, 98], [116, 100], [126, 74 + s * 3], [106 + s * 4, 50]], 10, 4, FOX, { tex: 0.7, grain: 3 });
  c.tube([[112, 86], [124, 72], [116, 58], [104 + s * 4, 48]], 9, 2, SNOW, { tex: 0.5 });
  for (const x of [56, 92]) c.tube([[x, 92], [x + 6, 102], [x + 5, 112], [x + 4, 120]], 6.5, 4, FOX, { bias: -0.22 });
  c.ellipse(80, 88 + b, 28, 20, FOX, { tex: 0.7, grain: 3 });
  for (const [x, y, a, l] of [[72, 70, 260, 16], [84, 70, 275, 20], [96, 74, 295, 14], [64, 68, 250, 12]]) crystal(c, x, y + b, a, l, 4, ICE);
  for (const x of [50, 86]) {
    c.tube([[x + 4, 94 + b], [x - 2, 104], [x, 110], [x - 1, 117]], 8, 4.5, FOX, { tex: 0.5 });
    c.ellipse(x - 2, 119, 8, 4.5, SNOW);
    for (const dx of [-5, -1, 3]) c.line(x + dx - 2, 120, x + dx - 3, 123, '#1c2c4c');
  }
  // Chest ruff.
  for (const [x, y, a, l] of [[44, 82, 120, 24], [52, 84, 95, 26], [60, 82, 72, 22], [38, 78, 140, 18]]) spike(c, x, y + b, a, l, 9, SNOW, { tex: 0.5, grain: 2 });
  c.ellipse(46, 66 + b, 22, 20, FOX, { tex: 0.5, grain: 3 });
  for (const [x, lean, inner] of [[36, -12, 1], [58, 10, 1]]) {
    c.poly([[x - 9, 54 + b], [x + lean, 22 + b + (f === 2 && x > 50 ? 3 : 0)], [x + 9, 54 + b]], FOX, { round: 5, tex: 0.4 });
    if (inner) c.poly([[x - 4, 51 + b], [x + lean * 0.8, 32 + b], [x + 4, 51 + b]], DEEP, { edge: false, round: 3 });
  }
  for (const [x, y, a] of [[28, 72, 165], [28, 78, 145], [64, 72, 20], [64, 78, 40]]) spike(c, x, y + b, a, 14, 5, SNOW);
  c.poly([[30, 66 + b], [8, 78 + b], [12, 84 + b], [34, 86 + b], [44, 74 + b]], SNOW, { round: 8, tex: 0.3 });
  c.ellipse(9, 79 + b, 4.5, 3.8, MAW);
  c.line(12, 84 + b, 30, 83 + b, '#1c2c4c');
  spike(c, 17, 83 + b, 90, 5, 1.6, SNOW); spike(c, 25, 83 + b, 90, 4, 1.4, SNOW);
  c.eye(34, 64 + b, 4.2, '#4ae8ff', { shut: Math.floor(f) === 3 });
  c.eye(54, 64 + b, 4.2, '#4ae8ff', { shut: Math.floor(f) === 3 });
  c.line(28, 57 + b, 40, 61 + b, '#1c2c4c'); c.line(60, 57 + b, 48, 61 + b, '#1c2c4c');
  if (f < 2) c.glow(4, 88 + f * 3, 7 + f * 2, '#dff4ff', 0.6);
  flakes(c, [[14, 20], [104, 24], [120, 100], [76, 10], [8, 50]], f);
}

/** A living cluster of ice. */
function shard(c, f) {
  const lift = Math.round(wave(f) * 4), y = 68 + lift, s = wave(f, 1.5);
  shadow(c, 64, 122, 26 - lift);
  c.glow(64, y, 56, '#60d0ff', 0.25);
  for (const [a, len, w] of [[200, 34, 8], [340, 34, 8], [135, 30, 7], [45, 30, 7], [270, 50, 12], [235, 42, 9], [305, 42, 9], [90, 40, 10]]) crystal(c, 64, y, a, len, w, ICE);
  c.poly([[64, y - 26], [86, y - 6], [76, y + 22], [64, y + 30], [52, y + 22], [42, y - 6]], ICE, { round: 14 });
  c.poly([[64, y - 26], [64, y + 4], [42, y - 6]], FROST, { edge: false, bias: 0.2 });
  c.poly([[64, y + 4], [76, y + 22], [64, y + 30]], DEEP, { edge: false });
  for (const [x0, y0, x1, y1] of [[64, -26, 64, 4], [64, 4, 42, -6], [64, 4, 86, -6], [64, 4, 52, 22], [64, 4, 76, 22]]) c.line(x0, y + y0, x1, y + y1, '#e8fcff', 150);
  c.glow(64, y + 2, 18 + s * 3, '#ffffff', 0.55);
  c.eye(54, y - 3, 4.6, '#2090ff', { pupil: false, shut: Math.floor(f) === 3 });
  c.eye(74, y - 3, 4.6, '#2090ff', { pupil: false, shut: Math.floor(f) === 3 });
  c.tube([[46, y - 12], [52, y - 12], [58, y - 10], [62, y - 7]], 2.2, 1.6, DEEP); c.tube([[82, y - 12], [76, y - 12], [70, y - 10], [66, y - 7]], 2.2, 1.6, DEEP);
  // Splinters circling.
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + (f / 4) * ((Math.PI * 2) / 5);
    crystal(c, 64 + Math.cos(a) * 50, y + Math.sin(a) * 30, 270 + Math.cos(a) * 25, 13, 3.6, ICE);
  }
  flakes(c, [[16, 14], [108, 20], [22, 96], [104, 98]], f);
}

/** Something big hiding in a heap of snow. */
function lurker(c, f) {
  const b = Math.round(wave(f) * 2), s = wave(f, 1);
  shadow(c, 64, 122, 58);
  for (const [x, y, a, l] of [[40, 62, 240, 24], [64, 52, 270, 30], [88, 62, 300, 22]]) crystal(c, x, y + b, a, l, 7, ICE);
  for (const [x, y, rx, ry] of [[64, 88, 44, 36], [34, 98, 26, 23], [96, 100, 25, 22], [56, 70, 28, 22], [82, 74, 24, 20]]) c.ellipse(x, y + b * (ry / 36), rx, ry, SNOW, { tex: 0.35, grain: 5, seed: x });
  c.ellipse(62, 110, 56, 12, SNOW, { tex: 0.4, grain: 4 });
  // The hollow it looks out of.
  c.ellipse(62, 86 + b, 30, 20 + s * 2, MAW, { flat: 0.3 });
  for (const x of [50, 76]) c.eye(x, 79 + b, 5.6, '#ffe04a', { shut: Math.floor(f) === 3 });
  for (let i = 0; i < 7; i++) spike(c, 40 + i * 7.3, 69 + b + Math.abs(i - 3) * 2.2 - s, 90, 8 + (i % 2) * 4, 3, FROST);
  for (let i = 0; i < 6; i++) spike(c, 44 + i * 7.4, 104 + b - Math.abs(i - 2.5) * 2.2 + s, 270, 8 + (i % 2) * 3, 3, FROST);
  // Claws of ice reaching out.
  for (const dir of [-1, 1]) {
    const x = 64 + dir * 46, lift = wave(f, dir) * 3;
    c.tube([[64 + dir * 30, 92], [x, 86 + lift], [x + dir * 6, 100], [x + dir * 4, 110 + lift]], 9, 8, SNOW, { tex: 0.5 });
    for (const dx of [-7, 0, 7]) spike(c, x + dir * 4 + dx, 114 + lift, 90 + dx * 2, 11, 3, ICE);
  }
  for (const [x, y] of [[30, 90], [96, 92], [50, 62], [80, 64], [20, 106]]) c.ellipse(x, y + b, 3, 2, FROST, { edge: false });
  flakes(c, [[10, 30], [110, 26], [44, 18], [88, 34], [120, 70], [6, 74]], f);
}

/** A snow owl with frost in its feathers. */
function owl(c, f) {
  const flap = pose([0, 6, 0, -5], f), b = Math.round(wave(f));
  shadow(c, 64, 122, 34);
  for (const dir of [-1, 1]) plume(c, 64 + dir * 22, 70 + b, dir, 35, flap, FOX, FROST);
  for (const x of [52, 76]) {
    c.ellipse(x, 110, 7, 6, SNOW, { tex: 0.8, grain: 2 });
    for (const a of [55, 90, 125]) spike(c, x, 113, a, 10, 2.2, BEAK);
  }
  c.ellipse(64, 82 + b, 28, 32, FOX, { tex: 0.5, grain: 3 });
  c.ellipse(64, 90 + b, 19, 22, SNOW, { tex: 0.3 });
  for (let row = 0; row < 4; row++) for (let i = 0; i < 5 - (row % 2); i++) {
    const x = 50 + i * 7 + (row % 2) * 3.5, y = 78 + row * 8 + b;
    c.line(x - 2, y, x, y + 3, '#5c7ca4'); c.line(x + 2, y, x, y + 3, '#5c7ca4');
  }
  c.ellipse(64, 46 + b, 30, 25, FOX, { tex: 0.45, grain: 3, seed: 6 });
  for (const dir of [-1, 1]) {
    spike(c, 64 + dir * 18, 30 + b, dir > 0 ? -55 : 235, 22, 7, FOX, { tex: 0.5 });
    spike(c, 64 + dir * 24, 38 + b, dir > 0 ? -30 : 210, 16, 5, SNOW);
    c.ellipse(64 + dir * 13, 47 + b, 14, 14, SNOW, { tex: 0.2 });
    c.ellipse(64 + dir * 13, 47 + b, 9, 9, BEAK, { edge: true });
    c.eye(64 + dir * 13, 47 + b, 5.6, '#ffc820', { shut: Math.floor(f) === 2 });
    c.tube([[64 + dir * 2, 40 + b], [64 + dir * 10, 30], [64 + dir * 20, 30], [64 + dir * 29, 36 + b]], 3, 1.5, DEEP);
  }
  c.poly([[58, 52 + b], [70, 52 + b], [64, 66 + b]], BEAK, { round: 4 });
  for (const [x, a, l] of [[56, 255, 12], [64, 270, 17], [72, 285, 12]]) crystal(c, x, 25 + b, a, l, 3.4, ICE);
  flakes(c, [[12, 24], [112, 30], [20, 100], [108, 108]], f);
}

/** A cold jellyfish of glassy ice. */
function shiver(c, f) {
  const jitter = Math.floor(f) % 2 ? 1 : -1, lift = Math.round(wave(f) * 3), top = 46 + lift, w = 36 + wave(f) * 3, h = 30;
  shadow(c, 64, 122, 22 - lift);
  c.glow(64, top, 56, '#70d8ff', 0.22);
  for (const [x, len, at] of [[34, 48, 0], [46, 60, 1.6], [58, 52, 3], [70, 64, 4.4], [82, 54, 5.8], [94, 44, 1]]) {
    const k = wave(f, at) * 4 + jitter;
    let px = x, py = top + 8;
    for (let i = 1; i <= 4; i++) {
      const nx = x + (i % 2 ? k : -k), ny = top + 8 + (len * i) / 4;
      c.tube([[px, py], [px, py + 4], [nx, ny - 4], [nx, ny]], 2.2 - i * 0.3, 1.8 - i * 0.3, JELLY, { alpha: 220 });
      px = nx; py = ny;
    }
    crystal(c, px, py - 2, 90, 9, 2.6, ICE);
  }
  const rim = dome(64, top, w, h);
  for (let i = 0; i <= 8; i++) rim.push([64 + w - (i * w) / 4, top + (i % 2 ? 16 : 6)]);
  c.poly(rim, JELLY, { round: 22, alpha: 222 });
  for (const [x, y, a, l] of [[36, -10, 215, 14], [46, -22, 238, 16], [64, -28, 270, 20], [82, -22, 302, 16], [92, -10, 325, 14]]) crystal(c, x, top + y, a, l, 4, ICE);
  c.ellipse(64, top - 6, w * 0.55, h * 0.5, ICE, { alpha: 140, edge: false });
  for (const [a, r] of [[0, 14], [60, 14], [120, 14]]) {
    const dx = Math.cos((a * Math.PI) / 180) * r, dy = Math.sin((a * Math.PI) / 180) * r;
    c.line(64 - dx, top - 12 - dy, 64 + dx, top - 12 + dy, '#f0ffff', 200);
  }
  c.eye(52 + jitter, top + 2, 4, '#1a70e8', { pupil: false, shut: Math.floor(f) === 3 });
  c.eye(76 + jitter, top + 2, 4, '#1a70e8', { pupil: false, shut: Math.floor(f) === 3 });
  c.tube([[58, top + 11], [61, top + 9], [67, top + 13], [70, top + 11]], 1.2, 1.2, MAW, { edge: false });
  c.tube([[64 - w * 0.75, top - 6], [64 - w * 0.65, top - h * 0.75], [64 - w * 0.35, top - h * 0.95], [62, top - h + 3]], 1.6, 1.2, SNOW, { edge: false, alpha: 190 });
  flakes(c, [[14, 30], [112, 36], [18, 90], [110, 84], [60, 6]], f);
}

/** An old turtle with a glacier on its back. */
function hoarshell(c, f) {
  const b = Math.round(wave(f)), nod = Math.round(wave(f, 1) * 2);
  shadow(c, 66, 121, 52);
  for (const [x, dx] of [[54, -8], [98, 8]]) c.tube([[x, 96], [x + dx, 104], [x + dx, 108], [x + dx, 116]], 8, 7, SKIN, { tex: 0.7, bias: -0.2 });
  c.tube([[108, 92], [116, 96], [120, 100], [125, 103 + nod]], 6, 1.5, SKIN);
  c.poly(dome(74, 92 + b, 44, 42), DEEP, { round: 24, tex: 0.5 });
  for (const [x, y, a, l, w] of [[50, 66, 245, 28, 9], [70, 56, 265, 42, 12], [90, 60, 290, 32, 10], [104, 74, 320, 22, 7], [38, 80, 215, 18, 6], [60, 64, 250, 24, 7], [82, 66, 280, 22, 7]]) crystal(c, x, y + b, a, l, w, ICE);
  c.poly(dome(74, 92 + b, 44, 18), SNOW, { round: 8, tex: 0.5 });
  for (let x = 36; x < 116; x += 9) spike(c, x, 92 + b, 90, 6 + ((x * 7) % 8), 3, ICE);
  c.poly([[30, 90 + b], [116, 90 + b], [110, 98 + b], [36, 98 + b]], FROST, { round: 4, tex: 0.5 });
  for (const [x, lean] of [[46, -6], [92, 6]]) {
    c.tube([[x, 96 + b], [x + lean, 100], [x + lean, 108], [x + lean, 115]], 10.5, 9, SKIN, { tex: 0.8, grain: 3 });
    for (const dx of [-6, 0, 6]) spike(c, x + lean + dx, 119, 100, 6, 2.4, SNOW);
    crystal(c, x + lean - 4, 106, 200, 10, 3, ICE);
  }
  c.tube([[42, 92 + b], [30, 94], [30, 84], [24, 78 + nod]], 11, 9.5, SKIN, { tex: 0.7, grain: 3 });
  c.ellipse(22, 72 + nod, 16, 13, SKIN, { tex: 0.6, grain: 3, seed: 8 });
  c.poly([[11, 66 + nod], [3, 74 + nod], [5, 82 + nod], [10, 79 + nod], [24, 80 + nod], [22, 69 + nod]], FROST, { round: 4, tex: 0.3 });
  c.line(5, 79 + nod, 28, 80 + nod, '#101c30');
  c.eye(21, 68 + nod, 3.4, '#4ae8ff', { pupil: false, shut: Math.floor(f) === 2 });
  c.tube([[13, 62 + nod], [18, 59], [25, 60], [32, 66 + nod]], 2.4, 1.4, SNOW, { tex: 0.5 });
  for (const [x, y, l] of [[14, 82, 12], [21, 83, 16], [28, 82, 10]]) spike(c, x, y + nod, 90 + (20 - x), l, 3, SNOW);
  crystal(c, 26, 60 + nod, 285, 13, 3.4, ICE);
  if (f === 1 || Math.floor(f) === 2) c.glow(2, 82 + f * 2, 6 + f, '#dff4ff', 0.6);
  flakes(c, [[10, 26], [116, 36], [34, 40], [122, 90]], f);
}

/** The Glacier Matron: a tall queen of winter. */
function matron(c, f) {
  const b = Math.round(wave(f) * 2), s = wave(f, 1), cx = 96;
  shadow(c, cx, 170, 62);
  c.glow(cx, 80 + b, 94, '#80d8ff', 0.18);
  // A halo of ice spears.
  for (let i = 0; i < 11; i++) {
    const a = 180 + i * 18, rad = (a * Math.PI) / 180;
    crystal(c, cx + Math.cos(rad) * 34, 62 + b + Math.sin(rad) * 34, a, i % 2 ? 26 : 40, i % 2 ? 4.5 : 6.5, ICE);
  }
  // Cloak and gown.
  c.poly([[cx - 26, 76 + b], [cx + 26, 76 + b], [cx + 62, 132], [cx + 70, 160 + s * 3], [cx + 48, 152], [cx + 40, 170], [cx - 40, 170], [cx - 48, 152], [cx - 70, 160 - s * 3], [cx - 62, 132]], DEEP, { round: 16, tex: 0.5, grain: 8 });
  c.poly([[cx - 16, 100 + b], [cx + 16, 100 + b], [cx + 24, 132], [cx + 38, 166], [cx + 20, 160 + s], [cx + 10, 171], [cx, 162 - s], [cx - 10, 171], [cx - 20, 160 + s], [cx - 38, 166], [cx - 24, 132]], ROBE, { round: 14, tex: 0.4, grain: 9 });
  for (const x of [-9, 0, 9]) c.line(cx + x * 0.5, 112 + b, cx + x * 2.6, 164, '#b0d4f8', 150);
  for (let x = -42; x <= 42; x += 12) spike(c, cx + x, 168, 90, 6, 4, SNOW);
  for (const [x, y] of [[-12, 130], [10, 142], [-4, 154], [18, 122], [-22, 148]]) { c.glow(cx + x, y, 4, '#ffffff', 0.7); c.dot(cx + x, y, '#ffffff'); }
  // Bodice.
  c.poly([[cx - 22, 72 + b], [cx + 22, 72 + b], [cx + 13, 104 + b], [cx, 110 + b], [cx - 13, 104 + b]], ROBE, { round: 10 });
  c.poly([[cx - 14, 74 + b], [cx + 14, 74 + b], [cx, 96 + b]], FROST, { round: 6 });
  crystal(c, cx, 102 + b, 270, 20, 6, ICE); c.glow(cx, 92 + b, 11, '#c0f4ff', 0.6);
  // Arms: a staff in the right, a swirl of snow over the left.
  c.tube([[cx + 58, 168], [cx + 56, 130], [cx + 54, 80], [cx + 54, 44 + b]], 3.2, 3.2, SKIN);
  for (const [a, l, w] of [[270, 30, 7], [225, 20, 5], [315, 20, 5], [180, 12, 3.5], [0, 12, 3.5]]) crystal(c, cx + 54, 44 + b, a, l, w, ICE);
  c.glow(cx + 54, 36 + b, 22 + s * 2, '#c0f4ff', 0.5);
  c.tube([[cx + 20, 78 + b], [cx + 40, 84], [cx + 42, 100], [cx + 54, 100 + b]], 8, 4.5, ROBE);
  c.ellipse(cx + 55, 100 + b, 6, 5.5, SNOW);
  c.tube([[cx - 20, 78 + b], [cx - 44, 82], [cx - 44, 100], [cx - 58, 96 + b]], 8, 4.5, ROBE);
  c.ellipse(cx - 60, 95 + b, 5.5, 4.5, SNOW);
  for (const a of [-160, -125, -90, -55]) spike(c, cx - 61, 93 + b, a, 10, 1.8, SNOW);
  c.glow(cx - 62, 74 + b, 17, '#c0f4ff', 0.7);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + f * 0.26;
    c.line(cx - 62, 74 + b, cx - 62 + Math.cos(a) * 12, 74 + b + Math.sin(a) * 12, '#ffffff');
    const x = cx - 62 + Math.cos(a) * 7, y = 74 + b + Math.sin(a) * 7;
    c.line(x, y, x + Math.cos(a + 1) * 4, y + Math.sin(a + 1) * 4, '#ffffff');
  }
  // Shoulders.
  for (const dir of [-1, 1]) {
    for (const [a, l, w] of [[dir > 0 ? -38 : 218, 28, 7], [dir > 0 ? -70 : 250, 20, 5], [dir > 0 ? -8 : 188, 18, 4.5]]) crystal(c, cx + dir * 22, 76 + b, a, l, w, ICE);
    c.ellipse(cx + dir * 22, 77 + b, 11, 8, SNOW, { tex: 0.5 });
  }
  // Hair, face and crown.
  c.poly([[cx - 20, 46 + b], [cx + 20, 46 + b], [cx + 30 + s * 2, 90], [cx + 24, 118 + s * 2], [cx + 14, 82], [cx - 14, 82], [cx - 24, 118 - s * 2], [cx - 30 - s * 2, 90]], SNOW, { round: 8, tex: 0.3 });
  c.ellipse(cx, 56 + b, 15, 18, FROST, { bias: 0.22 });
  c.poly([[cx - 17, 52 + b], [cx - 14, 38 + b], [cx, 35 + b], [cx + 14, 38 + b], [cx + 17, 52 + b], [cx + 6, 43 + b], [cx, 46 + b], [cx - 6, 43 + b]], SNOW, { round: 5 });
  for (const dir of [-1, 1]) {
    c.eye(cx + dir * 6.5, 55 + b, 3.4, '#2aa8ff', { pupil: false, shut: Math.floor(f) === 3 });
    c.line(cx + dir * 2, 50 + b, cx + dir * 12, 47 + b, '#3a6a9c');
  }
  c.line(cx, 58 + b, cx - 1, 63 + b, '#5c96c0');
  c.tube([[cx - 5, 68 + b], [cx - 2, 70], [cx + 2, 70], [cx + 5, 68 + b]], 1.4, 1.4, DEEP, { edge: false });
  c.poly([[cx - 17, 38 + b], [cx + 17, 38 + b], [cx + 14, 44 + b], [cx - 14, 44 + b]], FROST, { round: 3, bias: 0.2 });
  for (const [x, a, l, w] of [[-14, 250, 17, 4], [-7, 262, 23, 4.5], [0, 270, 34, 5.5], [7, 278, 23, 4.5], [14, 290, 17, 4]]) crystal(c, cx + x, 40 + b, a, l, w, ICE);
  c.ellipse(cx, 40 + b, 3.4, 3.8, ramp('#1a0a40', '#5030b0', '#8a60e8', '#e0d0ff'));
  c.glow(cx, 40 + b, 8, '#b090ff', 0.6);
  flakes(c, [[20, 30], [170, 40], [34, 120], [158, 130], [50, 10], [140, 8], [14, 84], [180, 96]], f);
  motes(c, [[cx - 66, 150], [cx + 74, 130], [cx - 78, 110]], f, '#a0e8ff');
}

build('frost', [
  ['fox', fox, 128, 128],
  ['shard', shard, 128, 128],
  ['lurker', lurker, 128, 128],
  ['owl', owl, 128, 128],
  ['shiver', shiver, 128, 128],
  ['hoarshell', hoarshell, 128, 128],
  ['matron', matron, 192, 184],
]);
