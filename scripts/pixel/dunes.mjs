// The monsters of the Sunscorch Dunes (floors 61 to 70). Run with `node scripts/pixel/dunes.mjs [preview.png]`.
import { build, crystal, dome, motes, ramp, shadow, spike, wave } from './lib.mjs';

const SAND = ramp('#2a1a08', '#6e4c1e', '#9c7432', '#c8a052', '#e8c87c', '#fceab0');
const WRAP = ramp('#261c10', '#6c5c40', '#988662', '#c4b28a', '#e8dab4', '#fff6dc');
const CACTUS = ramp('#0a1e12', '#1c4a2c', '#2e6e3a', '#4a9448', '#74bc58', '#aadc74');
const SHELL = ramp('#24100a', '#5c2a14', '#8a461c', '#b86a28', '#e09438', '#fcc462');
const SCALE = ramp('#221808', '#5e4a14', '#8c7020', '#b89a30', '#e0c44c', '#fbe880');
const STONE = ramp('#17130f', '#3e352a', '#5e5241', '#82735a', '#a89878', '#cebc98');
const BONE = ramp('#2a2014', '#80704e', '#ac9c74', '#d6c89c', '#f8eec8', '#ffffee');
const GOLD = ramp('#2a1800', '#7a5006', '#b88410', '#eab82c', '#ffe880', '#fffce0');
const LAPIS = ramp('#0a0c30', '#16246a', '#2440a8', '#3c6cd4', '#70a4f0');
const ROSE = ramp('#300818', '#8a1c40', '#c83860', '#f06488', '#ffaac0');
const GLASS = ramp('#0c2c38', '#1c6c84', '#2ca4b4', '#68d8d8', '#b8f8f0', '#ffffff');
const DARK = ramp('#080402', '#160c04', '#2a1a0c');

const sand = (c, spots, f) => spots.forEach(([x, y], i) => {
  const k = ((f + i) % 4) * 3;
  c.dot(x + k, y + Math.sin(i + f) * 1.5, '#fceab0'); c.dot(x + k - 2, y + Math.sin(i + f) * 1.5 + 1, '#c8a052');
});

/** A mummy trailing its own bandages. */
function mummy(c, f) {
  const b = Math.round(wave(f)), s = wave(f, 1);
  shadow(c, 64, 122, 32);
  for (const [x, dx] of [[54, -3], [74, 3]]) {
    c.tube([[x, 88 + b], [x + dx, 98], [x + dx, 108], [x + dx, 118]], 8, 6, WRAP, { tex: 0.5, grain: 2 });
    c.ellipse(x + dx - 2, 119, 9, 4.5, WRAP);
    for (let y = 92; y < 116; y += 7) c.line(x - 7, y, x + 7, y + 4, '#6c5c40');
  }
  c.poly([[46, 54 + b], [82, 54 + b], [76, 92 + b], [52, 92 + b]], WRAP, { round: 12, tex: 0.5, grain: 2 });
  for (let y = 58; y < 92; y += 7) { c.line(49, y + b + 3, 79, y + b - 2, '#6c5c40'); c.line(50, y + b + 4, 78, y + b - 1, '#fff6dc', 130); }
  c.ellipse(64, 40 + b, 17, 19, WRAP, { tex: 0.5, grain: 2 });
  for (let y = 26; y < 58; y += 6) c.line(49, y + b + 2, 79, y + b - 3, '#6c5c40');
  c.poly([[49, 36 + b], [79, 33 + b], [77, 44 + b], [52, 46 + b]], DARK, { flat: 0.2 });
  c.glow(58, 40 + b, 7, '#ffb020', 0.8); c.glow(72, 39 + b, 5, '#ffb020', 0.6);
  c.eye(58, 40 + b, 3.8, '#ffc830', { pupil: false, shut: Math.floor(f) === 3 });
  c.ellipse(72, 39 + b, 1.6, 1.6, GOLD, { edge: false });
  // Arms held out, wrappings hanging.
  for (const dir of [-1, 1]) {
    const hy = 66 + wave(f, dir * 1.6) * 4;
    c.tube([[64 + dir * 16, 60 + b], [64 + dir * 30, 62], [64 + dir * 36, 72], [64 + dir * 42, hy]], 6.5, 4.5, WRAP, { tex: 0.5, grain: 2 });
    for (const a of [-40, 0, 40]) c.tube([[64 + dir * 42, hy], [64 + dir * 46, hy + a / 20], [64 + dir * 50, hy + a / 8], [64 + dir * 51, hy + a / 5 + 4]], 2.2, 1, STONE);
    c.tube([[64 + dir * 34, 70], [64 + dir * 36 + s * 3, 84], [64 + dir * 28 - s * 3, 94], [64 + dir * 34 + s * 5, 106]], 3, 1.2, WRAP);
  }
  c.tube([[78, 30 + b], [94, 28 + s * 4], [96, 44 - s * 4], [112, 42 + s * 6]], 3.4, 1.4, WRAP);
  c.ellipse(64, 64 + b, 5, 6, LAPIS, { bias: 0.2 });
  c.tube([[50, 56 + b], [56, 64], [72, 64], [78, 56 + b]], 1.8, 1.8, GOLD);
  sand(c, [[20, 112], [96, 116], [34, 100], [100, 90]], f);
}

