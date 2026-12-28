// The lords at the end of the areas: the boss of every tenth floor, larger than the others and each of a shape of its
// own. Run with `node scripts/pixel/overlords.mjs`; the strips land beside the other figures of their area. With a
// folder as argument, contact sheets are written there for looking at.
import { Canvas, bolt, build, crystal, dome, flame, gear, motes, noise, plume, pose, ramp, shadow, spike, wave, weed, wing } from './lib.mjs';

const W = 224, H = 208, CX = 112, GROUND = 194;

const IVORY = ramp('#2a2018', '#8c7c60', '#c4b694', '#e8dcb8', '#fff8e4');
const GOLD = ramp('#2a1600', '#7a4e06', '#b88010', '#e8b428', '#ffe884');
const DARK = ramp('#04040a', '#0a0a12', '#16161f', '#24242f');

/** Both sides of something that is mirrored. */
const sides = (draw) => [-1, 1].forEach(draw);
/** A limb given by its offsets from the middle, mirrored by `dir`. */
const limb = (c, dir, pts, r0, r1, colors, opts) => c.tube(pts.map(([x, y]) => [CX + dir * x, y]), r0, r1, colors, opts);
const poly = (c, dir, pts, colors, opts) => c.poly(pts.map(([x, y]) => [CX + dir * x, y]), colors, opts);

// Verdant Reach: Elderthorn, a stag as old as the forest, with a crown of antlers in blossom.
function elderthorn(c, f) {
  const b = Math.round(wave(f) * 2), s = wave(f, 1);
  const BARK = ramp('#140c06', '#2c1c0e', '#4c3420', '#6e5030', '#96744a');
  const MOSS = ramp('#0a200e', '#1c4a24', '#2c6b3c', '#46a04c', '#86cc64');
  const PINK = ramp('#4a1030', '#a83c70', '#e070a0', '#ffaccc', '#ffe4f0');
  shadow(c, CX, GROUND, 82);
  c.glow(CX, 96, 100, '#8cff6a', 0.14);
  // The antlers reach over the whole figure.
  sides((d) => {
    limb(c, d, [[16, 62 + b], [46, 56 + b], [52, 28 + b], [84, 20 + b]], 9, 3, BARK, { tex: 0.7, grain: 3 });
    limb(c, d, [[38, 48 + b], [34, 30 + b], [46, 18 + b], [42, 4 + b]], 6, 1.4, BARK, { tex: 0.6 });
    limb(c, d, [[56, 36 + b], [74, 40 + b], [90, 36 + b], [100, 18 + b]], 5, 1.2, BARK, { tex: 0.6 });
    limb(c, d, [[68, 24 + b], [68, 14 + b], [76, 10 + b], [74, 0 + b]], 3.4, 1, BARK);
    for (const [x, y] of [[42, 5], [84, 20], [100, 18], [74, 3], [60, 40]]) {
      for (const [dx, dy, r] of [[0, 0, 7], [-7, 4, 5], [7, 5, 5]]) c.ellipse(CX + d * x + dx + s * d, y + dy + b, r, r * 0.8, MOSS, { tex: 0.9, grain: 2, seed: x + dx });
      for (const [dx, dy] of [[-3, -2], [5, 3]]) c.ellipse(CX + d * x + dx + s * d, y + dy + b, 3, 2.6, PINK);
    }
    weed(c, CX + d * 70, 30 + b, 34, f, d * 2); weed(c, CX + d * 90, 32 + b, 22, f, d * 3);
  });
  // Hind legs behind, then the great chest.
  sides((d) => limb(c, d, [[46, 116], [66, 132], [58, 158], [64, GROUND - 4]], 16, 9, BARK, { tex: 0.9, grain: 4, seed: 4, bias: -0.18 }));
  c.ellipse(CX, 116 + b, 56, 40, BARK, { tex: 0.9, grain: 5, seed: 9 });
  sides((d) => {
    limb(c, d, [[36, 120 + b], [40, 144], [30, 164], [34, GROUND - 6]], 17, 11, BARK, { tex: 0.9, grain: 4, seed: d + 6 });
    poly(c, d, [[22, GROUND - 14], [46, GROUND - 14], [52, GROUND], [18, GROUND]], DARK, { round: 6 });
    c.line(CX + d * 35, GROUND - 10, CX + d * 35, GROUND, '#04040a');
    for (const a of [-160, -20]) spike(c, CX + d * 34 + Math.cos(a / 57.3) * 12, GROUND - 16, a, 12, 3, IVORY);
  });
  // A ragged mane: clumps of moss with leaves hanging from them, uneven in size.
  for (let i = 0; i < 15; i++) {
    const a = (i / 14) * Math.PI, x = CX + Math.cos(a) * 42, y = 92 + Math.sin(a) * 30 + b, r = 8 + noise(i, 3) * 8;
    for (let k = 0; k < 3; k++) spike(c, x + (k - 1) * 5, y + 3, 90 + (k - 1) * 30 + Math.cos(a) * -25 + s * 4, r + 6 + noise(i, k) * 10, 3.6, MOSS, { tex: 0.5, grain: 2 });
    c.ellipse(x + (noise(i, 5) - 0.5) * 8, y + (noise(i, 7) - 0.5) * 8, r, r * 0.75, MOSS, { angle: i * 41, tex: 1.3, grain: 2, seed: i });
    if (i % 4 === 1) c.ellipse(x, y - 3, 3.2, 3, PINK);
  }
  // The seed in its chest.
  c.ellipse(CX, 138 + b, 12, 15, DARK);
  c.glow(CX, 138 + b, 28 + s * 3, '#b8ff5a', 0.6);
  c.poly([[CX, 126 + b], [CX + 8, 139 + b], [CX, 152 + b], [CX - 8, 139 + b]], ramp('#1c5a10', '#4cb028', '#90ec50', '#d8ff9a', '#ffffff'), { round: 6 });
  // Head: a long skull of pale wood.
  sides((d) => poly(c, d, [[18, 66 + b], [46, 60 + b + s * 2], [38, 74 + b], [20, 80 + b]], BARK, { round: 6, tex: 0.5 }));
  c.poly([[CX - 24, 58 + b], [CX - 10, 50 + b], [CX + 10, 50 + b], [CX + 24, 58 + b], [CX + 18, 84 + b], [CX + 9, 112 + b], [CX - 9, 112 + b], [CX - 18, 84 + b]], IVORY, { round: 12, tex: 0.5, grain: 4, bias: -0.08 });
  c.poly([[CX - 24, 58 + b], [CX - 10, 50 + b], [CX + 10, 50 + b], [CX + 24, 58 + b], [CX + 8, 64 + b], [CX, 74 + b], [CX - 8, 64 + b]], BARK, { round: 6, tex: 0.6 });
  sides((d) => {
    c.eye(CX + d * 12, 72 + b, 5, '#c8ff3a', { pupil: false });
    limb(c, d, [[3, 70 + b], [9, 64 + b], [17, 64 + b], [24, 58 + b]], 3.6, 1.4, BARK);
    c.ellipse(CX + d * 4, 104 + b, 2.4, 3.4, DARK);
    c.line(CX + d * 14, 84 + b, CX + d * 6, 96 + b, '#6a5838');
  });
  c.glow(CX, 56 + b, 10, '#c8ff3a', 0.8);
  c.poly([[CX, 49 + b], [CX + 5, 57 + b], [CX, 66 + b], [CX - 5, 57 + b]], ramp('#1c5a10', '#4cb028', '#90ec50', '#ffffff'), { round: 3 });
  motes(c, [[CX - 90, 90], [CX + 92, 76], [CX - 74, 150], [CX + 80, 140], [CX - 30, 24], [CX + 34, 30]], f, '#ffaccc');
}

