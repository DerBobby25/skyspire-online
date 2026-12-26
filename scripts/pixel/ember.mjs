// The monsters of the Ember Wastes (floors 31 to 40). Run with `node scripts/pixel/ember.mjs [preview.png]`.
import { build, dome, flame, motes, ramp, shadow, spike, wave, wing, pose } from './lib.mjs';

const BASALT = ramp('#0c0808', '#201618', '#362628', '#503a38', '#705450', '#94746a');
const ASH = ramp('#141212', '#34302e', '#524c48', '#746c66', '#9a9088', '#c4b8ac');
const FIRE = ramp('#5a0e02', '#a82806', '#e8560c', '#ff8c1a', '#ffc238', '#fff09a');
const LAVA = ramp('#7a1a02', '#d83c04', '#ff7410', '#ffb028', '#ffe870');
const IMP = ramp('#240406', '#5c0c12', '#90181a', '#c43022', '#ec5c34', '#ff9460');
const BONE = ramp('#24180e', '#6e5840', '#9e8662', '#ccb68a', '#f0e0b8');
const SHELL = ramp('#10060c', '#2a101c', '#481c2a', '#6a2c34', '#924a40');
const DARK = ramp('#080404', '#160a0a', '#2a1210');

/** Glowing cracks across a body. */
const cracks = (c, lines, f) => lines.forEach(([x0, y0, x1, y1], i) => {
  const hot = (f + i) % 4 < 2;
  c.line(x0, y0, x1, y1, hot ? '#ffd040' : '#ff8010');
  c.line(x0, y0 + 1, x1, y1 + 1, '#a82806', 190);
  if (hot) c.glow((x0 + x1) / 2, (y0 + y1) / 2, 4, '#ff7010', 0.4);
});

/** A hound of charred rock with a burning mane. */
function hound(c, f) {
  const b = Math.round(wave(f));
  shadow(c, 66, 122, 46);
  c.tube([[96, 84], [114, 80], [112, 62], [120, 52 + wave(f) * 3]], 6, 3, BASALT);
  flame(c, 120, 56, 8, 28, f, 1, FIRE);
  for (const x of [58, 94]) c.tube([[x, 92], [x + 8, 100], [x + 2, 110], [x + 6, 120]], 6.5, 4, BASALT, { bias: -0.2 });
  for (let i = 0; i < 7; i++) flame(c, 40 + i * 8, 76 + b - (i < 3 ? 8 : 0), 7, 30 - Math.abs(i - 2) * 3, f, i * 1.7, FIRE);
  c.ellipse(82, 86 + b, 24, 18, BASALT, { tex: 0.8, grain: 3 });
  c.ellipse(60, 82 + b, 22, 23, BASALT, { tex: 0.8, grain: 3, seed: 4 });
  for (const [x, dx] of [[52, -6], [90, 4]]) {
    c.tube([[x + 2, 92 + b], [x + dx, 102], [x + dx + 4, 108], [x + dx - 1, 117]], 8.5, 5, BASALT, { tex: 0.7 });
    c.ellipse(x + dx - 3, 119, 8, 4.5, BASALT);
    for (const d of [-7, -2, 3]) spike(c, x + dx + d - 2, 120, 110, 4, 1.6, BONE);
  }
  cracks(c, [[56, 74, 66, 84], [66, 84, 62, 94], [78, 80, 88, 90], [88, 90, 98, 86], [52, 100, 48, 110], [92, 104, 96, 112]], f);
  // Head.
  c.ellipse(36, 66 + b, 19, 17, BASALT, { tex: 0.7, grain: 3, seed: 8 });
  for (const [x, lean] of [[36, -2], [50, 12]]) spike(c, x, 54 + b, 270 + lean * 2.4, 22, 6, BASALT);
  c.poly([[28, 62 + b], [6, 68 + b], [6, 76 + b], [28, 78 + b], [42, 70 + b]], BASALT, { round: 6, tex: 0.6 });
  c.poly([[10, 82 + b + (f % 2) * 3], [32, 84 + b], [30, 90 + b], [14, 90 + b + (f % 2) * 3]], BASALT, { round: 4 });
  c.poly([[9, 77 + b], [32, 79 + b], [31, 84 + b], [12, 82 + b + (f % 2) * 3]], LAVA, { edge: false, flat: 0.8 });
  c.glow(18, 80 + b, 12, '#ff8010', 0.5);
  for (const x of [12, 19, 26]) { spike(c, x, 76 + b, 90, 5, 1.8, BONE); spike(c, x + 3, 85 + b, 270, 4, 1.6, BONE); }
  c.ellipse(7, 70 + b, 3.6, 3, DARK);
  c.eye(32, 64 + b, 4, '#ffd020', { shut: Math.floor(f) === 3 }); c.eye(46, 65 + b, 3.4, '#ffd020', { shut: Math.floor(f) === 3 });
  c.line(25, 57 + b, 37, 61 + b, '#080404'); c.line(52, 59 + b, 42, 62 + b, '#080404');
  motes(c, [[20, 30], [70, 22], [104, 30], [86, 46]], f, '#ff8020', '#ffe890');
}

