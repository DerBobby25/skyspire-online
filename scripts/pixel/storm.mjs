// The monsters of the Storm Heights (floors 51 to 60). Run with `node scripts/pixel/storm.mjs [preview.png]`.
import { bolt, build, dome, gear, motes, plume, ramp, shadow, spike, wave, pose } from './lib.mjs';

const SLATE = ramp('#10101e', '#262844', '#3c4066', '#585e8c', '#7c84b4', '#aab4dc');
const VIOLET = ramp('#180c30', '#341c62', '#543094', '#7a50c4', '#a884ec', '#dcc8ff');
const CLOUD = ramp('#1c1c38', '#44487a', '#6a70a4', '#969ccc', '#c4caec', '#f0f2ff');
const SKIN = ramp('#2a1830', '#7a5070', '#a87890', '#d4a4ac', '#f4d0c8');
const GOLD = ramp('#2a1800', '#7a5006', '#b88410', '#eab82c', '#ffe880', '#fffce0');
const FEATHER = ramp('#100a22', '#2a1e50', '#443478', '#6450a4', '#8c76cc', '#bca8ec');
const TAWNY = ramp('#24140c', '#66401c', '#94602c', '#c08a44', '#e4b870', '#fce4b0');
const PALE = ramp('#24223a', '#6c6890', '#9894b8', '#c4c0dc', '#eeeaff');
const DARK = ramp('#04040c', '#0a0a1a', '#181834');

/** A puff of cloud made of several balls. */
const puff = (c, balls, f, colors = CLOUD) => balls.forEach(([x, y, r], i) => c.ellipse(x + wave(f, i) * 1.2, y + wave(f, i * 1.7) * 1.2, r, r * 0.86, colors, { tex: 0.5, grain: 5, seed: i }));

/** A woman of the winds with the wings of a bird. */
function harpy(c, f) {
  const flap = pose([16, 3, -14, 3], f), y = 64 - Math.round(flap * 0.3);
  shadow(c, 64, 122, 28);
  for (const dir of [-1, 1]) plume(c, 64 + dir * 9, y, dir, 43, flap, FEATHER, VIOLET);
  for (const [a, len] of [[78, 26], [90, 32], [102, 26]]) spike(c, 64, y + 24, a, len, 6, VIOLET, { tex: 0.3 });
  for (const dir of [-1, 1]) {
    c.tube([[64 + dir * 7, y + 24], [64 + dir * 16, y + 32], [64 + dir * 9, y + 38], [64 + dir * 12, y + 46]], 4.5, 2, GOLD);
    for (const a of [50, 90, 130]) spike(c, 64 + dir * 12, y + 45, a, 9, 2, DARK);
  }
  c.ellipse(64, y + 16, 12, 14, FEATHER, { tex: 0.8, grain: 2 });
  c.poly([[53, y - 2], [75, y - 2], [70, y + 14], [58, y + 14]], SKIN, { round: 6 });
  c.poly([[54, y + 6], [74, y + 6], [70, y + 16], [64, y + 12], [58, y + 16]], VIOLET, { round: 4 });
  const s = wave(f, 1) * 3;
  c.poly([[50, y - 26], [78, y - 26], [96 + s, y - 4], [92, y + 12 + s], [76, y - 6], [52, y - 6], [34 - s, y + 10], [34, y - 10 - s]], VIOLET, { round: 6, tex: 0.4 });
  c.ellipse(64, y - 14, 13, 14, SKIN);
  c.poly([[50, y - 14], [52, y - 28], [64, y - 31], [76, y - 28], [78, y - 14], [70, y - 23], [64, y - 18], [56, y - 24]], VIOLET, { round: 4 });
  for (const [a, len] of [[232, 16], [258, 20], [290, 14]]) spike(c, 64 + (a - 260) * 0.2, y - 27, a, len, 4, FEATHER);
  for (const dir of [-1, 1]) {
    c.eye(64 + dir * 6, y - 14, 3.6, '#ffe040', { shut: Math.floor(f) === 3 });
    c.line(64 + dir * 2, y - 18, 64 + dir * 11, y - 21, '#341c62');
  }
  c.poly([[60, y - 7], [68, y - 7], [64, y - 3]], DARK, { flat: 0.4 });
  bolt(c, 18, 24, 30, 46, Math.floor(f) === 1 ? 1 : 9, Math.floor(f) === 1 ? '#fff6b0' : '#c8b0ff');
  motes(c, [[104, 30], [22, 96], [108, 100]], f, '#c8b0ff');
}