// Hollow Caverns: Gorgath, a squat beast with a back of crystals, many eyes and claws to dig through the world.
function gorgath(c, f) {
  const b = Math.round(wave(f) * 2), s = wave(f, 1);
  const HIDE = ramp('#120c10', '#2a2028', '#46364a', '#665270', '#8c789a');
  const BELLY = ramp('#1c120c', '#4a3426', '#6e5038', '#96724e', '#bc9a6c');
  const AMETHYST = ramp('#1a0838', '#4a1c90', '#7c3cd0', '#b474fc', '#ecd4ff');
  shadow(c, CX, GROUND, 96);
  c.glow(CX, 92, 104, '#a860ff', 0.14);
  for (const [x, y, a, len, w] of [[-62, 100, 228, 46, 11], [-38, 76, 250, 56, 12], [-8, 64, 266, 66, 14], [26, 70, 286, 52, 12], [56, 90, 308, 48, 11], [-78, 128, 205, 30, 8], [76, 122, 335, 32, 8]]) {
    crystal(c, CX + x, y + b, a, len + s * 2, w, AMETHYST);
  }
  c.ellipse(CX, 130 + b, 82, 60, HIDE, { tex: 0.9, grain: 6, seed: 3 });
  for (let i = 0; i < 16; i++) c.ellipse(CX - 66 + ((i * 53) % 132), 82 + ((i * 29) % 40) + b, 6 + (i % 3) * 2, 4, HIDE, { tex: 0.8, grain: 3, seed: i, bias: 0.1 });
  // The great maw.
  c.ellipse(CX, 148 + b, 52, 32, DARK);
  c.ellipse(CX, 150 + b, 44, 24, ramp('#1a0408', '#3c0a12', '#64121c', '#90202a'), { flat: 0.3 });
  c.glow(CX, 156 + b, 30, '#ff5a3c', 0.35);
  for (let i = 0; i < 9; i++) {
    const x = CX - 40 + i * 10;
    spike(c, x, 130 + b + Math.abs(i - 4) * 2.4, 90, i % 2 ? 11 : 16, 4.4, IVORY);
  }
  // The jaw opens and closes.
  const jaw = pose([0, 3, 6, 3], f);
  c.poly([[CX - 52, 156 + b], [CX - 34, 176 + b + jaw], [CX, 184 + jaw], [CX + 34, 176 + b + jaw], [CX + 52, 156 + b], [CX + 36, 166 + b + jaw], [CX, 172 + jaw], [CX - 36, 166 + b + jaw]], BELLY, { round: 9, tex: 0.7, grain: 4 });
  for (let i = 0; i < 7; i++) spike(c, CX - 30 + i * 10, 170 + jaw + (i === 0 || i === 6 ? -3 : 1), 270, i % 2 ? 10 : 14, 4, IVORY);
  sides((d) => {
    // Tusks curling up from the corners.
    limb(c, d, [[46, 160 + b], [68, 168 + b], [78, 146 + b], [68, 122 + b]], 8, 1, IVORY);
    // Digging arms with three claws.
    limb(c, d, [[66, 114 + b], [96, 120 + b], [100, 148], [88, 170]], 17, 13, HIDE, { tex: 0.9, grain: 4, seed: 8 });
    c.ellipse(CX + d * 88, 174, 19, 14, HIDE, { tex: 0.8, seed: 12, bias: 0.08 });
    for (const [x, tip] of [[72, -8], [89, 1], [104, 10]]) limb(c, d, [[x, 180], [x + tip / 2, 188], [x + tip, 192], [x + tip - 4, 199]], 5.5, 0.6, IVORY);
    crystal(c, CX + d * 96, 126 + b, d > 0 ? 320 : 220, 22, 5, AMETHYST);
  });
  // Eyes in a row under a heavy brow.
  for (const [x, y, r] of [[-22, 108, 7], [22, 108, 7], [-44, 116, 4.5], [44, 116, 4.5], [-8, 94, 4], [8, 94, 4]]) c.eye(CX + x, y + b, r, '#ffb020');
  sides((d) => limb(c, d, [[6, 104 + b], [18, 94 + b], [34, 96 + b], [50, 106 + b]], 6, 2.4, HIDE, { tex: 0.6 }));
  motes(c, [[CX - 96, 92], [CX + 96, 84], [CX - 52, 40], [CX + 60, 44], [CX - 100, 156], [CX + 102, 150]], f, '#c890ff');
}

