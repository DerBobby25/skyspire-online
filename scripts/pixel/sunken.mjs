// The monsters of the Sunken Ruins (floors 41 to 50), four frames each.
// Run with `node scripts/pixel/sunken.mjs [preview.png]`; the sheets land in src/assets/monsters/sunken.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Canvas, noise, png, ramp } from './lib.mjs';

const STONE = ramp('#10181c', '#263a3c', '#3d5654', '#5d7872', '#88a095', '#b8cabb');
const MOSS = ramp('#0c1f16', '#1d4a2c', '#2f6b37', '#549046', '#8ab85a');
const RUST = ramp('#1c100c', '#43231a', '#6e3a22', '#9c5a2e', '#c98a48');
const BRONZE = ramp('#14160f', '#33402a', '#4f6a47', '#7d9465', '#bfc58a');
const EEL = ramp('#08141c', '#12333f', '#1c525a', '#2f7a72', '#5aa88c', '#a4d8a8');
const BELLY = ramp('#26240f', '#6a6a3a', '#9c9a58', '#c9c47c', '#efe9b0');
const FIN = ramp('#0d1830', '#1f3d6a', '#2f6394', '#4f94b8', '#8ccbd6');
const CORAL = ramp('#2a0c14', '#6d1f2c', '#a53a3c', '#d8624c', '#f39a6c', '#ffd0a0');
const PINK = ramp('#2a0c22', '#6a2050', '#a63a78', '#d86aa0', '#f4a8cc', '#ffe0f0');
const JELLY = ramp('#1a1246', '#36308a', '#545ac0', '#7c90e0', '#aec6f4', '#e6f2ff');
const SHELL = ramp('#14120a', '#2c3420', '#46562e', '#68783c', '#94a054', '#c6c87c');
const SKIN = ramp('#0f1a12', '#254026', '#3c5c33', '#5c7c40', '#87a052', '#b8c474');
const TOAD = ramp('#141008', '#34301a', '#524a26', '#766832', '#a08c46', '#cbb768');
const BONE = ramp('#2a2418', '#766a4c', '#a89a70', '#d4c896', '#f4eec4');
const GOLD = ramp('#2a1a06', '#6e4a10', '#a87a18', '#dcae2c', '#f8da5c', '#fff4b0');
const ABYSS = ramp('#060814', '#101a34', '#1a2f50', '#27496a', '#3c6c84', '#62969c');
const CLOTH = ramp('#10061a', '#2a1040', '#451a62', '#642c82', '#8a48a0');
const FLESH = ramp('#081418', '#143038', '#215052', '#36776a', '#5aa080', '#96cc9c');

const wave = (f, at = 0) => Math.sin((f / 4) * Math.PI * 2 + at);
const moss = (c, spots) => spots.forEach(([x, y, rx, ry], i) => c.ellipse(x, y, rx, ry, MOSS, { tex: 0.9, grain: 3, seed: 7 + i, edge: false }));
const barnacle = (c, x, y, r) => {
  c.ellipse(x, y, r, r * 0.8, BONE, { tex: 0.4 });
  c.ellipse(x, y - r * 0.2, r * 0.45, r * 0.3, ramp('#2a1810', '#2a1810', '#4a2c1c'), { edge: false });
};
const weed = (c, x, y, len, f, at, colors = MOSS) =>
  c.tube([[x, y], [x + wave(f, at) * 3, y + len * 0.35], [x - wave(f, at) * 3, y + len * 0.7], [x + wave(f, at + 1) * 4, y + len]], 1.8, 0.7, colors);
const bubbles = (c, spots, f) => spots.forEach(([x, y], i) => {
  const rise = ((f + i) % 4) * 4, r = 1.5 + (i % 3);
  for (let a = 0; a < 12; a++) c.dot(x + Math.cos(a / 12 * 6.283) * r, y - rise + Math.sin(a / 12 * 6.283) * r, '#9fe4dc');
  c.dot(x - r * 0.4, y - rise - r * 0.4, '#ffffff');
});
const shadow = (c, x, y, rx) => c.ellipse(x, y, rx, 4, ramp('#04080a', '#04080a', '#060c10'), { edge: false, alpha: 110 });