/** A golem of slate that runs on a spark. */
function golem(c, f) {
  const b = Math.round(wave(f)), s = wave(f, 1);
  shadow(c, 64, 122, 50);
  for (const x of [46, 82]) {
    c.tube([[x, 92 + b], [x - 1, 100], [x, 108], [x, 114]], 9, 8, SLATE, { tex: 0.8 });
    c.poly([[x - 13, 123], [x - 9, 111], [x + 9, 111], [x + 13, 123]], SLATE, { round: 4, tex: 0.8 });
  }
  c.poly([[34, 56 + b], [50, 46 + b], [78, 46 + b], [94, 56 + b], [86, 86 + b], [76, 98 + b], [52, 98 + b], [42, 86 + b]], SLATE, { round: 14, tex: 0.9, grain: 4 });
  c.ellipse(64, 72 + b, 12, 13, DARK, { flat: 0.2 });
  c.glow(64, 72 + b, 18 + s * 2, '#ffe860', 0.7);
  c.poly([[66, 60 + b], [57, 74 + b], [63, 74 + b], [61, 85 + b], [72, 69 + b], [65, 69 + b]], GOLD, { round: 3, bias: 0.2 });
  for (const dir of [-1, 1]) {
    const lift = wave(f, dir * 1.4) * 3;
    c.ellipse(64 + dir * 34, 56 + b, 16, 14, SLATE, { angle: dir * 25, tex: 0.9, grain: 3, seed: dir + 4 });
    c.tube([[64 + dir * 38, 62 + b], [64 + dir * 50, 72], [64 + dir * 48, 80], [64 + dir * 50, 88 + lift]], 7.5, 6, SLATE, { tex: 0.7 });
    c.ellipse(64 + dir * 50, 98 + lift, 13, 13, SLATE, { tex: 0.9, grain: 3, seed: dir + 9 });
    for (const dx of [-6, 0, 6]) c.line(64 + dir * 50 + dx, 102 + lift, 64 + dir * 50 + dx, 110 + lift, '#10101e');
    for (const a of [250, 285]) spike(c, 64 + dir * 36, 46 + b, dir > 0 ? a + 30 : 510 - a, 17, 5, VIOLET);
    c.line(64 + dir * 20, 62 + b, 64 + dir * 12, 70 + b, '#ffe860'); c.line(64 + dir * 16, 88 + b, 64 + dir * 8, 82 + b, '#ffe860');
  }
  c.poly([[49, 28 + b], [58, 22 + b], [70, 22 + b], [79, 28 + b], [76, 48 + b], [52, 48 + b]], SLATE, { round: 8, tex: 0.7, grain: 3 });
  c.poly([[52, 33 + b], [76, 33 + b], [74, 42 + b], [54, 42 + b]], DARK, { flat: 0.3 });
  for (const x of [58, 70]) { c.glow(x, 37 + b, 6, '#ffe860', 0.8); c.ellipse(x, 37 + b, 3, Math.floor(f) === 3 ? 0.8 : 2.6, GOLD, { edge: false, bias: 0.3 }); }
  spike(c, 64, 24 + b, 270, 12, 4, GOLD);
  if (f % 2) bolt(c, 24, 34, 50, 26 + b, f); else bolt(c, 78, 26 + b, 108, 34, f);
}