// Frostveil: Isvara, the Winter Empress, a dragon of ice with her wings spread.
function isvara(c, f) {
  const b = Math.round(wave(f) * 2), s = wave(f, 1), flap = wave(f) * 8;
  const SCALE = ramp('#0a1838', '#1c3c74', '#3468ac', '#60a0d8', '#b4e4fc');
  const SKIN = ramp('#142858', '#2c60a0', '#54a0d4', '#90d0f0', '#dcf8ff');
  const ICE = ramp('#10305c', '#3c80b4', '#70bce4', '#b4ecff', '#ffffff');
  shadow(c, CX, GROUND, 74);
  c.glow(CX, 84, 104, '#7cd4ff', 0.18);
  sides((d) => wing(c, CX + d * 20, 96 + b, d, 90, flap, SKIN, SCALE));
  // The tail curls around the front.
  c.tube([[CX + 24, 162], [CX + 96, 168], [CX + 96, 196], [CX + 20, 190]], 17, 8, SCALE, { tex: 0.5 });
  c.tube([[CX + 24, 190], [CX - 40, 184], [CX - 82, 196], [CX - 94, 168 + s * 3]], 8, 2.5, SCALE, { tex: 0.5 });
  crystal(c, CX - 94, 168 + s * 3, 260, 24, 7, ICE);
  c.ellipse(CX, 146 + b, 36, 36, SCALE, { tex: 0.5, grain: 4 });
  sides((d) => {
    c.ellipse(CX + d * 32, 164, 19, 22, SCALE, { tex: 0.5, seed: 5 });
    c.ellipse(CX + d * 38, 186, 17, 9, SCALE, { tex: 0.4 });
    for (const x of [28, 39, 50]) spike(c, CX + d * x, 188, 90, 9, 3, ICE);
    limb(c, d, [[22, 128 + b], [44, 138 + b], [40, 156 + b], [24, 158 + b]], 9, 6, SCALE);
    for (const a of [70, 100, 130]) spike(c, CX + d * 24, 158 + b, d > 0 ? a + 40 : 140 - a, 9, 2.4, IVORY);
  });
  // Belly plates.
  for (let i = 0; i < 6; i++) c.poly([[CX - 20 + i, 122 + i * 9 + b], [CX + 20 - i, 122 + i * 9 + b], [CX + 16 - i, 130 + i * 9 + b], [CX - 16 + i, 130 + i * 9 + b]], ICE, { round: 4, bias: -0.14 });
  // The long neck and the head.
  c.tube([[CX, 132 + b], [CX - 26, 112 + b], [CX + 20, 94 + b], [CX, 66 + b]], 21, 13, SCALE, { tex: 0.5 });
  c.tube([[CX, 130 + b], [CX - 20, 112 + b], [CX + 14, 94 + b], [CX, 72 + b]], 9, 6, ICE, { bias: -0.1 });
  sides((d) => {
    // A crown of horns made of ice.
    crystal(c, CX + d * 14, 48 + b, d > 0 ? 318 : 222, 42, 7, ICE);
    crystal(c, CX + d * 20, 60 + b, d > 0 ? 345 : 195, 34, 6, ICE);
    crystal(c, CX + d * 7, 44 + b, d > 0 ? 285 : 255, 30, 5, ICE);
  });
  crystal(c, CX, 44 + b, 270, 40, 7, ICE);
  c.poly([[CX - 22, 48 + b], [CX - 10, 38 + b], [CX + 10, 38 + b], [CX + 22, 48 + b], [CX + 18, 68 + b], [CX + 9, 90 + b], [CX - 9, 90 + b], [CX - 18, 68 + b]], SCALE, { round: 12, tex: 0.4 });
  sides((d) => {
    c.eye(CX + d * 11, 58 + b, 5, '#e8ffff');
    limb(c, d, [[2, 56 + b], [8, 50 + b], [16, 48 + b], [26, 44 + b]], 3.4, 1.2, ICE);
    c.ellipse(CX + d * 5, 82 + b, 2.2, 2.8, DARK);
    spike(c, CX + d * 7, 88 + b, 90, 10, 2.6, IVORY);
  });
  c.glow(CX, 46 + b, 10, '#c060ff', 0.8);
  c.ellipse(CX, 46 + b, 4.5, 5.5, ramp('#2a0a4a', '#6a2cb0', '#b070f8', '#f0d8ff'));
  // Her breath.
  c.glow(CX, 98 + b, 12 + s * 4, '#c8f4ff', 0.6);
  for (const [x, y] of [[-96, 50], [94, 40], [-70, 140], [86, 132], [-40, 20], [44, 14], [-104, 108], [104, 104]]) {
    const yy = y + ((f * 6 + x) % 12 + 12) % 12;
    c.dot(CX + x, yy, '#ffffff'); c.dot(CX + x + 1, yy, '#b4ecff'); c.dot(CX + x - 1, yy, '#b4ecff'); c.dot(CX + x, yy + 1, '#b4ecff'); c.dot(CX + x, yy - 1, '#b4ecff');
  }
}

// Ember Wastes: Ignarok, the First Flame, a bird of fire with a molten heart.
function ignarok(c, f) {
  const b = Math.round(wave(f) * 3), s = wave(f, 1), flap = wave(f) * 10;
  const FIRE = ramp('#3a0802', '#8c1c04', '#d8440a', '#ff8c1a', '#ffd04a');
  const HOT = ramp('#8c2004', '#e86010', '#ffaa24', '#ffe060', '#fffbe0');
  const CHAR = ramp('#0c0406', '#24100e', '#421c14', '#642c1c', '#8c4428');
  shadow(c, CX, GROUND, 58);
  c.glow(CX, 92, 108, '#ff6a1a', 0.22);
  sides((d) => {
    plume(c, CX + d * 12, 100 + b, d, 80, flap, FIRE, HOT);
    plume(c, CX + d * 12, 118 + b, d, 60, flap * 0.5, CHAR, FIRE);
  });
  // Tail of long flames down to the ground.
  for (const [dx, len, at] of [[-30, 56, 0], [-14, 68, 2], [0, 74, 4], [14, 66, 1], [30, 54, 3]]) {
    c.tube([[CX + dx * 0.3, 134 + b], [CX + dx * 0.7, 152 + b], [CX + dx + wave(f, at) * 6, 166], [CX + dx * 1.3 + wave(f, at + 1) * 9, 134 + len]], 9, 1, Math.abs(dx) < 10 ? HOT : FIRE, { tex: 0.4, grain: 4 });
  }
  sides((d) => {
    limb(c, d, [[12, 144 + b], [22, 160 + b], [18, 170], [22, 182]], 7, 4, CHAR, { tex: 0.6 });
    for (const x of [-9, 1, 11]) limb(c, d, [[22, 182], [22 + x, 184], [22 + x * 1.4, 188], [22 + x * 1.3, 195]], 3.4, 0.8, GOLD);
  });
  c.ellipse(CX, 118 + b, 30, 40, CHAR, { tex: 1, grain: 4, seed: 6 });
  for (let i = 0; i < 14; i++) spike(c, CX - 24 + ((i * 17) % 48), 100 + ((i * 13) % 46) + b, 90 + ((i % 5) - 2) * 14, 14, 4, i % 3 ? FIRE : HOT);
  // The molten heart.
  c.glow(CX, 114 + b, 30 + s * 4, '#ffd04a', 0.75);
  c.ellipse(CX, 114 + b, 13, 16, HOT, { flat: 0.7 });
  for (const [x0, y0, x1, y1] of [[0, 98, -8, 84], [12, 110, 24, 104], [-12, 112, -26, 118], [6, 128, 14, 144], [-6, 128, -10, 142]]) {
    c.line(CX + x0, y0 + b, CX + x1, y1 + b, '#ffe060'); c.line(CX + x0 + 1, y0 + b, CX + x1 + 1, y1 + b, '#ff8c1a');
  }
  // Head with a crown of flames and two dark horns.
  for (const [dx, h, at] of [[-18, 34, 0], [-9, 46, 2], [0, 56, 4], [9, 46, 1], [18, 34, 3]]) flame(c, CX + dx, 62 + b, 6, h, f, at, Math.abs(dx) > 10 ? FIRE : HOT);
  sides((d) => limb(c, d, [[14, 58 + b], [34, 54 + b], [44, 36 + b], [36, 20 + b]], 7, 1, IVORY));
  c.ellipse(CX, 66 + b, 22, 21, CHAR, { tex: 0.6, seed: 2 });
  sides((d) => {
    poly(c, d, [[2, 60 + b], [24, 48 + b], [20, 62 + b]], FIRE, { round: 4 });
    c.eye(CX + d * 10, 64 + b, 5, '#fff06a', { pupil: false });
  });
  c.poly([[CX - 11, 70 + b], [CX + 11, 70 + b], [CX + 5, 86 + b], [CX, 96 + b], [CX - 5, 86 + b]], GOLD, { round: 6 });
  c.line(CX, 72 + b, CX, 92 + b, '#7a4e06');
  motes(c, [[CX - 92, 150], [CX + 96, 140], [CX - 60, 176], [CX + 66, 172], [CX - 44, 26], [CX + 48, 22], [CX - 104, 60], [CX + 104, 66]], f, '#ff8c1a', '#ffe060');
}

