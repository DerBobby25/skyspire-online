// The figures of the first raid, the Ashen Ossuary: four monsters and the Bellwarden who keeps its gate. Run with
// `node scripts/pixel/ossuary.mjs`; the strips land in src/assets/monsters/ossuary. With a file as argument, a contact
// sheet is written there for looking at.
import { bolt, build, crystal, flame, motes, noise, pose, ramp, shadow, spike, wave, weed } from './lib.mjs';

const BONE = ramp('#1c1814', '#6a604c', '#9c9074', '#cabf9c', '#f0e8c8');
const ASH = ramp('#0a0a0e', '#1c1c24', '#30303a', '#4a4a54', '#6c6c74');
const BLACK = ramp('#030304', '#09090d', '#131318', '#202028');
const RUST = ramp('#160a06', '#3a1c10', '#5e3018', '#844a24', '#ac6c34');
const BRONZE = ramp('#1a1002', '#4a3408', '#785a14', '#a88424', '#dcb848');
const PALE = ramp('#141a18', '#4c5c54', '#74867a', '#9cae9e', '#c8d8c4');
const CLOTH = ramp('#08060a', '#181020', '#261a30', '#382844', '#4c3a58');
const BLOOD = ramp('#1a0204', '#48060c', '#721018', '#9c2024', '#c4403c');
// The fire of the dead. The Bellwarden's changes colour as it loses its temper.
const FIRES = [
  { fire: ramp('#06301c', '#0c7a3c', '#22c46a', '#7cf4a8', '#e8fff0'), glow: '#5affa0', pale: '#e8fff0', dim: '#0c7a3c' },
  { fire: ramp('#3a1402', '#a84408', '#f08a14', '#ffcc50', '#fff6d0'), glow: '#ffa828', pale: '#fff0c0', dim: '#8a3c08' },
  { fire: ramp('#3a0206', '#8a0810', '#e01c20', '#ff7a50', '#ffe8c0'), glow: '#ff2a30', pale: '#ffd8c0', dim: '#8a0810' },
];
let FIRE = FIRES[0].fire, GREEN = FIRES[0].glow, PALE_FIRE = FIRES[0].pale, DIM = FIRES[0].dim;
const burnAs = (rage) => ({ fire: FIRE, glow: GREEN, pale: PALE_FIRE, dim: DIM } = FIRES[rage]);

/** Both sides of a mirrored figure. */
const sides = (draw) => [-1, 1].forEach(draw);
const tools = (c, CX) => ({
  limb: (d, pts, r0, r1, colors, opts) => c.tube(pts.map(([x, y]) => [CX + d * x, y]), r0, r1, colors, opts),
  poly: (d, pts, colors, opts) => c.poly(pts.map(([x, y]) => [CX + d * x, y]), colors, opts),
});
/** Fine cracks running over bone or stone. */
function cracked(c, spots, color = '#1c1814') {
  spots.forEach(([x, y, len, turn], i) => {
    let px = x, py = y, a = turn;
    for (let k = 0; k < len; k += 3) {
      a += (noise(k, i) - 0.5) * 1.4;
      const nx = px + Math.cos(a) * 3, ny = py + Math.sin(a) * 3;
      c.line(px, py, nx, ny, color, 210);
      px = nx; py = ny;
    }
  });
}
/** Rows of rivets or studs. */
const rivets = (c, spots, color = '#c8c8d8') => spots.forEach(([x, y]) => { c.ellipse(x, y, 1.4, 1.4, ASH, { bias: 0.3 }); c.dot(x - 0.6, y - 0.6, color); });
/** Scratches that catch the light. */
const nicks = (c, spots, color = '#dfe4ea') => spots.forEach(([x, y, dx, dy]) => { c.line(x, y, x + dx, y + dy, color, 170); c.line(x, y + 1, x + dx, y + dy + 1, '#08080c', 150); });
/** Links of a chain along a straight line. */
function chain(c, x0, y0, x1, y1, r = 3.4, colors = ASH) {
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / (r * 1.5)));
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n;
    c.ellipse(x, y, i % 2 ? r * 0.55 : r, i % 2 ? r : r * 0.7, colors, { bias: 0.12 });
  }
}
/** A skull seen from the front, with fire in its eyes. */
function skull(c, x, y, s, jaw = 0, gaping = false) {
  c.poly([[x - 8 * s, y + 3 * s], [x + 8 * s, y + 3 * s], [x + 6 * s, y + 13 * s + jaw], [x - 6 * s, y + 13 * s + jaw]], BONE, { round: 4, bias: -0.12 });
  c.ellipse(x, y - 2 * s, 11 * s, 10 * s, BONE, { tex: 0.35, grain: 3 });
  for (const d of [-1, 1]) {
    c.ellipse(x + d * 4.6 * s, y - s, 3.6 * s, 3.2 * s, BLACK);
    c.glow(x + d * 4.6 * s, y - s, 5 * s, GREEN, 0.75);
    c.ellipse(x + d * 4.6 * s, y - s, 1.4 * s, 1.4 * s, FIRE, { flat: 0.9, edge: false });
  }
  c.poly([[x, y + 2 * s], [x + 2 * s, y + 6 * s], [x - 2 * s, y + 6 * s]], BLACK, { round: 1 });
  if (!gaping) {
    for (let i = -2; i <= 2; i++) c.line(x + i * 2.2 * s, y + 8 * s, x + i * 2.2 * s, y + 11 * s + jaw, '#1c1814');
    return;
  }
  // The mouth torn open: a black hole with the fire far back in it, and teeth above and below.
  const top = y + 8 * s, low = y + 11 * s + jaw;
  c.poly([[x - 6.4 * s, top], [x + 6.4 * s, top], [x + 4.6 * s, low], [x - 4.6 * s, low]], BLACK, { round: 2 });
  c.glow(x, (top + low) / 2 + 2, 3 + jaw * 0.35, GREEN, 0.9);
  c.ellipse(x, (top + low) / 2 + 2, 2.5 * s, 1 + jaw * 0.18, FIRE, { flat: 0.85, edge: false });
  for (let i = -2; i <= 2; i++) {
    spike(c, x + i * 2.3 * s, top, 90, 3.6 * s, 1.1 * s, BONE);
    spike(c, x + i * 1.8 * s, low, 270, 3 * s, 0.9 * s, BONE);
  }
}
/** A bell hanging from its crown, `s` wide at the lip. */
function bell(c, x, y, s, swing = 0, lit = false) {
  const lean = (k) => x + swing * k;
  c.ellipse(x, y - 2, s * 0.14, s * 0.12, BRONZE);
  c.poly([[lean(0) - s * 0.2, y], [lean(0) + s * 0.2, y], [lean(0.4) + s * 0.34, y + s * 0.34], [lean(0.7) + s * 0.38, y + s * 0.62], [lean(1) + s * 0.56, y + s * 0.84], [lean(1) - s * 0.56, y + s * 0.84], [lean(0.7) - s * 0.38, y + s * 0.62], [lean(0.4) - s * 0.34, y + s * 0.34]], BRONZE, { round: s * 0.28, tex: 0.45, grain: 3 });
  c.ellipse(lean(1), y + s * 0.86, s * 0.57, s * 0.09, BRONZE, { bias: 0.14 });
  c.ellipse(lean(1), y + s * 0.88, s * 0.42, s * 0.05, BLACK);
  c.line(lean(0.5) - s * 0.33, y + s * 0.4, lean(0.5) + s * 0.33, y + s * 0.4, '#1a1002', 180);
  c.ellipse(lean(1.5), y + s * 0.95, s * 0.09, s * 0.1, ASH);
  if (lit) c.glow(lean(1), y + s * 0.86, s * 0.45, GREEN, 0.5);
}