/** A cactus that has had enough of travellers. */
function cactus(c, f) {
  const b = Math.round(wave(f)), sway = wave(f, 1) * 2;
  shadow(c, 64, 122, 40);
  const needles = (pts) => pts.forEach(([x, y, a]) => { spike(c, x, y, a, 7, 1.8, BONE); });
  c.ellipse(64, 118, 36, 7, SAND, { tex: 0.8, grain: 2 });
  for (const [dir, top] of [[-1, 52], [1, 40]]) {
    const hy = top + wave(f, dir * 1.7) * 4;
    c.tube([[64 + dir * 16, 84 + b], [64 + dir * 42, 92], [64 + dir * 40, 72], [64 + dir * 40, hy]], 9, 9.5, CACTUS, { tex: 0.3 });
    c.ellipse(64 + dir * 40, hy, 9.5, 10, CACTUS);
    for (let y = hy - 4; y < 86; y += 4) c.line(64 + dir * 40, y, 64 + dir * 40, y + 2, '#1c4a2c');
    needles([[64 + dir * 48, hy, dir > 0 ? 0 : 180], [64 + dir * 47, hy + 14, dir > 0 ? 15 : 165], [64 + dir * 40, hy - 9, 270], [64 + dir * 46, hy - 6, dir > 0 ? -45 : 225], [64 + dir * 30, 93, 90]]);
  }
  c.poly([[44, 116], [44, 40 + b], [48, 26 + b], [56, 20 + b + sway * 0.4], [72, 20 + b], [80, 26 + b], [84, 40 + b], [84, 116]], CACTUS, { round: 20, tex: 0.3, grain: 6 });
  for (const x of [52, 64, 76]) for (let y = 30; y < 112; y += 5) c.line(x, y + b, x, y + 2 + b, '#1c4a2c');
  needles([[46, 34 + b, 200], [82, 34 + b, -20], [45, 60 + b, 185], [83, 60 + b, -5], [45, 100, 165], [83, 100, 15], [52, 22 + b, 250], [76, 22 + b, 290]]);
  for (const x of [54, 74]) c.eye(x, 54 + b, 5.2, '#ffe040', { shut: Math.floor(f) === 3 });
  c.line(46, 45 + b, 60, 50 + b, '#0a1e12'); c.line(82, 45 + b, 68, 50 + b, '#0a1e12');
  c.poly([[50, 68 + b], [78, 68 + b], [74, 80 + b], [54, 80 + b]], DARK, { flat: 0.3 });
  for (let x = 52; x < 76; x += 6) { spike(c, x + 2, 68 + b, 90, 5, 2.2, BONE); spike(c, x + 5, 80 + b, 270, 4, 2, BONE); }
  // A flower on top.
  for (let i = 0; i < 7; i++) spike(c, 66 + sway, 18 + b, 180 + i * 30, 13, 4.5, ROSE);
  c.ellipse(66 + sway, 17 + b, 4.5, 3.5, GOLD);
  sand(c, [[10, 110], [104, 112], [22, 90]], f);
}