// Sunken Ruins: the Drowned Emperor, long dead, still enthroned on the shell of a giant crab.
function emperor(c, f) {
  const b = Math.round(wave(f) * 2), s = wave(f, 1);
  const SHELL = ramp('#061418', '#0c343c', '#14585c', '#24847c', '#54b8a4');
  const CLAW = ramp('#240808', '#5c1c18', '#8c3428', '#bc583c', '#e89064');
  const BONE = ramp('#1c2418', '#647458', '#98a884', '#c8d4ac', '#f0f8dc');
  const CLOTH = ramp('#0c0828', '#201854', '#382c84', '#5a48b0', '#8c7cd8');
  shadow(c, CX, GROUND, 100);
  c.glow(CX, 80, 96, '#40e0c8', 0.14);
  // Legs of the crab.
  sides((d) => {
    for (const [x, y, out, at] of [[50, 152, 88, 0], [42, 162, 70, 2], [30, 168, 50, 4]]) {
      const lift = Math.max(0, wave(f, at + d)) * 3;
      limb(c, d, [[x, y], [out, y - 18], [out + 14, y + 4], [out + 12, GROUND + 3 - lift]], 9, 2.4, CLAW, { tex: 0.4 });
    }
  });
  c.poly([[CX - 72, 152], [CX - 56, 120], [CX - 22, 106], [CX + 22, 106], [CX + 56, 120], [CX + 72, 152], [CX + 46, 176], [CX, 184], [CX - 46, 176]], SHELL, { round: 24, tex: 0.9, grain: 5, seed: 4 });
  for (const [x, y, r] of [[-52, 140, 6], [-40, 128, 4], [46, 134, 7], [58, 150, 4], [-58, 156, 4], [30, 170, 4]]) {
    c.ellipse(CX + x, y, r, r * 0.8, IVORY, { tex: 0.6, grain: 2 });
    c.ellipse(CX + x, y - 1, r * 0.4, r * 0.3, DARK, { edge: false });
  }
  // Its eyes and mouth below.
  sides((d) => {
    limb(c, d, [[14, 160], [16, 152], [18, 148], [20, 142 + b]], 4, 3, CLAW);
    c.eye(CX + d * 20, 140 + b, 5, '#ffd040');
    c.tube([[CX + d * 4, 170], [CX + d * 12, 178], [CX + d * 8, 184], [CX + d * 2, 186]], 3.6, 1.4, CLAW);
  });
  // The claws, the right one far larger.
  for (const [d, k] of [[-1, 0.8], [1, 1.15]]) {
    const x = CX + d * (74 + k * 8), y = 108 + b * d;
    limb(c, d, [[58, 140], [88, 150], [96, 124], [80, y - CX * 0 + 8]], 12 * k, 10 * k, CLAW, { tex: 0.4 });
    c.ellipse(x, y, 19 * k, 22 * k, CLAW, { angle: d * 22, tex: 0.6, seed: 7 });
    const gape = pose([2, 6, 9, 5], f);
    c.tube([[x - d * 6 * k, y - 14 * k], [x - d * 16 * k - d * gape, y - 34 * k], [x - d * 6 * k - d * gape, y - 44 * k], [x + d * 2 - d * gape, y - 50 * k]], 9 * k, 1, CLAW);
    c.tube([[x + d * 8 * k, y - 12 * k], [x + d * 22 * k + d * gape, y - 28 * k], [x + d * 18 * k + d * gape, y - 42 * k], [x + d * 8 + d * gape, y - 50 * k]], 8 * k, 1, CLAW);
  }
  // The throne of the emperor: a fan of coral.
  sides((d) => {
    limb(c, d, [[10, 104], [32, 86 + b], [28, 62 + b], [44, 42 + b]], 6, 1.4, CLAW, { tex: 0.5 });
    limb(c, d, [[24, 82 + b], [40, 80 + b], [44, 70 + b], [56, 68 + b]], 3.6, 1, CLAW);
  });
  // The robe, the ribs and the skull.
  c.poly([[CX - 24, 72 + b], [CX + 24, 72 + b], [CX + 34, 122], [CX + 20, 116], [CX + 8, 126], [CX - 6, 116], [CX - 20, 126], [CX - 34, 118]], CLOTH, { round: 10, tex: 0.6, grain: 4 });
  c.poly([[CX - 11, 74 + b], [CX + 11, 74 + b], [CX + 7, 104 + b], [CX - 7, 104 + b]], DARK, { round: 3 });
  for (let y = 80; y < 104; y += 7) sides((d) => limb(c, d, [[1, y + b], [6, y - 2 + b], [10, y + b], [10, y + 4 + b]], 2, 1.2, BONE));
  c.line(CX, 76 + b, CX, 106 + b, '#c8d4ac');
  sides((d) => c.ellipse(CX + d * 24, 75 + b, 11, 9, GOLD, { angle: d * 20 }));
  c.ellipse(CX, 56 + b, 17, 17, BONE, { tex: 0.4 });
  c.poly([[CX - 10, 66 + b], [CX + 10, 66 + b], [CX + 7, 78 + b], [CX - 7, 78 + b]], BONE, { round: 4 });
  for (let x = -5; x <= 5; x += 3) c.line(CX + x, 71 + b, CX + x, 77 + b, '#1c2418');
  sides((d) => { c.ellipse(CX + d * 7, 56 + b, 5, 5.5, DARK); c.glow(CX + d * 7, 57 + b, 8, '#40ffd8', 0.8); c.dot(CX + d * 7, 57 + b, '#ffffff'); c.dot(CX + d * 7 + 1, 57 + b, '#40ffd8'); });
  // Crown.
  c.poly([[CX - 19, 44 + b], [CX - 22, 20 + b], [CX - 11, 32 + b], [CX - 6, 14 + b], [CX, 30 + b], [CX + 6, 14 + b], [CX + 11, 32 + b], [CX + 22, 20 + b], [CX + 19, 44 + b]], GOLD, { round: 5 });
  for (const [x, color] of [[-10, '#ff4060'], [0, '#40ffd8'], [10, '#ff4060']]) c.ellipse(CX + x, 39 + b, 3, 3, ramp(color, color, '#ffffff'));
  // A trident in the emperor's hand.
  c.tube([[CX - 46, 122], [CX - 44, 90], [CX - 42, 60], [CX - 40, 20 + b]], 3, 3, GOLD);
  for (const d of [-1, 0, 1]) c.tube([[CX - 40, 30 + b], [CX - 40 + d * 14, 26 + b], [CX - 40 + d * 13, 16 + b], [CX - 40 + d * 11, 4 + b + Math.abs(d) * 4]], 2.8, 0.8, GOLD);
  c.tube([[CX - 24, 80 + b], [CX - 44, 86 + b], [CX - 48, 94 + b], [CX - 43, 96 + b]], 5, 3.5, BONE);
  c.tube([[CX + 24, 80 + b], [CX + 40, 92 + b], [CX + 34, 104 + b], [CX + 20, 104 + b]], 5, 3.5, BONE);
  weed(c, CX - 56, 68 + b, 34, f, 1); weed(c, CX + 56, 68 + b, 28, f, 3); weed(c, CX - 64, 128, 30, f, 5);
  for (const [x, y] of [[-100, 50], [100, 30], [-70, 26], [78, 66], [-20, 8], [30, 4]]) {
    const yy = y - ((f * 5 + x) % 14 + 14) % 14;
    for (let a = 0; a < 10; a++) c.dot(CX + x + Math.cos(a) * 3 + s, yy + Math.sin(a) * 3, '#9fe4dc');
  }
}