/** A many-legged crawler under a shell of cooling ash. */
function crawler(c, f) {
  const b = Math.round(wave(f));
  shadow(c, 66, 122, 54);
  for (let i = 0; i < 4; i++) {
    const x = 36 + i * 22, k = wave(f, i * 1.6) * 3;
    c.tube([[x + 8, 98], [x + 14, 100 + k], [x + 14, 110], [x + 12, 119]], 3.6, 1.4, BASALT, { bias: -0.2 });
    c.tube([[x, 100 + b], [x - 10, 98 + k], [x - 14, 108], [x - 12 + k, 122]], 5, 1.6, BASALT);
  }
  for (let i = 4; i >= 0; i--) {
    const x = 40 + i * 16, y = 100 + Math.round(wave(f, i * 1.2) * 2), r = 24 - Math.abs(i - 1.5) * 3;
    c.ellipse(x, y - 4, r * 0.8, r * 0.55, LAVA, { edge: false });
    c.poly(dome(x, y, r, r * 1.05), ASH, { round: r * 0.7, tex: 0.9, grain: 3, seed: i });
    spike(c, x + 2, y - r, 290, 13 - i, 5, BASALT, { tex: 0.5 });
    cracks(c, [[x - r * 0.5, y - r * 0.6, x + 2, y - r * 0.3], [x + 2, y - r * 0.3, x + r * 0.45, y - r * 0.55]], f + i);
    c.line(x - r + 2, y - 1, x + r - 2, y - 1, '#ff9818', 200);
  }
  c.ellipse(24, 100 + b, 17, 15, BASALT, { tex: 0.6, grain: 3, seed: 6 });
  c.poly(dome(25, 96 + b, 18, 16), ASH, { round: 9, tex: 0.9, grain: 3, seed: 8 });
  for (const x of [15, 30]) c.eye(x, 100 + b, 4.6, '#ffb020', { shut: Math.floor(f) === 3 });
  for (const dir of [-1, 1]) {
    const open = wave(f, 1) * 2;
    c.tube([[22 + dir * 8, 110 + b], [22 + dir * (18 + open), 112], [22 + dir * (15 + open), 120], [22 + dir * 4, 118 + b]], 3.4, 0.8, BONE);
    c.tube([[22 + dir * 7, 88 + b], [22 + dir * 12, 70], [22 + dir * 14, 66], [22 + dir * 17, 68 + wave(f, dir) * 4]], 2, 0.8, BASALT);
    flame(c, 22 + dir * 17, 70 + wave(f, dir) * 4, 4, 12, f, dir, FIRE);
  }
  motes(c, [[50, 58], [86, 50], [112, 66], [8, 70]], f, '#ff8020', '#ffe890');
}