/** A scorpion of the deep desert, gold-shelled. */
function scorpion(c, f) {
  const b = Math.round(wave(f)), sway = wave(f, 1) * 4;
  shadow(c, 64, 122, 54);
  for (let i = 0; i < 4; i++) {
    const k = wave(f, i * 1.9) * 2.5;
    for (const dir of [-1, 1]) {
      const x = 64 + dir * 14;
      c.tube([[x, 90 + i * 5], [x + dir * (18 + i * 3), 76 + i * 8 + k], [x + dir * (28 + i * 3), 94 + i * 4], [x + dir * (22 + i * 6) + k, 116 + i * 2]], 3.8, 1.1, SHELL, { bias: i % 2 ? 0 : -0.15 });
    }
  }
  const tail = [[64, 78], [66, 60], [68, 44], [66, 30], [58, 22], [50, 24]];
  tail.forEach(([x, y], i) => c.ellipse(x + (sway * i) / 6, y + b * 0.4, 13 - i * 1.3, 11 - i, SHELL, { tex: 0.4, grain: 2 }));
  c.tube([[48 + sway, 24], [36 + sway, 26], [34 + sway, 36], [40 + sway, 48]], 7, 0.8, DARK);
  c.glow(40 + sway, 48, 8, '#a0ff40', 0.8);
  c.ellipse(41 + sway, 53 + (f % 4) * 3, 2, 2.6, ramp('#204004', '#50a010', '#90e030', '#e0ff90'));
  c.ellipse(64, 92 + b, 27, 17, SHELL, { tex: 0.45, grain: 3 });
  for (const y of [86, 94]) c.tube([[42, y + b], [52, y + 5], [76, y + 5], [86, y + b]], 0.9, 0.9, DARK, { edge: false, alpha: 170 });
  c.ellipse(64, 103 + b, 18, 12, SHELL, { tex: 0.4 });
  for (const x of [57, 71]) c.eye(x, 101 + b, 3.6, '#ff5030', { pupil: false, shut: Math.floor(f) === 3 });
  for (const x of [52, 76]) c.ellipse(x, 98 + b, 1.6, 1.6, DARK, { edge: false });
  for (const dir of [-1, 1]) {
    const snap = (Math.floor(f) + (dir > 0 ? 2 : 0)) % 4 === 1 ? 1 : 6, lift = wave(f, dir) * 3, x = 64 + dir * 40, y = 82 + lift;
    c.tube([[64 + dir * 16, 102 + b], [64 + dir * 36, 108], [64 + dir * 44, 100], [x, y + 8]], 5.5, 5, SHELL);
    c.ellipse(x, y, 12, 14, SHELL, { angle: dir * 18, tex: 0.4 });
    c.tube([[x + dir * 4, y - 8], [x + dir * (8 + snap), y - 20], [x + dir * snap, y - 28], [x - dir * 2, y - 28]], 6, 0.8, SHELL);
    c.tube([[x - dir * 4, y - 9], [x - dir * (7 + snap), y - 16], [x - dir * (6 + snap), y - 22], [x - dir * 3, y - 25]], 4, 0.8, SHELL);
    c.ellipse(x, y, 4, 4.5, GOLD);
  }
  sand(c, [[8, 114], [108, 118], [40, 118]], f);
}

