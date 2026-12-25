// The hero in pixels, painted in the game because face, hair, skin and seven pieces of gear combine in too many ways
// for finished pictures. Coordinates are those of a 100 by 140 drawing.
import type { GearId } from '../../game/gear';
import { HAIR_COLORS, SKINS, type Look } from '../../game/look';
import { Fine } from './fine';
import { ramp, type Canvas, type Ramp } from './paint.mjs';

/** Room around the drawing for blade, cloak and glow. */
export const HERO_PAD = 10;

type Points = [number, number][];

/** Frames of the idle loop and how many of them a second. */
export const HERO_FRAMES = 16;
export const HERO_FPS = 5;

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

const box = (c: Fine, x0: number, y0: number, x1: number, y1: number, colors: Ramp, round = 2) =>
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

function face(c: Fine, look: Look, blink: boolean): void {
  const skin = SKINS[look.skin]!, ink = '#241420', line = mix(skin, '#3a1420', 0.55);
  const hair = HAIR_COLORS[look.hairColor]!, brow = mix(hair, '#05040a', 0.35);
  const iris = ['#4a7cc0', '#5a8a48', '#8a5a2c', '#3a8a94', '#6a5ab0', '#a86828'][(look.hairColor + look.face) % 6]!;
  const closed = (x: number) => { c.line(x - 3, 37.5, x - 1, 38.5, ink, 255, 2); c.line(x - 1, 38.5, x + 1, 38.5, ink, 255, 2); c.line(x + 1, 38.5, x + 3, 37.5, ink, 255, 2); };
  const eye = (x: number, ry: number) => {
    if (blink) return closed(x);
    c.ellipse(x, 37.5, 3.1, ry, ramp(ink, '#c8c4dc', '#eeeaf8', '#ffffff'), { flat: 0.75 });
    c.ellipse(x, 38, 2.2, Math.min(2.6, ry - 0.3), ramp(mix(iris, '#05040a', 0.6), mix(iris, '#05040a', 0.25), iris, mix(iris, '#ffffff', 0.35)), { edge: false, flat: 0.5 });
    c.ellipse(x, 38.3, 1.1, 1.3, ramp(ink, ink, ink), { edge: false });
    for (const [u, v] of [[-1.5, -1.5], [-1, -1.5], [-1.5, -1], [-1, -1], [0.5, 0.5]]) c.dot(x + u!, 38 + v!, '#ffffff');
    c.line(x - 3, 37.5 - ry + 0.5, x + 3, 37.5 - ry + 0.5, ink, 255, 2);
  };
  // Blush, nose and a touch of shade under the hair.
  for (const d of [-1, 1]) c.ellipse(50 + d * 11.5, 43, 2.8, 1.6, ramp(mix(skin, '#ff4860', 0.25), mix(skin, '#ff4860', 0.3), mix(skin, '#ff4860', 0.3)), { edge: false, alpha: 120 });
  c.line(50, 40, 50.5, 41.5, line); c.line(50.5, 41.5, 49.5, 42, line);
  if (look.face === 2) {
    // Cheerful: closed eyes and an open mouth.
    for (const x of [43, 57]) { c.line(x - 3, 38, x, 35.5, ink, 255, 2); c.line(x, 35.5, x + 3, 38, ink, 255, 2); }
    c.poly([[44.5, 43.5], [55.5, 43.5], [53, 48.5], [47, 48.5]], ramp('#2a0c14', '#5a1f2a', '#7a2c38'), { round: 2 });
    c.poly([[45.5, 44], [54.5, 44], [53.5, 45.5], [46.5, 45.5]], ramp('#c8c0d0', '#ffffff', '#ffffff'), { edge: false, round: 1 });
    c.ellipse(50, 47.3, 2.2, 1, ramp('#a8404c', '#d86470', '#e8808c'), { edge: false });
    return;
  }
  if (look.face === 3) {
    // Fierce: slanted brows over narrow eyes.
    eye(43, 2.6); eye(57, 2.6);
    c.line(37.5, 30.5, 47, 34.5, brow, 255, 3); c.line(62.5, 30.5, 53, 34.5, brow, 255, 3);
    c.line(45, 47, 48, 45.5, ink, 255, 2); c.line(48, 45.5, 52, 45.5, ink, 255, 2); c.line(52, 45.5, 55, 47, ink, 255, 2);
    return;
  }
  eye(43, 3.6); eye(57, 3.6);
  if (look.face === 1) {
    c.line(39, 31.5, 46.5, 31.5, brow, 255, 2); c.line(53.5, 31.5, 61, 31.5, brow, 255, 2);
    c.line(46.5, 46, 53.5, 46, line, 255, 2);
  } else {
    c.line(39.5, 32, 43, 30.5, brow, 255, 2); c.line(43, 30.5, 46.5, 31.5, brow, 255, 2);
    c.line(53.5, 31.5, 57, 30.5, brow, 255, 2); c.line(57, 30.5, 60.5, 32, brow, 255, 2);
    c.line(46, 45, 48, 46.5, ink, 255, 2); c.line(48, 46.5, 52, 46.5, ink, 255, 2); c.line(52, 46.5, 54, 45, ink, 255, 2);
  }
  if (look.face === 4) {
    const scar = mix(skin, '#8a1c30', 0.7);
    c.line(62, 28, 55, 47, scar, 255, 2);
    for (const [x, y] of [[60, 33], [58, 38.5], [56.5, 43]]) c.line(x! - 2.5, y! - 1, x! + 2.5, y! + 1, scar);
  } else if (look.face === 5) {
    const spot = mix(skin, '#6a3010', 0.6);
    for (const [x, y] of [[38, 41], [40.5, 43], [37, 45], [40, 46], [42.5, 41.5], [36.5, 42.5], [62, 41], [59.5, 43], [63, 45], [60, 46], [57.5, 41.5], [63.5, 42.5]]) {
      c.dot(x!, y!, spot); c.dot(x! + 0.5, y!, spot);
    }
  }
}