/** A grinning little devil holding a ball of fire. */
function imp(c, f) {
  const flap = pose([8, 2, -8, 2], f), lift = Math.round(wave(f, 3.14) * 3), y = 66 + lift;
  shadow(c, 64, 122, 24);
  for (const dir of [-1, 1]) wing(c, 64 + dir * 8, y - 4, dir, 44, flap, SHELL, IMP);
  c.tube([[68, y + 26], [96, y + 40], [70, y + 52], [96 + wave(f) * 4, y + 44]], 3.6, 1.2, IMP);
  spike(c, 96 + wave(f) * 4, y + 44, -20, 12, 6, FIRE);
  for (const dir of [-1, 1]) c.tube([[64 + dir * 8, y + 22], [64 + dir * 20, y + 28], [64 + dir * 8, y + 36], [64 + dir * 16, y + 46]], 5.5, 2.6, IMP);
  c.ellipse(64, y + 14, 14, 17, IMP, { tex: 0.3 });
  c.ellipse(64, y + 19, 8, 10, FIRE, { edge: false, bias: -0.15, alpha: 190 });
  c.ellipse(64, y - 14, 21, 18, IMP, { tex: 0.25 });
  for (const dir of [-1, 1]) {
    c.poly([[64 + dir * 17, y - 20], [64 + dir * 37, y - 24], [64 + dir * 18, y - 8]], IMP, { round: 4 });
    c.tube([[64 + dir * 11, y - 28], [64 + dir * 22, y - 34], [64 + dir * 22, y - 44], [64 + dir * 14, y - 48]], 4.6, 0.8, BONE);
    c.eye(64 + dir * 9, y - 16, 5.4, '#ffd820', { shut: Math.floor(f) === 2 });
    c.line(64 + dir * 2, y - 20, 64 + dir * 17, y - 27, '#240406');
  }
  c.ellipse(64, y - 9, 2.6, 2, IMP, { bias: -0.2 });
  c.poly([[50, y - 6], [58, y - 3], [70, y - 3], [78, y - 6], [72, y + 2], [56, y + 2]], DARK, { flat: 0.3 });
  for (const x of [55, 60, 66, 71]) spike(c, x + 1, y - 4, 90, 4, 1.6, BONE);
  // Arms raising a fireball.
  c.tube([[52, y + 8], [34, y + 14], [28, y + 6], [26, y - 6]], 4.6, 3, IMP);
  c.tube([[76, y + 8], [90, y + 16], [94, y + 22], [90, y + 26]], 4.6, 3, IMP);
  c.glow(24, y - 16, 20, '#ff7010', 0.6);
  flame(c, 24, y - 16, 9, 24, f, 2, FIRE);
  c.ellipse(24, y - 14, 9, 9, FIRE, { bias: 0.2 });
  c.ellipse(26, y - 6, 4, 3.4, IMP);
  motes(c, [[108, 30], [20, 100], [104, 92]], f, '#ff8020', '#ffe890');
}

/** A snail carrying a little volcano. */
function magmasnail(c, f) {
  const b = Math.round(wave(f)), stretch = wave(f, -1) * 2;
  shadow(c, 66, 122, 56);
  c.ellipse(66, 119, 58, 5, LAVA, { edge: false, alpha: 170 });
  c.tube([[124, 116], [90, 112], [56, 120], [30 - stretch, 108]], 3, 13, BASALT, { tex: 0.8, grain: 3 });
  c.tube([[36 - stretch, 108], [18, 108], [28, 88], [22 - stretch, 78 + b]], 13, 11, BASALT, { tex: 0.8, grain: 3, seed: 2 });
  cracks(c, [[20, 96, 30, 104], [40, 112, 56, 116], [70, 114, 86, 112], [96, 114, 110, 116], [18, 84, 24, 92]], f);
  // The mountain on its back.
  c.ellipse(78, 90 + b, 38, 27, BASALT, { tex: 1, grain: 4, seed: 6 });
  c.poly([[42, 92 + b], [66, 40 + b], [74, 46 + b], [82, 40 + b], [92, 42 + b], [116, 94 + b], [80, 104 + b]], BASALT, { round: 12, tex: 1, grain: 4, seed: 3 });
  c.ellipse(78, 43 + b, 14, 5, LAVA, { flat: 0.85 });
  c.glow(78, 40 + b, 20, '#ff7010', 0.6);
  for (const [pts, w] of [[[[72, 44], [68, 56], [74, 66], [62, 82]], 3.4], [[[84, 44], [90, 60], [86, 74], [100, 88]], 3], [[[79, 46], [80, 56], [76, 62], [80, 72]], 2.2]]) c.tube(pts.map(([x, y]) => [x, y + b]), w, 1, LAVA, { edge: false });
  cracks(c, [[52, 84, 62, 94], [62, 94, 76, 92], [94, 92, 108, 90], [96, 66, 104, 78]], f);
  flame(c, 74, 42 + b, 6, 26, f, 0, FIRE); flame(c, 84, 42 + b, 5, 20, f, 2.6, FIRE);
  for (const [x, at] of [[66, 0], [92, 2], [80, 4]]) c.ellipse(x + wave(f, at) * 3, 22 - ((f + at) % 4) * 4, 3, 3, LAVA);
  c.ellipse(21 - stretch, 74 + b, 16, 14, BASALT, { tex: 0.7, grain: 3, seed: 5 });
  for (const [x, y, at, base] of [[10, 44, 0, 14], [34, 40, 2, 28]]) {
    const k = wave(f, at) * 3;
    c.tube([[base - stretch, 64 + b], [(x + base) / 2, 56], [x + k, 52], [x + k, y + b]], 4, 2.6, BASALT);
    c.eye(x + k, y + b, 4.4, '#ffb020', { shut: Math.floor(f) === 2 && x < 20 });
  }
  c.tube([[9 - stretch, 80 + b], [13, 85], [21, 85], [27 - stretch, 80 + b]], 1.4, 1.4, LAVA, { edge: false });
}