/** A viper reared up out of its coils. */
function viper(c, f) {
  const sway = wave(f) * 4, b = Math.round(wave(f, 1.5));
  shadow(c, 66, 122, 48);
  c.tube([[108, 108], [126, 100], [122, 86], [112 + sway, 84]], 6, 1.5, SCALE, { tex: 0.5, grain: 2 });
  for (let i = 0; i < 5; i++) c.ellipse(110 + sway + Math.sin(i) , 84 - i * 4, 4 - i * 0.4, 2.6, SHELL);
  c.tube([[30, 112], [30, 90], [112, 92], [108, 112]], 10, 10, SCALE, { tex: 0.6, grain: 2 });
  c.tube([[108, 108], [108, 118], [28, 116], [30, 106]], 11, 11, SCALE, { tex: 0.6, grain: 2, seed: 2 });
  c.tube([[46, 104], [70, 92], [96, 108], [78, 112]], 10, 10, SCALE, { tex: 0.6, grain: 2, seed: 4 });
  for (const [x, y] of [[40, 112], [58, 114], [76, 114], [94, 112], [56, 98], [76, 99], [96, 97], [42, 100]]) c.poly([[x - 4, y], [x, y - 4], [x + 4, y], [x, y + 4]], SHELL, { round: 2, edge: false });
  // Neck and hood.
  c.tube([[72, 108], [92, 82], [40, 80], [56 + sway, 50 + b]], 12, 10, SCALE, { tex: 0.6, grain: 2, seed: 6 });
  c.poly([[56 + sway, 26 + b], [82 + sway, 36 + b], [80 + sway, 56 + b], [64 + sway, 72 + b], [46 + sway, 72 + b], [30 + sway, 56 + b], [28 + sway, 36 + b]], SCALE, { round: 14, tex: 0.5, grain: 2 });
  c.ellipse(55 + sway, 58 + b, 13, 17, WRAP, { tex: 0.3, edge: false });
  for (let y = 48; y < 76; y += 5) c.line(44 + sway, y + b, 66 + sway, y + b, '#988662');
  for (const dir of [-1, 1]) { c.ellipse(55 + sway + dir * 20, 44 + b, 5, 6, DARK); c.ellipse(55 + sway + dir * 20, 44 + b, 2.4, 3, GOLD, { edge: false }); }
  c.ellipse(54 + sway, 36 + b, 17, 13, SCALE, { tex: 0.4, grain: 2, seed: 9 });
  for (const dir of [-1, 1]) {
    c.eye(54 + sway + dir * 8, 33 + b, 4.4, '#ff6020', { shut: Math.floor(f) === 3 });
    c.line(54 + sway + dir * 2, 29 + b, 54 + sway + dir * 14, 26 + b, '#221808');
    spike(c, 54 + sway + dir * 11, 26 + b, 270 + dir * 30, 9, 3, BONE);
  }
  c.poly([[43 + sway, 42 + b], [65 + sway, 42 + b], [60 + sway, 50 + b], [48 + sway, 50 + b]], DARK, { flat: 0.3 });
  spike(c, 47 + sway, 42 + b, 90, 9, 2, BONE); spike(c, 61 + sway, 42 + b, 90, 9, 2, BONE);
  if (f % 2) {
    c.tube([[54 + sway, 48 + b], [52 + sway, 58], [56 + sway, 62], [54 + sway, 66 + b]], 1.6, 1.2, ROSE, { edge: false });
    c.line(54 + sway, 66 + b, 50 + sway, 71 + b, '#f06488'); c.line(54 + sway, 66 + b, 58 + sway, 71 + b, '#f06488');
  }
  sand(c, [[8, 116], [112, 120], [20, 98]], f);
}