// Storm Heights: Vaelstrom, Tyrant of Thunder, an armoured giant with a ring of drums and a blade of lightning.
function vaelstrom(c, f) {
  const b = Math.round(wave(f) * 3), s = wave(f, 1);
  const PLATE = ramp('#0c0a24', '#1e1a4c', '#342c78', '#5448a4', '#8478d0');
  const SKIN = ramp('#0c1c38', '#24486c', '#3c74a0', '#64a8cc', '#a8dcec');
  const CLOUD = ramp('#141028', '#2c2648', '#48406c', '#6c6294', '#9c94c0');
  shadow(c, CX, GROUND, 62);
  c.glow(CX, 82, 108, '#9c7cff', 0.18);
  // The ring of drums behind.
  const ring = 82;
  for (let a = 150; a <= 390; a += 3) c.ellipse(CX + Math.cos(a / 57.3) * ring, 90 + b + Math.sin(a / 57.3) * ring, 2.6, 2.6, GOLD, { edge: false });
  [165, 201, 237, 303, 339, 375].forEach((a, i) => {
    const x = CX + Math.cos(a / 57.3) * ring, y = 90 + b + Math.sin(a / 57.3) * ring;
    c.ellipse(x, y, 15, 15, GOLD);
    c.ellipse(x, y, 10.5, 10.5, ramp('#3c2c18', '#a08860', '#d0bc90', '#f4e8c8'));
    for (let k = 0; k < 3; k++) { const t = (k * 120 + f * 90) / 57.3; c.tube([[x, y], [x + Math.cos(t) * 4, y + Math.sin(t) * 4], [x + Math.cos(t + 1) * 7, y + Math.sin(t + 1) * 7], [x + Math.cos(t + 1.8) * 8, y + Math.sin(t + 1.8) * 8]], 2, 0.6, PLATE, { edge: false }); }
    if (Math.floor(f + i) % 3 === 0) bolt(c, x, y - 14, x + (x < CX ? -12 : 12), y - 28, f);
  });
  // He rides a knot of storm cloud.
  for (const [x, y, r] of [[-54, 180, 20], [-26, 186, 26], [10, 188, 28], [44, 184, 22], [66, 176, 14], [-72, 174, 12], [0, 172, 26]]) {
    c.ellipse(CX + x + s * (x < 0 ? -1 : 1), y, r, r * 0.66, CLOUD, { tex: 0.7, grain: 6, seed: x + 80 });
  }
  bolt(c, CX - 40, 192, CX - 58, 207, f); bolt(c, CX + 30, 194, CX + 46, 207, f + 2);
  // Skirt of plates.
  c.poly([[CX - 28, 128 + b], [CX + 28, 128 + b], [CX + 42, 168], [CX + 14, 162], [CX, 176], [CX - 14, 162], [CX - 42, 168]], PLATE, { round: 10, tex: 0.4 });
  sides((d) => poly(c, d, [[10, 132 + b], [26, 132 + b], [34, 162], [20, 158]], GOLD, { round: 4, bias: -0.1 }));
  c.poly([[CX - 36, 80 + b], [CX + 36, 80 + b], [CX + 24, 132 + b], [CX - 24, 132 + b]], PLATE, { round: 16, tex: 0.4 });
  c.poly([[CX - 24, 128 + b], [CX + 24, 128 + b], [CX + 22, 138 + b], [CX - 22, 138 + b]], GOLD, { round: 4 });
  c.ellipse(CX, 104 + b, 12, 12, GOLD);
  c.glow(CX, 104 + b, 20 + s * 3, '#c9b4ff', 0.7);
  c.poly([[CX + 3, 94 + b], [CX - 6, 106 + b], [CX, 106 + b], [CX - 3, 115 + b], [CX + 7, 102 + b], [CX + 1, 102 + b]], ramp('#8a6000', '#ffd830', '#fff6a0', '#ffffff'), { round: 2 });
  // Pauldrons and arms; both hands on the blade planted before him.
  sides((d) => {
    limb(c, d, [[36, 88 + b], [62, 100 + b], [50, 126 + b], [14, 124 + b]], 12, 8, SKIN, { tex: 0.4 });
    c.ellipse(CX + d * 40, 84 + b, 20, 16, PLATE, { angle: d * 24 });
    for (const a of [-110, -70, -30]) spike(c, CX + d * (40 + (a + 70) * 0.18), 76 + b, d > 0 ? a : -180 - a, 18, 5, GOLD);
  });
  // Head: a horned helmet, a storm of a beard.
  c.ellipse(CX, 62 + b, 20, 21, SKIN, { tex: 0.3 });
  for (const [x, y, r] of [[-14, 76, 9], [14, 76, 9], [-7, 84, 10], [7, 84, 10], [0, 92, 9]]) c.ellipse(CX + x, y + b, r, r * 0.9, ramp('#4c4870', '#9c98c0', '#c8c4e4', '#ecebfa', '#ffffff'), { tex: 0.5, grain: 3, seed: x });
  c.poly([[CX - 23, 60 + b], [CX - 18, 40 + b], [CX, 34 + b], [CX + 18, 40 + b], [CX + 23, 60 + b], [CX + 12, 52 + b], [CX, 62 + b], [CX - 12, 52 + b]], PLATE, { round: 8 });
  sides((d) => {
    limb(c, d, [[18, 46 + b], [42, 42 + b], [50, 24 + b], [40, 6 + b]], 7, 1, GOLD);
    c.eye(CX + d * 9, 61 + b, 4.4, '#fff06a', { pupil: false });
  });
  crystal(c, CX, 40 + b, 270, 26, 5, ramp('#2a1a6a', '#6a50d0', '#a890ff', '#e0d4ff', '#ffffff'));
  // The blade of lightning.
  const BLADE = ramp('#3a2a90', '#7c68e8', '#b4a4ff', '#e8e0ff', '#ffffff');
  c.glow(CX, 162, 24, '#c9b4ff', 0.5);
  c.poly([[CX - 8, 128 + b], [CX + 8, 128 + b], [CX + 3, 154], [CX + 11, 156], [CX + 2, 178], [CX + 7, 180], [CX - 2, GROUND + 8], [CX - 1, 184], [CX - 9, 183], [CX - 2, 162], [CX - 11, 160]], BLADE, { round: 4, bias: 0.15 });
  c.poly([[CX - 18, 122 + b], [CX + 18, 122 + b], [CX + 12, 130 + b], [CX - 12, 130 + b]], GOLD, { round: 4 });
  c.tube([[CX, 122 + b], [CX, 116 + b], [CX, 112 + b], [CX, 110 + b]], 3.4, 3.4, PLATE);
  sides((d) => c.ellipse(CX + d * 9, 120 + b, 8, 7, SKIN));
  bolt(c, CX - 10, 150, CX - 30, 164 + s * 4, f + 1); bolt(c, CX + 10, 164, CX + 32, 174 - s * 4, f + 3);
}

