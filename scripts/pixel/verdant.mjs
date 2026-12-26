// The monsters of the Verdant Reach (floors 1 to 10), four frames each.
// Run with `node scripts/pixel/verdant.mjs [preview.png]`; the strips land in src/assets/monsters/verdant.
import { MOSS, build, moss, ramp, shadow, wave, weed } from './lib.mjs';

const BARK = ramp('#160d08', '#35200f', '#573418', '#7c4e26', '#a37038', '#c99a58');
const WOOD = ramp('#2a1a0c', '#6e4a24', '#9c7038', '#c89a54', '#ecca84');
const LEAF = ramp('#0a200e', '#1c4a1e', '#2f7a2a', '#55a836', '#8fd24c', '#d0f27a');
const DARKLEAF = ramp('#06170d', '#0f301a', '#1c4c26', '#2e6c30', '#4c9040');
const FUR = ramp('#1a0e0a', '#3a2016', '#5c3522', '#805030', '#a87046', '#cc9a68');
const HIDE = ramp('#2a1610', '#6a3a2c', '#955844', '#bc7c5e', '#dca082');
const IVORY = ramp('#2a2418', '#8a7c5a', '#bcae84', '#e4d8ae', '#fffadc');
const WISP = ramp('#0c3020', '#1c7a4c', '#34b86c', '#6ee896', '#b8ffc0', '#f4fff0');
const CAP = ramp('#2a0808', '#6e1612', '#a82a1c', '#d84a2c', '#f4784a', '#ffb088');
const STEM = ramp('#2a2014', '#76643c', '#a89460', '#d2c08a', '#f2e6b8');
const CHITIN = ramp('#0c0a10', '#1e1a26', '#302a3c', '#484058', '#665c7c', '#8c82a4');
const SLUG = ramp('#1a2412', '#44582a', '#64803a', '#8aa84c', '#b4cc6c', '#dce89c');
const ROSE = ramp('#2a0410', '#6e0c24', '#ae1c38', '#e03c50', '#ff7880', '#ffc0b8');
const MOUTH = ramp('#0c0404', '#1c0808', '#3a1010');

const leaf = (c, x, y, len, angle, colors = LEAF) => {
  const a = (angle * Math.PI) / 180, dx = Math.cos(a), dy = Math.sin(a), w = len * 0.32;
  c.poly([[x, y], [x + dx * len * 0.45 - dy * w, y + dy * len * 0.45 + dx * w], [x + dx * len, y + dy * len], [x + dx * len * 0.45 + dy * w, y + dy * len * 0.45 - dx * w]], colors, { round: w, tex: 0.3, grain: 2 });
  c.line(x + dx * 2, y + dy * 2, x + dx * len * 0.75, y + dy * len * 0.75, '#1c4a1e');
};
const thorn = (c, x, y, angle, len = 5) => {
  const a = (angle * Math.PI) / 180, dx = Math.cos(a), dy = Math.sin(a);
  c.poly([[x - dy * 2, y + dx * 2], [x + dx * len, y + dy * len], [x + dy * 2, y - dx * 2]], IVORY, { round: 2 });
};
const motes = (c, spots, f, color) => spots.forEach(([x, y], i) => {
  const rise = ((f + i) % 4) * 3;
  c.glow(x + wave(f, i) * 2, y - rise, 4, color, 0.55);
  c.dot(x + wave(f, i) * 2, y - rise, '#fbffe8');
});