/** A guardian statue of the tombs, spear and shield. */
function warden(c, f) {
  const b = Math.round(wave(f));
  shadow(c, 64, 122, 40);
  for (const x of [54, 76]) {
    c.tube([[x, 90], [x, 100], [x, 108], [x, 116]], 7.5, 6, STONE, { tex: 0.8 });
    c.ellipse(x, 119, 11, 5, GOLD);
    c.poly([[x - 7, 104], [x + 7, 104], [x + 6, 110], [x - 6, 110]], GOLD, { round: 3 });
  }
  c.tube([[104, 8 + b], [104, 50], [104, 90], [104, 121]], 2.6, 2.6, STONE);
  spike(c, 104, 20 + b, 270, 18, 6, GOLD);
  c.poly([[46, 58 + b], [82, 58 + b], [76, 84 + b], [52, 84 + b]], STONE, { round: 12, tex: 0.8 });
  c.poly([[48, 82 + b], [80, 82 + b], [86, 102], [68, 96], [64, 106], [60, 96], [42, 102]], WRAP, { round: 6, tex: 0.3 });
  c.poly([[58, 82 + b], [70, 82 + b], [68, 100 + b], [60, 100 + b]], LAPIS, { round: 4 });
  c.poly([[44, 56 + b], [64, 50 + b], [84, 56 + b], [78, 68 + b], [64, 72 + b], [50, 68 + b]], GOLD, { round: 6 });
  for (let i = -2; i <= 2; i++) c.ellipse(64 + i * 7, 66 + b - Math.abs(i) * 2, 2.6, 3.4, i % 2 ? LAPIS : ROSE);
  // Jackal head.
  for (const dir of [-1, 1]) {
    c.poly([[64 + dir * 5, 28 + b], [64 + dir * 20, 4 + b], [64 + dir * 17, 34 + b]], DARK, { round: 5, bias: 0.25 });
    c.poly([[64 + dir * 9, 26 + b], [64 + dir * 17, 12 + b], [64 + dir * 15, 30 + b]], GOLD, { edge: false });
    c.poly([[64 + dir * 8, 26 + b], [64 + dir * 24, 36 + b], [64 + dir * 22, 58 + b], [64 + dir * 12, 56 + b]], LAPIS, { round: 5 });
    for (const y of [36, 43, 50]) c.line(64 + dir * 13, y + b, 64 + dir * 23, y + 3 + b, '#eab82c');
  }
  c.ellipse(64, 36 + b, 15, 15, STONE, { tex: 0.5 });
  c.poly([[56, 38 + b], [72, 38 + b], [68, 56 + b], [60, 56 + b]], STONE, { round: 6, tex: 0.5 });
  c.ellipse(64, 55 + b, 4, 3, DARK);
  for (const dir of [-1, 1]) c.eye(64 + dir * 6.5, 35 + b, 3.4, '#40f0d0', { pupil: false, shut: Math.floor(f) === 3 });
  c.poly([[50, 27 + b], [78, 27 + b], [76, 31 + b], [52, 31 + b]], GOLD, { round: 2 });
  c.ellipse(64, 27 + b, 3, 3.4, ROSE);
  c.tube([[80, 62 + b], [94, 66], [96, 74], [104, 74 + b]], 6, 4.5, STONE, { tex: 0.6 });
  c.ellipse(104, 74 + b, 5.5, 6, STONE);
  c.tube([[48, 62 + b], [34, 68], [34, 76], [34, 82 + b]], 6, 4.5, STONE, { tex: 0.6 });
  c.ellipse(30, 82 + b, 19, 25, GOLD, { tex: 0.2 });
  c.ellipse(30, 82 + b, 14, 20, LAPIS);
  c.ellipse(30, 80 + b, 7, 5, BONE); c.ellipse(30, 80 + b, 3, 3, DARK, { edge: false });
  c.line(30, 85 + b, 26, 95 + b, '#eab82c'); c.line(30, 85 + b, 36, 93 + b, '#eab82c');
  sand(c, [[6, 116], [90, 118], [112, 100]], f);
}

/** A skull bleached by years of sun, adrift with its spine. */
function sunskull(c, f) {
  const lift = Math.round(wave(f) * 4), y = 58 + lift;
  shadow(c, 64, 122, 26);
  c.glow(64, y, 52, '#ffd060', 0.2);
  for (let i = 0; i < 6; i++) {
    const x = 64 + wave(f, i * 0.9) * (i + 1), yy = y + 36 + i * 7;
    c.ellipse(x, yy, 8 - i, 4.5 - i * 0.5, BONE, { bias: -0.15 });
    for (const dir of [-1, 1]) spike(c, x + dir * (6 - i), yy, dir > 0 ? 25 : 155, 8 - i, 2, BONE, { bias: -0.15 });
  }
  // Long curled ram horns.
  for (const dir of [-1, 1]) {
    c.tube([[64 + dir * 20, y - 14], [64 + dir * 46, y - 30], [64 + dir * 56, y + 4], [64 + dir * 40, y + 10]], 9, 4, SAND, { tex: 0.3 });
    c.tube([[64 + dir * 40, y + 10], [64 + dir * 30, y + 12], [64 + dir * 32, y - 2], [64 + dir * 41, y - 3]], 4, 1, SAND);
    for (const [x, yy] of [[34, -22], [45, -18], [49, -5]]) c.line(64 + dir * x, y + yy - 4, 64 + dir * (x - 4), y + yy + 6, '#6e4c1e');
  }
  const open = Math.floor(f) % 2 ? 5 : 1;
  c.poly([[52, y + 24 + open], [76, y + 24 + open], [70, y + 36 + open], [58, y + 36 + open]], BONE, { round: 5, bias: -0.15 });
  c.ellipse(64, y - 8, 25, 22, BONE, { tex: 0.35, grain: 4 });
  c.poly([[46, y], [82, y], [74, y + 27], [54, y + 27]], BONE, { round: 8, tex: 0.3 });
  for (const dir of [-1, 1]) {
    c.ellipse(64 + dir * 11, y - 4, 8, 8.5, DARK, { flat: 0.2 });
    c.glow(64 + dir * 11, y - 4, 9, '#40e8ff', 0.7);
    c.ellipse(64 + dir * 11, y - 4, 2.6, Math.floor(f) === 3 ? 0.8 : 3, GLASS, { edge: false, bias: 0.3 });
    spike(c, 64 + dir * 4, y + 14, 90, 6, 2.4, DARK);
  }
  for (let x = 55; x < 73; x += 5) c.line(x, y + 22, x, y + 28, '#80704e');
  c.ellipse(64, y - 22, 5, 5, GOLD); c.ellipse(64, y - 22, 2, 2.4, LAPIS, { edge: false });
  c.line(72, y - 24, 76, y - 14, '#80704e'); c.line(76, y - 14, 72, y - 10, '#80704e');
  sand(c, [[14, 40], [104, 30], [20, 96], [96, 100], [30, 114]], f);
}