// Sunscorch Dunes: the Undying Sun-King, a sphinx with falcon wings before the sun.
function sunking(c, f) {
  const b = Math.round(wave(f) * 2), s = wave(f, 1), flap = wave(f) * 5;
  const SAND = ramp('#2a1804', '#6e4a18', '#a47830', '#d0a850', '#f4dc94');
  const BLUE = ramp('#060c30', '#10206c', '#1c3cb0', '#3c6ce0', '#90b4ff');
  const TEAL = ramp('#04202a', '#0c5460', '#18909c', '#44ccc8', '#b0fcf0');
  shadow(c, CX, GROUND, 94);
  c.glow(CX, 70, 100, '#ffc040', 0.2);
  // The sun behind the head, its rays turning.
  for (let i = 0; i < 16; i++) spike(c, CX + Math.cos((i / 16) * 6.283 + f * 0.098) * 38, 58 + b + Math.sin((i / 16) * 6.283 + f * 0.098) * 38, (i / 16) * 360 + f * 5.6, i % 2 ? 14 : 24, 5, GOLD);
  c.ellipse(CX, 58 + b, 42, 42, ramp('#5a1c00', '#b84a04', '#ee8410', '#ffc030', '#ffec80'), { flat: 0.6, tex: 0.4, grain: 6 });
  sides((d) => {
    plume(c, CX + d * 24, 118 + b, d, 68, flap, BLUE, TEAL);
    plume(c, CX + d * 26, 128 + b, d, 54, flap * 0.6, GOLD, SAND);
  });
  // The lion's body and haunches.
  c.ellipse(CX, 144 + b, 44, 38, SAND, { tex: 0.6, grain: 4 });
  sides((d) => c.ellipse(CX + d * 50, 162, 24, 26, SAND, { tex: 0.6, seed: 8, bias: -0.14 }));
  c.tube([[CX + 62, 176], [CX + 100, 182], [CX + 104, 148], [CX + 88, 140 + s * 4]], 6, 4, SAND);
  c.ellipse(CX + 88, 138 + s * 4, 8, 10, ramp('#2a1000', '#6a3008', '#a85410', '#e08820'), { tex: 0.8, grain: 2 });
  // Paws stretched out before it.
  sides((d) => {
    c.poly([[CX + d * 16, 142 + b], [CX + d * 40, 142 + b], [CX + d * 44, GROUND - 6], [CX + d * 14, GROUND - 6]], SAND, { round: 12, tex: 0.5 });
    c.ellipse(CX + d * 30, GROUND - 8, 20, 11, SAND, { tex: 0.5, seed: 3 });
    for (const x of [-10, 0, 10]) { c.line(CX + d * 30 + x, GROUND - 6, CX + d * 30 + x, GROUND, '#2a1804'); spike(c, CX + d * 30 + x + 4, GROUND - 1, 100, 7, 2, IVORY); }
    c.poly([[CX + d * 17, 172], [CX + d * 42, 172], [CX + d * 43, 180], [CX + d * 16, 180]], GOLD, { round: 3 });
  });
  // Collar.
  for (const [r, colors] of [[40, GOLD], [33, BLUE], [26, TEAL], [19, GOLD]]) c.poly(dome(CX, 100 + b, r, -r * 0.82), colors, { round: 4 });
  // The striped headcloth.
  c.poly([[CX - 30, 46 + b], [CX - 16, 26 + b], [CX + 16, 26 + b], [CX + 30, 46 + b], [CX + 44, 112 + b], [CX + 22, 108 + b], [CX + 18, 74 + b], [CX - 18, 74 + b], [CX - 22, 108 + b], [CX - 44, 112 + b]], GOLD, { round: 9 });
  sides((d) => { for (let k = 0; k < 6; k++) limb(c, d, [[18 + k, 50 + k * 11 + b], [24 + k, 49 + k * 11 + b], [29 + k * 1.6, 50 + k * 11 + b], [31 + k * 2, 53 + k * 11 + b]], 2.4, 2.4, BLUE); });
  // A golden mask that does not move its face.
  c.poly([[CX - 19, 42 + b], [CX + 19, 42 + b], [CX + 18, 68 + b], [CX + 8, 84 + b], [CX - 8, 84 + b], [CX - 18, 68 + b]], GOLD, { round: 14, bias: 0.12 });
  sides((d) => {
    c.poly([[CX + d * 3, 58 + b], [CX + d * 16, 54 + b], [CX + d * 17, 62 + b], [CX + d * 5, 63 + b]], DARK, { round: 2 });
    c.glow(CX + d * 10, 59 + b, 9, '#60fff0', 0.8); c.line(CX + d * 6, 60 + b, CX + d * 13, 58 + b, '#ffffff');
    limb(c, d, [[3, 53 + b], [8, 49 + b], [15, 49 + b], [21, 50 + b]], 1.8, 1.2, BLUE);
  });
  c.line(CX, 60 + b, CX - 1, 69 + b, '#7a4e06'); c.line(CX - 6, 74 + b, CX + 6, 74 + b, '#7a4e06');
  c.tube([[CX, 84 + b], [CX, 90 + b], [CX, 96 + b], [CX + 2, 102 + b]], 5, 3, BLUE);
  for (const y of [88, 94, 100]) c.line(CX - 4, y + b, CX + 4, y + b, '#ffe884');
  // The serpent on his brow.
  c.tube([[CX, 40 + b], [CX - 10, 30 + b], [CX + 10, 22 + b], [CX, 10 + b]], 3.6, 3, GOLD);
  c.ellipse(CX, 11 + b, 7, 7, TEAL);
  sides((d) => c.dot(CX + d * 3, 10 + b, '#ff3040'));
  motes(c, [[CX - 98, 96], [CX + 100, 88], [CX - 76, 40], [CX + 78, 36], [CX - 90, 170], [CX + 96, 186]], f, '#ffd040', '#fff6c0');
}