/** A sprout that got up and walked, with a flower bud for a head. */
function thornling(c, f) {
  const b = Math.round(wave(f) * 1.5), s = wave(f, 1);
  shadow(c, 64, 122, 30);
  // Root feet.
  for (const [dir, at] of [[-1, 0], [1, 2]]) {
    c.tube([[64 + dir * 6, 96], [64 + dir * 16, 102], [64 + dir * 12, 112], [64 + dir * 22, 119]], 6, 3, BARK, { tex: 0.7, grain: 3 });
    c.tube([[64 + dir * 20, 116], [64 + dir * 26, 118], [64 + dir * 30, 118], [64 + dir * 34, 122]], 2.4, 0.8, BARK);
    c.tube([[64 + dir * 16, 108], [64 + dir * 8, 116], [64 + dir * 10, 118], [64 + dir * 8, 123]], 2.2, 0.8, BARK);
  }
  // Vine arms with leaves and thorns.
  for (const [dir, at] of [[-1, 0], [1, 2.4]]) {
    const hx = 64 + dir * (40 + wave(f, at) * 2), hy = 74 + wave(f, at) * 5;
    c.tube([[64 + dir * 10, 80 + b], [64 + dir * 30, 92], [64 + dir * 42, 92], [hx, hy]], 4, 2.2, DARKLEAF, { tex: 0.6 });
    for (const [t, ang] of [[0.3, 110], [0.55, 70], [0.78, 130]]) thorn(c, 64 + dir * (10 + 30 * t), 80 + b + 12 * Math.sin(t * 3), dir > 0 ? ang - 50 : 230 - ang, 5);
    for (const ang of [-70, -20, 30]) leaf(c, hx, hy, 14, dir > 0 ? ang : 180 - ang);
  }
  // Body of twisted stems.
  c.ellipse(64, 87 + b, 15, 17, DARKLEAF, { tex: 0.7, grain: 3 });
  c.tube([[56, 100], [52, 88], [74, 82], [66, 70 + b]], 4.5, 4, LEAF, { tex: 0.4 });
  c.tube([[72, 100], [80, 90], [52, 82], [62, 70 + b]], 4, 3.5, LEAF, { tex: 0.4, bias: -0.1 });
  // Collar of leaves.
  for (const [ang, len] of [[175, 26], [5, 26], [145, 22], [35, 22], [205, 20], [-25, 20], [105, 17], [75, 17]]) leaf(c, 64, 66 + b, len, ang + s * 3);
  // The bud: petals closing over a face.
  for (const [dx, dy, ang] of [[-13, -8, 235], [13, -8, -55], [0, -14, 270]]) leaf(c, 64 + dx * 0.6, 46 + b + dy * 0.6, 22, ang + s * 4, ROSE);
  c.ellipse(64, 50 + b, 20, 19, LEAF, { tex: 0.45, grain: 4 });
  for (const [ang, x] of [[250, 50], [290, 78]]) leaf(c, x, 46 + b, 17, ang, ROSE);
  c.poly([[46, 56 + b], [55, 50 + b], [64, 55 + b], [73, 50 + b], [82, 56 + b], [76, 68 + b], [64, 71 + b], [52, 68 + b]], LEAF, { round: 8, tex: 0.3, bias: -0.08 });
  // Grin with thorn teeth.
  c.poly([[52, 60 + b], [64, 63 + b], [76, 60 + b], [70, 67 + b], [58, 67 + b]], MOUTH, { edge: false, flat: 0.3 });
  for (const x of [56, 61, 66, 71]) { c.dot(x, 62 + b, '#fffadc'); c.dot(x + 1, 62 + b, '#e4d8ae'); c.dot(x, 63 + b, '#e4d8ae'); }
  c.eye(55, 49 + b, 4, '#ffe04a', { shut: Math.floor(f) === 3 });
  c.eye(73, 49 + b, 4, '#ffe04a', { shut: Math.floor(f) === 3 });
  c.line(49, 41 + b, 60, 45 + b, '#0a200e'); c.line(79, 41 + b, 68, 45 + b, '#0a200e');
  motes(c, [[24, 50], [104, 40], [96, 104]], f, '#d0f27a');
}