/** A beast that walks inside its own thundercloud. */
function stalker(c, f) {
  const b = Math.round(wave(f) * 2);
  shadow(c, 66, 122, 46);
  for (const [x, at] of [[44, 0], [60, 2], [84, 1], [98, 3]]) {
    const k = wave(f, at) * 3;
    c.tube([[x, 82 + b], [x + 6 + k, 96], [x - 8, 104], [x - 3 + k, 118]], 8, 3, CLOUD, { alpha: 235 });
    for (const a of [130, 100, 70]) spike(c, x - 3 + k, 117, a, 6, 1.6, DARK);
  }
  c.tube([[104, 70], [122, 62], [112, 44], [124 + wave(f) * 3, 32]], 8, 1.5, CLOUD);
  puff(c, [[100, 72 + b, 17], [86, 62 + b, 21], [66, 70 + b, 24], [84, 82 + b, 18], [58, 56 + b, 18], [46, 80 + b, 16]], f);
  if (f % 2 === 0) bolt(c, 74, 84 + b, 66, 112, f); else bolt(c, 92, 80 + b, 104, 108, f);
  puff(c, [[40, 54 + b, 17], [30, 66 + b, 16], [48, 68 + b, 14]], f);
  c.ellipse(32, 64 + b, 17, 14, SLATE, { tex: 0.5, grain: 3 });
  c.poly([[22, 60 + b], [6, 70 + b], [10, 76 + b], [28, 76 + b], [38, 68 + b]], SLATE, { round: 5, tex: 0.4 });
  c.poly([[10, 76 + b], [30, 76 + b], [28, 84 + b + (f % 2) * 2], [14, 83 + b + (f % 2) * 2]], DARK, { flat: 0.3 });
  for (const x of [13, 19, 25]) { spike(c, x, 75 + b, 90, 5, 1.6, PALE); spike(c, x + 2, 84 + b, 270, 4, 1.4, PALE); }
  c.ellipse(7, 70 + b, 3, 2.6, DARK);
  for (const x of [28, 44]) c.eye(x, 60 + b, 3.8, '#fff040', { pupil: false, shut: Math.floor(f) === 3 });
  c.line(21, 54 + b, 33, 58 + b, '#10101e'); c.line(52, 55 + b, 40, 58 + b, '#10101e');
  for (const [x, a] of [[36, 245], [50, 290]]) c.tube([[x, 48 + b], [x + Math.cos((a * Math.PI) / 180) * 14, 36 + b], [x + 6, 32], [x + 2, 24 + b]], 4, 0.8, VIOLET);
  motes(c, [[10, 30], [100, 22], [118, 92]], f, '#c8b0ff');
}

/** The eye of a storm, and it looks back. */
function eye(c, f) {
  const lift = Math.round(wave(f) * 3), y = 62 + lift;
  shadow(c, 64, 122, 26 - lift);
  c.glow(64, y, 58, '#a070ff', 0.22);
  // Arms of the storm turning around it.
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + (f / 4) * ((Math.PI * 2) / 7);
    const at = (r, da) => [64 + Math.cos(a + da) * r, y + Math.sin(a + da) * r];
    c.tube([at(26, 0), at(42, 0.25), at(48, 0.7), at(42, 1.1)], 9, 0.8, i % 2 ? CLOUD : VIOLET, { tex: 0.5 });
  }
  puff(c, Array.from({ length: 9 }, (_, i) => [64 + Math.cos((i / 9) * 6.283) * 26, y + Math.sin((i / 9) * 6.283) * 24, 13]), f);
  c.ellipse(64, y, 27, 26, PALE);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 6.283;
    c.tube([[64 + Math.cos(a) * 26, y + Math.sin(a) * 25], [64 + Math.cos(a + 0.2) * 22, y + Math.sin(a + 0.2) * 21], [64 + Math.cos(a) * 19, y + Math.sin(a) * 18], [64 + Math.cos(a + 0.1) * 16, y + Math.sin(a + 0.1) * 15]], 0.9, 0.5, ramp('#8a3a70', '#b04c8c', '#c870a8'), { edge: false, alpha: 200 });
  }
  const look = pose([0, 2, 0, -2], f);
  c.ellipse(64 + look, y, 16, 16, VIOLET);
  c.ellipse(64 + look, y, 11, 11, GOLD, { edge: false, bias: 0.1 });
  c.ellipse(64 + look, y, 3.4, 9, DARK, { edge: false });
  c.ellipse(58 + look, y - 7, 3.4, 2.8, PALE, { edge: false, flat: 1 });
  // Lids of cloud.
  c.tube([[36, y - 8], [46, y - 34], [82, y - 34], [92, y - 8]], 5.5, 5.5, SLATE, { tex: 0.6 });
  c.tube([[40, y + 14], [50, y + 30], [78, y + 30], [88, y + 14]], 4, 4, SLATE, { tex: 0.6 });
  bolt(c, 58, y + 32, 46 + wave(f) * 6, y + 56, f);
  if (f > 1) bolt(c, 92, y + 8, 114, y + 30, f);
  else bolt(c, 36, y - 10, 12, y - 28, f);
  motes(c, [[14, 100], [110, 96], [112, 20], [20, 14]], f, '#c8b0ff');
}