/** A horned skull wreathed in fire. */
function emberskull(c, f) {
  const lift = Math.round(wave(f) * 4), y = 68 + lift;
  shadow(c, 64, 122, 26);
  c.glow(64, y - 6, 58, '#ff6010', 0.28);
  for (const [x, dy, w, h] of [[34, 10, 10, 40], [46, -6, 13, 52], [64, -12, 16, 60], [84, -4, 13, 50], [96, 12, 10, 36]]) flame(c, x, y + dy, w, h, f, x, FIRE);
  for (const [x, at] of [[50, 0], [64, 2], [78, 4]]) c.tube([[x, y + 30], [x + wave(f, at) * 8, y + 38], [x - wave(f, at) * 6, y + 44], [x + wave(f, at + 1) * 6, y + 52]], 7, 0.5, FIRE, { edge: false });
  for (const dir of [-1, 1]) c.tube([[64 + dir * 20, y - 14], [64 + dir * 44, y - 18], [64 + dir * 48, y - 34], [64 + dir * 36, y - 44]], 7, 1, BASALT, { tex: 0.4 });
  const open = Math.floor(f) % 2 ? 5 : 0;
  c.poly([[46, y + 14 + open], [82, y + 14 + open], [76, y + 30 + open], [64, y + 34 + open], [52, y + 30 + open]], BONE, { round: 6, tex: 0.3, bias: -0.1 });
  for (let x = 52; x < 76; x += 6) spike(c, x + 2, y + 20 + open, 270, 6, 2.4, BONE);
  c.ellipse(64, y - 4, 26, 23, BONE, { tex: 0.35, grain: 4 });
  c.poly([[42, y], [86, y], [76, y + 16], [52, y + 16]], BONE, { round: 6, tex: 0.3 });
  for (let x = 52; x < 76; x += 6) spike(c, x + 2, y + 14, 90, 7, 2.6, BONE);
  for (const dir of [-1, 1]) {
    const x = 64 + dir * 11;
    c.poly([[x - 9 * dir, y - 4], [x + 9 * dir, y - 10], [x + 8 * dir, y + 3], [x - 4 * dir, y + 6]], DARK, { flat: 0.2 });
    c.glow(x, y - 1, 10 + wave(f, 2), '#ffb020', 0.8);
    c.ellipse(x, y - 1, 3, 3.4, FIRE, { edge: false, bias: 0.3 });
  }
  spike(c, 64, y + 5, 90, 8, 4, DARK);
  c.line(60, y - 26, 66, y - 16, '#6e5840'); c.line(66, y - 16, 62, y - 10, '#6e5840');
  cracks(c, [[70, y - 24, 76, y - 16], [44, y - 8, 48, y]], f);
  motes(c, [[16, 40], [110, 34], [22, 96], [108, 90]], f, '#ff8020', '#ffe890');
}