// A skeleton in scraps of plate with a cleaver taller than itself.
function reaver(c, f) {
  const CX = 100, G = 158, b = Math.round(wave(f) * 2), s = wave(f, 1);
  const { limb, poly } = tools(c, CX);
  shadow(c, CX, G, 52);
  c.glow(CX, 80 + b, 70, GREEN, 0.1);
  // The cape in rags.
  for (let i = 0; i < 9; i++) weed(c, CX - 32 + i * 8, 56 + b, 70 + noise(i, 2) * 26, f, i, BLOOD);
  sides((d) => {
    limb(d, [[10, 100 + b], [24, 116], [22, 132], [24, G - 4]], 6, 4.5, BONE);
    c.ellipse(CX + d * 23, 128, 6.5, 7, RUST, { tex: 0.6 });
    poly(d, [[16, G - 7], [34, G - 7], [40, G], [14, G]], RUST, { round: 3, tex: 0.5 });
  });
  // Spine, ribs and hips.
  c.ellipse(CX, 72 + b, 25, 24, BLACK);
  for (let y = 58; y < 96; y += 6) c.ellipse(CX, y + b, 3.6, 3, BONE);
  sides((d) => { for (let i = 0; i < 4; i++) limb(d, [[2, 60 + i * 8 + b], [16, 56 + i * 8 + b], [26, 66 + i * 8 + b], [8, 70 + i * 8 + b]], 2.4, 1.4, BONE); });
  c.glow(CX, 74 + b, 14 + s * 2, GREEN, 0.7);
  poly(1, [[-20, 94 + b], [20, 94 + b], [14, 108 + b], [0, 102 + b], [-14, 108 + b]], RUST, { round: 5, tex: 0.6 });
  // Pauldrons of skulls.
  sides((d) => {
    for (const a of [-130, -100, -70]) spike(c, CX + d * 30, 56 + b, d > 0 ? a + 40 : 140 - a, 20, 4, BONE);
    c.ellipse(CX + d * 30, 58 + b, 15, 12, RUST, { tex: 0.7, seed: d + 3 });
    skull(c, CX + d * 31, 57 + b, 0.62);
  });
  // The arm with the cleaver, raised to one side.
  const lift = pose([0, -3, -5, -2], f);
  limb(1, [[30, 62 + b], [52, 74 + b], [58, 90 + lift], [50, 102 + lift]], 6, 4, BONE);
  c.tube([[CX + 46, 122 + lift], [CX + 52, 96 + lift], [CX + 60, 66 + lift], [CX + 66, 36 + lift]], 3, 3, RUST);
  c.poly([[CX + 62, 52 + lift], [CX + 58, 8 + lift], [CX + 74, -2 + lift], [CX + 96, 14 + lift], [CX + 90, 40 + lift], [CX + 72, 54 + lift]], ASH, { round: 7, tex: 0.6, grain: 3, bias: 0.12 });
  c.line(CX + 76, 0 + lift, CX + 94, 15 + lift, '#dfe4ea');
  c.line(CX + 94, 15 + lift, CX + 88, 39 + lift, '#dfe4ea');
  c.ellipse(CX + 74, 24 + lift, 5, 5, BLACK);
  c.ellipse(CX + 50, 102 + lift, 6.5, 6, BONE);
  // The other hand, open and clawed.
  limb(-1, [[30, 62 + b], [52, 72 + b], [54, 94 + b], [46, 108 + b]], 6, 4, BONE);
  for (const a of [70, 95, 120]) spike(c, CX - 46, 108 + b, a, 13, 2.4, BONE);
  // Wear on blade, plate and bone.
  nicks(c, [[CX + 66, 14 + lift, 8, 6], [CX + 74, 36 + lift, 10, -3], [CX + 64, 30 + lift, 5, 9], [CX + 82, 8 + lift, 6, 4]]);
  for (let y = 66; y < 118; y += 6) c.line(CX + 45 + (118 - y) * 0.22, y + lift, CX + 53 + (118 - y) * 0.22, y + 3 + lift, '#3a1c10');
  rivets(c, [[CX - 34, 66 + b], [CX - 24, 67 + b], [CX + 24, 67 + b], [CX + 34, 66 + b], [CX - 12, 99 + b], [CX, 97 + b], [CX + 12, 99 + b]]);
  cracked(c, [[CX - 22, 118, 14, 1.7], [CX + 24, 136, 12, 1.4], [CX - 40, 80 + b, 10, 2.4]]);
  c.tube([[CX - 18, 100 + b], [CX - 8, 122 + b], [CX - 14, 134 + b], [CX - 10 + s * 3, 146 + b]], 3.5, 1, BLOOD, { tex: 0.9, grain: 2 });
  // Skull with a horned helm.
  skull(c, CX, 38 + b, 1.35, Math.max(0, s) * 2);
  poly(1, [[-17, 34 + b], [-14, 18 + b], [0, 12 + b], [14, 18 + b], [17, 34 + b], [0, 27 + b]], RUST, { round: 6, tex: 0.6 });
  sides((d) => limb(d, [[13, 22 + b], [30, 20 + b], [36, 10 + b], [30, -2 + b]], 5, 0.8, BONE));
  rivets(c, [[CX - 9, 27 + b], [CX, 24 + b], [CX + 9, 27 + b]]);
  cracked(c, [[CX - 6, 40 + b, 9, -1.8], [CX + 9, 30 + b, 7, 0.6]]);
  motes(c, [[CX - 66, 70], [CX - 52, 130], [CX + 40, 140], [CX - 30, 18]], f, GREEN, '#e8fff0');
}