/** A drowned suit of armour, overgrown, with a trident. */
function sentry(c, f) {
  const b = Math.round(wave(f)), sway = wave(f, 1);
  shadow(c, 64, 122, 34);
  // Trident behind the body.
  c.tube([[101, 120], [101, 90], [102, 50], [102, 22 + b]], 2.6, 2.6, BRONZE, { tex: 0.5 });
  c.tube([[102, 34 + b], [90, 32], [90, 22], [91, 12 + b]], 2.2, 0.8, BRONZE);
  c.tube([[102, 34 + b], [114, 32], [114, 22], [113, 12 + b]], 2.2, 0.8, BRONZE);
  c.tube([[102, 30 + b], [102, 22], [102, 14], [102, 4 + b]], 2.4, 0.6, BRONZE);
  // Legs.
  for (const x of [48, 76]) {
    c.tube([[x + (x < 60 ? 3 : -3), 84], [x, 95], [x, 100], [x, 112]], 8, 7, STONE, { tex: 0.5, seed: x });
    c.ellipse(x, 98, 7.5, 6, BRONZE, { tex: 0.5 });
    c.poly([[x - 9, 111], [x + 9, 111], [x + 11, 121], [x - 11, 121]], STONE, { tex: 0.5 });
  }
  // Torn cloth and body.
  c.poly([[46, 80 + b], [78, 80 + b], [82 + sway * 2, 104], [72, 98], [67 + sway * 3, 108], [60, 97], [52 + sway * 2, 106], [43 + sway * 2, 101]], CLOTH, { tex: 0.5 });
  c.poly([[40, 46 + b], [84, 46 + b], [82, 66 + b], [74, 84 + b], [50, 84 + b], [42, 66 + b]], STONE, { round: 9, tex: 0.55, grain: 7 });
  c.poly([[49, 52 + b], [75, 52 + b], [62, 74 + b]], BRONZE, { round: 5, tex: 0.4 });
  c.ellipse(62, 59 + b, 4.5, 4.5, ramp('#04201e', '#0f6c64', '#35c4ae', '#c4fff0'));
  c.glow(62, 59 + b, 10, '#5cf0d0', 0.4);
  c.poly([[46, 79 + b], [78, 79 + b], [78, 86 + b], [46, 86 + b]], RUST, { tex: 0.6 });
  c.line(54, 62 + b, 50, 74 + b, '#10181c'); c.line(50, 74 + b, 53, 80 + b, '#10181c');
  // Arms: the right one holds the trident.
  c.tube([[82, 54 + b], [92, 58], [94, 66], [101, 70 + b]], 6.5, 5.5, STONE, { tex: 0.5 });
  c.ellipse(101, 71 + b, 6.5, 6, BRONZE, { tex: 0.4 });
  c.tube([[42, 54 + b], [30, 62], [28, 76], [30 + sway, 90 + b]], 6.5, 5.5, STONE, { tex: 0.5 });
  c.ellipse(30 + sway, 92 + b, 7, 7, BRONZE, { tex: 0.4 });
  // Shoulders.
  for (const x of [40, 84]) {
    c.ellipse(x, 50 + b, 12, 10, BRONZE, { tex: 0.55, seed: x });
    c.ellipse(x, 45 + b, 6, 3.5, RUST, { tex: 0.6, edge: false });
  }
  // Helmet with a crest of coral.
  c.tube([[60, 20 + b], [54, 10], [46, 14], [42, 6 + b]], 3, 1.2, CORAL);
  c.tube([[64, 20 + b], [68, 8], [76, 12], [80, 3 + b]], 3, 1.2, CORAL);
  c.tube([[62, 20 + b], [61, 12], [63, 8], [62, 2 + b]], 2.6, 1, CORAL);
  c.ellipse(62, 32 + b, 16, 17, STONE, { tex: 0.5, grain: 6, seed: 3 });
  c.poly([[50, 30 + b], [74, 30 + b], [72, 37 + b], [65, 38 + b], [63, 47 + b], [59, 47 + b], [58, 38 + b], [52, 37 + b]], ramp('#04070a', '#05090d', '#0c141a'), { edge: false, flat: 0.3 });
  c.glow(56, 34 + b, 6, '#7dffd8', 0.7); c.glow(68, 34 + b, 6, '#7dffd8', 0.7);
  for (const x of [55, 56, 57, 67, 68, 69]) c.dot(x, 34 + b, x === 56 || x === 68 ? '#ffffff' : '#8dffe0');
  c.poly([[46, 24 + b], [78, 24 + b], [76, 28 + b], [48, 28 + b]], BRONZE, { tex: 0.4 });
  moss(c, [[34, 45 + b, 6, 3], [88, 46 + b, 5, 3], [54, 17 + b, 6, 3], [48, 86, 4, 6], [75, 66 + b, 4, 5]]);
  weed(c, 33, 52 + b, 22, f, 0); weed(c, 86, 54 + b, 16, f, 2); weed(c, 50, 84 + b, 18, f, 4);
  barnacle(c, 74, 56 + b, 3); barnacle(c, 78, 61 + b, 2.2); barnacle(c, 44, 108, 2.5); barnacle(c, 92, 47 + b, 2.5);
}

