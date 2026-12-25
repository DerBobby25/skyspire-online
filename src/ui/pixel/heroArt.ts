// The hero in pixels, painted in the game because face, hair, skin and seven pieces of gear combine in too many ways
// for finished pictures. Coordinates are those of a 100 by 140 drawing.
import type { GearId } from '../../game/gear';
import { HAIR_COLORS, SKINS, type Look } from '../../game/look';
import { Canvas, ramp, type Ramp } from './paint.mjs';

/** Room around the drawing for blade, cloak and glow. */
export const HERO_PAD = 10;

type Points = [number, number][];

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const mix = (a: string, b: string, t: number) => {
  const to = channels(b);
  return '#' + channels(a).map((v, i) => Math.round(v + (to[i]! - v) * t).toString(16).padStart(2, '0')).join('');
};
/** Five shades of one colour. */
export const tone = (color: string): Ramp =>
  ramp(mix(color, '#05040a', 0.68), mix(color, '#05040a', 0.36), mix(color, '#05040a', 0.14), color, mix(color, '#ffffff', 0.3));

const METAL = ['#b9a58a', '#aab4c4', '#7fc4e8', '#b9a1ff', '#ffd166'];
const COAT = ['#c9bfa6', '#8a5a36', '#2f6b52', '#6e2733', '#2e4080'];
const LEATHER = ['#8a6a48', '#6b4a2e', '#3d6b7a', '#5b4a9a', '#b98a2c'];
const CAPE = ['#6d6458', '#3f3a5c', '#2f7d86', '#7a5bc4', '#2a1a4c'];

const box = (c: Canvas, x0: number, y0: number, x1: number, y1: number, colors: Ramp, round = 2) =>
  c.poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], colors, { round, tex: 0.3, grain: 3 });

/** Per hairstyle, in the order of HAIRSTYLES: what falls behind the body and what lies on the head. */
const HAIR: { back?: Points; front: Points; strands: number[][] }[] = [
  {
    front: [[31, 40], [30, 22], [37, 13], [47, 9], [58, 10], [67, 16], [71, 26], [69, 39], [65, 28], [60, 24], [57, 30], [52, 23], [46, 30], [43, 25], [37, 32], [35, 42]],
    strands: [[38, 18, 46, 25], [50, 13, 54, 21], [60, 15, 66, 25], [44, 12, 36, 22]],
  },
  {
    front: [[33, 42], [27, 24], [35, 24], [32, 10], [43, 17], [49, 3], [55, 16], [68, 7], [66, 20], [76, 22], [69, 30], [70, 43], [64, 28], [57, 31], [50, 26], [45, 34], [40, 29], [36, 36]],
    strands: [[36, 14, 42, 24], [49, 8, 51, 22], [64, 11, 58, 22], [71, 23, 64, 26]],
  },
  {
    back: [[34, 22], [28, 40], [26, 68], [34, 75], [44, 66], [40, 44], [60, 44], [56, 66], [66, 75], [74, 68], [72, 40], [66, 22], [50, 14]],
    front: [[32, 44], [30, 26], [36, 15], [50, 10], [64, 15], [70, 26], [68, 44], [64, 28], [56, 24], [50, 18], [44, 26], [36, 32]],
    strands: [[50, 12, 38, 26], [52, 12, 63, 24], [31, 50, 30, 68], [69, 50, 70, 68]],
  },
  {
    back: [[58, 18], [72, 15], [82, 25], [83, 38], [81, 48], [88, 62], [76, 63], [68, 55], [70, 40], [66, 28]],
    front: [[33, 40], [31, 22], [38, 13], [50, 10], [63, 13], [69, 22], [67, 38], [61, 24], [50, 21], [40, 24], [36, 30]],
    strands: [[72, 22, 77, 46], [77, 30, 82, 58], [40, 18, 52, 14], [54, 14, 64, 22]],
  },
  {
    back: [[32, 26], [27, 40], [28, 56], [38, 63], [46, 54], [44, 40], [56, 40], [54, 54], [62, 63], [72, 56], [73, 40], [68, 26], [50, 13]],
    front: [[31, 44], [29, 22], [38, 12], [50, 10], [63, 12], [71, 22], [69, 44], [65, 28], [56, 29], [44, 28], [36, 27]],
    strands: [[44, 13, 37, 26], [56, 13, 63, 26], [30, 40, 32, 56], [70, 40, 68, 56]],
  },
  {
    front: [[34, 31], [35, 23], [41, 17], [50, 15], [59, 17], [65, 23], [66, 31], [60, 25], [50, 23], [40, 25]],
    strands: [[42, 20, 45, 22], [50, 18, 52, 21], [57, 20, 60, 22]],
  },
];