// A spirit of ash that floats, with embers in its cracks and arms too long for it.
function wraith(c, f) {
  const CX = 100, b = Math.round(wave(f) * 5), s = wave(f, 1);
  const { limb } = tools(c, CX);
  shadow(c, CX, 158, 34 - b);
  c.glow(CX, 72 + b, 78, '#ff7a3a', 0.13);
  // Trails of ash instead of legs.
  for (const [dx, len, at] of [[-26, 56, 0], [-12, 74, 2], [2, 84, 4], [16, 68, 1], [28, 50, 3]]) {
    c.tube([[CX + dx * 0.6, 76 + b], [CX + dx + wave(f, at) * 8, 100 + b], [CX + dx * 0.4 - wave(f, at) * 9, 118 + b], [CX + dx * 1.1 + wave(f, at + 1) * 12, 70 + len + b]], 12, 0.6, ASH, { tex: 0.9, grain: 4, seed: at });
  }
  // Long arms with blades for fingers.
  sides((d) => {
    const up = wave(f, d) * 5;
    limb(d, [[20, 62 + b], [58, 50 + b + up], [76, 74 + b + up], [72, 108 + b]], 9, 4, ASH, { tex: 0.7, grain: 3 });
    for (const [a, len] of [[68, 30], [88, 36], [108, 28]]) spike(c, CX + d * 72, 108 + b, d > 0 ? a : 180 - a, len, 2.8, BONE);
    c.glow(CX + d * 72, 108 + b, 12, '#ff7a3a', 0.6);
  });
  c.ellipse(CX, 68 + b, 30, 34, ASH, { tex: 1, grain: 5, seed: 4 });
  for (const [x0, y0, x1, y1] of [[-14, 56, -4, 72], [-4, 72, -12, 90], [10, 62, 18, 80], [4, 82, 8, 96], [-4, 72, 6, 78]]) {
    c.line(CX + x0, y0 + b, CX + x1, y1 + b, '#ffb060'); c.line(CX + x0 + 1, y0 + b, CX + x1 + 1, y1 + b, '#c4401c');
  }
  c.glow(CX, 74 + b, 16 + s * 3, '#ff8a3a', 0.6);
  // The hood, torn, with a face of nothing.
  c.poly([[CX - 30, 58 + b], [CX - 26, 24 + b], [CX - 8, 4 + b], [CX + 4, -4 + b + s * 2], [CX + 10, 8 + b], [CX + 27, 24 + b], [CX + 30, 58 + b], [CX + 14, 50 + b], [CX, 62 + b], [CX - 14, 50 + b]], CLOTH, { round: 12, tex: 0.7, grain: 4 });
  c.ellipse(CX, 34 + b, 16, 19, BLACK);
  sides((d) => {
    c.glow(CX + d * 7, 30 + b, 10, '#ffb060', 0.8);
    c.line(CX + d * 3, 31 + b, CX + d * 11, 27 + b, '#fff0c8');
    c.line(CX + d * 3, 32 + b, CX + d * 11, 28 + b, '#ffb060');
  });
  c.glow(CX, 44 + b, 8 + s * 2, '#ff6a2a', 0.5);
  // Embers in the ash, folds in the hood, broken chains on the wrists.
  for (let i = 0; i < 40; i++) c.dot(CX - 24 + noise(i, 61) * 48, 46 + noise(i, 62) * 60 + b, (i + Math.floor(f)) % 4 ? '#c4401c' : '#ffd090');
  for (const [x0, y0, x1, y1] of [[-24, 30, -18, 52], [-14, 10, -20, 24], [22, 28, 18, 52], [8, 8, 18, 22]]) c.line(CX + x0, y0 + b, CX + x1, y1 + b, '#08060a');
  sides((d) => {
    chain(c, CX + d * 72, 100 + b, CX + d * 66 + s * 3, 130 + b, 2.6, RUST);
    c.ellipse(CX + d * 72, 102 + b, 6, 3, RUST, { tex: 0.5 });
  });
  cracked(c, [[CX - 40, 56 + b, 20, 2.9], [CX + 40, 56 + b, 20, 0.2]], '#c4401c');
  motes(c, [[CX - 60, 40], [CX + 66, 34], [CX - 40, 130], [CX + 46, 124], [CX - 76, 80], [CX + 80, 78]], f, '#ff8a3a', '#fff0c8');
}