/** A young roc: all down, beak and appetite. */
function roc(c, f) {
  const hop = pose([0, -4, -6, -2], f), flap = pose([-4, 8, 12, 2], f), y = 78 + hop;
  shadow(c, 64, 122, 40);
  for (const dir of [-1, 1]) plume(c, 64 + dir * 24, y + 2, dir, 34, flap, TAWNY, FEATHER);
  for (const x of [50, 78]) {
    c.tube([[x, y + 22], [x - 2, y + 30], [x + 2, y + 34], [x, 112 + hop]], 4.5, 3.6, GOLD);
    for (const a of [30, 90, 150]) spike(c, x, 112 + hop, a, 11, 3, GOLD);
  }
  c.ellipse(64, y + 6, 31, 29, TAWNY, { tex: 0.9, grain: 2 });
  c.ellipse(64, y + 14, 20, 19, PALE, { tex: 0.9, grain: 2, edge: false });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.283;
    spike(c, 64 + Math.cos(a) * 28, y + 6 + Math.sin(a) * 26, (a * 180) / Math.PI + 10, 7, 3.4, TAWNY, { edge: false });
  }
  c.ellipse(64, y - 22, 27, 24, TAWNY, { tex: 0.6, grain: 2, seed: 7 });
  for (const [x, a, len] of [[54, 240, 16], [62, 262, 23], [70, 285, 20], [78, 312, 14]]) spike(c, x, y - 41, a, len, 4, FEATHER);
  for (const dir of [-1, 1]) {
    c.ellipse(64 + dir * 13, y - 24, 10, 10, PALE);
    c.eye(64 + dir * 13, y - 24, 7, '#ffa820', { shut: Math.floor(f) === 3 });
    c.tube([[64 + dir * 3, y - 31], [64 + dir * 10, y - 37], [64 + dir * 18, y - 37], [64 + dir * 26, y - 32]], 3.4, 2, TAWNY);
  }
  const open = Math.floor(f) === 1 || Math.floor(f) === 2 ? 6 : 0;
  c.poly([[54, y - 15], [74, y - 15], [70, y - 4], [64, y + 2], [62, y - 5]], GOLD, { round: 6 });
  c.poly([[56, y - 3 + open], [72, y - 3 + open], [64, y + 8 + open]], GOLD, { round: 4, bias: -0.15 });
  if (open) c.poly([[57, y - 6], [71, y - 6], [64, y + 3]], DARK, { flat: 0.3 });
  c.dot(60, y - 11, '#2a1800'); c.dot(68, y - 11, '#2a1800');
  for (const [x, yy] of [[12, 40], [112, 52], [24, 108]]) {
    const fall = ((f + x) % 4) * 3;
    spike(c, x, yy + fall, 40 + wave(f, x) * 30, 11, 3, TAWNY);
  }
}