/** A wild boar with a mossy back. */
function boar(c, f) {
  const b = Math.round(wave(f)), snort = wave(f, 1.4), paw = Math.floor(f) === 1 ? -4 : 0;
  shadow(c, 66, 122, 50);
  // Far legs and tail.
  for (const x of [52, 98]) c.tube([[x, 92], [x + 4, 102], [x + 3, 110], [x + 3, 118]], 7, 4.5, FUR, { tex: 0.7, bias: -0.2 });
  c.tube([[108, 72 + b], [122, 66], [124, 80], [118, 82 + snort * 3]], 2.6, 1.4, FUR, { tex: 0.5 });
  for (const ang of [70, 100, 130]) c.line(118, 82 + snort * 3, 118 + Math.cos((ang * Math.PI) / 180) * 7, 82 + snort * 3 + Math.sin((ang * Math.PI) / 180) * 7, '#3a2016');
  // Mane bristles along the back.
  for (let i = 0; i < 13; i++) {
    const x = 40 + i * 5.6, y = 56 + b + Math.abs(i - 4.5) ** 1.5 * 1.1;
    c.poly([[x - 4, y + 8], [x + 3 + wave(f, i) * 0.8, y - 9], [x + 5, y + 8]], ramp('#0e0806', '#1e100a', '#3a2016', '#5c3522'), { round: 2 });
  }
  // Body.
  c.ellipse(78, 82 + b, 36, 26, FUR, { tex: 0.8, grain: 3, seed: 2 });
  c.ellipse(62, 76 + b, 25, 25, FUR, { tex: 0.8, grain: 3, seed: 5 });
  for (let i = 0; i < 46; i++) {
    const x = 56 + ((i * 17) % 54), y = 66 + ((i * 29) % 34) + b;
    c.line(x, y, x + 3, y + 3, i % 3 ? '#3a2016' : '#cc9a68', 210);
  }
  moss(c, [[84, 60 + b, 17, 6], [98, 68 + b, 9, 6], [68, 56 + b, 8, 4]]);
  for (const [x, y] of [[82, 55], [96, 62]]) { leaf(c, x, y + b, 9, 250); leaf(c, x, y + b, 8, 300); }
  c.ellipse(76, 53 + b, 2.5, 2.5, ramp('#6a2050', '#d86aa0', '#ffe0f0'));
  // Near legs.
  for (const [x, lift] of [[46, paw], [90, 0]]) {
    c.tube([[x + 4, 92 + b], [x - 2, 102], [x, 108 + lift / 2], [x - 1, 116 + lift]], 9, 5.5, FUR, { tex: 0.7, seed: x });
    c.poly([[x - 7, 116 + lift], [x + 4, 116 + lift], [x + 5, 123 + lift], [x - 9, 123 + lift]], CHITIN, { round: 3 });
    c.line(x - 2, 119 + lift, x - 3, 123 + lift, '#0c0a10');
  }
  // Head, lowered.
  c.ellipse(36, 82 + b, 22, 20, FUR, { tex: 0.7, grain: 3, angle: 18, seed: 9 });
  c.poly([[20, 78 + b], [36, 86 + b], [30, 102 + b], [10, 100 + b], [6, 90 + b]], FUR, { round: 8, tex: 0.6 });
  // Ears.
  for (const [x, lean] of [[38, -4], [52, 7]]) {
    c.poly([[x - 7, 68 + b], [x + lean, 48 + b + (f === 2 ? 2 : 0)], [x + 7, 68 + b]], FUR, { round: 4, tex: 0.5 });
    c.poly([[x - 2, 65 + b], [x + lean * 0.8, 55 + b], [x + 3, 65 + b]], HIDE, { edge: false });
  }
  // Snout, tusks, eye.
  c.ellipse(12, 94 + b, 8.5, 10, HIDE, { angle: 14, tex: 0.35 });
  c.ellipse(9, 92 + b, 1.8, 2.6, MOUTH, { edge: false });
  c.ellipse(15, 93 + b, 1.8, 2.6, MOUTH, { edge: false });
  c.line(12, 103 + b, 30, 100 + b, '#1a0e0a');
  c.tube([[22, 101 + b], [12, 108], [6, 102], [8, 90 + b]], 3.6, 0.8, IVORY);
  c.tube([[32, 100 + b], [30, 108], [22, 106], [21, 96 + b]], 2.6, 0.7, IVORY, { bias: -0.15 });
  c.eye(29, 79 + b, 3.4, '#ff7a2a', { pupil: false });
  c.tube([[20, 72 + b], [27, 71], [33, 74], [39, 78 + b]], 2.6, 1.6, FUR, { bias: 0.1 });
  // Breath.
  if (f === 1 || Math.floor(f) === 2) for (const [x, y, r] of [[2, 104, 3], [-1, 110, 4]]) c.glow(x + f * 2, y + f, r + f, '#e8f0e0', 0.5);
  for (const x of [8, 20, 108, 120, 34]) { c.line(x, 123, x - 2, 116, '#2f7a2a'); c.line(x + 2, 123, x + 4, 117, '#55a836'); }
}

/** A ball of light wrapped in moss. */
function wisp(c, f) {
  const lift = Math.round(wave(f) * 4), s = wave(f, 1.3), cy = 62 + lift;
  shadow(c, 64, 122, 22 - lift / 2);
  c.glow(64, cy, 52, '#3ce07a', 0.3);
  // A tail of fading fire.
  for (const [x, len, at] of [[64, 46, 0], [52, 30, 2], [76, 34, 4]]) {
    const k = wave(f, at) * 8;
    c.tube([[x, cy + 14], [x + k, cy + 14 + len * 0.4], [x - k, cy + 14 + len * 0.7], [x + k * 0.5, cy + 12 + len]], 8, 0.5, WISP, { alpha: 205, edge: false });
  }
  // Flames licking upwards.
  for (const [x, h, at] of [[-14, 30, 1], [0, 42, 2.5], [14, 28, 4]]) {
    c.tube([[64 + x, cy - 10], [64 + x * 1.3, cy - h * 0.6], [64 + x * 0.4 + wave(f, at) * 7, cy - h * 0.7], [64 + x * 0.8 + wave(f, at + 1) * 6, cy - h]], 9, 0.5, WISP, { edge: false });
  }
  c.ellipse(64, cy, 22, 21, WISP, { bias: 0.15, tex: 0.3, grain: 4 });
  c.glow(64, cy - 2, 17, '#f4fff0', 0.7);
  // Face.
  for (const x of [55, 73]) {
    c.ellipse(x, cy - 1, 4.5, Math.floor(f) === 3 ? 1 : 6.5, ramp('#04140c', '#06180e', '#0c3020'), { edge: false });
    if (f !== 3) { c.dot(x - 1, cy - 4, '#f4fff0'); c.dot(x - 2, cy - 4, '#f4fff0'); c.dot(x - 1, cy - 3, '#b8ffc0'); }
  }
  c.tube([[60, cy + 9], [62, cy + 12], [66, cy + 12], [68, cy + 9]], 1.1, 1.1, ramp('#06180e', '#06180e', '#0c3020'), { edge: false });
  // A ring of moss and leaves circling it, the far side first.
  const turn = (f / 4) * (Math.PI / 3);
  const ring = Array.from({ length: 6 }, (_, i) => {
    const a = turn + (i / 6) * Math.PI * 2;
    return { x: 64 + Math.cos(a) * 38, y: cy + Math.sin(a) * 11 + Math.cos(a) * 7, front: Math.sin(a) > 0, i };
  });
  c.tube([[26, cy - 6], [34, cy + 20], [94, cy + 24], [102, cy + 6]], 1.8, 1.8, DARKLEAF);
  for (const { x, y, front, i } of ring) {
    if (i % 2) { c.ellipse(x, y, front ? 6 : 4.5, front ? 5 : 4, MOSS, { tex: 0.9, grain: 2 }); continue; }
    leaf(c, x, y, front ? 14 : 10, 200 + i * 40);
    leaf(c, x, y, front ? 11 : 8, 320 + i * 25);
  }
  leaf(c, 56, cy - 19, 13, 215 + s * 8); leaf(c, 58, cy - 20, 11, 280 + s * 8);
  moss(c, [[62, cy - 19, 8, 4]]);
  motes(c, [[22, 38], [108, 48], [30, 92], [98, 96], [86, 22]], f, '#8effa8');
}