// A beast of bones on all fours, its spine a row of blades and its mane a green fire.
function hound(c, f) {
  const CX = 100, G = 158, b = Math.round(wave(f) * 2), s = wave(f, 1);
  const { limb, poly } = tools(c, CX);
  shadow(c, CX, G, 78);
  c.glow(CX, 90 + b, 78, GREEN, 0.14);
  for (const [dx, h, at] of [[-46, 40, 0], [-30, 56, 2], [-12, 66, 4], [8, 68, 1], [28, 56, 3], [46, 40, 5]]) flame(c, CX + dx, 76 + b - Math.abs(dx) * 0.1, 10, h, f, at, FIRE);
  // Hind legs.
  sides((d) => {
    limb(d, [[38, 88 + b], [76, 70 + b], [78, 118], [66, G - 8]], 10, 5, BONE, { bias: -0.2 });
    for (const x of [58, 67, 76]) spike(c, CX + d * x, G - 8, 90, 10, 2.6, BONE, { bias: -0.2 });
  });
  c.ellipse(CX, 92 + b, 46, 32, BLACK);
  sides((d) => { for (let i = 0; i < 5; i++) limb(d, [[2, 68 + i * 9 + b], [34, 62 + i * 9 + b], [52, 82 + i * 8 + b], [22, 100 + i * 5 + b]], 3.4, 1.6, BONE, { bias: -0.06 }); });
  c.glow(CX, 98 + b, 22 + s * 3, GREEN, 0.75);
  for (let i = 0; i < 7; i++) spike(c, CX - 36 + i * 12, 68 + b + Math.abs(i - 3) * 4, 270 + (i - 3) * 14, 22 - Math.abs(i - 3) * 2, 5, BONE);
  // Forelegs, wide apart.
  sides((d) => {
    limb(d, [[34, 96 + b], [64, 104 + b], [56, 126], [58, G - 8]], 12, 7, BONE);
    c.ellipse(CX + d * 58, G - 8, 12, 7, BONE, { tex: 0.4 });
    for (const x of [48, 58, 68]) spike(c, CX + d * x, G - 6, 90, 9, 3, ASH, { bias: 0.3 });
    c.ellipse(CX + d * 46, 101 + b, 9, 9, RUST, { tex: 0.7 });
  });
  // The head, low, the jaws apart.
  const gape = pose([2, 5, 9, 5], f);
  poly(1, [[-15, 122 + b + gape], [15, 122 + b + gape], [9, 138 + b + gape], [-9, 138 + b + gape]], BONE, { round: 5, bias: -0.15 });
  c.ellipse(CX, 118 + b + gape / 2, 15, 8 + gape / 2, BLACK);
  c.glow(CX, 120 + b, 12, GREEN, 0.8);
  for (let i = -3; i <= 3; i++) spike(c, CX + i * 4.4, 123 + b + gape, 270, 7, 2, BONE);
  poly(1, [[-24, 90 + b], [-12, 82 + b], [12, 82 + b], [24, 90 + b], [18, 106 + b], [11, 118 + b], [-11, 118 + b], [-18, 106 + b]], BONE, { round: 10, tex: 0.4 });
  for (let i = -3; i <= 3; i++) spike(c, CX + i * 4.4, 116 + b, 90, Math.abs(i) === 2 ? 11 : 7, 2.2, BONE);
  sides((d) => {
    limb(d, [[16, 88 + b], [34, 84 + b], [44, 68 + b], [36, 54 + b]], 6, 0.8, BONE);
    poly(d, [[3, 99 + b], [18, 92 + b], [16, 101 + b], [6, 104 + b]], BLACK, { round: 2 });
    c.glow(CX + d * 11, 98 + b, 11, GREEN, 0.85);
    c.line(CX + d * 7, 101 + b, CX + d * 15, 96 + b, '#e8fff0');
  });
  // Vertebrae, teeth, a collar of iron and the chain torn from it.
  for (let y = 60; y < 84; y += 6) c.ellipse(CX, y + b, 4.4, 2.8, BONE);
  c.tube([[CX - 26, 112 + b], [CX - 16, 128 + b], [CX + 16, 128 + b], [CX + 26, 112 + b]], 3.6, 3.6, RUST, { tex: 0.6 });
  rivets(c, [[CX - 20, 121 + b], [CX - 9, 125 + b], [CX + 9, 125 + b], [CX + 20, 121 + b]]);
  chain(c, CX + 22, 118 + b, CX + 38 + s * 3, G - 6, 3);
  cracked(c, [[CX - 8, 90 + b, 12, 1.9], [CX + 14, 84 + b, 9, 0.9], [CX - 58, 120, 12, 1.5], [CX + 56, 134, 10, 1.6]]);
  motes(c, [[CX - 80, 70], [CX + 82, 66], [CX - 60, 34], [CX + 56, 30], [CX, 6]], f, GREEN, '#e8fff0');
}