/** A long eel, coiled and reared up to strike. */
function eel(c, f) {
  const s = wave(f), t = wave(f, 1.6);
  shadow(c, 66, 121, 38);
  // Tail, coil and neck, back to front.
  const tail = [[100, 92 + s], [118, 100], [122, 74 + t * 3], [108, 66 + t * 4]];
  const coil = [[46, 92], [50, 116], [96, 120], [101, 93 + s]];
  const neck = [[46, 93], [30, 70 + s * 2], [90 + s * 3, 66], [62, 40 + s]];
  c.poly([[108, 66 + t * 4], [97, 52 + t * 5], [110, 56 + t * 4], [119, 49 + t * 4], [116, 70 + t * 3]], FIN, { tex: 0.4 });
  c.tube(tail, 9, 2.5, EEL, { tex: 0.45 });
  c.tube(coil, 14, 10, EEL, { tex: 0.45, seed: 2 });
  c.tube([[52, 101], [60, 114], [86, 114], [94, 102]], 4.5, 3.5, BELLY, { edge: false });
  for (let x = 56; x < 94; x += 6) c.line(x, 110 - Math.abs(x - 74) / 5, x + 1, 115 - Math.abs(x - 74) / 4, '#6a6a3a');
  // Back fin along the neck.
  c.poly([[40, 88], [20, 76], [34, 74], [22, 60 + s], [44, 62], [38, 46 + s], [58, 52], [62, 34 + s], [70, 52], [56, 78]], FIN, { tex: 0.5 });
  c.tube(neck, 14, 11, EEL, { tex: 0.45, seed: 3 });
  c.tube([[52, 92], [42, 72 + s * 2], [86 + s * 3, 72], [68, 46 + s]], 5.5, 5, BELLY, { edge: false, tex: 0.3 });
  for (const [x, y] of [[50, 80], [52, 74], [58, 70], [66, 66], [73, 61], [76, 55]]) c.line(x, y + s, x + 6, y + 3 + s, '#6a6a3a');
  // Head, turned to the left, jaws open.
  const h = Math.round(s), gape = Math.round(2 + wave(f, 0.8) * 2);
  c.poly([[64, 36 + h], [34, 45 + h + gape], [22, 50 + h + gape], [30, 56 + h + gape], [52, 56 + h], [70, 48 + h]], EEL, { round: 6, tex: 0.3 });
  c.poly([[58, 42 + h], [28, 44 + h], [28, 48 + h + gape], [54, 49 + h]], ramp('#12040a', '#3a0c18', '#6a1c2a'), { edge: false, flat: 0.4 });
  for (const x of [30, 35, 40, 45]) c.poly([[x, 49 + h + gape], [x + 1.5, 43 + h + gape], [x + 3, 49 + h + gape]], BONE, { edge: false });
  c.ellipse(60, 33 + h, 18, 13, EEL, { tex: 0.4, angle: -12, seed: 5 });
  c.poly([[68, 26 + h], [42, 28 + h], [20, 38 + h], [19, 43 + h], [30, 45 + h], [56, 44 + h], [70, 40 + h]], EEL, { round: 7, tex: 0.4 });
  for (const x of [26, 31, 36, 42, 48]) c.poly([[x, 43 + h], [x + 1.8, 50 + h], [x + 3.6, 43 + h]], BONE, { edge: false });
  c.eye(48, 34 + h, 4, '#ffcf3a');
  c.line(40, 28 + h, 55, 27 + h, '#08141c'); c.dot(23, 39 + h, '#08141c'); c.dot(24, 39 + h, '#08141c');
  c.poly([[66, 24 + h], [84, 12 + h + t * 2], [78, 27 + h], [92, 28 + h + t * 2], [74, 38 + h]], FIN, { tex: 0.4 });
  c.tube([[30, 39 + h], [18, 36], [14, 48 + t * 3], [8, 52 + t * 4]], 1.2, 0.5, BELLY);
  c.tube([[34, 40 + h], [28, 48], [30, 56 + t * 3], [22, 64 + t * 3]], 1.2, 0.5, BELLY);
  for (const [x, y] of [[62, 26], [70, 30], [66, 34], [44, 96], [104, 90]]) c.dot(x, y + h, '#a4f8d8');
  bubbles(c, [[14, 74], [100, 40], [112, 112]], f);
}

/** A hunched husk of a drowned man, taken over by coral. */
function husk(c, f) {
  const b = Math.round(wave(f)), sway = wave(f, 1.2);
  shadow(c, 62, 122, 34);
  // Coral growing out of the back.
  const branch = (pts, r) => c.tube(pts, r, 1.3, CORAL, { tex: 0.5, grain: 2 });
  branch([[72, 56 + b], [88, 40], [86, 24], [96, 10 + b]], 7);
  branch([[86, 28 + b], [96, 30], [104, 26], [110, 18 + b]], 3);
  branch([[88, 38 + b], [80, 24], [74, 20], [72, 10 + b]], 3.5);
  branch([[78, 62 + b], [100, 52], [106, 46], [116, 46 + b]], 5);
  branch([[102, 50 + b], [106, 60], [112, 62], [118, 66 + b]], 2.6);
  branch([[60, 46 + b], [62, 30], [52, 26], [50, 16 + b]], 4);
  // Legs.
  c.tube([[54, 84], [40, 92], [48, 106], [42, 118]], 8, 5, FLESH, { tex: 0.7 });
  c.tube([[72, 84], [86, 94], [76, 106], [82, 118]], 8, 5, FLESH, { tex: 0.7, seed: 4 });
  for (const x of [40, 83]) c.ellipse(x, 119, 10, 4.5, FLESH, { tex: 0.6 });
  // Far arm, torso, ribs.
  c.tube([[78, 58 + b], [98, 68], [94, 84], [100 + sway, 96 + b]], 6, 3.5, FLESH, { tex: 0.7, seed: 9 });
  c.ellipse(66, 66 + b, 19, 24, FLESH, { angle: 18, tex: 0.7, grain: 6 });
  c.poly([[50, 62 + b], [66, 60 + b], [68, 80 + b], [56, 84 + b]], ramp('#050a0c', '#0a1618', '#12262a'), { edge: false, flat: 0.3 });
  for (const y of [65, 71, 77]) c.tube([[50, y + b], [55, y - 3], [62, y - 2], [67, y + 2 + b]], 1.6, 1.2, BONE);
  c.glow(58, 73 + b, 8, '#ff7a5a', 0.55);
  // Head, low and forward.
  c.ellipse(46, 44 + b, 15, 14, FLESH, { angle: -20, tex: 0.6, seed: 12 });
  c.poly([[33, 48 + b], [56, 50 + b], [52, 62 + b], [40, 63 + b], [33, 56 + b]], FLESH, { round: 5, tex: 0.5 });
  c.poly([[35, 52 + b], [52, 53 + b], [48, 59 + b], [39, 59 + b]], ramp('#08040a', '#10080e', '#1c1016'), { edge: false, flat: 0.3 });
  for (const x of [37, 41, 45, 49]) { c.dot(x, 53 + b, '#d4c896'); c.dot(x, 54 + b, '#a89a70'); }
  c.eye(39, 43 + b, 3.4, '#ffb03a', { pupil: false });
  c.ellipse(52, 43 + b, 3, 3, ramp('#05080a', '#05080a', '#0a1214'));
  c.dot(52, 43 + b, '#ff9030');
  // Coral taking over the skull and shoulder.
  branch([[50, 34 + b], [44, 24], [36, 24], [32, 14 + b]], 3.6);
  branch([[55, 36 + b], [62, 26], [60, 20], [66, 12 + b]], 3);
  c.ellipse(63, 36 + b, 5, 4, PINK, { tex: 0.9, grain: 2 });
  c.ellipse(82, 52 + b, 11, 8, CORAL, { tex: 0.9, grain: 2 });
  c.ellipse(74, 46 + b, 6, 5, PINK, { tex: 0.9, grain: 2 });
  // Near arm with long claws.
  c.tube([[62, 66 + b], [46, 78], [30, 80], [30 + sway * 2, 94 + b]], 7, 4.5, FLESH, { tex: 0.7, seed: 6 });
  for (const [dx, len] of [[-6, 10], [0, 13], [6, 11]]) {
    c.tube([[30 + sway * 2, 94 + b], [30 + dx, 98], [28 + dx * 1.3, 102], [26 + dx * 1.4 + sway * 2, 94 + len + b]], 2.4, 0.5, BONE);
  }
  c.ellipse(30 + sway * 2, 94 + b, 6, 5, FLESH, { tex: 0.6 });
  c.ellipse(46, 77 + b, 7, 6, CORAL, { tex: 0.9, grain: 2 });
  weed(c, 70, 76 + b, 26, f, 1); weed(c, 90, 66 + b, 18, f, 3); weed(c, 36, 79 + b, 14, f, 5);
  barnacle(c, 68, 54 + b, 3); barnacle(c, 74, 62 + b, 2.4); barnacle(c, 44, 33 + b, 2.6);
}