/** The Pharaoh of Glass: a king of the tombs turned to clear crystal. */
function pharaoh(c, f) {
  const b = Math.round(wave(f) * 2), s = wave(f, 1), cx = 96;
  shadow(c, cx, 170, 60);
  c.glow(cx, 80 + b, 92, '#60e0e0', 0.2);
  // A sun disc behind.
  for (let i = 0; i < 20; i++) spike(c, cx + Math.cos((i / 20) * 6.283) * 50, 62 + b + Math.sin((i / 20) * 6.283) * 50, i * 18, i % 2 ? 12 : 20, 4, GOLD, { bias: -0.15 });
  c.ellipse(cx, 62 + b, 54, 54, GOLD, { bias: -0.2 });
  c.ellipse(cx, 62 + b, 46, 46, SHELL, { bias: -0.1, tex: 0.3 });
  // Robes of linen ending in sand.
  c.poly([[cx - 26, 96 + b], [cx + 26, 96 + b], [cx + 42, 164], [cx - 42, 164]], WRAP, { round: 14, tex: 0.3 });
  for (const x of [-22, -13, 13, 22]) c.line(cx + x * 0.7, 112 + b, cx + x * 1.4, 160, '#988662');
  c.poly([[cx - 11, 98 + b], [cx + 11, 98 + b], [cx + 16, 156], [cx, 166], [cx - 16, 156]], LAPIS, { round: 6 });
  for (const y of [116, 130, 144]) c.poly([[cx - 10, y], [cx + 10, y], [cx + 11, y + 5], [cx - 11, y + 5]], GOLD, { round: 2 });
  for (const [x, y, rx] of [[-40, 166, 24], [40, 166, 24], [0, 170, 40], [-66, 170, 14], [66, 170, 14]]) c.ellipse(cx + x, y, rx, 8, SAND, { tex: 0.9, grain: 2 });
  // Torso of glass with a heart of light.
  c.poly([[cx - 30, 66 + b], [cx + 30, 66 + b], [cx + 20, 98 + b], [cx - 20, 98 + b]], GLASS, { round: 14 });
  for (const [x0, y0, x1, y1] of [[-30, 66, -6, 86], [30, 66, 6, 86], [-6, 86, -20, 98], [6, 86, 20, 98], [-6, 86, 6, 86]]) c.line(cx + x0, y0 + b, cx + x1, y1 + b, '#e8ffff', 170);
  c.glow(cx, 86 + b, 14 + s * 3, '#fff0a0', 0.9);
  c.ellipse(cx, 86 + b, 4.5, 5.5, GOLD, { bias: 0.3 });
  c.poly([[cx - 26, 64 + b], [cx, 60 + b], [cx + 26, 64 + b], [cx + 14, 78 + b], [cx, 80 + b], [cx - 14, 78 + b]], GOLD, { round: 6 });
  for (let i = -3; i <= 3; i++) c.ellipse(cx + i * 6, 73 + b - Math.abs(i) * 2, 2.2, 3, i % 2 ? LAPIS : ROSE);
  // Arms of glass holding crook and sceptre.
  for (const dir of [-1, 1]) {
    c.ellipse(cx + dir * 34, 70 + b, 13, 10, GOLD, { angle: dir * 25 });
    c.tube([[cx + dir * 36, 74 + b], [cx + dir * 52, 88], [cx + dir * 36, 100], [cx + dir * 16, 92 + b]], 8, 5.5, GLASS);
    c.tube([[cx + dir * 46, 86 + b], [cx + dir * 46, 88 + b], [cx + dir * 42, 94 + b], [cx + dir * 40, 96 + b]], 7, 7, GOLD);
  }
  c.tube([[cx + 8, 96 + b], [cx - 20, 70], [cx - 38, 40], [cx - 42, 20 + b]], 2.8, 2.8, GOLD);
  c.tube([[cx - 42, 20 + b], [cx - 44, 6], [cx - 62, 8], [cx - 56, 24 + b]], 2.8, 2.2, GOLD);
  c.tube([[cx - 8, 96 + b], [cx + 20, 70], [cx + 38, 40], [cx + 42, 22 + b]], 2.8, 2.8, GOLD);
  crystal(c, cx + 42, 22 + b, 285, 22, 7, GLASS); c.glow(cx + 46, 8 + b, 12, '#a0ffff', 0.6);
  for (const dir of [-1, 1]) c.ellipse(cx + dir * 14, 93 + b, 6.5, 6, GLASS);
  // Head-cloth, face and cobra.
  c.poly([[cx - 16, 24 + b], [cx, 20 + b], [cx + 16, 24 + b], [cx + 30, 56 + b], [cx + 26, 78 + b], [cx + 14, 76 + b], [cx - 14, 76 + b], [cx - 26, 78 + b], [cx - 30, 56 + b]], GOLD, { round: 8 });
  for (const dir of [-1, 1]) for (let y = 34; y < 76; y += 7) c.line(cx + dir * 15, y + b, cx + dir * (24 + Math.min(5, (y - 30) / 6)), y + 5 + b, '#2440a8');
  c.ellipse(cx, 46 + b, 14, 17, GLASS, { bias: 0.12 });
  c.line(cx - 8, 36 + b, cx - 2, 60 + b, '#e8ffff', 120);
  for (const dir of [-1, 1]) {
    c.glow(cx + dir * 6.5, 44 + b, 7, '#fff0a0', 0.9);
    c.ellipse(cx + dir * 6.5, 44 + b, 3.6, Math.floor(f) === 3 ? 0.8 : 2.4, GOLD, { edge: false, bias: 0.3 });
    c.line(cx + dir * 2, 40 + b, cx + dir * 12, 39 + b, '#16246a'); c.line(cx + dir * 10, 45 + b, cx + dir * 14, 48 + b, '#16246a');
  }
  c.line(cx, 46 + b, cx - 1, 52 + b, '#1c6c84');
  c.line(cx - 4, 56 + b, cx + 4, 56 + b, '#0c2c38');
  c.poly([[cx - 4, 62 + b], [cx + 4, 62 + b], [cx + 3, 74 + b], [cx - 3, 74 + b]], LAPIS, { round: 3 });
  c.poly([[cx - 16, 26 + b], [cx + 16, 26 + b], [cx + 15, 32 + b], [cx - 15, 32 + b]], LAPIS, { round: 3 });
  c.tube([[cx, 30 + b], [cx - 7, 22], [cx + 6, 18], [cx, 10 + b]], 3.4, 3, GOLD);
  c.ellipse(cx, 9 + b, 6, 5, GOLD); c.ellipse(cx - 2, 8 + b, 1.2, 1.2, ROSE, { edge: false }); c.ellipse(cx + 2, 8 + b, 1.2, 1.2, ROSE, { edge: false });
  // Shards that drift around it.
  for (const [x, y, len, at] of [[-74, 70, 20, 0], [76, 62, 22, 2], [-68, 124, 14, 4], [70, 118, 16, 1], [-58, 46, 11, 3], [62, 34, 11, 5]]) crystal(c, cx + x, y + wave(f, at) * 5, 270 + wave(f, at + 1) * 15, len, len / 4, GLASS);
  motes(c, [[14, 140], [176, 148], [30, 30], [164, 90], [46, 104]], f, '#ffe880');
}

build('dunes', [
  ['mummy', mummy, 128, 128],
  ['cactus', cactus, 128, 128],
  ['scorpion', scorpion, 128, 128],
  ['viper', viper, 128, 128],
  ['warden', warden, 128, 128],
  ['skull', sunskull, 128, 128],
  ['pharaoh', pharaoh, 192, 184],
]);