/** The hero as dressed right now. `t` is the look of each piece, 0 to 4; a level of 0 means it is not worn.
 *  `f` is the frame of the idle loop. */
export function paintHero(gear: Record<GearId, number>, t: Record<GearId, number>, look: Look, f = 0): Canvas {
  const c = new Fine(HERO_PAD);
  const turn = (f / HERO_FRAMES) * Math.PI * 2;
  // The chest rises and falls, the head a moment later; cloak and hair drift.
  const chest = Math.sin(turn * 2) > 0.3 ? 0.5 : 0, head = Math.sin(turn * 2 - 0.9) > 0.3 ? 0.5 : 0;
  const sway = Math.sin(turn) * 1.5, blink = f === 12;
  const skin = tone(SKINS[look.skin]!), hairColor = HAIR_COLORS[look.hairColor]!, hairRamp = tone(hairColor), hair = HAIR[look.hair]!;
  const light = mix(hairColor, '#ffffff', 0.4), deep = mix(hairColor, '#05040a', 0.35);
  const blown = (points: Points): Points => points.map(([x, y]) => [x + (y > 40 ? Math.round(sway * ((y - 40) / 28) * 2) / 2 : 0), y]);
  const strands = () => hair.strands.forEach(([x0, y0, x1, y1]) => {
    const mx = (x0! + x1!) / 2 + 1.5, my = (y0! + y1!) / 2 - 1;
    for (const [dx, color, alpha] of [[0, light, 220], [1.5, deep, 190], [-1.5, deep, 140], [2.5, light, 110]] as const) {
      c.line(x0! + dx, y0!, mx + dx, my, color, alpha); c.line(mx + dx, my, x1! + dx, y1!, color, alpha);
    }
  });
  c.ellipse(50, 133, 30, 5, ramp('#000000', '#000000', '#000000'), { edge: false, alpha: 100 });

  c.dy = chest;
  if (gear.cloak > 0) {
    const n = t.cloak, cape = tone(CAPE[n]!), fold = mix(CAPE[n]!, '#05040a', 0.45), shine = mix(CAPE[n]!, '#ffffff', 0.22);
    const wide = 20 - n * 3, low = 118 + n * 3;
    c.dy = 0;
    c.poly([[36, 54], [25, 76], [wide + sway, low], [28 + sway, low - 7], [34 + sway, low - 6], [50 + sway, low + 4], [66 + sway, low - 6], [72 + sway, low - 7], [100 - wide + sway, low], [75, 76], [64, 54]], cape, { round: 8, tex: 0.3, grain: 6 });
    for (const [x0, x1, y0] of [[33, 24, 66], [67, 76, 66], [40, 33, 72], [60, 67, 72], [46, 45, 90], [54, 57, 90]]) {
      c.line(x0!, y0!, x1! + sway, low - 8, fold, 255, 2); c.line(x0! + 1.5, y0!, x1! + 1.5 + sway, low - 8, shine, 130);
    }
    if (n >= 1) {
      for (const d of [-1, 1]) {
        const x = (v: number) => 50 + d * v + sway;
        c.line(x(50 - wide), low - 1, x(22), low - 7, METAL[n]!, 255, 2); c.line(x(22), low - 7, x(16), low - 6, METAL[n]!, 255, 2); c.line(x(16), low - 6, x(0), low + 3, METAL[n]!, 255, 2);
      }
    }
    if (n >= 3) for (const [i, [x, y]] of [[29, 98], [71, 106], [25, 112], [75, 92], [50, 116], [33, 84], [68, 80], [38, 108], [62, 114]].entries()) {
      const lit = (f + i * 5) % HERO_FRAMES < 9;
      if (lit) c.glow(x! + sway, y!, 3, '#e4dcff', 0.6);
      c.dot(x! + sway, y!, lit ? '#ffffff' : '#a898d8');
    }
    c.dy = chest;
  }

  c.dy = head;
  if (hair.back) { c.poly(blown(hair.back), hairRamp, { round: 7, tex: 0.3, grain: 3 }); strands(); }

  // Legs, then boots or plain shoes. They stand still.
  c.dy = 0;
  const trousers = tone('#3a3f55');
  box(c, 40, 88, 48.5, 124, trousers, 4); box(c, 51.5, 88, 60, 124, trousers, 4);
  for (const x of [44, 56]) { c.line(x, 92, x - 0.5, 110, mix('#3a3f55', '#05040a', 0.4)); c.line(x - 2, 104, x + 2, 106, mix('#3a3f55', '#05040a', 0.4)); }
  if (gear.boots > 0) {
    const n = t.boots, leather = tone(LEATHER[n]!), metal = tone(METAL[n]!), top = 118 - n * 4;
    const stitch = mix(LEATHER[n]!, '#ffffff', 0.45), seam = mix(LEATHER[n]!, '#05040a', 0.45);
    for (const d of [-1, 1]) {
      const x = (v: number) => 50 + d * v;
      c.poly([[x(1.5), top], [x(12), top], [x(11), 125], [x(16), 128], [x(16), 133], [x(1), 133], [x(1), 126]], leather, { round: 5, tex: 0.3 });
      box(c, x(1), 131, x(16), 133.5, tone(mix(LEATHER[n]!, '#05040a', 0.4)), 1);
      box(c, x(1), top, x(12.5), top + 3.5, tone(mix(LEATHER[n]!, '#ffffff', 0.18)), 1);
      for (let v = 2.5; v < 12; v += 2) c.dot(x(v), top + 2, stitch);
      c.line(x(11), 127, x(15.5), 129.5, seam); c.line(x(2), 127, x(11), 127, seam);
      if (n <= 1) for (let y = top + 6; y < 124; y += 3.5) { c.line(x(4.5), y, x(8), y + 2, stitch); c.line(x(8), y, x(4.5), y + 2, stitch); }
      if (n >= 2) { box(c, x(1.5), top + 5.5, x(11.5), top + 8, metal, 1); c.dot(x(6.5), top + 6.5, '#ffffff'); c.dot(x(3), top + 6.5, seam); c.dot(x(10), top + 6.5, seam); box(c, x(2), 122, x(11), 124, metal, 1); }
      if (n >= 3) {
        c.poly([[x(12), top + 9], [x(20), top + 2], [x(17), top + 8.5], [x(22), top + 9], [x(17), top + 11], [x(20), top + 14], [x(12), top + 13.5]], metal, { round: 2 });
        c.line(x(13), top + 11, x(19), top + 8, seam);
      }
      if (n >= 4) c.ellipse(x(6.5), 122.5, 1.8, 1.8, ramp('#3c0818', '#a01c3c', '#ff5b6e', '#ffd0d8'));
    }
  } else {
    const shoe = tone('#5a4636');
    c.poly([[39, 123], [49, 123], [49, 133], [35, 133], [35, 128]], shoe, { round: 4 });
    c.poly([[51, 123], [61, 123], [65, 128], [65, 133], [51, 133]], shoe, { round: 4 });
    for (const x of [44, 56]) c.line(x - 2, 126, x + 2, 126, '#2a1c10');
  }

  // Arms and coat.
  c.dy = chest;
  const n = t.coat, coat = tone(COAT[n]!), dark = mix(COAT[n]!, '#05040a', 0.5), hi = mix(COAT[n]!, '#ffffff', 0.28), metal = tone(METAL[n]!);
  const hem = [94, 98, 104, 110, 114][n]!;
  for (const d of [-1, 1]) {
    const x = (v: number) => 50 + d * v;
    c.poly([[x(13), 55], [x(26), 82], [x(19), 87], [x(7), 64]], coat, { round: 5, tex: 0.25 });
    c.line(x(14), 62, x(18), 70, dark); c.line(x(17), 66, x(20), 72, dark); c.line(x(20), 74, x(23), 79, hi, 150);
    // The cuff.
    c.poly([[x(17.5), 79], [x(25), 76.5], [x(27), 81], [x(19.5), 84]], tone(n === 0 ? '#a89c84' : n >= 2 ? METAL[n]! : mix(COAT[n]!, '#05040a', 0.3)), { round: 2 });
  }
  box(c, 46, 47, 54, 56, skin, 3);
  c.poly([[36, 53], [50, 50], [64, 53], [62, 80], [66 + n * 2, hem], [52, hem - 6], [50, 87], [48, hem - 6], [34 - n * 2, hem], [38, 80]], coat, { round: 8, tex: 0.25, grain: 4 });
  for (const [x0, y0, x1, y1] of [[42, 62, 40, 77], [58, 62, 60, 77], [41, 87, 37 - n, hem - 4], [59, 87, 63 + n, hem - 4], [45, 88, 44, hem - 8], [55, 88, 56, hem - 8]]) {
    c.line(x0!, y0!, x1!, y1!, dark, 255, 2); c.line(x0! + 1, y0!, x1! + 1, y1!, hi, 110);
  }
  c.poly([[44, 51.5], [56, 51.5], [50, 67]], tone('#e8e0cf'), { round: 2 });
  c.line(44, 52, 50, 67, dark, 255, 2); c.line(56, 52, 50, 67, dark, 255, 2);
  if (n <= 1) for (const y of [55, 58, 61]) { const w = (67 - y) * 0.28; c.line(50 - w, y, 50 + w, y + 1.5, '#8a6a48'); c.line(50 + w, y, 50 - w, y + 1.5, '#8a6a48'); }
  if (n === 0) {
    // A patch, sewn on by hand.
    box(c, 54, 68, 60, 74, tone('#a89470'), 1);
    for (let v = 54.5; v < 60; v += 1.5) { c.dot(v, 67.5, '#4a3420'); c.dot(v, 74.5, '#4a3420'); }
  }
  if (n === 1) {
    for (let y = 56; y < 78; y += 2.5) { c.dot(39.5, y, hi); c.dot(60.5, y, hi); }
    c.poly([[38, 58], [41.5, 55], [63, 76], [60, 79]], tone('#3a2a1c'), { round: 2 });
    box(c, 49, 65, 53, 69, tone('#c0a060'), 1);
  }
  if (n >= 2) {
    // Rings of mail between the plates.
    for (let y = 68; y < 78; y += 2) for (let x = 43 + (y % 4 ? 1 : 0); x < 58; x += 2) { c.dot(x, y, hi); c.dot(x + 0.5, y + 0.5, dark); }
  }
  box(c, 37.5, 79, 62.5, 86.5, tone('#3a2a1c'), 2);
  for (let x = 39.5; x < 45; x += 2.5) { c.dot(x, 82.5, '#c0a060'); c.dot(100 - x, 82.5, '#c0a060'); }
  box(c, 46, 79, 54, 86.5, metal, 3); box(c, 48.5, 81.5, 51.5, 84, tone('#2b2118'), 1); c.line(50, 80, 50, 83, METAL[n]!, 255, 2);
  // A pouch at the hip.
  c.poly([[38.5, 86], [44.5, 86], [45.5, 92], [43.5, 94.5], [39.5, 94.5], [37.5, 92]], tone('#6b4a2e'), { round: 3 });
  c.line(38.5, 89, 44.5, 89, '#2a1c10'); c.dot(41.5, 90, '#d4a42c'); c.dot(41.5, 90.5, '#d4a42c');
  if (n >= 2) for (const d of [-1, 1]) {
    const x = (v: number) => 50 + d * v;
    c.poly([[x(7), 52], [x(17), 51], [x(22), 58], [x(21), 65], [x(10), 60]], metal, { round: 5 });
    c.line(x(9), 55.5, x(20), 60.5, mix(METAL[n]!, '#05040a', 0.55), 255, 2);
    c.line(x(9), 53.5, x(17), 52.5, mix(METAL[n]!, '#ffffff', 0.5));
    for (const [u, v] of [[10, 58], [15, 61], [19, 63]]) { c.dot(x(u!), v!, '#ffffff'); c.dot(x(u!), v! + 0.5, mix(METAL[n]!, '#05040a', 0.6)); }
    if (n >= 3) { c.poly([[x(15), 52], [x(23), 45], [x(20), 57]], metal, { round: 2 }); c.poly([[x(19), 56], [x(27), 53], [x(22), 61]], metal, { round: 2 }); }
  }
  if (n === 3) for (let y = 68.5; y <= 76; y += 3.5) { c.line(43, y, 50, y + 3, '#e0606c', 255, 2); c.line(50, y + 3, 57, y, '#e0606c', 255, 2); }
  if (n === 4) {
    const gold = '#ffd166', shade = '#a8781c';
    for (const d of [-1, 1]) {
      const x = (v: number) => 50 + d * v;
      c.line(x(12), 87, x(19), hem - 1, gold, 255, 2); c.line(x(10.5), 87, x(17.5), hem - 1, shade);
      c.line(x(2), hem - 7, x(17), hem - 1, gold, 255, 2);
      c.line(x(6), 54, x(9), 77, gold, 255, 2);
      // Filigree on the skirt.
      for (const [u, v] of [[7, 93], [10, 98], [8, 103]]) { c.line(x(u! - 2), v!, x(u!), v! - 2, shade); c.line(x(u!), v! - 2, x(u! + 2), v!, gold); c.line(x(u! + 2), v!, x(u!), v! + 2, shade); c.line(x(u!), v! + 2, x(u! - 2), v!, gold); c.dot(x(u!), v!, '#fff8d0'); }
    }
    c.line(50, 87, 50, hem - 8, gold, 255, 2);
    c.glow(50, 72, 7 + (chest ? 1.5 : 0), '#8fe8ff', 0.7);
    c.poly([[50, 67.5], [54.5, 72], [50, 76.5], [45.5, 72]], ramp('#0c3c5c', '#2c90c0', '#8fe8ff', '#ffffff'), { round: 2 });
    c.dot(48.5, 70.5, '#ffffff'); c.dot(49, 70.5, '#ffffff'); c.dot(48.5, 71, '#ffffff');
  }
  if (gear.cloak > 0) for (const d of [-1, 1]) { c.ellipse(50 + d * 9, 53, 2.6, 2.6, tone(METAL[t.cloak]!)); c.dot(50 + d * 9 - 1, 52, '#ffffff'); }
  if (gear.cloak > 0) c.line(43, 53.5, 57, 53.5, METAL[t.cloak]!);

  // Hands, with gloves over them.
  for (const d of [-1, 1]) {
    const x = 50 + d * 23, hand = gear.gloves > 0 ? tone(LEATHER[t.gloves]!) : skin;
    const crease = mix(gear.gloves > 0 ? LEATHER[t.gloves]! : SKINS[look.skin]!, '#05040a', 0.45);
    c.ellipse(x, 86, 5.5, 5.5, hand);
    c.ellipse(x - d * 4, 84.5, 2, 2.8, hand);
    for (const u of [-2, 0, 2]) c.line(x + u, 88, x + u, 90.5, crease);
    if (gear.gloves > 0) {
      const cuff = tone(t.gloves >= 1 ? METAL[t.gloves]! : mix(LEATHER[0]!, '#ffffff', 0.2));
      c.poly([[x - d * 5 - 2, 79.5], [x + d * 2, 77.5], [x + d * 5, 81], [x - d * 2, 84]], cuff, { round: 2 });
      if (t.gloves >= 2) c.ellipse(x + d, 86, 1.8, 1.8, tone(METAL[t.gloves]!));
    }
  }

  // Head: ears, face, then the hair over it.
  c.dy = head;
  for (const x of [33.5, 66.5]) { c.ellipse(x, 37, 3, 4, skin); c.line(x, 35.5, x, 38.5, mix(SKINS[look.skin]!, '#3a1420', 0.4)); }
  c.ellipse(50, 34, 17, 17, skin, { bias: 0.08 });
  face(c, look, blink);
  c.poly(blown(hair.front), hairRamp, { round: 6, tex: 0.3, grain: 3 });
  strands();
  // A band of light over the crown.
  for (let x = 40; x <= 58; x += 0.5) if ((x * 2) % 7 < 5) { const y = 17 + ((x - 49) / 9) ** 2 * 4; c.dot(x, y, light); if (x < 52) c.dot(x, y + 0.5, light); }
  if (look.hair === 3) box(c, 62, 14, 69, 20, tone('#c23b4a'), 2);

  c.dy = chest;
  if (gear.charm > 0) {
    const m = t.charm, stone = tone(METAL[m]!);
    for (let k = 0; k <= 5; k++) for (const d of [-1, 1]) c.ellipse(50 + d * 6 * (1 - k / 5.5), 53 + k * 1.3, 0.8, 0.8, stone, { edge: false, bias: k % 2 ? 0.3 : -0.1 });
    if (m >= 3) c.glow(50, 65, 9 + (head ? 1.5 : 0), METAL[m]!, 0.55);
    c.poly([[50, 59], [55, 64], [50, 71], [45, 64]], stone, { round: 3 });
    c.poly([[50, 61.5], [52.5, 64], [50, 67.5], [47.5, 64]], tone(mix(METAL[m]!, '#ffffff', 0.25)), { edge: false, round: 2 });
    c.dot(48, 63, '#ffffff'); c.dot(48.5, 63, '#ffffff'); c.dot(48, 63.5, '#ffffff');
  }

  if (gear.journal > 0) {
    const m = t.journal, at = (u: number, v: number): [number, number] => [58 + u * 0.99 - v * 0.14, 83 + u * 0.14 + v * 0.99];
    c.poly([at(0, 0), at(12, 0), at(12, 15), at(0, 15)], tone(CAPE[Math.max(1, m)]!), { round: 2, tex: 0.3 });
    c.poly([at(1.5, 12.5), at(11, 12.5), at(11, 14), at(1.5, 14)], tone('#e8e0cf'), { round: 1 });
    c.line(...at(2.5, 0.5), ...at(2.5, 12), mix(CAPE[Math.max(1, m)]!, '#05040a', 0.5));
    for (const v of [3.5, 6.5]) c.line(...at(4, v), ...at(10, v), METAL[m]!);
    for (const [u, v] of [[10.5, 1], [10.5, 11]]) c.ellipse(...at(u!, v!), 1.2, 1.2, tone(METAL[m]!));
    c.poly([at(7, 14), at(9, 14), at(9, 19), at(8, 17.5), at(7, 19)], tone('#c23b4a'), { round: 1 });
    if (m >= 3) c.ellipse(...at(7, 9.5), 2, 2, tone(METAL[m]!));
  }

  // The blade in the right hand.
  {
    const m = t.blade, reach = [34, 40, 46, 52, 58][m]!;
    const at = (u: number, v: number): [number, number] => [27 + u * 0.914 + v * 0.407, 86 - u * 0.407 + v * 0.914];
    const colour = m === 0 ? '#b98d5e' : METAL[m]!;
    if (m >= 3) for (let v = -6; v >= -reach - 6; v -= 6) c.glow(...at(0, v), 8.5 + (chest ? 1 : 0), METAL[m]!, 0.3);
    const w = 3 + (m >= 2 ? 0.8 : 0);
    c.poly([at(-w, -4), at(-w, -reach), at(0, -reach - 9), at(0, -4)], tone(mix(colour, '#ffffff', 0.22)), { round: 2, tex: 0 });
    c.poly([at(0, -4), at(0, -reach - 9), at(w, -reach), at(w, -4)], tone(mix(colour, '#05040a', 0.18)), { round: 2, tex: 0 });
    c.line(...at(0, -7), ...at(0, -reach), '#ffffff', 170);
    c.line(...at(-w + 0.8, -8), ...at(-w + 0.8, -reach + 1), '#ffffff', 90);
    if (m === 0) for (const v of [-13, -22, -29]) c.line(...at(-2, v), ...at(2, v - 3), '#6a4a2c');
    else c.line(...at(1.2, -9), ...at(1.2, -reach + 4), mix(colour, '#05040a', 0.45));
    if (m >= 3) for (let v = -13; v > -reach + 2; v -= 7) {
      const rune = (f - Math.round(v / 7) * 2 + 32) % 8 < 4 ? '#ffffff' : '#fff0b0';
      c.line(...at(-1, v), ...at(1, v - 2), rune); c.line(...at(-1, v - 2), ...at(1, v), rune);
    }
    // A glint that runs up the steel.
    if (m >= 1 && f >= 3 && f <= 8) {
      const v = -8 - ((f - 3) / 5) * (reach - 6);
      c.glow(...at(-1, v), 4.5, '#ffffff', 0.8); c.line(...at(-w, v + 2), ...at(w, v - 2), '#ffffff', 230, 2);
    }
    c.poly([at(-7 - m, -6), at(-3, -5), at(0, -8), at(3, -5), at(7 + m, -6), at(6 + m, -1), at(-6 - m, -1)], tone(LEATHER[m]!), { round: 2 });
    c.line(...at(-5 - m, -3.5), ...at(5 + m, -3.5), mix(LEATHER[m]!, '#ffffff', 0.35));
    if (m >= 2) for (const d of [-1, 1]) c.ellipse(...at(d * (7 + m), -4), 2.2, 2.2, tone(METAL[m]!));
    if (m >= 3) c.ellipse(...at(0, -3.5), 2.2, 2.2, ramp('#3c0818', '#a01c3c', '#ff5b6e', '#ffd0d8'));
    c.tube([at(0, -1), at(0, 2), at(0, 6), at(0, 10)], 2.2, 2.2, tone('#3a2a1c'));
    for (const v of [1.5, 3.5, 5.5, 7.5, 9]) c.line(...at(-2, v), ...at(2, v - 1.5), '#8a6a48');
    c.ellipse(...at(0, 12), 3, 3, tone(METAL[m]!));
    c.dot(...at(-1, 11), '#ffffff');
    // The fingers lie around the grip.
    const hand = gear.gloves > 0 ? tone(LEATHER[t.gloves]!) : skin;
    c.ellipse(27.5, 87.5, 4, 3, hand);
    for (const u of [26, 28, 30]) c.line(u, 86, u - 0.5, 89.5, mix(gear.gloves > 0 ? LEATHER[t.gloves]! : SKINS[look.skin]!, '#05040a', 0.45));
  }

  if (gear.ring > 0) {
    if (t.ring >= 2) c.glow(75, 88, 6 + (head ? 1.5 : 0), METAL[t.ring]!, 0.6);
    c.ellipse(75, 88, 2.4, 2.4, tone(METAL[t.ring]!));
    c.dot(74, 87, '#ffffff'); c.dot(74.5, 87, '#ffffff');
    if ((f + 6) % HERO_FRAMES < 2) { c.line(72, 88, 78, 88, '#ffffff'); c.line(75, 85, 75, 91, '#ffffff'); }
  }

  if (gear.shield > 0) {
    const m = t.shield, s = 1 + m * 0.08;
    const at = (u: number, v: number): [number, number] => [76 + u * s, 80 + v * s];
    const rim = tone(m === 0 ? '#8a6a48' : METAL[Math.max(1, m)]!);
    const rivet = (u: number, v: number) => { c.ellipse(...at(u, v), 1.1, 1.1, ramp('#3c3428', '#a89878', '#f0e8d8', '#ffffff')); };
    if (m <= 1) {
      c.ellipse(76, 80, 13 * s, 13 * s, rim, { tex: 0.3 });
      if (m === 0) {
        for (const u of [-6, -1, 4, 8]) { c.line(...at(u, -10), ...at(u, 10), '#4a3420', 255, 2); c.line(...at(u + 2, -7), ...at(u + 2, -1), '#a88660', 140); }
      } else {
        c.ellipse(76, 80, 9.5 * s, 9.5 * s, tone(mix(METAL[1]!, '#05040a', 0.25)), { tex: 0.25 });
        for (let a = 0; a < 6.28; a += 0.785) c.line(...at(Math.cos(a) * 5, Math.sin(a) * 5), ...at(Math.cos(a) * 9, Math.sin(a) * 9), METAL[1]!);
      }
      c.ellipse(76, 80, 4 * s, 4 * s, tone(LEATHER[m]!));
      c.dot(...at(-1.5, -1.5), '#ffffff');
      for (let a = 0; a < 6.28; a += 0.785) rivet(Math.cos(a) * 11.3, Math.sin(a) * 11.3);
    } else {
      c.poly([at(-13, -14), at(0, -16), at(13, -14), at(13, 2), at(9, 12), at(0, 19), at(-9, 12), at(-13, 2)], rim, { round: 4 });
      c.poly([at(-9, -10), at(0, -11.5), at(9, -10), at(9, 1), at(6, 9), at(0, 14), at(-6, 9), at(-9, 1)], tone(CAPE[m]!), { round: 3, tex: 0.2 });
      box(c, ...at(-1.5, -8), ...at(1.5, 10), rim, 1); box(c, ...at(-7, -2.5), ...at(7, 0.5), rim, 1);
      // Engravings in the four fields.
      for (const [u, v] of [[-5, -6], [5, -6], [-4.5, 5], [4.5, 5]]) {
        c.line(...at(u! - 2, v!), ...at(u!, v! - 2), METAL[m]!); c.line(...at(u!, v! - 2), ...at(u! + 2, v!), METAL[m]!);
        c.line(...at(u! + 2, v!), ...at(u!, v! + 2), METAL[m]!); c.line(...at(u!, v! + 2), ...at(u! - 2, v!), METAL[m]!);
      }
      if (m >= 3) { c.glow(...at(0, -1), 6 + (chest ? 1 : 0), METAL[m]!, 0.5); c.ellipse(...at(0, -1), 3, 3, ramp('#3c0818', '#a01c3c', '#ff5b6e', '#ffd0d8')); c.dot(...at(-1, -2), '#ffffff'); }
      for (const [u, v] of [[-11, -12], [11, -12], [0, 16], [-11, 1], [11, 1], [0, -13.8]]) rivet(u!, v!);
    }
  }
  return c.canvas;
}