/** A toadstool charged with more static than it can hold. */
function shroom(c, f) {
  const squash = Math.round(wave(f) * 2);
  shadow(c, 64, 122, 40);
  for (const x of [50, 78]) c.ellipse(x, 117, 12, 6.5, PALE, { bias: -0.15 });
  c.poly([[46, 68], [82, 68], [86, 94 + squash], [84, 114], [64, 120], [44, 114], [42, 94 + squash]], PALE, { round: 18, tex: 0.4 });
  for (const dir of [-1, 1]) {
    const hy = 90 + wave(f, dir * 1.5) * 4;
    c.tube([[64 + dir * 20, 90], [64 + dir * 34, 94], [64 + dir * 34, 100], [64 + dir * 40, hy]], 5.5, 4, PALE);
    bolt(c, 64 + dir * 42, hy - 2, 64 + dir * 56, hy - 20, f + dir);
  }
  c.ellipse(64, 66 + squash, 46, 11, DARK, { flat: 0.6 });
  for (let x = 24; x <= 104; x += 6) c.line(x, 66 + squash, 64 + (x - 64) * 0.6, 74 + squash, '#7a50c4');
  const cap = dome(64, 62 + squash, 50 + squash, 42 - squash * 2);
  cap.push([108, 68 + squash], [90, 64 + squash], [64, 63 + squash], [38, 64 + squash], [20, 68 + squash]);
  c.poly(cap, VIOLET, { round: 28, tex: 0.5, grain: 6 });
  for (const [x, y, r] of [[38, 40, 8], [74, 30, 7], [96, 50, 6], [58, 52, 4], [24, 56, 4]]) {
    c.glow(x, y + squash, r + 5, '#ffe860', 0.45);
    c.ellipse(x, y + squash, r, r * 0.75, GOLD, { bias: 0.1 });
  }
  for (const [x, a, len] of [[34, 240, 16], [64, 270, 18], [92, 300, 16]]) spike(c, x, 26 + squash + Math.abs(x - 64) * 0.2, a, len, 4, GOLD);
  for (const x of [53, 75]) c.eye(x, 86 + squash, 5, '#fff040', { shut: Math.floor(f) === 2 });
  c.line(44, 77 + squash, 59, 81 + squash, '#24223a'); c.line(84, 77 + squash, 69, 81 + squash, '#24223a');
  c.poly([[52, 100 + squash], [57, 96 + squash], [61, 100 + squash], [66, 96 + squash], [70, 100 + squash], [76, 96 + squash], [72, 105 + squash], [56, 105 + squash]], DARK, { flat: 0.3 });
  bolt(c, 30, 30, 62, 14, f);
  bolt(c, 68, 14, 100, 32, f + 2);
  motes(c, [[12, 40], [116, 44], [30, 108], [100, 108]], f, '#ffe860');
}