/** A toadstool with a temper. */
function toadstool(c, f) {
  const squash = Math.round(wave(f) * 2), s = wave(f, 1);
  shadow(c, 64, 122, 40);
  // Little mushrooms at its feet.
  for (const [x, y, r] of [[18, 112, 9], [110, 115, 7]]) {
    c.poly([[x - 3, y], [x + 3, y], [x + 4, 123], [x - 4, 123]], STEM, { round: 3 });
    c.ellipse(x, y, r, r * 0.65, CAP, { tex: 0.3 });
    c.ellipse(x - 2, y - 2, 2, 1.5, STEM, { edge: false });
  }
  // Feet.
  for (const x of [50, 78]) c.ellipse(x, 117, 12, 6.5, STEM, { tex: 0.5, bias: -0.1 });
  // Stem body.
  c.poly([[46, 66], [82, 66], [88, 94 + squash], [86, 114], [64, 120], [42, 114], [40, 94 + squash]], STEM, { round: 20, tex: 0.45, grain: 5 });
  for (const [x, y, len] of [[48, 100, 12], [80, 96, 14], [70, 108, 8], [54, 110, 7]]) c.line(x, y, x + 1, y + len, '#a89460');
  // Arms.
  for (const [dir, at] of [[-1, 0], [1, 2]]) {
    const hy = 96 + wave(f, at) * 4;
    c.tube([[64 + dir * 22, 90], [64 + dir * 34, 90], [64 + dir * 36, 96], [64 + dir * 37, hy]], 5.5, 4, STEM, { tex: 0.4 });
    c.ellipse(64 + dir * 37, hy + 2, 5.5, 5, STEM, { tex: 0.4 });
  }
  // Gills under the cap.
  c.ellipse(64, 61 + squash, 48, 13, ramp('#1a1208', '#4a3820', '#76603c', '#a89064'), { tex: 0.3 });
  for (let x = 22; x <= 106; x += 6) c.line(x, 61 + squash, 64 + (x - 64) * 0.55, 70 + squash, '#2a1e10');
  // The cap.
  const dome = [];
  for (let i = 0; i <= 24; i++) {
    const a = Math.PI + (i / 24) * Math.PI;
    dome.push([64 + Math.cos(a) * (53 + squash), 57 + squash + Math.sin(a) * (44 - squash * 2)]);
  }
  dome.push([112, 63 + squash], [94, 60 + squash], [64, 58 + squash], [34, 60 + squash], [16, 63 + squash]);
  c.poly(dome, CAP, { round: 30, tex: 0.35, grain: 8 });
  for (const [x, y, rx, ry] of [[40, 30, 10, 8], [72, 22, 8, 5.5], [94, 40, 9, 8], [58, 46, 5, 4], [22, 50, 5, 5], [80, 50, 4, 3], [104, 54, 3.5, 3]]) {
    c.ellipse(x, y + squash * 1.5, rx, ry, STEM, { tex: 0.5, grain: 2, bias: 0.12 });
  }
  moss(c, [[34, 22 + squash, 6, 3], [86, 26 + squash, 5, 3]]);
  // Face under the brim.
  for (const x of [53, 75]) c.eye(x, 82 + squash, 4.6, '#ffd03a', { shut: Math.floor(f) === 2 });
  c.tube([[44, 72 + squash], [50, 73], [56, 76], [61, 79 + squash]], 2.6, 2, BARK);
  c.tube([[84, 72 + squash], [78, 73], [72, 76], [67, 79 + squash]], 2.6, 2, BARK);
  c.poly([[52, 96 + squash], [58, 93 + squash], [70, 93 + squash], [76, 96 + squash], [72, 101 + squash], [56, 101 + squash]], MOUTH, { flat: 0.3 });
  for (const x of [56, 63, 70]) c.poly([[x - 2.5, 94 + squash], [x + 2.5, 94 + squash], [x, 99 + squash]], IVORY, { edge: false });
  // Spores.
  motes(c, [[10, 60], [116, 70], [28, 84], [104, 92], [14, 30], [114, 28]], f, '#e8c86a');
  for (const x of [6, 30, 98, 122]) { c.line(x, 123, x - 2 + s, 117, '#2f7a2a'); c.line(x + 2, 123, x + 4 + s, 118, '#55a836'); }
}