function face(c: Canvas, look: Look): void {
  const skin = SKINS[look.skin]!, ink = '#241420', line = mix(skin, '#3a1420', 0.55);
  const eye = (x: number, y: number, h: number) => {
    box(c, x - 1, y, x + 1, y + h - 1, ramp(ink, ink, ink), 1);
    for (let v = 0; v < h; v++) for (let u = -1; u <= 1; u++) c.dot(x + u, y + v, ink);
    c.dot(x - 1, y, '#ffffff');
  };
  for (const d of [-1, 1]) for (let u = 0; u < 3; u++) c.dot(50 + d * (10 + u), 42, mix(skin, '#ff5060', 0.3));
  c.dot(50, 41, line);
  const brow = mix(HAIR_COLORS[look.hairColor]!, '#05040a', 0.35);
  if (look.face === 2) {
    // Cheerful: closed eyes and an open mouth.
    for (const x of [43, 57]) { c.line(x - 3, 37, x, 34, ink); c.line(x, 34, x + 3, 37, ink); }
    c.poly([[44, 43], [56, 43], [53, 48], [47, 48]], ramp('#2a0c14', '#5a1f2a', '#7a2c38'), { round: 2 });
    box(c, 46, 43, 54, 44, ramp('#c8c0d0', '#ffffff', '#ffffff'), 1);
    return;
  }
  if (look.face === 3) {
    // Fierce: slanted brows over narrow eyes.
    eye(43, 36, 4); eye(57, 36, 4);
    c.line(38, 31, 47, 35, ink); c.line(38, 32, 47, 36, ink);
    c.line(62, 31, 53, 35, ink); c.line(62, 32, 53, 36, ink);
    c.line(45, 47, 48, 45, ink); c.line(48, 45, 52, 45, ink); c.line(52, 45, 55, 47, ink);
    return;
  }
  eye(43, 35, 5); eye(57, 35, 5);
  if (look.face === 1) {
    c.line(39, 32, 47, 32, brow); c.line(53, 32, 61, 32, brow);
    c.line(46, 46, 54, 46, line);
  } else {
    c.line(40, 32, 45, 31, brow); c.line(55, 31, 60, 32, brow);
    c.line(46, 45, 48, 46, ink); c.line(48, 46, 52, 46, ink); c.line(52, 46, 54, 45, ink);
  }
  if (look.face === 4) {
    const scar = mix(skin, '#8a1c30', 0.7);
    c.line(62, 28, 55, 46, scar); c.line(56, 33, 62, 35, scar); c.line(54, 41, 60, 43, scar);
  } else if (look.face === 5) {
    const spot = mix(skin, '#6a3010', 0.6);
    for (const [x, y] of [[38, 41], [41, 43], [37, 45], [40, 46], [62, 41], [59, 43], [63, 45], [60, 46]]) c.dot(x!, y!, spot);
  }
}