/** The Tempest Sovereign: a king of storms with a wheel of drums at its back. */
function sovereign(c, f) {
  const b = Math.round(wave(f) * 2), s = wave(f, 1), cx = 96;
  shadow(c, cx, 170, 56);
  c.glow(cx, 78 + b, 94, '#a070ff', 0.2);
  // The wheel of thunder drums.
  const drum = (i) => { const a = Math.PI + (i / 6) * Math.PI + 0; return [cx + Math.cos(a) * 68, 82 + b + Math.sin(a) * 64]; };
  for (let a = 180; a <= 360; a += 4) {
    const r = (a * Math.PI) / 180;
    c.ellipse(cx + Math.cos(r) * 68, 82 + b + Math.sin(r) * 64, 3, 3, GOLD, { edge: false, bias: -0.2 });
  }
  for (let i = 0; i <= 6; i++) {
    const [x, y] = drum(i);
    gear(c, x, y, 13, 10, f * 9 + i * 7, GOLD);
    c.ellipse(x, y, 5, 5, VIOLET);
  }
  const strike = Math.floor(f);
  const [x0, y0] = drum(strike), [x1, y1] = drum(strike + 1);
  bolt(c, x0, y0, x1, y1, f);
  const [x2, y2] = drum((strike + 3) % 6), [x3, y3] = drum(((strike + 3) % 6) + 1);
  bolt(c, x2, y2, x3, y3, f + 5);
  for (const dir of [-1, 1]) plume(c, cx + dir * 24, 74 + b, dir, 53, wave(f) * 12, FEATHER, VIOLET);
  // It rides a thundercloud.
  puff(c, [[cx - 48, 150, 24], [cx + 48, 150, 24], [cx - 24, 138, 26], [cx + 24, 138, 26], [cx, 146, 30], [cx - 64, 160, 14], [cx + 64, 160, 14], [cx - 30, 160, 18], [cx + 30, 160, 18], [cx, 162, 20]], f);
  bolt(c, cx - 34, 162, cx - 46, 178, f); bolt(c, cx + 34, 162, cx + 46, 178, f + 1);
  // Body in armour and sash.
  c.poly([[cx - 24, 98 + b], [cx + 24, 98 + b], [cx + 36, 146], [cx + 14, 138 + s * 3], [cx, 154], [cx - 14, 138 - s * 3], [cx - 36, 146]], VIOLET, { round: 10, tex: 0.4 });
  c.poly([[cx - 30, 62 + b], [cx + 30, 62 + b], [cx + 22, 96 + b], [cx + 16, 106 + b], [cx - 16, 106 + b], [cx - 22, 96 + b]], SLATE, { round: 14, tex: 0.3 });
  c.poly([[cx - 18, 64 + b], [cx + 18, 64 + b], [cx, 88 + b]], GOLD, { round: 6 });
  c.glow(cx, 74 + b, 14 + s * 2, '#ffe860', 0.7);
  c.ellipse(cx, 73 + b, 6, 7, GOLD, { bias: 0.3 });
  c.poly([[cx - 19, 98 + b], [cx + 19, 98 + b], [cx + 17, 106 + b], [cx - 17, 106 + b]], GOLD, { round: 3 });
  c.poly([[cx - 7, 104 + b], [cx + 7, 104 + b], [cx + 10, 130], [cx, 138], [cx - 10, 130]], GOLD, { round: 4 });
  // Arms: a spear of lightning, and an open hand holding a small storm.
  for (const dir of [-1, 1]) {
    c.ellipse(cx + dir * 34, 66 + b, 17, 13, GOLD, { angle: dir * 22 });
    for (const a of [-55, -90, -125]) spike(c, cx + dir * 36, 60 + b, a + dir * 20, 17, 4.5, GOLD);
  }
  c.tube([[cx + 34, 70 + b], [cx + 56, 80], [cx + 46, 96], [cx + 58, 98 + b]], 9, 6, SLATE);
  c.tube([[cx - 34, 70 + b], [cx - 58, 78], [cx - 54, 94], [cx - 66, 86 + b]], 9, 6, SLATE);
  const spear = [[cx + 74, 14 + b], [cx + 66, 42 + b], [cx + 72, 46 + b], [cx + 58, 98 + b], [cx + 62, 104 + b], [cx + 46, 160]];
  c.glow(cx + 66, 70 + b, 30, '#ffe860', 0.35);
  for (let i = 0; i < spear.length - 1; i++) c.tube([spear[i], spear[i], spear[i + 1], spear[i + 1]], i ? 3 : 1, i === 4 ? 1 : 3.4, GOLD);
  c.ellipse(cx + 59, 98 + b, 7, 7, SKIN);
  c.ellipse(cx - 68, 85 + b, 6, 5, SKIN);
  puff(c, [[cx - 74, 66 + b, 9], [cx - 64, 62 + b, 11], [cx - 56, 68 + b, 8]], f);
  bolt(c, cx - 66, 70 + b, cx - 80, 100, f);
  // Head with beard of cloud and crown.
  puff(c, [[cx - 14, 56 + b, 9], [cx + 14, 56 + b, 9], [cx - 8, 66 + b, 9], [cx + 8, 66 + b, 9], [cx, 72 + b, 8]], f, PALE);
  c.ellipse(cx, 46 + b, 15, 17, SKIN);
  puff(c, [[cx - 17, 38 + b, 8], [cx + 17, 38 + b, 8], [cx - 6, 59 + b, 5], [cx + 6, 59 + b, 5]], f, PALE);
  for (const dir of [-1, 1]) {
    c.glow(cx + dir * 6.5, 45 + b, 6, '#c0f0ff', 0.8);
    c.ellipse(cx + dir * 6.5, 45 + b, 3, Math.floor(f) === 3 ? 0.8 : 2.2, PALE, { edge: false, flat: 1 });
    c.tube([[cx + dir * 1, 42 + b], [cx + dir * 6, 39], [cx + dir * 12, 37], [cx + dir * 19, 33 + b]], 2.6, 1, PALE);
  }
  c.line(cx, 46 + b, cx - 1, 52 + b, '#7a5070');
  c.line(cx - 4, 55 + b, cx + 4, 55 + b, '#2a1830');
  c.poly([[cx - 17, 36 + b], [cx - 20, 18 + b], [cx - 9, 27 + b], [cx - 6, 12 + b], [cx, 24 + b], [cx + 6, 12 + b], [cx + 9, 27 + b], [cx + 20, 18 + b], [cx + 17, 36 + b]], GOLD, { round: 5 });
  c.ellipse(cx, 30 + b, 3.4, 4, VIOLET, { bias: 0.2 });
  motes(c, [[10, 120], [182, 126], [26, 40], [168, 36], [96, 6]], f, '#c8b0ff');
}

build('storm', [
  ['harpy', harpy, 128, 128],
  ['golem', golem, 128, 128],
  ['stalker', stalker, 128, 128],
  ['eye', eye, 128, 128],
  ['roc', roc, 128, 128],
  ['shroom', shroom, 128, 128],
  ['sovereign', sovereign, 192, 184],
]);