/** A spider that spins with vines, hanging from one. */
function weaver(c, f) {
  const b = Math.round(wave(f) * 2.5), cy = 72 + b;
  shadow(c, 64, 122, 46);
  // The vine it hangs from.
  c.tube([[64, 0], [60, 14], [69, 26], [64, cy - 34]], 2.4, 2.4, DARKLEAF, { tex: 0.6 });
  for (const [x, y, a] of [[61, 12, 190], [66, 26, -10], [64, 34, 170]]) leaf(c, x, y, 11, a);
  // Legs, back pairs first.
  const legs = [[20, -26, 44, 108], [24, -10, 54, 119], [24, 6, 46, 122], [18, 18, 28, 123]];
  legs.forEach(([kx, ky, fx, fy], i) => {
    for (const dir of [-1, 1]) {
      const k = wave(f, i * 1.7 + (dir > 0 ? 2 : 0)) * 2.5;
      const knee = [64 + dir * (kx + 20), cy + ky - 8 + k], foot = [64 + dir * fx, Math.min(fy + k, 123)];
      c.tube([[64 + dir * 12, cy + 6], [64 + dir * 24, cy + ky - 4], [64 + dir * (kx + 12), cy + ky - 12 + k], knee], 4.4, 3.2, CHITIN, { tex: 0.5, bias: i < 2 ? -0.08 : 0.04 });
      c.tube([knee, [knee[0] + dir * 8, knee[1] + 8], [foot[0] + dir * 4, foot[1] - 14], foot], 3.2, 0.9, CHITIN, { tex: 0.5 });
      c.ellipse(knee[0], knee[1], 3.6, 3.6, MOSS, { tex: 0.9, grain: 2 });
    }
  });
  // Abdomen with a leaf pattern.
  c.ellipse(64, cy - 14, 27, 24, CHITIN, { tex: 0.6, grain: 4, seed: 4 });
  for (const [a, len] of [[90, 24], [140, 18], [40, 18], [185, 15], [-5, 15]]) leaf(c, 64, cy - 28, len, a, LEAF);
  moss(c, [[46, cy - 24, 7, 5], [83, cy - 20, 6, 6], [66, cy - 34, 10, 4]]);
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2;
    c.line(64 + Math.cos(a) * 26, cy - 14 + Math.sin(a) * 23, 64 + Math.cos(a) * 30, cy - 14 + Math.sin(a) * 27, '#484058');
  }
  // Head and fangs.
  c.ellipse(64, cy + 14, 19, 16, CHITIN, { tex: 0.5, seed: 8 });
  for (const dir of [-1, 1]) {
    const open = wave(f, 1) * 2;
    c.tube([[64 + dir * 7, cy + 22], [64 + dir * (12 + open), cy + 28], [64 + dir * (12 + open), cy + 32], [64 + dir * (6 + open), cy + 38]], 4, 1, ROSE);
  }
  c.dot(64 - 4, cy + 41 + (f % 2) * 3, '#8fd24c'); c.dot(64 - 4, cy + 42 + (f % 2) * 3, '#d0f27a');
  // Many eyes.
  for (const [x, y, r] of [[56, 12, 4.4], [72, 12, 4.4], [49, 6, 2.4], [79, 6, 2.4], [60, 3, 2], [68, 3, 2]]) {
    c.eye(x, cy + y, r, '#ff4a5a', { pupil: false, shut: Math.floor(f) === 3 && r < 3 });
  }
  motes(c, [[18, 40], [108, 30]], f, '#d0f27a');
}