/** A glowing jellyfish that hangs in the air. */
function jelly(c, f) {
  const pulse = wave(f), lift = Math.round(wave(f, -1) * 3), w = 35 + pulse * 3, h = 27 - pulse * 2;
  const top = 42 + lift;
  shadow(c, 64, 122, 22 - lift);
  c.glow(64, top, 56, '#5a6cf0', 0.22);
  // Stinging threads behind, then frilled arms.
  for (const [x, len, at] of [[34, 50, 0], [44, 62, 1.4], [56, 56, 2.8], [72, 66, 4.2], [84, 58, 5.6], [95, 46, 0.7]]) {
    const y = top + 12, k = wave(f, at) * 6;
    c.tube([[x, y], [x + k, y + len * 0.35], [x - k, y + len * 0.65], [x + k * 0.7, y + len - pulse * 3]], 1.5, 0.5, JELLY, { alpha: 215 });
    for (let i = 1; i < 4; i++) c.glow(x + wave(f, at + i) * 3, y + (len * i) / 4, 2.5, '#c8b8ff', 0.8);
  }
  for (const [x, at] of [[52, 0], [64, 2], [76, 4]]) {
    const k = wave(f, at) * 5;
    c.tube([[x, top + 8], [x - k, top + 26], [x + k, top + 40], [x - k * 0.6, top + 56]], 5, 1.5, PINK, { tex: 0.8, grain: 2, alpha: 225 });
  }
  // The bell: a dome with a scalloped rim.
  const rim = [];
  for (let i = 0; i <= 24; i++) {
    const a = Math.PI + (i / 24) * Math.PI;
    rim.push([64 + Math.cos(a) * w, top + Math.sin(a) * h]);
  }
  for (let i = 0; i <= 8; i++) rim.push([64 + w - (i * w) / 4, top + (i % 2 ? 13 - pulse * 3 : 5)]);
  c.poly(rim, JELLY, { round: 20, alpha: 225 });
  c.ellipse(64, top - 6, w * 0.6, h * 0.55, PINK, { alpha: 150, edge: false, tex: 0.5 });
  for (const [dx, dy] of [[-10, -8], [10, -8], [-4, -2], [6, -1]]) {
    c.ellipse(64 + dx, top + dy, 5.5, 4.5, ramp('#3a1450', '#8a3a9c', '#d070d0', '#ffd0f8'), { alpha: 220 });
  }
  c.glow(64, top - 4, 17 + pulse * 3, '#ffc0f4', 0.45);
  for (const [dx, dy] of [[-24, 0], [-14, -14], [0, -19], [15, -14], [25, 0]]) {
    for (let i = 0; i < 3; i++) c.dot(64 + dx * (1 - i * 0.08), top + dy + i * 3, i ? '#aec6f4' : '#e6f2ff');
  }
  c.tube([[64 - w * 0.75, top - 4], [64 - w * 0.65, top - h * 0.75], [64 - w * 0.35, top - h * 0.95], [62, top - h + 3]], 1.6, 1.2, ramp('#ffffff', '#e6f2ff', '#ffffff'), { edge: false, alpha: 190 });
  c.eye(52, top + 2, 3.4, '#aaffee', { pupil: false, shut: f === 3 });
  c.eye(76, top + 2, 3.4, '#aaffee', { pupil: false, shut: f === 3 });
  bubbles(c, [[18, 60], [112, 84], [106, 30]], f);
}