// Crimson Court: the Crimson Queen, a queen down to the waist and a great spider below.
function crimsonqueen(c, f) {
  const b = Math.round(wave(f) * 2), s = wave(f, 1);
  const CHITIN = ramp('#0a0208', '#1e0814', '#381022', '#5c1a32', '#8c2c48');
  const RED = ramp('#2a0208', '#6c0818', '#b01428', '#e83448', '#ff8c94');
  const PALE = ramp('#2a1420', '#8c6474', '#c0a0ac', '#e4d0d4', '#fff4f4');
  const HAIR = ramp('#06020a', '#100818', '#1e102c', '#321c46');
  shadow(c, CX, GROUND, 102);
  c.glow(CX, 90, 104, '#ff2848', 0.16);
  // Her web.
  for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI; c.line(CX, 92, CX + Math.cos(a) * 108, 92 + Math.sin(a) * 90, '#d8c8d8', 70); }
  for (const r of [42, 68, 92]) for (let i = 0; i < 8; i++) {
    const at = (k) => { const a = Math.PI + (k / 8) * Math.PI; return [CX + Math.cos(a) * r, 92 + Math.sin(a) * r * 0.84]; };
    c.line(...at(i), ...at(i + 1), '#d8c8d8', 70);
  }
  // Eight legs.
  sides((d) => {
    for (const [x, y, kx, ky, fx, at] of [[26, 140, 66, 70, 104, 0], [30, 148, 92, 102, 108, 2], [30, 156, 84, 134, 92, 4], [24, 164, 56, 154, 58, 1]]) {
      const lift = Math.max(0, wave(f, at + d * 1.5)) * 4;
      limb(c, d, [[x, y + b], [kx - 14, ky + 4], [kx - 6, ky - 6], [kx, ky - lift]], 7, 5.5, CHITIN, { tex: 0.5 });
      limb(c, d, [[kx, ky - lift], [kx + 12, ky + 12 - lift], [fx - 2, (ky + GROUND) / 2], [fx, GROUND + 2 - lift]], 5.5, 1, CHITIN, { tex: 0.5 });
      c.ellipse(CX + d * kx, ky - lift, 6, 6, RED);
    }
  });
  // The abdomen and its mark.
  c.ellipse(CX, 154 + b, 48, 34, CHITIN, { tex: 0.7, grain: 4, seed: 2 });
  c.glow(CX, 162 + b, 18 + s * 2, '#ff2848', 0.5);
  c.poly([[CX - 14, 148 + b], [CX + 14, 148 + b], [CX + 3, 162 + b], [CX + 14, 178 + b], [CX - 14, 178 + b], [CX - 3, 162 + b]], RED, { round: 5 });
  sides((d) => limb(c, d, [[10, 178 + b], [16, 190], [10, 196], [4, 194]], 5, 1, IVORY));
  // Gown down over the spider's head.
  c.poly([[CX - 16, 102 + b], [CX + 16, 102 + b], [CX + 34, 146 + b], [CX + 18, 140 + b], [CX + 8, 150 + b], [CX, 138 + b], [CX - 8, 150 + b], [CX - 18, 140 + b], [CX - 34, 146 + b]], RED, { round: 10, tex: 0.5 });
  // A high collar.
  sides((d) => poly(c, d, [[6, 84 + b], [46, 46 + b], [40, 70 + b], [46, 78 + b], [16, 100 + b]], RED, { round: 7, bias: -0.16 }));
  c.poly([[CX - 17, 78 + b], [CX + 17, 78 + b], [CX + 9, 108 + b], [CX - 9, 108 + b]], CHITIN, { round: 9 });
  for (let k = 0; k < 4; k++) { c.line(CX - 5, 86 + k * 5 + b, CX + 5, 91 + k * 5 + b, '#e8b428'); c.line(CX + 5, 86 + k * 5 + b, CX - 5, 91 + k * 5 + b, '#e8b428'); }
  c.ellipse(CX, 80 + b, 6, 6, RED);
  // Arms: a sceptre in one hand, a heart of blood above the other.
  c.tube([[CX - 16, 82 + b], [CX - 34, 92 + b], [CX - 38, 100 + b], [CX - 50, 98 + b]], 5.5, 3.4, PALE);
  c.tube([[CX + 16, 82 + b], [CX + 34, 92 + b], [CX + 40, 92 + b], [CX + 52, 80 + b]], 5.5, 3.4, PALE);
  c.tube([[CX - 52, 126], [CX - 52, 96], [CX - 52, 70], [CX - 52, 46 + b]], 2.6, 2.6, GOLD);
  crystal(c, CX - 52, 48 + b, 270, 28, 7, RED);
  sides((d) => spike(c, CX - 52 + d * 3, 48 + b, d > 0 ? 320 : 220, 16, 3.4, GOLD));
  c.glow(CX + 56, 62 + b + s * 3, 18, '#ff2848', 0.7);
  c.ellipse(CX + 52, 58 + b + s * 3, 7, 7, RED); c.ellipse(CX + 61, 58 + b + s * 3, 7, 7, RED);
  c.poly([[CX + 45, 60 + b + s * 3], [CX + 68, 60 + b + s * 3], [CX + 56.5, 74 + b + s * 3]], RED, { round: 4 });
  // Hair, face and crown.
  sides((d) => limb(c, d, [[8, 46 + b], [26, 56 + b], [18, 80 + b], [28 + s, 104 + b]], 9, 3, HAIR, { tex: 0.4 }));
  c.ellipse(CX, 54 + b, 20, 20, HAIR, { tex: 0.4 });
  c.ellipse(CX, 61 + b, 13, 15, PALE);
  poly(c, 1, [[-15, 44 + b], [15, 44 + b], [12, 56 + b], [4, 50 + b], [-2, 58 + b], [-10, 52 + b], [-14, 58 + b]], HAIR, { round: 4 });
  sides((d) => { c.eye(CX + d * 6, 61 + b, 3.2, '#ff3048', { pupil: false }); c.dot(CX + d * 5, 53 + b, '#ff3048'); c.dot(CX + d * 9, 54 + b, '#ff3048'); });
  c.line(CX - 4, 70 + b, CX + 4, 70 + b, '#6c0818'); c.dot(CX - 2, 71 + b, '#ffffff'); c.dot(CX + 2, 71 + b, '#ffffff');
  c.poly([[CX - 16, 40 + b], [CX - 24, 14 + b], [CX - 12, 28 + b], [CX - 8, 6 + b], [CX, 26 + b], [CX + 8, 6 + b], [CX + 12, 28 + b], [CX + 24, 14 + b], [CX + 16, 40 + b]], GOLD, { round: 4 });
  for (const x of [-9, 0, 9]) c.ellipse(CX + x, 36 + b, 3, 3.4, RED);
  motes(c, [[CX - 96, 60], [CX + 98, 52], [CX - 74, 30], [CX + 80, 24], [CX - 30, 12], [CX + 34, 16]], f, '#ff4060', '#ffb0b8');
}