/** A snail that wears a tree stump. */
function snail(c, f) {
  const s = wave(f), b = Math.round(s), stretch = wave(f, -1) * 2;
  shadow(c, 66, 122, 54);
  // Foot and neck.
  c.tube([[124, 118], [90, 114], [56, 122], [30 - stretch, 110]], 3, 14, SLUG, { tex: 0.6, grain: 3 });
  c.tube([[36 - stretch, 110], [18, 110], [28, 86], [22 - stretch, 76 + b]], 13, 11, SLUG, { tex: 0.6, grain: 3, seed: 2 });
  for (const [x, y] of [[96, 116], [78, 117], [56, 117], [34, 105], [26, 96], [110, 117]]) c.ellipse(x, y, 2.4, 1.8, SLUG, { bias: -0.2, edge: false });
  // Shell: a stump with rings on its side.
  c.ellipse(80, 80 + b, 36, 34, BARK, { tex: 0.9, grain: 4, seed: 6 });
  c.ellipse(86, 82 + b, 24, 24, WOOD, { tex: 0.25 });
  for (const r of [19, 14, 9, 4]) {
    for (let a = 0; a < 90; a++) {
      const t = (a / 90) * Math.PI * 2, k = 1 + Math.sin(t * 3 + r) * 0.05;
      c.dot(86 + Math.cos(t) * r * k, 82 + b + Math.sin(t) * r * k, '#6e4a24');
    }
  }
  c.line(86, 82 + b, 104, 70 + b, '#2a1a0c'); c.line(86, 82 + b, 76, 101 + b, '#2a1a0c');
  for (const [x, y] of [[50, 70], [56, 58], [70, 49], [52, 88], [66, 110], [108, 98]]) c.line(x, y + b, x + 4, y + 9 + b, '#160d08');
  // A young tree and a mushroom grow out of it.
  c.tube([[92, 50 + b], [96, 38], [90, 30], [96, 18 + b]], 4, 1.8, BARK, { tex: 0.5 });
  c.tube([[94, 34 + b], [104, 30], [108, 30], [112, 22 + b]], 2.4, 1, BARK);
  for (const [x, y] of [[96, 18], [112, 22], [88, 28]]) {
    for (const [dx, dy, r] of [[0, -3, 9], [-7, 3, 6.5], [7, 2, 7]]) c.ellipse(x + dx + s, y + dy + b, r, r * 0.8, LEAF, { tex: 0.9, grain: 2, seed: x + dx });
  }
  c.poly([[54, 46 + b], [58, 46 + b], [59, 56 + b], [53, 56 + b]], STEM, { round: 2 });
  c.ellipse(56, 45 + b, 9, 6, CAP, { tex: 0.3 });
  c.dot(53, 43 + b, '#f2e6b8'); c.dot(59, 45 + b, '#f2e6b8');
  moss(c, [[70, 49 + b, 14, 5], [100, 54 + b, 10, 5], [52, 66 + b, 6, 8], [110, 80 + b, 4, 9]]);
  weed(c, 108, 62 + b, 22, f, 1); weed(c, 50, 62 + b, 20, f, 3);
  // Head.
  c.ellipse(21 - stretch, 72 + b, 16, 14, SLUG, { tex: 0.5, grain: 3, seed: 5 });
  for (const [x, y, at] of [[10, 40, 0], [34, 36, 2]]) {
    const k = wave(f, at) * 3;
    c.tube([[16 + (x > 20 ? 10 : 0) - stretch, 62 + b], [x + (x > 20 ? -2 : 4), 54], [x + k, 50], [x + k, y + b]], 4, 2.6, SLUG, { tex: 0.4 });
    c.eye(x + k, y + b, 4.4, '#ffe04a', { shut: Math.floor(f) === 2 && x < 20 });
  }
  c.tube([[9 - stretch, 78 + b], [13, 83], [21, 83], [27 - stretch, 78 + b]], 1.2, 1.2, MOUTH, { edge: false });
  for (const x of [5, 116, 126]) { c.line(x, 123, x - 2, 116, '#2f7a2a'); c.line(x + 2, 123, x + 4, 118, '#55a836'); }
}