/** An old turtle carrying a reef on its back. */
function turtle(c, f) {
  const b = Math.round(wave(f)), nod = Math.round(wave(f, 1) * 2);
  shadow(c, 66, 121, 52);
  // Far legs and tail.
  c.tube([[54, 96], [46, 104], [46, 108], [46, 116]], 8, 7, SKIN, { tex: 0.7, bias: -0.18 });
  c.tube([[96, 94], [104, 102], [104, 108], [104, 116]], 8, 7, SKIN, { tex: 0.7, bias: -0.18 });
  c.tube([[106, 90], [116, 94], [120, 100], [124, 104 + nod]], 6, 1.5, SKIN, { tex: 0.6 });
  // Shell.
  const dome = [];
  for (let i = 0; i <= 20; i++) {
    const a = Math.PI + (i / 20) * Math.PI;
    dome.push([74 + Math.cos(a) * 43, 90 + b + Math.sin(a) * 47]);
  }
  c.poly(dome, SHELL, { round: 26, tex: 0.5, grain: 6 });
  // Its plates.
  for (const [x, y, rx, ry] of [[74, 56, 13, 10], [52, 66, 10, 10], [96, 66, 10, 10], [62, 80, 11, 9], [86, 80, 11, 9], [42, 81, 7, 7], [106, 81, 7, 7]]) {
    c.poly([[x - rx, y + b], [x - rx / 2, y - ry + b], [x + rx / 2, y - ry + b], [x + rx, y + b], [x + rx / 2, y + ry + b], [x - rx / 2, y + ry + b]], SHELL, { round: 6, tex: 0.6, bias: 0.05, seed: x });
  }
  c.poly([[28, 88 + b], [118, 88 + b], [112, 99 + b], [34, 99 + b]], BONE, { round: 5, tex: 0.6, bias: -0.15 });
  for (let x = 40; x < 114; x += 11) c.line(x, 90 + b, x - 1, 97 + b, '#766a4c');
  // A little reef on top.
  c.tube([[66, 48 + b], [60, 36], [64, 30], [56, 20 + b]], 4, 1.2, CORAL, { tex: 0.5 });
  c.tube([[61, 36 + b], [70, 32], [68, 26], [72, 20 + b]], 2.4, 1, CORAL);
  c.tube([[90, 52 + b], [96, 42], [92, 34], [100, 28 + b]], 3.4, 1.2, PINK, { tex: 0.5 });
  c.tube([[94, 42 + b], [102, 42], [106, 38], [108, 32 + b]], 2, 0.9, PINK);
  barnacle(c, 80, 46 + b, 5); barnacle(c, 86, 50 + b, 3.4); barnacle(c, 76, 43 + b, 3); barnacle(c, 46, 62 + b, 3.6); barnacle(c, 108, 72 + b, 3);
  moss(c, [[58, 52 + b, 9, 4], [96, 56 + b, 7, 4], [72, 46 + b, 5, 3], [40, 72 + b, 4, 5]]);
  weed(c, 112, 80 + b, 22, f, 2); weed(c, 48, 90 + b, 18, f, 0);
  // Near legs.
  for (const [x, lean] of [[46, -6], [92, 6]]) {
    c.tube([[x, 96 + b], [x + lean, 100], [x + lean, 108], [x + lean, 115]], 10, 9, SKIN, { tex: 0.8, grain: 3 });
    for (const dx of [-6, 0, 6]) c.poly([[x + lean + dx - 2.5, 119], [x + lean + dx + 2.5, 119], [x + lean + dx - 1, 124]], BONE);
  }
  // Neck and head.
  c.tube([[42, 90 + b], [30, 92], [30, 82], [24, 76 + nod]], 11, 9.5, SKIN, { tex: 0.7, grain: 3 });
  for (const x of [28, 33, 38]) c.line(x, 86 + nod / 2, x - 2, 97, '#254026');
  c.ellipse(21, 72 + nod, 15, 12, SKIN, { tex: 0.6, grain: 3, seed: 8 });
  c.poly([[10, 66 + nod], [3, 74 + nod], [4, 80 + nod], [9, 78 + nod], [22, 79 + nod], [22, 68 + nod]], BONE, { round: 4, tex: 0.4, bias: -0.1 });
  c.line(5, 78 + nod, 26, 79 + nod, '#14120a');
  c.eye(20, 68 + nod, 3.2, '#ffc23a', { shut: f === 2 });
  c.tube([[13, 63 + nod], [18, 61], [24, 62], [29, 66 + nod]], 2, 1.2, SKIN, { tex: 0.5 });
  c.dot(7, 72 + nod, '#14120a');
  moss(c, [[26, 62 + nod, 6, 2.5]]);
  bubbles(c, [[10, 52], [120, 58]], f);
}