// A headsman, pale and vast, with a hood, a chain and an axe that rests on the ground.
function executioner(c, f) {
  const CX = 100, G = 158, b = Math.round(wave(f) * 1.6), s = wave(f, 1);
  const { limb, poly } = tools(c, CX);
  shadow(c, CX, G, 76);
  c.glow(CX, 76 + b, 82, '#ff3040', 0.1);
  sides((d) => {
    limb(d, [[18, 110 + b], [28, 122], [28, 138], [30, G - 6]], 14, 10, CLOTH, { tex: 0.6 });
    poly(d, [[18, G - 12], [42, G - 12], [46, G], [16, G]], BLACK, { round: 5 });
  });
  c.ellipse(CX, 80 + b, 46, 40, PALE, { tex: 0.55, grain: 5, seed: 7 });
  c.ellipse(CX, 104 + b, 36, 24, PALE, { tex: 0.5, grain: 4, seed: 9, bias: -0.06 });
  // Stitched wounds.
  for (const [x, y, x2, y2] of [[-30, 70, -10, 92], [14, 96, 34, 82]]) {
    c.line(CX + x, y + b, CX + x2, y2 + b, '#721018');
    for (let t = 0.15; t < 1; t += 0.22) c.line(CX + x + (x2 - x) * t - 3, y + (y2 - y) * t + b + 3, CX + x + (x2 - x) * t + 3, y + (y2 - y) * t + b - 3, '#1c1814');
  }
  // Apron and belt of skulls.
  poly(1, [[-26, 108 + b], [26, 108 + b], [30, 140 + b], [16, 134 + b], [6, 146 + b], [-8, 132 + b], [-18, 144 + b], [-30, 132 + b]], BLOOD, { round: 5, tex: 0.8, grain: 4 });
  c.tube([[CX - 36, 104 + b], [CX - 12, 114 + b], [CX + 12, 114 + b], [CX + 36, 104 + b]], 5, 5, RUST, { tex: 0.5 });
  for (const x of [-22, 0, 22]) skull(c, CX + x, 112 + b - Math.abs(x) * 0.1, 0.5);
  chain(c, CX - 36, 52 + b, CX + 30, 100 + b);
  // Arms like trunks.
  limb(-1, [[40, 62 + b], [70, 68 + b], [72, 100 + b], [56, 118 + b + s * 2]], 16, 10, PALE, { tex: 0.5, seed: 3 });
  c.ellipse(CX - 54, 120 + b + s * 2, 12, 11, PALE, { tex: 0.4 });
  chain(c, CX - 54, 120 + b, CX - 70 + s * 4, G - 6);
  // The axe, its head on the ground.
  c.tube([[CX + 58, 40], [CX + 62, 70], [CX + 66, 100], [CX + 68, 140]], 4, 4, RUST, { tex: 0.6 });
  poly(1, [[62, 122], [84, 108], [96, 122], [99, 146], [90, G], [72, G - 6], [60, 144]], ASH, { round: 8, tex: 0.7, grain: 3, bias: 0.1 });
  c.line(CX + 84, 108, CX + 97, 124, '#dfe4ea'); c.line(CX + 97, 124, CX + 99, 145, '#dfe4ea');
  c.line(CX + 88, 124, CX + 90, 150, '#9c2024'); c.line(CX + 89, 124, CX + 91, 148, '#721018');
  spike(c, CX + 58, 40, 270, 16, 5, ASH);
  limb(1, [[40, 62 + b], [66, 60 + b], [78, 74 + b], [62, 82 + b]], 16, 10, PALE, { tex: 0.5, seed: 5 });
  c.ellipse(CX + 61, 82 + b, 11, 11, PALE, { tex: 0.4 });
  // Veins, bruises, straps and the wear of the trade.
  for (const [x, y, dx, dy] of [[-58, 84, 4, 16], [-52, 96, 10, 8], [50, 66, 12, 6], [-14, 116, -8, 6], [20, 66, 10, 10]]) c.line(CX + x, y + b, CX + x + dx, y + dy + b, '#4c5c54');
  c.ellipse(CX, 104 + b, 3, 2, BLACK);
  c.tube([[CX + 34, 54 + b], [CX + 12, 74 + b], [CX - 12, 92 + b], [CX - 34, 100 + b]], 3.4, 3.4, RUST, { tex: 0.6 });
  rivets(c, [[CX + 26, 61 + b], [CX + 10, 75 + b], [CX - 8, 88 + b], [CX - 26, 97 + b]]);
  nicks(c, [[CX + 70, 128, 12, 8], [CX + 78, 140, 14, -4], [CX + 66, 144, 6, 8]]);
  for (let i = 0; i < 18; i++) c.ellipse(CX + 66 + noise(i, 71) * 28, 126 + noise(i, 72) * 26, 1 + noise(i, 73), 1.6, BLOOD);
  for (let y = 48; y < 136; y += 6) c.line(CX + 56 + (y - 40) * 0.1, y, CX + 63 + (y - 40) * 0.1, y + 3, '#160a06');
  // Iron on the shoulders.
  sides((d) => {
    for (const a of [-120, -90, -60]) spike(c, CX + d * 40, 54 + b, d > 0 ? a + 24 : 156 - a, 18, 4.4, ASH, { bias: 0.2 });
    c.ellipse(CX + d * 39, 57 + b, 17, 13, ASH, { tex: 0.7, grain: 3, seed: d + 8 });
    rivets(c, [-10, -4, 3, 10].map((x) => [CX + d * 39 + x, 64 + b - Math.abs(x) * 0.2]));
  });
  // The hood, with two slits of red.
  poly(1, [[-20, 58 + b], [-17, 26 + b], [0, 14 + b], [17, 26 + b], [20, 58 + b], [10, 70 + b], [0, 62 + b], [-10, 70 + b]], BLACK, { round: 10, tex: 0.5 });
  sides((d) => {
    c.glow(CX + d * 8, 39 + b, 9, '#ff3040', 0.85);
    c.line(CX + d * 4, 40 + b, CX + d * 12, 37 + b, '#ffc8c0');
    c.line(CX + d * 4, 41 + b, CX + d * 12, 38 + b, '#ff3040');
  });
}