/** The Briar Warden: an old tree that stands guard, wrapped in thorns, with a heart of green light. */
function warden(c, f) {
  const b = Math.round(wave(f) * 2), s = wave(f, 1), cx = 96;
  shadow(c, cx, 170, 66);
  c.glow(cx, 86 + b, 90, '#6ee84a', 0.16);
  // Antlers of branches with leaves.
  for (const dir of [-1, 1]) {
    const limb = (pts, r0, r1) => c.tube(pts.map(([x, y]) => [cx + dir * x, y + b]), r0, r1, BARK, { tex: 0.7, grain: 3 });
    limb([[14, 48], [34, 40], [32, 22], [48, 10]], 8, 2);
    limb([[30, 34], [46, 36], [58, 32], [68, 18]], 5, 1.4);
    limb([[34, 24], [30, 14], [34, 10], [30, 2]], 3.6, 1);
    limb([[52, 32], [62, 40], [72, 40], [78, 34]], 3, 1);
    for (const [x, y, n] of [[48, 10, 1], [68, 18, 2], [30, 6, 3], [78, 34, 4]]) {
      for (const [dx, dy, r] of [[0, -2, 8], [-6, 4, 6], [7, 4, 6.5]]) c.ellipse(cx + dir * x + dx + s * dir, y + dy + b, r, r * 0.8, n % 2 ? LEAF : DARKLEAF, { tex: 0.9, grain: 2, seed: x + dx });
    }
  }
  // A cloak of ivy behind.
  c.poly([[cx - 34, 74 + b], [cx + 34, 74 + b], [cx + 56, 148], [cx + 40, 140 + s * 3], [cx + 34, 162], [cx, 146], [cx - 34, 162], [cx - 40, 140 - s * 3], [cx - 56, 148]], DARKLEAF, { round: 12, tex: 1, grain: 4 });
  for (let i = 0; i < 26; i++) leaf(c, cx - 46 + ((i * 37) % 92), 92 + ((i * 23) % 56) + b, 10, 70 + ((i * 31) % 50), DARKLEAF);
  // Root legs.
  for (const dir of [-1, 1]) {
    c.tube([[cx + dir * 16, 112 + b], [cx + dir * 30, 128], [cx + dir * 24, 146], [cx + dir * 34, 166]], 15, 10, BARK, { tex: 0.9, grain: 4, seed: dir + 3 });
    for (const [a, r] of [[20, 5], [44, 4], [-6, 3.5]]) c.tube([[cx + dir * 34, 160], [cx + dir * (38 + a / 4), 164], [cx + dir * (44 + a / 2), 166], [cx + dir * (44 + a), 171]], r, 1, BARK, { tex: 0.6 });
  }
  // Trunk.
  c.poly([[cx - 36, 68 + b], [cx - 18, 56 + b], [cx + 18, 56 + b], [cx + 36, 68 + b], [cx + 26, 100 + b], [cx + 22, 128], [cx, 138], [cx - 22, 128], [cx - 26, 100 + b]], BARK, { round: 18, tex: 0.9, grain: 5, seed: 11 });
  for (const [x, y, len, lean] of [[-24, 74, 26, 4], [-16, 110, 22, -3], [22, 72, 30, -5], [14, 108, 24, 4], [-6, 116, 18, 2], [28, 82, 14, -2]]) {
    c.line(cx + x, y + b, cx + x + lean, y + len + b, '#160d08');
    c.line(cx + x + 1, y + b, cx + x + lean + 1, y + len + b, '#a37038', 170);
  }
  // The heart in its hollow.
  c.ellipse(cx, 98 + b, 13, 17, MOUTH, { flat: 0.3 });
  c.glow(cx, 98 + b, 26 + s * 3, '#9cff5a', 0.6);
  c.poly([[cx, 86 + b], [cx + 8, 98 + b], [cx, 112 + b], [cx - 8, 98 + b]], WISP, { round: 7 });
  c.line(cx - 2, 92 + b, cx - 4, 99 + b, '#f4fff0');
  for (const y of [90, 102]) c.tube([[cx - 15, y + b], [cx - 4, y + 6], [cx + 4, y - 2], [cx + 15, y + 4 + b]], 1.8, 1.8, BARK);
  // Briars wound around it, with roses.
  const briar = (pts) => {
    c.tube(pts, 3.2, 2.4, DARKLEAF, { tex: 0.5, bias: 0.1 });
    for (let i = 1; i < 6; i++) {
      const t = i / 6, u = 1 - t;
      const at = (k) => u * u * u * pts[0][k] + 3 * u * u * t * pts[1][k] + 3 * u * t * t * pts[2][k] + t * t * t * pts[3][k];
      thorn(c, at(0), at(1), i % 2 ? -70 + i * 14 : 110 + i * 14, 6);
    }
  };
  briar([[cx - 34, 72 + b], [cx - 34, 108], [cx - 8, 126], [cx + 26, 122 + b]]);
  briar([[cx + 34, 74 + b], [cx + 16, 82], [cx + 26, 108], [cx + 14, 134 + b]]);
  // Right arm: a club of knotted wood.
  c.tube([[cx + 32, 72 + b], [cx + 56, 80], [cx + 54, 96], [cx + 58, 108 + b]], 12, 9, BARK, { tex: 0.9, grain: 3, seed: 14 });
  c.tube([[cx + 56, 140], [cx + 60, 112], [cx + 62, 90], [cx + 68, 66 + b]], 5, 7, WOOD, { tex: 0.7, grain: 3 });
  c.ellipse(cx + 70, 56 + b, 17, 20, BARK, { angle: 18, tex: 1, grain: 4, seed: 17 });
  for (const [x, y, a] of [[58, 44, 215], [72, 35, 275], [85, 46, 335], [87, 64, 20], [57, 66, 160]]) thorn(c, cx + x, y + b, a, 10);
  c.glow(cx + 70, 56 + b, 9, '#9cff5a', 0.7);
  c.ellipse(cx + 70, 56 + b, 4, 5, WISP);
  c.ellipse(cx + 59, 110 + b, 10, 9, BARK, { tex: 0.8 });
  // Left arm with long wooden fingers.
  c.tube([[cx - 32, 72 + b], [cx - 56, 82], [cx - 60, 104], [cx - 62 + s * 3, 122 + b]], 12, 8, BARK, { tex: 0.9, grain: 3, seed: 20 });
  for (const [dx, dy] of [[-16, 18], [-7, 24], [3, 23], [12, 15]]) {
    c.tube([[cx - 62 + s * 3, 122 + b], [cx - 62 + dx * 0.7, 128], [cx - 62 + dx * 1.2, 134], [cx - 62 + dx + s * 3, 122 + dy + b]], 3.8, 0.8, WOOD, { tex: 0.5 });
  }
  c.ellipse(cx - 62 + s * 3, 123 + b, 9, 8, BARK, { tex: 0.8 });
  // Shoulders of moss.
  for (const dir of [-1, 1]) {
    const x = cx + dir * 36;
    c.ellipse(x, 68 + b, 18, 13, MOSS, { angle: dir * 20, tex: 0.9, grain: 3, seed: x });
    for (const a of [-130, -90, -50]) thorn(c, x, 60 + b, a, 12);
    for (const [dx, dy, a] of [[-10, -4, 200], [0, -9, 260], [11, -3, -20]]) leaf(c, x + dx, 66 + dy + b, 13, a);
  }
  // Face: a carved mask under a brow of bark.
  c.ellipse(cx, 52 + b, 22, 22, BARK, { tex: 0.8, grain: 4, seed: 23 });
  c.poly([[cx - 16, 46 + b], [cx + 16, 46 + b], [cx + 12, 66 + b], [cx, 72 + b], [cx - 12, 66 + b]], WOOD, { round: 8, tex: 0.6, grain: 3, bias: -0.12 });
  for (const dir of [-1, 1]) {
    c.eye(cx + dir * 8, 52 + b, 4.2, '#b8ff3a', { pupil: false });
    c.tube([[cx + dir * 1, 48 + b], [cx + dir * 8, 44], [cx + dir * 16, 42], [cx + dir * 24, 36 + b]], 4.2, 1.4, BARK, { tex: 0.5 });
  }
  c.line(cx, 55 + b, cx - 1, 62 + b, '#2a1a0c');
  c.poly([[cx - 9, 65 + b], [cx + 9, 65 + b], [cx + 5, 69 + b], [cx - 5, 69 + b]], MOUTH, { flat: 0.3 });
  for (const x of [-6, -1, 4]) c.poly([[cx + x, 65 + b], [cx + x + 3, 65 + b], [cx + x + 1.5, 68 + b]], IVORY, { edge: false });
  // Beard of moss.
  for (const [x, len, at] of [[-14, 18, 0], [-8, 24, 1.5], [8, 26, 3], [14, 17, 4.5]]) weed(c, cx + x, 66 + b, len, f, at);
  // Crown of thorns.
  c.tube([[cx - 22, 40 + b], [cx - 8, 34], [cx + 8, 34], [cx + 22, 40 + b]], 3.4, 3.4, DARKLEAF, { tex: 0.6 });
  for (const [x, y, a, len] of [[-20, 38, 235, 11], [-10, 35, 255, 14], [0, 34, 270, 19], [10, 35, 285, 14], [20, 38, 305, 11]]) thorn(c, cx + x, y + b, a, len);
  for (const x of [-15, 15]) {
    c.ellipse(cx + x, 37 + b, 4.5, 4, ROSE, { tex: 0.6, grain: 2 });
    c.dot(cx + x, 37 + b, '#ffc0b8');
  }
  weed(c, cx - 44, 74 + b, 34, f, 2); weed(c, cx + 46, 74 + b, 24, f, 4);
  motes(c, [[cx - 78, 70], [cx + 82, 100], [cx - 70, 40], [cx + 40, 20], [cx - 30, 148], [cx + 76, 140]], f, '#b8ff6a');
}

build('verdant', [
  ['thornling', thornling, 128, 128],
  ['boar', boar, 128, 128],
  ['wisp', wisp, 128, 128],
  ['toadstool', toadstool, 128, 128],
  ['weaver', weaver, 128, 128],
  ['snail', snail, 128, 128],
  ['warden', warden, 192, 184],
]);