/** A fat, warty toad from the mire. */
function toad(c, f) {
  const b = Math.round(wave(f)), puff = wave(f, 0.5);
  shadow(c, 64, 121, 48);
  // Hind legs.
  for (const [x, dir] of [[28, -1], [100, 1]]) {
    c.ellipse(x, 92 + b, 17, 21, TOAD, { angle: dir * 28, tex: 0.8, grain: 4, seed: x, bias: -0.1 });
    c.tube([[x + dir * 4, 104], [x + dir * 16, 110], [x + dir * 12, 118], [x + dir * 2, 118]], 6, 4, TOAD, { tex: 0.7 });
    for (const dx of [-2, 6, 14]) c.tube([[x + dir * 4, 118], [x + dir * (6 + dx / 2), 119], [x + dir * (8 + dx), 120], [x + dir * (8 + dx), 122]], 2.6, 1.8, TOAD);
  }
  // Body.
  c.ellipse(64, 80 + b, 40, 33 - b, TOAD, { tex: 0.75, grain: 7 });
  c.ellipse(64, 95 + b, 27 + puff * 2, 19 + puff * 2, BELLY, { tex: 0.45, grain: 3 });
  for (const y of [90, 97, 104]) c.tube([[46, y + b - 3], [56, y + 2], [72, y + 2], [82, y + b - 3]], 0.7, 0.7, BELLY, { edge: false, bias: -0.3 });
  // Head with a wide mouth.
  c.ellipse(64, 60 + b, 34, 23, TOAD, { tex: 0.75, grain: 6, seed: 21 });
  for (const x of [43, 85]) c.ellipse(x, 43 + b, 13, 13, TOAD, { tex: 0.6, grain: 4, seed: x });
  c.tube([[32, 66 + b], [46, 78], [82, 78], [96, 66 + b]], 2.4, 2.4, ramp('#141008', '#2a1008', '#4a1c10'));
  c.tube([[34, 65 + b], [48, 75], [80, 75], [94, 65 + b]], 1.6, 1.6, BELLY, { edge: false });
  if (f === 2) c.tube([[70, 75 + b], [76, 84], [72, 92], [80, 96 + b]], 3, 4, PINK);
  for (const x of [43, 85]) {
    c.eye(x, 43 + b, 6.5, '#ff9a2a', { pupil: false, shut: f === 3 });
    if (f !== 3) for (let dx = -4; dx <= 4; dx++) { c.dot(x + dx, 43 + b, '#140c05'); if (Math.abs(dx) < 3) c.dot(x + dx, 44 + b, '#140c05'); }
    c.tube([[x - 12, 39 + b], [x - 6, 31], [x + 6, 31], [x + 12, 39 + b]], 3, 3, TOAD, { tex: 0.5 });
  }
  c.dot(58, 56 + b, '#141008'); c.dot(59, 56 + b, '#141008'); c.dot(69, 56 + b, '#141008'); c.dot(70, 56 + b, '#141008');
  // Warts.
  for (const [x, y, r] of [[50, 52, 3], [78, 51, 2.6], [64, 45, 2.2], [32, 74, 4], [96, 76, 4.2], [28, 62, 2.6], [101, 63, 2.4], [22, 90, 3], [106, 90, 3.4], [40, 80, 2.2], [89, 84, 2.6], [56, 64, 1.8]]) {
    c.ellipse(x, y + b, r, r, TOAD, { bias: 0.14 });
    c.dot(x - r * 0.3, y + b - r * 0.4, '#cbb768');
  }
  moss(c, [[64, 40 + b, 9, 3.5], [30, 82 + b, 6, 7], [98, 68 + b, 5, 6]]);
  weed(c, 66, 39 + b, 14, f, 1); weed(c, 28, 78 + b, 24, f, 3);
  // Front legs.
  for (const [x, dir] of [[44, -1], [84, 1]]) {
    c.tube([[x, 88 + b], [x + dir * 6, 98], [x + dir * 2, 108], [x + dir * 4, 116]], 8.5, 6, TOAD, { tex: 0.7, seed: x });
    for (const dx of [-8, 0, 8]) {
      c.tube([[x + dir * 4, 116], [x + dir * 4 + dx * 0.5, 118], [x + dir * 4 + dx, 119], [x + dir * 4 + dx, 121]], 3, 2.2, TOAD);
    }
  }
}