// Gearwork Foundry: the Prime Architect, one eye inside turning rings, floating over its plans.
function architect(c, f) {
  const b = Math.round(wave(f) * 4), s = wave(f, 1), turn = f * 90;
  const BRASS = ramp('#1c1004', '#62420a', '#946812', '#c89c28', '#f4d464');
  const IRON = ramp('#0c0e14', '#242a38', '#3c4658', '#5c6a80', '#94a4bc');
  const WHITE = ramp('#2c3038', '#8c909c', '#c4c8d0', '#eceef2', '#ffffff');
  const COPPER = ramp('#200a04', '#6a2810', '#a44a20', '#d8743c', '#ffac74');
  const CY = 84;
  shadow(c, CX, GROUND, 52);
  c.glow(CX, CY, 104, '#40d8ff', 0.16);
  // The great toothed halo.
  gear(c, CX, CY + b, 74, 20, turn * 0.05, IRON);
  c.ellipse(CX, CY + b, 58, 58, DARK, { bias: -0.05 });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 6.283 - turn / 900;
    c.line(CX + Math.cos(a) * 50, CY + b + Math.sin(a) * 50, CX + Math.cos(a) * 56, CY + b + Math.sin(a) * 56, '#f4d464');
  }
  // Two rings that turn around it, seen at a slant.
  const ring = (rx, ry, angle, colors, front) => {
    const a = angle / 57.3;
    for (let t = front ? 0 : 180; t <= (front ? 180 : 360); t += 2) {
      const x = Math.cos(t / 57.3) * rx, y = Math.sin(t / 57.3) * ry;
      c.ellipse(CX + x * Math.cos(a) - y * Math.sin(a), CY + b + x * Math.sin(a) + y * Math.cos(a), 3.4, 3.4, colors, { edge: false });
    }
  };
  const tilt = 18 + s * 6;
  ring(84, 26, tilt, BRASS, false); ring(72, 22, -tilt - 12, COPPER, false);
  // Legs of compass points, never touching the ground.
  sides((d) => {
    limb(c, d, [[10, 122 + b], [26, 140 + b], [22, 152 + b], [30, 164 + b]], 7, 4.5, IRON);
    c.ellipse(CX + d * 30, 164 + b, 6, 6, BRASS);
    spike(c, CX + d * 30, 166 + b, d > 0 ? 72 : 108, 24, 5, WHITE);
  });
  // Four jointed arms with their tools.
  sides((d) => {
    for (const [sx, sy, ex, ey, hx, hy] of [[24, 74, 62, 46, 84, 56 + s * 4], [26, 102, 66, 122, 88, 110 - s * 4]]) {
      limb(c, d, [[sx, sy + b], [sx + 14, sy + b], [ex - 10, ey + b], [ex, ey + b]], 6, 5, WHITE);
      limb(c, d, [[ex, ey + b], [ex + 8, ey + b], [hx - 8, hy + b], [hx, hy + b]], 4.5, 4, IRON);
      c.ellipse(CX + d * ex, ey + b, 6.5, 6.5, BRASS);
      gear(c, CX + d * hx, hy + b, 8, 8, turn * d, COPPER);
    }
  });
  // Upper left a hammer, upper right a set square; lower hands hold lights.
  c.tube([[CX - 84, 62 + b], [CX - 90, 46 + b], [CX - 94, 30 + b], [CX - 98, 16 + b]], 3, 3, BRASS);
  c.poly([[CX - 112, 12 + b], [CX - 88, 4 + b], [CX - 83, 18 + b], [CX - 107, 26 + b]], IRON, { round: 6 });
  c.poly([[CX + 86, 56 + b], [CX + 108, 8 + b], [CX + 110, 56 + b]], BRASS, { round: 3 });
  c.poly([[CX + 95, 47 + b], [CX + 102, 30 + b], [CX + 103, 47 + b]], DARK, { round: 1 });
  sides((d) => { const y = 112 + b - s * 4; c.glow(CX + d * 94, y, 16, '#40f0ff', 0.7); crystal(c, CX + d * 94, y + 10, 270, 20, 6, ramp('#04282c', '#0c7488', '#20c0d0', '#80f4f8', '#ffffff')); });
  // The body: a tapered case around a furnace.
  c.poly([[CX - 30, 64 + b], [CX + 30, 64 + b], [CX + 18, 112 + b], [CX + 7, 134 + b], [CX - 7, 134 + b], [CX - 18, 112 + b]], WHITE, { round: 16 });
  sides((d) => { poly(c, d, [[20, 66 + b], [34, 60 + b], [32, 82 + b], [22, 80 + b]], BRASS, { round: 6 }); c.line(CX + d * 16, 70 + b, CX + d * 8, 130 + b, '#946812'); });
  gear(c, CX, 98 + b, 16, 10, -turn, BRASS);
  c.glow(CX, 98 + b, 20 + s * 2, '#ffa030', 0.8);
  c.ellipse(CX, 98 + b, 8, 8, ramp('#8a2c04', '#e86c10', '#ffc040', '#fff4c0'), { flat: 0.6 });
  // The one eye.
  c.ellipse(CX, 46 + b, 24, 22, WHITE);
  c.ellipse(CX, 46 + b, 17, 16, BRASS);
  c.ellipse(CX, 46 + b, 13, 12, DARK);
  c.glow(CX + s * 3, 46 + b, 20, '#40f0ff', 0.8);
  c.ellipse(CX + s * 3, 46 + b, 7, 7, ramp('#0c6478', '#18b4c4', '#80f4f8', '#ffffff'), { flat: 0.6 });
  c.ellipse(CX + s * 3, 46 + b, 2.4, 3.4, DARK, { edge: false });
  for (const [x, a, len] of [[-14, 250, 18], [0, 270, 26], [14, 290, 18]]) spike(c, CX + x, 27 + b, a, len, 5, BRASS);
  ring(84, 26, tilt, BRASS, true); ring(72, 22, -tilt - 12, COPPER, true);
  // Its plans, drawn in light on the floor.
  for (const [rx, ry] of [[62, 9], [44, 6]]) for (let a = 0; a < 360; a += 4) c.dot(CX + Math.cos(a / 57.3 + f * 0.05) * rx, GROUND - 2 + Math.sin(a / 57.3 + f * 0.05) * ry, a % 24 < 14 ? '#40f0ff' : '#0c6478');
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + turn / 300; c.line(CX + Math.cos(a) * 14, GROUND - 2 + Math.sin(a) * 2, CX + Math.cos(a) * 58, GROUND - 2 + Math.sin(a) * 8, '#40f0ff', 140); }
  motes(c, [[CX - 66, 152], [CX + 70, 148], [CX - 30, 176], [CX + 34, 174]], f, '#40f0ff');
}

for (const [area, draw] of [
  ['verdant', elderthorn], ['caverns', gorgath], ['frost', isvara], ['ember', ignarok], ['sunken', emperor],
  ['storm', vaelstrom], ['dunes', sunking], ['crimson', crimsonqueen], ['gearwork', architect],
]) build(area, [['overlord', draw, W, H]]);