// The Bellwarden: the dead giant who rings for those who come to the gate. A yoke hung with bells lies on its
// shoulders, a great bell swings from a chain in its fist, and its chest is a belfry full of cold fire.
function bellwarden(c, f, rage = 0, laughing = false) {
  burnAs(rage);
  // Its spikes, wings and flames reach well beyond the 300 by 212 it is measured in: the frame is that much larger.
  c.dx = 20;
  c.dy = 36;
  // The angrier, the more it heaves and the wilder its bells swing.
  // Laughing, its jaws snap open and shut from one picture to the next and its shoulders jump with every bark.
  const beat = Math.round(f * 2) % 8, gape = [4, 17, 6, 20, 4, 18, 9, 23][beat];
  const CX = 150, G = 200, s = wave(f, 1), swing = wave(f) * (5 + rage * 6);
  let b = laughing ? (beat % 2 ? -5 : 1) : Math.round(wave(f) * (2 + rage));
  const { limb, poly } = tools(c, CX);
  shadow(c, CX, G, 122);
  c.glow(CX, 108 + b, 104 + rage * 14, GREEN, 0.18 + rage * 0.07);
  if (rage === 2) {
    // Blades of bone have burst from its back and spread like wings.
    sides((d) => {
      for (const [a, len, w, y] of [[-18, 116, 10, 68], [-34, 108, 9, 74], [2, 112, 9, 80], [24, 96, 8, 94], [-50, 76, 8, 68]]) {
        const rad = (a * Math.PI) / 180, x0 = CX + d * 34, x1 = x0 + d * Math.cos(rad) * len, y1 = y + b + Math.sin(rad) * len + wave(f, d + a) * 4;
        c.tube([[x0, y + b], [x0 + (x1 - x0) * 0.4, y + b - 22], [x0 + (x1 - x0) * 0.75, y1 - 10], [x1, y1]], w, 0.6, BONE, { tex: 0.5, bias: -0.18 });
        c.glow(x1, y1, 7, GREEN, 0.6);
      }
    });
  }
  if (rage > 0) for (const [dx, h, at] of [[-108, 46, 0], [-78, 64, 2], [80, 60, 4], [112, 44, 1], [-40, 80, 3], [42, 76, 5]]) for (const [off, k] of [[-6, 0.55], [0, 1], [7, 0.7]]) flame(c, CX + dx + off, G - 5, 2.4 + rage * 0.8, h * k * (0.5 + rage * 0.45), f, at + off, FIRE);
  // A halo of iron spikes behind the head.
  for (let i = 0; i <= 12; i++) {
    const a = 180 + i * 15, x = CX + Math.cos((a / 180) * Math.PI) * 44, y = 50 + b + Math.sin((a / 180) * Math.PI) * 40;
    spike(c, x, y, a, (i % 2 ? 16 : 30) * (1 + rage * 0.2) + wave(f, i) * rage * 3, 4 + rage, ASH, { bias: 0.1 });
  }
  // The robe in rags, down to the ground.
  poly(1, [[-52, 78 + b], [52, 78 + b], [72, 140], [88, G], [66, G - 14], [52, G + 2], [32, G - 18], [14, G], [-6, G - 16], [-28, G + 2], [-44, G - 14], [-64, G], [-86, G - 4], [-72, 140]], CLOTH, { round: 18, tex: 0.9, grain: 6, seed: 2 });
  for (const [x, len] of [[-58, 60], [-36, 76], [34, 72], [56, 58]]) weed(c, CX + x, 124 + b, len, f, x, CLOTH);
  // Legs of bone show between the rags.
  sides((d) => {
    limb(d, [[18, 132], [30, 148], [26, 168], [30, G - 8]], 11, 8, BONE, { bias: -0.12 });
    poly(d, [[16, G - 12], [44, G - 12], [52, G], [12, G]], ASH, { round: 5, tex: 0.6 });
    for (const x of [18, 28, 38, 48]) spike(c, CX + d * x, G - 6, 90, 8, 2.4, BONE);
  });
  // The open chest: ribs around a hanging bell and its fire.
  c.ellipse(CX, 98 + b, 34, 38, BLACK);
  c.glow(CX, 112 + b, 34 + s * 4, GREEN, 0.7);
  for (const [dx, h, at] of [[-16, 30, 0], [0, 44, 2], [16, 28, 4]]) flame(c, CX + dx, 130 + b, 7 + rage * 2, h * (1 + rage * 0.3), f, at, FIRE);
  chain(c, CX, 62 + b, CX, 84 + b, 2.6, BRONZE);
  bell(c, CX, 86 + b, 30, -swing * 0.5, true);
  sides((d) => { for (let i = 0; i < 5; i++) limb(d, [[44 + rage * 5, 70 + i * 13 + b], [48 + rage * 6, 76 + i * 13 + b], [30 + rage * 6, 86 + i * 12 + b], [13 + i + rage * 7, 78 + i * 13 + b - rage * (i - 2) * 2]], 5, 1.8, BONE, { tex: 0.3 }); });
  // The arm that carries the great bell.
  limb(1, [[58, 62 + b], [96, 66 + b], [112, 84 + b], [104, 100 + b]], 17, 11, ASH, { tex: 0.8, grain: 4, seed: 4 });
  chain(c, CX + 104, 104 + b, CX + 104 + swing, 134 + b, 4, ASH);
  bell(c, CX + 104 + swing, 136 + b, 62, swing * 0.8, true);
  c.ellipse(CX + 104, 101 + b, 14, 13, BONE, { tex: 0.4 });
  for (const x of [-9, -1, 7]) limb(1, [[104 + x, 100 + b], [106 + x, 108 + b], [104 + x, 112 + b], [100 + x, 114 + b]], 4, 1.6, BONE);
  // The other arm, reaching out.
  // (Laughing, it holds its belly with that hand, which shakes along.)
  const reach = laughing ? (beat % 2) * -5 : pose([0, -4, -7, -3], f);
  const hand = laughing ? 46 : 96, low = laughing ? 114 : 128;
  limb(-1, laughing ? [[58, 62 + b], [108, 80 + b], [96, 132 + reach], [hand, low + reach]] : [[58, 62 + b], [96, 72 + b], [104, 108 + reach], [96, 128 + reach]], 17, 10, ASH, { tex: 0.8, grain: 4, seed: 6 });
  c.ellipse(CX - hand, low + 2 + reach, 13, 12, BONE, { tex: 0.4 });
  for (const [a, len] of laughing ? [[-20, 26], [2, 30], [24, 28], [48, 20]] : [[62, 24], [84, 30], [106, 28], [130, 20]]) spike(c, CX - hand, low + 6 + reach, a, len, 4, BONE);
  c.glow(CX - hand, low + 6 + reach, 20, GREEN, 0.5);
  chain(c, CX - hand + 8, low - 10 + reach, CX - 112, 176, 3.4);
  // The yoke across the shoulders, with bells that swing.
  if (rage < 2) c.tube([[CX - 116, 46 + b], [CX - 48, 66 + b], [CX + 48, 66 + b], [CX + 116, 46 + b]], 8, 8, RUST, { tex: 0.9, grain: 3 });
  else sides((d) => {
    c.tube([[CX + d * 118, 36 + b], [CX + d * 90, 50 + b], [CX + d * 60, 60 + b], [CX + d * 30, 74 + b]], 8, 7, RUST, { tex: 0.9, grain: 3 });
    for (const [a, len] of [[200, 14], [170, 11], [140, 13]]) spike(c, CX + d * 30, 74 + b, d > 0 ? a : 180 - a, len, 3, RUST);
  });
  sides((d) => {
    for (const [x, y, size, at] of [[112, 52, 22, 0], [88, 59, 17, 2], [66, 63, 13, 4]]) {
      const sway = wave(f, at + d) * 3;
      chain(c, CX + d * x, y + b, CX + d * x + sway * 0.5, y + 16 + b, 2.2, BRONZE);
      bell(c, CX + d * x + sway * 0.5, y + 18 + b, size, sway);
    }
    spike(c, CX + d * 116, 46 + b, d > 0 ? 330 : 210, 24, 7, BONE);
    c.ellipse(CX + d * 50, 62 + b, 21, 17, ASH, { tex: 0.8, grain: 3, seed: d + 2 });
    skull(c, CX + d * 50, 60 + b, 0.85);
    for (const a of [-125, -95]) spike(c, CX + d * 52, 48 + b, d > 0 ? a + 40 : 140 - a, 24, 5, BONE);
  });
  // The head under a hood, and the crown of a belfry. Laughing, it is thrown back.
  const body = b;
  if (laughing) b -= 4 + (beat % 2) * 4;
  poly(1, [[-28, 60 + b], [-26, 32 + b], [-10, 16 + b], [10, 16 + b], [26, 32 + b], [28, 60 + b], [14, 68 + b], [-14, 68 + b]], CLOTH, { round: 14, tex: 0.7 });
  c.ellipse(CX, 42 + b, 17, 21, BLACK);
  if (rage > 0) sides((d) => {
    const k = rage === 2 ? 1.5 : 1;
    c.tube([[CX + d * 18, 34 + b], [CX + d * 40 * k, 34 + b], [CX + d * 46 * k, 16 + b], [CX + d * 34 * k, 2 + b - rage * 3]], 6 * k, 0.8, BONE, { tex: 0.4 });
  });
  skull(c, CX, 40 + b, 1.3, laughing ? gape + rage * 3 : 2 + Math.max(0, s) * 5 + rage * 6, laughing);
  // Fire in its throat.
  if (rage > 0 && !laughing) { c.glow(CX, 54 + b + rage * 3, 9 + rage * 4, GREEN, 0.9); c.ellipse(CX, 54 + b + rage * 3, 5, 2 + rage * 2, FIRE, { flat: 0.85, edge: false }); }
  if (rage < 2) {
    c.tube([[CX - 24, 26 + b], [CX - 10, 18 + b], [CX + 10, 18 + b], [CX + 24, 26 + b]], 4, 4, BRONZE);
    for (const [x, h] of [[-20, 16], [-10, 22], [0, 30], [10, 22], [20, 16]]) crystal(c, CX + x, 20 + b - (x === 0 ? 2 : 0), 270 + x * (0.8 + rage * 0.6), h * (1 + rage * 0.2), 4, BRONZE);
    c.glow(CX, 14 + b, 12 + rage * 4, GREEN, 0.8);
    c.ellipse(CX, 15 + b, 4, 5, FIRE, { flat: 0.8 });
  } else {
    // The crown has burst; fire stands in its place, and pieces of it fly.
    for (const [dx, h, at] of [[-18, 24, 0], [-8, 34, 2], [2, 42, 4], [12, 30, 1], [20, 22, 3]]) flame(c, CX + dx, 30 + b, 6, h, f, at, FIRE);
    for (const [x, y, a] of [[-34, 12, 220], [36, 12, 320], [-16, 8, 250], [22, 8, 290]]) crystal(c, CX + x, y + b + wave(f, x) * 3, a, 12, 3, BRONZE);
  }
  if (rage > 0) sides((d) => c.line(CX + d * 8, 26 + b, CX + d * 14, 44 + b, GREEN));
  b = body;
  bolt(c, CX - 26, 114 + b, CX - 60, 96 + b, f, PALE_FIRE);
  bolt(c, CX + 26, 118 + b, CX + 56, 140 + b, f + 2, PALE_FIRE);
  // Runes on the great bell and glowing seams in the robe.
  for (let i = 0; i < 9; i++) {
    const x = CX + 104 + swing * 1.6 - 24 + i * 6, y = 176 + b * 0;
    c.line(x, y, x + 2, y + 5, GREEN); c.line(x + 2, y + 5, x + 4, y + 1, GREEN);
  }
  for (const [x0, y0, x1, y1] of [[-60, 150, -66, 184], [-44, 140, -40, 168], [52, 146, 60, 180], [-10, 150, -6, 180], [10, 152, 8, 176]]) {
    c.line(CX + x0, y0, CX + x1, y1, DIM); c.glow(CX + x1, y1, 4, GREEN, 0.5);
  }
  // Hems, trophies on a belt, wear on yoke, bone and iron.
  c.tube([[CX - 46, 128 + b], [CX - 18, 138 + b], [CX + 18, 138 + b], [CX + 46, 128 + b]], 4, 4, RUST, { tex: 0.7 });
  rivets(c, [-36, -24, -12, 0, 12, 24, 36].map((x) => [CX + x, 136 + b - Math.abs(x) * 0.18]));
  for (const x of [-30, -12, 14, 32]) { chain(c, CX + x, 138 + b, CX + x, 150 + b, 1.6, ASH); skull(c, CX + x, 155 + b, 0.45); }
  rivets(c, [-100, -76, -36, -22, 22, 36, 76, 100].map((x) => [CX + x, 64 + b - Math.abs(x) * 0.17]));
  cracked(c, [[CX - 6, 26 + b, 10, 1.9], [CX + 12, 36 + b, 8, 0.4], [CX - 34, 142, 18, 1.8], [CX + 32, 156, 16, 1.4], [CX - 40, 84 + b, 12, 2.6], [CX + 40, 100 + b, 12, 0.5], [CX - 92, 130, 10, 2], [CX + 100, 100 + b, 10, 1]]);
  nicks(c, [[CX + 92 + swing, 150, 6, 16], [CX + 116 + swing, 160, 4, 14], [CX + 100 + swing, 186, 14, 0]], '#f0d888');
  if (rage > 0) {
    const spots = [[CX - 6, 98 + b, 16, 2.6], [CX - 30, 130, 22, 1.9], [CX + 30, 134, 20, 1.2], [CX - 56, 66 + b, 18, 2.9], [CX + 56, 66 + b, 18, 0.2], [CX + 96 + swing, 148, 26, 1.7], [CX + 116 + swing, 156, 20, 1.3], [CX - 92, 120, 18, 2.1], [CX + 80, 82 + b, 16, 0.7], [CX - 26, 170, 20, 1.6], [CX + 28, 166, 20, 1.5]];
    cracked(c, spots.slice(0, rage === 1 ? 7 : 11), GREEN);
    if (rage === 2) cracked(c, spots.map(([x, y, len, a]) => [x + 2, y + 1, len * 0.7, a + 0.5]), PALE_FIRE);
    for (const [x, y] of spots.slice(0, 3 + rage * 4)) c.glow(x, y, 5 + rage, GREEN, 0.55);
  }
  if (rage > 0) bolt(c, CX - 40, 60 + b, CX - 100, 20 + b, f + 1, PALE_FIRE);
  if (rage === 2) { bolt(c, CX + 40, 58 + b, CX + 104, 12 + b, f + 3, PALE_FIRE); bolt(c, CX, 140, CX - 50, 190, f, PALE_FIRE); bolt(c, CX, 140, CX + 54, 186, f + 2, PALE_FIRE); }
  motes(c, [[CX - 132, 90], [CX + 136, 98], [CX - 116, 160], [CX - 60, 12], [CX + 68, 8], [CX + 130, 30], [CX - 138, 30], [CX + 60, 150]], f, GREEN, PALE_FIRE);
  burnAs(0);
}

build('ossuary', [['reaver', reaver, 200, 168], ['wraith', wraith, 200, 168], ['hound', hound, 200, 168], ['executioner', executioner, 200, 168], ['bellwarden', bellwarden, 340, 248], ['bellwarden2', (c, f) => bellwarden(c, f, 1), 340, 248], ['bellwarden3', (c, f) => bellwarden(c, f, 2), 340, 248],
  ...['', '2', '3'].map((n, rage) => [`bellwarden${n}laugh`, (c, f) => bellwarden(c, f, rage, true), 340, 248])], 4 / 3);