/** The Abyss Regent: a crowned lord of the deep with a mantle of tentacles. */
function regent(c, f) {
  const b = Math.round(wave(f) * 2), s = wave(f, 1), cx = 96;
  shadow(c, cx, 170, 62);
  c.glow(cx, 84 + b, 92, '#2ad0c0', 0.18);
  // A great collar fin behind the head.
  const collar = [[cx - 18, 82], [cx - 68, 30 + s * 3], [cx - 50, 40], [cx - 52, 12 + s * 2], [cx - 30, 34], [cx - 20, 8], [cx, 28], [cx + 20, 8], [cx + 30, 34], [cx + 52, 12 - s * 2], [cx + 50, 40], [cx + 68, 30 - s * 3], [cx + 18, 82]];
  c.poly(collar.map(([x, y]) => [x, y + b]), FIN, { round: 10, tex: 0.5, grain: 9 });
  for (const [x, y] of [[-66, 32], [-51, 14], [-20, 10], [20, 10], [51, 14], [66, 32]]) {
    c.tube([[cx, 76 + b], [cx + x * 0.3, 60], [cx + x * 0.7, y + 18], [cx + x, y + b]], 2.2, 0.8, ABYSS);
  }
  // Tentacles behind the robe.
  const arm = (sx, sy, a, bx, by, ex, ey, r, colors = ABYSS) => {
    c.tube([[sx, sy], [a, by], [bx, by], [ex, ey]], r, 1.6, colors, { tex: 0.45 });
    for (let i = 2; i < 8; i++) {
      const t = i / 9, u = 1 - t;
      const x = u * u * u * sx + 3 * u * u * t * a + 3 * u * t * t * bx + t * t * t * ex;
      const y = u * u * u * sy + 3 * u * u * t * by + 3 * u * t * t * by + t * t * t * ey;
      c.ellipse(x, y + r * 0.45 * u, 2.4 * u + 0.6, 2 * u + 0.5, PINK, { bias: -0.05 });
    }
  };
  arm(cx - 26, 120, cx - 66, cx - 92, 156, cx - 84 + s * 4, 122 + s * 6, 11);
  arm(cx + 26, 120, cx + 66, cx + 92, 156, cx + 84 - s * 4, 118 - s * 6, 11);
  arm(cx - 16, 130, cx - 36, cx - 44, 176, cx - 80, 160 + s * 3, 10);
  arm(cx + 16, 130, cx + 36, cx + 44, 176, cx + 80, 160 - s * 3, 10);
  // Trident in the right hand.
  c.tube([[cx + 58, 164], [cx + 56, 130], [cx + 54, 80], [cx + 54, 40 + b]], 3.4, 3.4, GOLD, { tex: 0.4 });
  c.tube([[cx + 54, 54 + b], [cx + 38, 50], [cx + 38, 38], [cx + 40, 20 + b]], 3.2, 1, GOLD);
  c.tube([[cx + 54, 54 + b], [cx + 70, 50], [cx + 70, 38], [cx + 68, 20 + b]], 3.2, 1, GOLD);
  c.tube([[cx + 54, 48 + b], [cx + 54, 34], [cx + 54, 22], [cx + 54, 6 + b]], 3.4, 0.8, GOLD);
  c.glow(cx + 54, 48 + b, 13, '#7dffe8', 0.75);
  c.ellipse(cx + 54, 49 + b, 4.5, 4.5, ramp('#04302c', '#10887a', '#40e0c4', '#d8fff6'));
  // Robe and chest.
  c.poly([[cx - 26, 90 + b], [cx + 26, 90 + b], [cx + 40, 140], [cx + 46, 164], [cx + 28, 155 + s * 2], [cx + 18, 170], [cx + 6, 156 - s * 2], [cx - 6, 170], [cx - 18, 155 + s * 2], [cx - 30, 168], [cx - 46, 162], [cx - 40, 140]], CLOTH, { round: 12, tex: 0.55, grain: 8 });
  for (const x of [-22, -8, 8, 22]) c.line(cx + x * 0.6, 112 + b, cx + x * 1.35, 154, '#2a1040');
  c.poly([[cx - 30, 80 + b], [cx + 30, 80 + b], [cx + 20, 116 + b], [cx, 128 + b], [cx - 20, 116 + b]], ABYSS, { round: 12, tex: 0.6, grain: 5 });
  for (let row = 0; row < 4; row++) for (let i = -3 + (row % 2) * 0.5; i <= 3; i++) {
    const x = cx + i * 8, y = 92 + row * 7 + b;
    if (Math.abs(i * 8) < 24 - row * 3) c.tube([[x - 3, y], [x - 2, y + 4], [x + 2, y + 4], [x + 3, y]], 0.8, 0.8, FLESH, { edge: false });
  }
  c.poly([[cx - 30, 80 + b], [cx + 30, 80 + b], [cx + 14, 94 + b], [cx, 104 + b], [cx - 14, 94 + b]], GOLD, { round: 6, tex: 0.35 });
  c.ellipse(cx, 91 + b, 7, 7, ramp('#2a0618', '#8a1450', '#e0408a', '#ffc0e0'));
  c.glow(cx, 91 + b, 15, '#ff5aa8', 0.5);
  // Belt and hem.
  c.tube([[cx - 22, 118 + b], [cx - 10, 126], [cx + 10, 126], [cx + 22, 118 + b]], 4, 4, GOLD, { tex: 0.4 });
  // Arms.
  c.tube([[cx - 30, 86 + b], [cx - 52, 92], [cx - 56, 108], [cx - 58 + s * 2, 122 + b]], 10, 7, ABYSS, { tex: 0.5 });
  c.tube([[cx + 30, 86 + b], [cx + 46, 94], [cx + 48, 100], [cx + 55, 102 + b]], 10, 7, ABYSS, { tex: 0.5 });
  c.ellipse(cx + 55, 103 + b, 8, 7.5, FLESH, { tex: 0.5 });
  for (const y of [98, 103, 108]) c.tube([[cx + 49, y + b], [cx + 53, y - 1], [cx + 58, y - 1], [cx + 61, y + 1 + b]], 2, 1.6, FLESH);
  // Open left hand holding a sphere of water.
  c.ellipse(cx - 59 + s * 2, 124 + b, 9, 7, FLESH, { tex: 0.5 });
  for (const dx of [-10, -3, 4, 10]) c.tube([[cx - 59 + s * 2, 124 + b], [cx - 59 + dx, 120], [cx - 60 + dx * 1.4, 116], [cx - 60 + dx * 1.3 + s * 2, 110 + b]], 2.6, 0.8, FLESH);
  c.glow(cx - 60 + s * 2, 102 + b, 19, '#6ff0ff', 0.55);
  c.ellipse(cx - 60 + s * 2, 102 + b, 9, 9, ramp('#08304a', '#146a90', '#30b4d0', '#8ae8f0', '#eaffff'), { alpha: 235 });
  // Shoulders.
  for (const dir of [-1, 1]) {
    const x = cx + dir * 34;
    c.tube([[x, 78 + b], [x + dir * 12, 70], [x + dir * 20, 66], [x + dir * 22, 52 + b]], 4.5, 1, BONE);
    c.tube([[x + dir * 6, 82 + b], [x + dir * 20, 80], [x + dir * 28, 76], [x + dir * 33, 66 + b]], 4, 1, BONE);
    c.ellipse(x, 84 + b, 16, 13, GOLD, { angle: dir * 24, tex: 0.45 });
    c.ellipse(x + dir * 2, 82 + b, 8, 6.5, ABYSS, { angle: dir * 24, tex: 0.6 });
    barnacle(c, x + dir * 8, 92 + b, 2.8);
  }
  // Head.
  c.ellipse(cx, 58 + b, 23, 24, FLESH, { tex: 0.5, grain: 5, seed: 31 });
  c.poly([[cx - 20, 62 + b], [cx + 20, 62 + b], [cx + 10, 82 + b], [cx - 10, 82 + b]], FLESH, { round: 8, tex: 0.5 });
  // Beard of small tentacles.
  for (const [x, len, at] of [[-15, 24, 0], [-9, 34, 1.3], [-3, 29, 2.6], [3, 36, 3.9], [9, 30, 5.2], [15, 23, 0.6]]) {
    const k = wave(f, at) * 4;
    c.tube([[cx + x, 72 + b], [cx + x * 1.3 + k, 72 + len * 0.4], [cx + x - k, 72 + len * 0.7], [cx + x * 1.4 + k, 70 + len + b]], 4, 1, FLESH, { tex: 0.4 });
  }
  // Brow, eyes.
  for (const dir of [-1, 1]) {
    c.eye(cx + dir * 10, 59 + b, 4.6, '#ffdf4a');
    c.tube([[cx + dir * 2, 54 + b], [cx + dir * 8, 50], [cx + dir * 15, 49], [cx + dir * 21, 45 + b]], 3.4, 1.4, ABYSS);
    // Side fins like ears.
    c.poly([[cx + dir * 20, 56 + b], [cx + dir * 38, 46 + b + s * 2], [cx + dir * 34, 58 + b], [cx + dir * 40, 66 + b - s * 2], [cx + dir * 19, 70 + b]], FIN, { round: 5, tex: 0.4 });
  }
  c.line(cx, 62 + b, cx, 68 + b, '#143038');
  // Crown.
  const crown = [[cx - 23, 44], [cx - 28, 20], [cx - 16, 31], [cx - 12, 12], [cx - 5, 29], [cx, 4], [cx + 5, 29], [cx + 12, 12], [cx + 16, 31], [cx + 28, 20], [cx + 23, 44]];
  c.poly(crown.map(([x, y]) => [x, y + b]), GOLD, { round: 5, tex: 0.35 });
  c.poly([[cx - 23, 38 + b], [cx + 23, 38 + b], [cx + 22, 45 + b], [cx - 22, 45 + b]], GOLD, { round: 3, bias: 0.1 });
  for (const [x, y, col] of [[0, 34, '#ff5aa8'], [-13, 40, '#40e0c4'], [13, 40, '#40e0c4']]) {
    c.ellipse(cx + x, y + b, 3, 3.4, ramp('#14040e', col, col, '#ffffff'));
    c.glow(cx + x, y + b, 7, col, 0.5);
  }
  for (const [x, y] of [[-28, 20], [-12, 12], [0, 4], [12, 12], [28, 20]]) c.ellipse(cx + x, y + b, 2.4, 2.4, ramp('#20303a', '#9ac8d0', '#e8ffff'));
  weed(c, cx - 40, 88 + b, 34, f, 2); weed(c, cx + 42, 90 + b, 28, f, 4);
  moss(c, [[cx - 40, 76 + b, 5, 3], [cx + 26, 120 + b, 4, 6]]);
  bubbles(c, [[cx - 82, 70], [cx + 84, 96], [cx - 66, 46], [cx + 30, 24]], f);
}