/** A scorpion black as soot with a burning sting. */
function stinger(c, f) {
  const b = Math.round(wave(f)), sway = wave(f, 1) * 4;
  shadow(c, 66, 122, 54);
  for (let i = 0; i < 4; i++) {
    const x = 48 + i * 17, k = wave(f, i * 1.9) * 2.5;
    c.tube([[x, 98 + b], [x - 2, 84 + k], [x - 12, 92], [x - 8 + k, 114]], 3.6, 1.2, SHELL, { bias: -0.2 });
    c.tube([[x + 4, 102 + b], [x + 12, 92 + k], [x + 16, 106], [x + 12 + k, 122]], 4.4, 1.2, SHELL);
  }
  const tail = [[92, 98], [111, 90], [112, 66], [103, 52], [89, 40], [73, 40]];
  tail.forEach(([x, y], i) => {
    const k = (sway * i) / 5;
    c.ellipse(x + k, y + b * 0.5, 13 - i * 1.3, 12 - i * 1.2, SHELL, { tex: 0.5, grain: 2 });
    if (i && i < 5) c.ellipse(x + k, y + b * 0.5, 4, 3.6, FIRE, { bias: -0.1 });
  });
  c.tube([[72 + sway, 40], [60 + sway, 40], [55 + sway, 48], [57 + sway, 62]], 7, 0.8, FIRE);
  c.glow(58 + sway, 60, 13, '#ff8010', 0.7);
  c.ellipse(58 + sway, 66 + (f % 4) * 3, 2, 3, LAVA);
  for (let i = 3; i >= 0; i--) c.ellipse(50 + i * 14, 100 + b, 17 - i, 15 - i, SHELL, { tex: 0.6, grain: 3, seed: i });
  cracks(c, [[54, 92, 60, 104], [70, 90, 74, 102], [84, 92, 88, 102]], f);
  c.ellipse(36, 100 + b, 16, 13, SHELL, { tex: 0.5 });
  for (const x of [28, 42]) c.eye(x, 98 + b, 3.6, '#ffb020', { pupil: false, shut: Math.floor(f) === 3 });
  for (const [x, y, dir] of [[32, 108, -1], [56, 116, 1]]) {
    const snap = Math.floor(f) === 1 ? 2 : 6, cx = x - 8, cy = y - 18 + (dir > 0 ? 8 : -6) + b;
    c.tube([[x + 14, y - 6], [x + 2, y - 2], [cx + 4, cy + 14], [cx, cy + 4]], 5, 4.5, SHELL);
    c.ellipse(cx, cy, 11, 9, SHELL, { angle: -20, tex: 0.5 });
    c.tube([[cx - 4, cy - 5], [cx - 14, cy - 10 - snap], [cx - 20, cy - 6 - snap], [cx - 22, cy - snap]], 5, 0.8, SHELL);
    c.tube([[cx - 6, cy + 3], [cx - 13, cy + 7], [cx - 18, cy + 5], [cx - 20, cy + 1]], 3.6, 0.8, SHELL);
    cracks(c, [[cx - 4, cy - 2, cx + 5, cy + 2]], f);
  }
  motes(c, [[16, 40], [34, 62], [104, 20]], f, '#ff8020', '#ffe890');
}