/** The hero as dressed right now. `t` is the look of each piece, 0 to 4; a level of 0 means it is not worn. */
export function paintHero(gear: Record<GearId, number>, t: Record<GearId, number>, look: Look): Canvas {
  const c = new Canvas(100, 140, HERO_PAD);
  const skin = tone(SKINS[look.skin]!), hairColor = HAIR_COLORS[look.hairColor]!, hairRamp = tone(hairColor), hair = HAIR[look.hair]!;
  const strands = () => hair.strands.forEach(([x0, y0, x1, y1]) => c.line(x0!, y0!, x1!, y1!, mix(hairColor, '#ffffff', 0.35), 190));
  c.ellipse(50, 133, 30, 5, ramp('#000000', '#000000', '#000000'), { edge: false, alpha: 100 });

  if (gear.cloak > 0) {
    const n = t.cloak, cape = tone(CAPE[n]!);
    c.poly([[36, 54], [25, 76], [20 - n * 3, 118 + n * 3], [28, 111 + n * 3], [34, 112 + n * 3], [50, 122 + n * 3], [66, 112 + n * 3], [72, 111 + n * 3], [80 + n * 3, 118 + n * 3], [75, 76], [64, 54]], cape, { round: 8, tex: 0.45, grain: 6 });
    for (const [x0, x1] of [[34, 26], [66, 74], [42, 40], [58, 60]]) c.line(x0!, 70, x1!, 112 + n * 2, mix(CAPE[n]!, '#05040a', 0.45));
    if (n >= 1) { c.line(20 - n * 3, 117 + n * 3, 34, 111 + n * 3, METAL[n]!); c.line(80 + n * 3, 117 + n * 3, 66, 111 + n * 3, METAL[n]!); }
    if (n >= 3) for (const [x, y] of [[29, 98], [71, 106], [25, 112], [75, 92], [50, 116], [33, 84], [68, 80]]) {
      c.glow(x!, y!, 3, '#e4dcff', 0.6); c.dot(x!, y!, '#ffffff');
    }
  }

  if (hair.back) { c.poly(hair.back, hairRamp, { round: 7, tex: 0.5, grain: 3 }); strands(); }

  // Legs, then boots or plain shoes.
  const trousers = tone('#3a3f55');
  box(c, 40, 88, 48.5, 124, trousers, 4); box(c, 51.5, 88, 60, 124, trousers, 4);
  if (gear.boots > 0) {
    const n = t.boots, leather = tone(LEATHER[n]!), metal = tone(METAL[n]!), top = 118 - n * 4;
    for (const d of [-1, 1]) {
      const x = (v: number) => 50 + d * v;
      c.poly([[x(1.5), top], [x(12), top], [x(11), 125], [x(16), 128], [x(16), 133], [x(1), 133], [x(1), 126]], leather, { round: 5, tex: 0.45 });
      box(c, x(1), 131, x(16), 133, tone(mix(LEATHER[n]!, '#05040a', 0.4)), 1);
      box(c, x(1), top, x(12.5), top + 3, tone(mix(LEATHER[n]!, '#ffffff', 0.18)), 1);
      if (n >= 2) { box(c, x(1.5), top + 5, x(11.5), top + 7, metal, 1); c.dot(x(6.5), top + 6, '#ffffff'); }
      if (n >= 3) c.poly([[x(12), top + 8], [x(20), top + 2], [x(17), top + 8], [x(21), top + 9], [x(12), top + 13]], metal, { round: 2 });
    }
  } else {
    const shoe = tone('#5a4636');
    c.poly([[39, 123], [49, 123], [49, 133], [35, 133], [35, 128]], shoe, { round: 4 });
    c.poly([[51, 123], [61, 123], [65, 128], [65, 133], [51, 133]], shoe, { round: 4 });
  }

  // Arms and coat.
  const n = t.coat, coat = tone(COAT[n]!), dark = mix(COAT[n]!, '#05040a', 0.5), metal = tone(METAL[n]!);
  const hem = [94, 98, 104, 110, 114][n]!;
  c.poly([[37, 55], [24, 82], [31, 87], [43, 64]], coat, { round: 5, tex: 0.3 });
  c.poly([[63, 55], [76, 82], [69, 87], [57, 64]], coat, { round: 5, tex: 0.3 });
  box(c, 46, 47, 54, 56, skin, 3);
  c.poly([[36, 53], [50, 50], [64, 53], [62, 80], [66 + n * 2, hem], [52, hem - 6], [50, 87], [48, hem - 6], [34 - n * 2, hem], [38, 80]], coat, { round: 8, tex: 0.35, grain: 4 });
  c.line(42, 62, 40, 77, dark); c.line(58, 62, 60, 77, dark); c.line(41, 87, 37 - n, hem - 4, dark); c.line(59, 87, 63 + n, hem - 4, dark);
  c.poly([[44, 51.5], [56, 51.5], [50, 67]], tone('#e8e0cf'), { round: 2 });
  c.line(44, 52, 50, 67, dark); c.line(56, 52, 50, 67, dark);
  box(c, 37.5, 79, 62.5, 86, tone('#3a2a1c'), 2);
  box(c, 46, 79, 54, 86, metal, 3); box(c, 48.5, 81.5, 51.5, 83.5, tone('#2b2118'), 1);
  if (n <= 1) for (const y of [71, 75]) c.dot(50, y, mix(COAT[n]!, '#05040a', 0.6));
  if (n >= 2) for (const d of [-1, 1]) {
    const x = (v: number) => 50 + d * v;
    c.poly([[x(8), 52], [x(17), 52], [x(21), 58], [x(20), 64], [x(10), 60]], metal, { round: 5 });
    c.line(x(10), 57, x(19), 61, mix(METAL[n]!, '#05040a', 0.55));
    c.dot(x(16), 56, '#ffffff');
    if (n >= 3) c.poly([[x(16), 52], [x(23), 46], [x(20), 57]], metal, { round: 2 });
    box(c, x(19), 76, x(26.5), 79, metal, 1);
  }
  if (n === 3) for (let y = 68; y <= 76; y += 4) { c.line(44, y, 50, y + 3, '#e0606c'); c.line(50, y + 3, 56, y, '#e0606c'); }
  if (n === 4) {
    const gold = '#ffd166', shade = '#a8781c';
    for (const d of [-1, 1]) {
      const x = (v: number) => 50 + d * v;
      c.line(x(12), 81, x(19), hem - 1, gold); c.line(x(11), 81, x(18), hem - 1, shade);
      c.line(x(2), hem - 7, x(17), hem - 1, gold);
      c.line(x(6), 54, x(9), 76, gold);
    }
    c.line(50, 87, 50, hem - 8, gold);
    c.glow(50, 72, 8, '#8fe8ff', 0.7);
    c.poly([[50, 68], [54, 72], [50, 76], [46, 72]], ramp('#0c3c5c', '#2c90c0', '#8fe8ff', '#ffffff'), { round: 2 });
  }

  // Hands, with gloves over them.
  for (const d of [-1, 1]) {
    const x = 50 + d * 23;
    c.ellipse(x, 86, 5.5, 5.5, gear.gloves > 0 ? tone(LEATHER[t.gloves]!) : skin);
    if (gear.gloves > 0) {
      const cuff = tone(t.gloves >= 1 ? METAL[t.gloves]! : mix(LEATHER[0]!, '#ffffff', 0.2));
      c.poly([[x - d * 5 - 2, 79.5], [x + d * 2, 77.5], [x + d * 5, 81], [x - d * 2, 84]], cuff, { round: 2 });
    }
  }

  // Head: ears, face, then the hair over it.
  for (const x of [33.5, 66.5]) c.ellipse(x, 37, 3, 4, skin);
  c.ellipse(50, 34, 17, 17, skin, { bias: 0.08 });
  face(c, look);
  c.poly(hair.front, hairRamp, { round: 6, tex: 0.55, grain: 3 });
  strands();
  if (look.hair === 3) box(c, 62, 14, 69, 20, tone('#c23b4a'), 2);

  if (gear.charm > 0) {
    const m = t.charm, stone = tone(METAL[m]!);
    c.line(44, 53, 50, 61, METAL[m]!); c.line(56, 53, 50, 61, METAL[m]!);
    if (m >= 3) c.glow(50, 65, 10, METAL[m]!, 0.55);
    c.poly([[50, 59], [55, 64], [50, 71], [45, 64]], stone, { round: 3 });
    c.dot(48, 63, '#ffffff');
  }

  if (gear.journal > 0) {
    const m = t.journal, turn = (u: number, v: number): [number, number] => [58 + u * 0.99 - v * 0.14, 83 + u * 0.14 + v * 0.99];
    c.poly([turn(0, 0), turn(12, 0), turn(12, 15), turn(0, 15)], tone(CAPE[Math.max(1, m)]!), { round: 2, tex: 0.4 });
    c.poly([turn(1.5, 12.5), turn(11, 12.5), turn(11, 14), turn(1.5, 14)], tone('#e8e0cf'), { round: 1 });
    for (const v of [3.5, 6.5]) c.line(...turn(3, v), ...turn(9, v), METAL[m]!);
    if (m >= 3) c.ellipse(...turn(6, 10), 2, 2, tone(METAL[m]!));
  }

  // The blade in the right hand.
  {
    const m = t.blade, reach = [34, 40, 46, 52, 58][m]!;
    const at = (u: number, v: number): [number, number] => [27 + u * 0.914 + v * 0.407, 86 - u * 0.407 + v * 0.914];
    const colour = m === 0 ? '#b98d5e' : METAL[m]!;
    if (m >= 3) for (let v = -6; v >= -reach - 6; v -= 6) c.glow(...at(0, v), 9, METAL[m]!, 0.3);
    const w = 3 + (m >= 2 ? 0.8 : 0);
    c.poly([at(-w, -4), at(-w, -reach), at(0, -reach - 9), at(0, -4)], tone(mix(colour, '#ffffff', 0.22)), { round: 2 });
    c.poly([at(0, -4), at(0, -reach - 9), at(w, -reach), at(w, -4)], tone(mix(colour, '#05040a', 0.18)), { round: 2 });
    c.line(...at(0, -7), ...at(0, -reach), '#ffffff', 170);
    if (m === 0) for (const v of [-14, -24]) c.line(...at(-2, v), ...at(2, v - 3), '#6a4a2c');
    if (m >= 4) for (let v = -12; v > -reach; v -= 9) c.dot(...at(1, v), '#fff8d0');
    c.poly([at(-7 - m, -6), at(7 + m, -6), at(6 + m, -1), at(-6 - m, -1)], tone(LEATHER[m]!), { round: 2 });
    if (m >= 2) for (const d of [-1, 1]) c.ellipse(...at(d * (7 + m), -4), 2.2, 2.2, tone(METAL[m]!));
    if (m >= 3) c.ellipse(...at(0, -3.5), 2.2, 2.2, ramp('#3c0818', '#a01c3c', '#ff5b6e', '#ffd0d8'));
    c.tube([at(0, -1), at(0, 2), at(0, 6), at(0, 10)], 2.2, 2.2, tone('#3a2a1c'));
    for (const v of [2, 5, 8]) c.line(...at(-2, v), ...at(2, v - 1.5), '#8a6a48');
    c.ellipse(...at(0, 12), 3, 3, tone(METAL[m]!));
    // The fingers lie around the grip.
    c.ellipse(27.5, 87.5, 4, 3, gear.gloves > 0 ? tone(LEATHER[t.gloves]!) : skin);
  }

  if (gear.ring > 0) {
    if (t.ring >= 2) c.glow(75, 88, 7, METAL[t.ring]!, 0.6);
    c.ellipse(75, 88, 2.4, 2.4, tone(METAL[t.ring]!));
    c.dot(74, 87, '#ffffff');
  }

  if (gear.shield > 0) {
    const m = t.shield, s = 1 + m * 0.08;
    const at = (u: number, v: number): [number, number] => [76 + u * s, 80 + v * s];
    const rim = tone(m === 0 ? '#8a6a48' : METAL[Math.max(1, m)]!);
    if (m <= 1) {
      c.ellipse(76, 80, 13 * s, 13 * s, rim, { tex: 0.4 });
      if (m === 0) for (const u of [-5, 0, 5]) c.line(...at(u, -11), ...at(u, 11), '#4a3420');
      else c.ellipse(76, 80, 9 * s, 9 * s, tone(mix(METAL[1]!, '#05040a', 0.25)), { tex: 0.3 });
      c.ellipse(76, 80, 4 * s, 4 * s, tone(LEATHER[m]!));
      for (const [u, v] of [[0, -11], [11, 0], [0, 11], [-11, 0]]) c.dot(...at(u!, v!), '#f0e8d8');
    } else {
      c.poly([at(-13, -14), at(0, -16), at(13, -14), at(13, 2), at(9, 12), at(0, 19), at(-9, 12), at(-13, 2)], rim, { round: 4 });
      c.poly([at(-9, -10), at(0, -11.5), at(9, -10), at(9, 1), at(6, 9), at(0, 14), at(-6, 9), at(-9, 1)], tone(CAPE[m]!), { round: 3, tex: 0.3 });
      box(c, ...at(-1.5, -8), ...at(1.5, 10), rim, 1); box(c, ...at(-7, -2.5), ...at(7, 0.5), rim, 1);
      if (m >= 3) { c.glow(...at(0, -1), 7, METAL[m]!, 0.5); c.ellipse(...at(0, -1), 3, 3, ramp('#3c0818', '#a01c3c', '#ff5b6e', '#ffd0d8')); }
      for (const [u, v] of [[-11, -12], [11, -12], [0, 16]]) c.dot(...at(u!, v!), '#ffffff');
    }
  }
  return c;
}