const FIGURES = [
  ['sentry', sentry, 128, 128],
  ['eel', eel, 128, 128],
  ['husk', husk, 128, 128],
  ['jelly', jelly, 128, 128],
  ['turtle', turtle, 128, 128],
  ['toad', toad, 128, 128],
  ['regent', regent, 192, 184],
];
const FRAMES = 4;

const made = FIGURES.map(([name, draw, w, h]) => {
  const sheet = new Canvas(w * FRAMES, h);
  const frames = [];
  for (let f = 0; f < FRAMES; f++) {
    const c = new Canvas(w, h);
    draw(c, f);
    frames.push(c);
    for (let y = 0; y < h; y++) sheet.px.set(c.px.subarray(y * w * 4, (y + 1) * w * 4), (y * w * FRAMES + f * w) * 4);
  }
  writeFileSync(fileURLToPath(new URL(`../../src/assets/monsters/sunken/${name}.png`, import.meta.url)), png(sheet.w, sheet.h, sheet.px));
  return { name, w, h, frames };
});

// A contact sheet of the first frames on a background like the game's, enlarged, for looking at.
const out = process.argv[2];
if (out) {
  const only = process.argv[3];
  const list = only ? made.filter((m) => m.name === only) : made;
  const ZOOM = only ? 4 : 2, cols = only ? 4 : 4, cw = only ? list[0].w : 192, ch = only ? list[0].h : 184;
  const items = only ? list[0].frames.map((c) => ({ c, w: list[0].w, h: list[0].h })) : list.map((m) => ({ c: m.frames[0], w: m.w, h: m.h }));
  const W = cw * cols * ZOOM, H = ch * Math.ceil(items.length / cols) * ZOOM;
  const big = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) big.set([24, 52, 56, 255], i * 4);
  items.forEach(({ c, w, h }, i) => {
    const ox = ((i % cols) * cw + (cw - w) / 2) * ZOOM, oy = (Math.floor(i / cols) * ch + (ch - h)) * ZOOM;
    for (let y = 0; y < h * ZOOM; y++) for (let x = 0; x < w * ZOOM; x++) {
      const s = (Math.floor(y / ZOOM) * w + Math.floor(x / ZOOM)) * 4, a = c.px[s + 3] / 255, d = ((oy + y) * W + ox + x) * 4;
      for (let k = 0; k < 3; k++) big[d + k] = Math.round(c.px[s + k] * a + big[d + k] * (1 - a));
    }
  });
  writeFileSync(out, png(W, H, big));
}