/** The Pyre Colossus: a hill of basalt with a furnace for a chest. */
function colossus(c, f) {
  const b = Math.round(wave(f) * 2), s = wave(f, 1), cx = 96;
  shadow(c, cx, 170, 78);
  c.glow(cx, 92 + b, 96, '#ff6010', 0.22);
  for (const [x, y, w, h] of [[-52, 60, 14, 52], [-36, 50, 12, 40], [52, 60, 14, 52], [36, 50, 12, 40], [0, 36, 14, 34]]) flame(c, cx + x, y + b, w, h, f, x, FIRE);
  for (const dir of [-1, 1]) {
    c.tube([[cx + dir * 20, 122 + b], [cx + dir * 32, 134], [cx + dir * 30, 148], [cx + dir * 34, 162]], 17, 14, BASALT, { tex: 1, grain: 4, seed: dir + 2 });
    c.poly([[cx + dir * 14, 172], [cx + dir * 20, 152], [cx + dir * 50, 154], [cx + dir * 58, 172]], BASALT, { round: 8, tex: 1, grain: 4 });
  }
  cracks(c, [[cx - 36, 138, cx - 28, 150], [cx + 28, 134, cx + 36, 148], [cx - 44, 164, cx - 30, 160], [cx + 30, 160, cx + 46, 166]], f);
  // Torso.
  c.poly([[cx - 46, 66 + b], [cx - 20, 54 + b], [cx + 20, 54 + b], [cx + 46, 66 + b], [cx + 34, 108 + b], [cx + 22, 130 + b], [cx - 22, 130 + b], [cx - 34, 108 + b]], BASALT, { round: 20, tex: 1, grain: 6, seed: 11 });
  c.ellipse(cx, 92 + b, 18, 21, DARK, { flat: 0.2 });
  c.ellipse(cx, 96 + b, 15, 16, LAVA, { edge: false });
  c.glow(cx, 92 + b, 30 + s * 3, '#ffb020', 0.6);
  flame(c, cx, 108 + b, 10, 28, f, 0, FIRE); flame(c, cx - 8, 108 + b, 6, 18, f, 2, FIRE); flame(c, cx + 8, 108 + b, 6, 20, f, 4, FIRE);
  for (const x of [-11, -4, 4, 11]) c.tube([[cx + x, 72 + b], [cx + x * 1.15, 84], [cx + x * 1.15, 100], [cx + x, 112 + b]], 2.2, 2.2, BASALT);
  cracks(c, [[cx - 22, 72, cx - 36, 68], [cx - 20, 100, cx - 30, 108], [cx + 20, 80, cx + 34, 74], [cx + 18, 110, cx + 24, 122], [cx - 8, 116, cx - 14, 128], [cx + 4, 116, cx + 6, 128]], f);
  // Arms like pillars, fists like boulders.
  for (const dir of [-1, 1]) {
    const lift = wave(f, dir > 0 ? 0 : 3.14) * 3;
    c.tube([[cx + dir * 46, 76 + b], [cx + dir * 72, 84], [cx + dir * 66, 106], [cx + dir * 70, 122 + lift]], 14, 12, BASALT, { tex: 1, grain: 4, seed: dir + 8 });
    c.ellipse(cx + dir * 72, 134 + lift, 21, 20, BASALT, { tex: 1, grain: 5, seed: dir + 13 });
    for (const dx of [-12, -4, 4, 12]) c.ellipse(cx + dir * 72 + dx, 148 + lift, 5, 7, BASALT, { tex: 0.6 });
    cracks(c, [[cx + dir * 60, 88, cx + dir * 68, 100], [cx + dir * 62, 128 + lift, cx + dir * 74, 136 + lift], [cx + dir * 74, 136 + lift, cx + dir * 84, 130 + lift]], f);
    // Shoulder peaks with lava.
    c.ellipse(cx + dir * 46, 68 + b, 23, 17, BASALT, { angle: dir * 18, tex: 1, grain: 4, seed: dir + 17 });
    for (const [x, len, a] of [[34, 22, 262], [50, 30, 280], [64, 20, 312]]) spike(c, cx + dir * x, 60 + b, dir > 0 ? a : 540 - a, len, 8, BASALT, { tex: 0.7 });
    c.tube([[cx + dir * 46, 58 + b], [cx + dir * 54, 66], [cx + dir * 52, 76], [cx + dir * 58, 86 + b]], 3, 1, LAVA, { edge: false });
  }
  // Head with a crown of horns and a glowing maw.
  c.ellipse(cx, 50 + b, 21, 19, BASALT, { tex: 0.9, grain: 4, seed: 23 });
  for (const dir of [-1, 1]) {
    c.tube([[cx + dir * 16, 42 + b], [cx + dir * 34, 38], [cx + dir * 40, 24], [cx + dir * 32, 12 + b]], 7, 1, BONE, { tex: 0.3 });
    c.glow(cx + dir * 8, 47 + b, 8, '#ffb020', 0.7);
    c.poly([[cx + dir * 3, 48 + b], [cx + dir * 14, 43 + b], [cx + dir * 12, 50 + b]], FIRE, { edge: false, bias: 0.3, flat: 0.9 });
    c.tube([[cx + dir * 1, 45 + b], [cx + dir * 6, 42], [cx + dir * 12, 39], [cx + dir * 19, 37 + b]], 3.6, 1.6, BASALT);
  }
  c.poly([[cx - 12, 57 + b], [cx + 12, 57 + b], [cx + 8, 66 + b], [cx - 8, 66 + b]], LAVA, { flat: 0.75 });
  for (const x of [-8, -2, 4]) { spike(c, cx + x + 2, 56 + b, 90, 5, 2.4, BASALT); spike(c, cx + x + 4, 67 + b, 270, 4, 2, BASALT); }
  motes(c, [[12, 60], [180, 54], [34, 24], [156, 20], [20, 150], [176, 158], [130, 34], [62, 14]], f, '#ff8020', '#ffe890');
}

build('ember', [
  ['hound', hound, 128, 128],
  ['crawler', crawler, 128, 128],
  ['imp', imp, 128, 128],
  ['snail', magmasnail, 128, 128],
  ['skull', emberskull, 128, 128],
  ['stinger', stinger, 128, 128],
  ['colossus', colossus, 192, 184],
]);
