// The hero in pixels, painted in the game because face, hair, skin and seven pieces of gear combine in too many ways
// for finished pictures. Coordinates are those of a 100 by 140 drawing.
import type { GearId } from '../../game/gear';
import { HAIR_COLORS, SKINS, type Look } from '../../game/look';
import { FINE, Fine } from './fine';
import { ramp, type Canvas, type Ramp } from './paint.mjs';

/** Room around the drawing for blade, cloak and glow. */
export const HERO_PAD = 10;
/** The part of the canvas that is given room on screen: blade and hair reach beyond the 100 by 140 of the drawing. */
export const HERO_VIEW = '-10 -9 120 150';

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

// ---- the head, placed pixel by pixel. Its coordinates are fine pixels, across from the middle and down from the
// top of the skull.

/** The middle of the face and the top of the skull, in drawing units. */
const CX = 50, TOP = 3;
type Put = (x: number, y: number, color: string, alpha?: number) => void;

const putter = (c: Fine): Put => (x, y, color, alpha = 255) => {
  const at = channels(color);
  c.canvas.set(CX * FINE + x, TOP * FINE + Math.round(c.dy * FINE) + y, at, alpha);
};

/** Half the width of the face, row by row: a narrow crown, straight cheeks and a jaw that runs into the chin. */
const PROFILE: [number, number][] = [[0, 8], [3, 13], [8, 16], [14, 17], [27, 17], [32, 15], [37, 12], [41, 9], [44, 5]];
const halfWidth = (y: number) => {
  const i = Math.max(1, PROFILE.findIndex(([row]) => row >= y));
  const [y0, w0] = PROFILE[i - 1]!, [y1, w1] = PROFILE[i]!;
  return Math.round(w0 + ((w1 - w0) * (y - y0)) / (y1 - y0));
};

interface Skin { edge: string; shadow: string; shade: string; base: string; light: string }
/** Shades that turn warm in the dark, as skin does. */
const skinTones = (base: string): Skin => ({
  edge: mix(base, '#2a0a10', 0.62), shadow: mix(base, '#5a1c20', 0.36), shade: mix(base, '#8a3428', 0.17), base, light: mix(base, '#fff4e4', 0.16),
});

/** A soft patch of another shade, thinned to every other pixel at its rim. */
function patch(put: Put, cx: number, cy: number, rx: number, ry: number, color: string): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
    if (d < 0.55 || (d < 1.1 && (x + y) & 1)) put(x, y, color);
  }
}

function neckAndFace(c: Fine, skin: Skin): void {
  const put = putter(c);
  // The neck, in the shadow of the chin, with the two cords of its muscles.
  for (let y = 34; y <= 62; y++) {
    const w = y < 53 ? 9 : 9 + Math.round((y - 53) * 0.6);
    for (let x = -w; x <= w; x++) put(x, y, Math.abs(x) === w ? skin.edge : y < 50 - Math.abs(x) * 0.35 ? skin.shadow : x > 4 ? skin.shade : skin.base);
  }
  for (let y = 49; y < 60; y++) { put(-6 + Math.round((y - 50) * 0.35), y, skin.shade); put(5 - Math.round((y - 50) * 0.3), y, skin.shade); }
  // Ears.
  for (const d of [-1, 1]) {
    for (let y = 18; y <= 29; y++) {
      const w = y < 20 || y > 27 ? 2 : 3;
      for (let k = 0; k <= w; k++) put(d * (17 + k), y, k === w ? skin.edge : d > 0 ? skin.shade : skin.base);
    }
    for (let y = 21; y <= 26; y++) put(d * 18, y, skin.shadow);
  }
  for (let y = 0; y <= 44; y++) {
    const w = halfWidth(y);
    for (let x = -w; x <= w; x++) {
      // Light from the upper left: the far side falls into shadow along the cheek and jaw.
      const rim = w - Math.abs(x);
      let color = skin.base;
      if (x > 0 && rim < 4) color = rim < 2 ? skin.shadow : skin.shade;
      else if (x > 0 && rim < 6 && (x + y) & 1) color = skin.shade;
      else if (x < 0 && rim < 2) color = skin.shade;
      if (rim === 0 || y === 44) color = skin.edge;
      put(x, y, color);
    }
  }
  // Forehead, cheekbone, chin.
  patch(put, -5, 12, 8, 4, skin.light);
  patch(put, -10, 27, 4, 2.5, skin.light);
  patch(put, -1, 40.5, 3.5, 1.8, skin.light);
  patch(put, 11, 31, 4, 5, skin.shade);
  patch(put, -12, 33, 2.5, 3.5, skin.shade);
}

function face(c: Fine, look: Look, blink: boolean): void {
  const put = putter(c);
  const base = SKINS[look.skin]!, skin = skinTones(base);
  const hair = HAIR_COLORS[look.hairColor]!, brow = mix(hair, '#140a08', 0.5), browSoft = mix(brow, base, 0.45);
  const iris = ['#3f6a9c', '#4f7a42', '#70461f', '#35727c', '#55649a', '#8a5a26'][(look.hairColor + look.face) % 6]!;
  const lash = mix(base, '#140608', 0.82), white = mix('#f2ecea', base, 0.22);
  const kind = look.face, fierce = kind === 3, happy = kind === 2;

  for (const d of [-1, 1]) {
    const e = d * 8;
    // The hollow under the brow.
    for (let x = -5; x <= 5; x++) { put(e + x, 19, skin.shade); if (Math.abs(x) < 4) put(e + x, 18, skin.shade, 150); }
    // Brows: \`u\` runs from the nose outwards.
    for (let u = -4; u <= 5; u++) {
      const arch = fierce ? (u < 0 ? 2 : u < 2 ? 1 : -1) : kind === 1 ? 1 : u > 3 ? 1 : u > 0 ? -1 : 0;
      put(e + d * u, 16 + arch, u > 3 ? browSoft : brow);
      put(e + d * u, 17 + arch, u < 2 ? brow : browSoft);
      if (fierce && u < 0) put(e + d * u, 18 + arch, brow);
    }
    if (blink) {
      for (let x = -4; x <= 4; x++) put(e + x, Math.abs(x) > 2 ? 22 : 23, lash);
      for (let x = -3; x <= 3; x++) put(e + x, 21, skin.shade);
      continue;
    }
    const narrow = fierce || happy;
    // The upper lid, heavier towards the outer corner.
    for (let x = -3; x <= 3; x++) put(e + x, 20 + (narrow ? 1 : 0), lash);
    put(e + d * 4, 21, lash); put(e - d * 4, 22, skin.shadow);
    for (let x = -2; x <= 2; x++) put(e + x, 19 + (narrow ? 1 : 0), skin.shadow, 120);
    for (let y = narrow ? 22 : 21; y <= 23; y++) {
      for (let x = -3; x <= 3; x++) {
        if (y === 23 && Math.abs(x) > 2) continue;
        const inIris = x >= -1 && x <= 1;
        put(e + x, y, inIris ? (x === 0 && y === 22 ? '#0c0608' : y === 23 ? mix(iris, '#ffffff', 0.18) : mix(iris, '#05040a', y === 21 ? 0.5 : 0.2)) : y === 21 ? mix(white, '#3a2030', 0.25) : white);
      }
    }
    put(e - 1, 22, '#ffffff');
    // The lower lid and the fold beneath it.
    for (let x = -2; x <= 2; x++) put(e + x, 24, mix(skin.shadow, base, 0.3));
    if (happy) for (let x = -3; x <= 3; x++) put(e + x, 26, skin.shade);
  }

  // Nose: the shaded side of the bridge, the tip and the nostrils.
  for (let y = 19; y <= 28; y++) put(2, y, skin.shade);
  for (let y = 23; y <= 28; y++) put(-1, y, skin.light, 140);
  put(3, 29, skin.shade); put(-1, 29, skin.light); put(0, 29, skin.light); put(3, 30, skin.shadow);
  put(-3, 30, skin.shade); put(-2, 31, skin.shadow); put(2, 31, skin.shadow);
  for (let x = -1; x <= 2; x++) put(x, 31, skin.shade);
  for (let x = -1; x <= 1; x++) put(x, 33, skin.shade, 170);

  const lip = mix(base, '#9a2c34', 0.48), line = mix(base, '#3a0c14', 0.7);
  if (happy) {
    // An open smile with the upper teeth.
    for (let x = -6; x <= 6; x++) put(x, Math.abs(x) > 4 ? 34 : 35, line);
    for (let x = -4; x <= 4; x++) put(x, 36, mix('#f4eee8', base, 0.15));
    for (let x = -3; x <= 3; x++) put(x, 37, mix('#4a1018', base, 0.1));
    for (let x = -3; x <= 3; x++) put(x, 38, lip);
    for (let x = -1; x <= 1; x++) put(x, 39, mix(lip, '#ffffff', 0.25));
  } else {
    const corner = kind === 0 || kind === 5 ? -1 : fierce ? 1 : 0;
    for (let x = -5; x <= 5; x++) put(x, 35 + (Math.abs(x) > 3 ? corner : 0), line);
    for (let x = -2; x <= 2; x++) put(x, 34, x === 0 ? skin.shade : mix(lip, base, 0.35));
    for (let x = -3; x <= 3; x++) put(x, 36, lip);
    for (let x = -2; x <= 0; x++) put(x, 37, mix(lip, '#ffd8d0', 0.3));
    put(1, 37, lip); put(2, 37, lip);
  }
  for (let x = -3; x <= 3; x++) put(x, 39 + (happy ? 1 : 0), skin.shade);

  if (fierce) {
    // Stubble along jaw and lip.
    const stubble = mix(base, mix(hair, '#141018', 0.6), 0.45);
    for (let y = 30; y <= 43; y++) for (let x = -halfWidth(y) + 2; x <= halfWidth(y) - 2; x++) {
      const mouth = Math.abs(x) < 7 && y > 33 && y < 39, cheek = y < 36 && Math.abs(x) < 11;
      if (!mouth && !cheek && (x * 3 + y * 5) % 4 === 0) put(x, y, stubble, 190);
    }
  }
  if (kind === 4) {
    const scar = mix(base, '#7a1c2c', 0.6), pale = mix(base, '#ffd0c8', 0.5);
    for (let y = 11; y <= 32; y++) {
      if (y >= 20 && y <= 24 && !blink) continue;
      const x = 11 - Math.round((y - 11) * 0.28);
      put(x, y, scar); put(x + 1, y, pale);
      if (y % 5 === 0) { put(x - 2, y, scar, 180); put(x + 3, y + 1, scar, 180); }
    }
  }
  if (kind === 5) {
    const spot = mix(base, '#7a3a10', 0.5);
    for (const [x, y] of [[-12, 26], [-10, 28], [-7, 27], [-9, 26], [-5, 29], [-13, 29], [-3, 26], [3, 26], [6, 28], [9, 26], [12, 28], [8, 29], [11, 25], [-11, 31], [10, 31]]) put(x!, y!, spot);
  }
}

// ---- hair, lock by lock

interface Hair { deep: string; dark: string; base: string; light: string; shine: string }
const hairTones = (c: string): Hair => ({
  deep: mix(c, '#0a0610', 0.66), dark: mix(c, '#0a0610', 0.36), base: mix(c, '#0a0610', 0.08), light: mix(c, '#ffffff', 0.14), shine: mix(c, '#fff8e8', 0.34),
});

/** One lock: from the root over a bend to its tip, \`r\` thick at the root and running to a point. */
type Lock = [x0: number, y0: number, mx: number, my: number, x1: number, y1: number, r: number];

/** A head of hair is painted as one mass: its locks and scalp go onto a sheet first, which then gets a single
 *  outline, so that the locks do not look like ropes lying side by side. */
type Sheet = Map<number, [x: number, y: number, color: string]>;
const stamp = (sheet: Sheet, x: number, y: number, color: string) => sheet.set((y + 512) * 1024 + x + 512, [x, y, color]);
const has = (sheet: Sheet, x: number, y: number) => sheet.has((y + 512) * 1024 + x + 512);

function lock(sheet: Sheet, h: Hair, [x0, y0, mx, my, x1, y1, r]: Lock, drift = 0): void {
  const at = (t: number): [number, number] => {
    const s = 1 - t;
    return [s * s * x0 + 2 * s * t * mx + t * t * (x1 + drift), s * s * y0 + 2 * s * t * my + t * t * y1];
  };
  const width = (t: number) => Math.max(0.3, r * (1 - t * t * 0.95));
  const steps = Math.ceil(Math.hypot(mx - x0, my - y0) + Math.hypot(x1 - mx, y1 - my)) * 2;
  // Threads lie across the width of the lock: where each runs and how far along it can be seen.
  const threads: [across: number, color: string, from: number, to: number][] = [
    [1, h.dark, 0.12, 1], [0.45, h.light, 0.1, 0.8], [0.15, h.shine, 0.24, 0.5], [-0.2, h.dark, 0.45, 0.95], [-0.55, h.light, 0.3, 0.62],
  ];
  const line: { x: number; y: number; nx: number; ny: number; t: number }[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, [x, y] = at(t), [u, v] = at(t + 0.01), long = Math.hypot(u - x, v - y) || 1;
    let nx = (v - y) / long, ny = -(u - x) / long;
    // The threads count from the lit side, up and left, to the shaded one.
    if (nx + ny > 0) { nx = -nx; ny = -ny; }
    line.push({ x, y, nx: -nx, ny: -ny, t });
  }
  for (const p of line) {
    const w = width(p.t);
    for (let v = Math.floor(p.y - w); v <= p.y + w; v++) for (let u = Math.floor(p.x - w); u <= p.x + w; u++) {
      if ((u - p.x) ** 2 + (v - p.y) ** 2 <= w * w + 0.3) stamp(sheet, u, v, h.base);
    }
  }
  for (const [across, color, from, to] of threads) for (const p of line) {
    if (p.t < from || p.t > to) continue;
    const k = width(p.t) * across;
    stamp(sheet, Math.round(p.x + p.nx * k), Math.round(p.y + p.ny * k), color);
  }
}

/** The hair lying on the skull, under the locks: from the crown down to \`sides\` beside the face. */
function cap(sheet: Sheet, h: Hair, hairline: number, sides: number): void {
  for (let y = -4; y <= sides; y++) {
    const w = y < 8 ? Math.round(19 * Math.sqrt(Math.max(0, 1 - ((8 - y) / 13) ** 2))) : 19;
    for (let x = -w; x <= w; x++) {
      if (y > hairline + Math.abs(x) * 0.12 && Math.abs(x) < halfWidth(Math.min(y, 44)) - 2) continue;
      stamp(sheet, x, y, (x * 5 + y * 3) % 7 === 0 || x > 11 ? h.dark : h.base);
    }
  }
}

function lay(put: Put, sheet: Sheet, h: Hair): void {
  for (const [x, y] of sheet.values()) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!has(sheet, x + dx!, y + dy!)) put(x + dx!, y + dy!, h.deep);
  }
  for (const [x, y, color] of sheet.values()) put(x, y, color);
}

/** Per hairstyle, in the order of HAIRSTYLES: what falls behind the body and what lies on the head. */
const HAIR: { back?: Lock[]; scalp: [hairline: number, sides: number]; front: Lock[]; tie?: boolean }[] = [
  {
    scalp: [8, 22],
    front: [
      [6, 0, -8, -10, -21, 6, 5], [10, 1, 20, -6, 21, 14, 5], [-6, 0, -20, -2, -20, 18, 5], [12, 4, 22, 8, 19, 24, 4],
      [-12, 4, -21, 12, -17, 25, 3.5], [2, -2, -4, -9, -17, -1, 4.5], [2, -2, 14, -10, 19, 2, 4.5],
      [8, 0, 0, -2, -15, 14, 5], [9, 1, 2, 3, -8, 16, 4], [10, 0, 8, 2, 1, 13, 3.5], [9, 0, 17, 1, 17, 17, 4],
      [-2, -1, -12, -3, -18, 9, 3.5], [5, -3, -1, -8, -10, -6, 3],
    ],
  },
  {
    scalp: [8, 20],
    front: [
      [-10, 4, -20, 2, -25, 12, 5], [10, 4, 20, 2, 24, 13, 5], [-8, 2, -18, -10, -24, -5, 5.5], [8, 2, 19, -10, 24, -3, 5.5],
      [-4, 1, -10, -14, -14, -15, 6], [5, 1, 12, -14, 16, -12, 6], [0, 1, 0, -12, -2, -20, 6],
      [-6, 6, -14, 4, -18, 18, 4], [8, 5, 17, 6, 19, 19, 4], [-2, 4, -5, 2, -11, 15, 4], [3, 4, 2, 5, -2, 13, 3.5], [6, 4, 10, 4, 10, 14, 3.5],
    ],
  },
  {
    back: [
      [-6, 2, -30, 20, -24, 92, 9], [6, 2, 30, 20, 25, 90, 9], [-4, 4, -22, 34, -14, 86, 8], [4, 4, 22, 34, 15, 88, 8],
      [-10, 6, -30, 38, -31, 78, 5], [10, 6, 30, 38, 32, 76, 5], [0, 6, -4, 40, -6, 72, 9], [0, 6, 6, 40, 8, 74, 9],
    ],
    scalp: [7, 24],
    front: [
      [2, -3, -18, -4, -20, 34, 5.5], [2, -3, 20, -2, 20, 36, 5.5], [1, 0, -13, 4, -17, 24, 4], [3, 0, 16, 4, 17, 26, 4],
      [-14, 10, -24, 36, -19, 66, 4.5], [14, 10, 24, 36, 20, 64, 4.5], [-17, 20, -19, 38, -25, 56, 3],
    ],
  },
  {
    back: [
      [14, 4, 36, 6, 30, 44, 8], [16, 8, 34, 24, 26, 66, 7], [18, 8, 40, 30, 36, 60, 4.5], [14, 10, 26, 30, 22, 52, 5],
    ],
    scalp: [9, 20],
    front: [
      [-8, 4, -2, -8, 18, 4, 5], [-12, 8, -10, -6, 12, -1, 5], [-14, 10, -20, 0, -4, -4, 4], [4, 0, 16, -2, 19, 12, 4.5],
      [-12, 8, -21, 12, -17, 27, 3], [-10, 7, -13, 14, -19, 34, 1.8], [-8, 6, 2, 3, 16, 9, 3.5],
    ],
    tie: true,
  },
  {
    back: [[-8, 4, -30, 16, -20, 50, 8], [8, 4, 30, 16, 20, 50, 8], [0, 6, -8, 30, -10, 46, 9], [0, 6, 8, 30, 10, 46, 9]],
    scalp: [10, 26],
    front: [
      [-4, -2, -22, 0, -20, 42, 6], [4, -2, 23, 0, 20, 42, 6], [-10, 6, -21, 20, -15, 44, 4], [10, 6, 21, 20, 15, 44, 4],
      [-8, -1, -16, 2, -13, 16, 4.5], [-2, -2, -9, 1, -7, 17, 4.5], [3, -2, 0, 2, 0, 17, 4], [7, -2, 9, 1, 8, 17, 4.5], [10, -1, 17, 3, 14, 16, 4],
    ],
  },
  {
    scalp: [8, 20],
    front: [
      [4, 0, -6, -4, -13, 8, 3], [8, 1, 0, 0, -6, 10, 2.5], [8, -1, 14, -2, 17, 9, 2.5], [0, -2, -10, -5, -17, 8, 3],
      [2, -3, 10, -6, 16, 1, 2.5], [-6, -1, -14, 0, -17, 14, 2], [11, 3, 14, 6, 17, 16, 2], [3, 0, 2, 2, 1, 9, 2],
    ],
  },
];

/** The hero as dressed right now. `t` is the look of each piece, 0 to 4; a level of 0 means it is not worn.
 *  `f` is the frame of the idle loop. */
export function paintHero(gear: Record<GearId, number>, t: Record<GearId, number>, look: Look, f = 0): Canvas {
  const c = new Fine(HERO_PAD);
  // The body is drawn larger than its coordinates say, which sets the head in proportion.
  c.stretch = { x: 1.14, y: 1.15, ground: 133 };
  const turn = (f / HERO_FRAMES) * Math.PI * 2;
  // The chest rises and falls, the head a moment later; cloak and hair drift.
  const chest = Math.sin(turn * 2) > 0.3 ? 0.5 : 0, head = Math.sin(turn * 2 - 0.9) > 0.3 ? 0.5 : 0;
  const sway = Math.sin(turn) * 1.5, blink = f === 12;
  const skin = tone(SKINS[look.skin]!), flesh = skinTones(SKINS[look.skin]!), locks = hairTones(HAIR_COLORS[look.hairColor]!), hair = HAIR[look.hair]!;
  const put = putter(c);
  /** Long hair swings with the cloak, the more the further down it ends. */
  const hang = (l: Lock) => (l[5] > 40 ? Math.round(sway * ((l[5] - 30) / 40) * 2) : 0);
  c.ellipse(50, 133, 30, 5, ramp('#000000', '#000000', '#000000'), { edge: false, alpha: 100 });

  c.dy = chest;
  if (gear.cloak > 0) {
    const n = t.cloak, cape = tone(CAPE[n]!), fold = mix(CAPE[n]!, '#05040a', 0.45), shine = mix(CAPE[n]!, '#ffffff', 0.22);
    const wide = 20 - n * 3, low = 118 + n * 3;
    c.dy = 0;
    c.poly([[36, 46], [25, 74], [wide + sway, low], [28 + sway, low - 7], [34 + sway, low - 6], [50 + sway, low + 4], [66 + sway, low - 6], [72 + sway, low - 7], [100 - wide + sway, low], [75, 74], [64, 46]], cape, { round: 8, tex: 0.3, grain: 6 });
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
  const behind: Sheet = new Map();
  for (const l of hair.back ?? []) lock(behind, locks, l, hang(l));
  lay(put, behind, locks);

  // Legs, then boots or plain shoes. They stand still.
  c.dy = 0;
  const trousers = tone('#3a3f55'), crease = mix('#3a3f55', '#05040a', 0.45);
  for (const d of [-1, 1]) {
    const x = (v: number) => 50 + d * v;
    c.poly([[x(0.5), 76], [x(11.5), 76], [x(11), 92], [x(9), 103], [x(10.5), 112], [x(8.5), 126], [x(3.5), 126], [x(3), 112], [x(3), 102], [x(1), 90]], trousers, { round: 4, tex: 0.25, grain: 3 });
    c.line(x(6), 80, x(5.5), 100, crease); c.line(x(3.5), 101, x(8.5), 104, crease); c.line(x(4), 106, x(8), 105, crease); c.line(x(7), 110, x(6), 122, crease);
    c.line(x(4), 84, x(3.5), 96, mix('#3a3f55', '#ffffff', 0.2), 140);
  }
  if (gear.boots > 0) {
    const n = t.boots, leather = tone(LEATHER[n]!), metal = tone(METAL[n]!), top = 112 - n * 3.5;
    const stitch = mix(LEATHER[n]!, '#ffffff', 0.45), seam = mix(LEATHER[n]!, '#05040a', 0.45);
    for (const d of [-1, 1]) {
      const x = (v: number) => 50 + d * v;
      c.poly([[x(2), top], [x(11.5), top], [x(9.5), 117], [x(9.5), 125], [x(14.5), 129], [x(14.5), 133], [x(2), 133], [x(2.5), 120]], leather, { round: 4, tex: 0.3 });
      box(c, x(2), 131.5, x(14.5), 133.5, tone(mix(LEATHER[n]!, '#05040a', 0.45)), 1);
      box(c, x(1.5), top, x(12), top + 3, tone(mix(LEATHER[n]!, '#ffffff', 0.18)), 1);
      for (let v = 3; v < 11; v += 1.5) c.dot(x(v), top + 1.5, stitch);
      c.line(x(10), 127, x(14), 129.5, seam); c.line(x(3), 126, x(10), 126, seam);
      if (n <= 1) for (let y = top + 5; y < 121; y += 3) { c.line(x(4.5), y, x(8), y + 1.5, stitch); c.line(x(8), y, x(4.5), y + 1.5, stitch); }
      if (n >= 2) { box(c, x(2.5), top + 5, x(10.5), top + 7, metal, 1); c.dot(x(6.5), top + 6, '#ffffff'); box(c, x(3), 121, x(9.5), 123, metal, 1); }
      if (n >= 3) {
        c.poly([[x(11), top + 8], [x(18), top + 2], [x(15), top + 8], [x(20), top + 8.5], [x(15), top + 10.5], [x(17), top + 13], [x(11), top + 12.5]], metal, { round: 2 });
        c.line(x(12), top + 10, x(17), top + 7.5, seam);
      }
      if (n >= 4) c.ellipse(x(6.5), 122, 1.5, 1.5, ramp('#3c0818', '#a01c3c', '#ff5b6e', '#ffd0d8'));
    }
  } else {
    const shoe = tone('#5a4636');
    c.poly([[40.5, 123], [47, 123], [48, 133], [36, 133], [36.5, 129]], shoe, { round: 3 });
    c.poly([[53, 123], [59.5, 123], [63.5, 129], [64, 133], [52, 133]], shoe, { round: 3 });
    for (const x of [44, 56]) c.line(x - 2, 126, x + 2, 126, '#2a1c10');
  }

  // Neck, arms and coat.
  c.dy = head;
  neckAndFace(c, flesh);
  c.dy = chest;
  const n = t.coat, coat = tone(COAT[n]!), dark = mix(COAT[n]!, '#05040a', 0.5), hi = mix(COAT[n]!, '#ffffff', 0.28), metal = tone(METAL[n]!);
  const hem = [88, 93, 99, 106, 112][n]!;
  for (const d of [-1, 1]) {
    const x = (v: number) => 50 + d * v;
    // Upper arm and forearm, bent a little at the elbow.
    c.poly([[x(12), 45], [x(19), 48], [x(23), 66], [x(17), 69], [x(11), 56]], coat, { round: 4, tex: 0.2, grain: 3 });
    c.poly([[x(17), 64], [x(23), 63], [x(26), 82], [x(20.5), 83]], coat, { round: 3, tex: 0.2, grain: 3 });
    c.line(x(17), 64, x(22), 67, dark); c.line(x(16), 61, x(19), 62, dark); c.line(x(14), 52, x(17), 60, dark, 150); c.line(x(20), 68, x(23), 79, hi, 130);
    // The cuff.
    c.poly([[x(19.5), 79], [x(26), 77.5], [x(27), 82], [x(20.5), 83.5]], tone(n === 0 ? '#a89c84' : n >= 2 ? METAL[n]! : mix(COAT[n]!, '#05040a', 0.3)), { round: 2 });
  }
  c.poly([[37, 45], [45, 42.5], [50, 46], [55, 42.5], [63, 45], [65, 53], [60, 66], [59.5, 74], [63 + n * 2, hem], [52.5, hem - 5], [50, 78], [47.5, hem - 5], [37 - n * 2, hem], [40.5, 74], [40, 66], [35, 53]], coat, { round: 7, tex: 0.22, grain: 4 });
  // Folds under the arms, at the waist and down the skirt.
  for (const [x0, y0, x1, y1] of [[38, 54, 42, 64], [62, 54, 58, 64], [42, 66, 47, 70], [58, 66, 53, 70], [42, 79, 39 - n, hem - 3], [58, 79, 61 + n, hem - 3], [46, 80, 45, hem - 7], [54, 80, 55, hem - 7]]) {
    c.line(x0!, y0!, x1!, y1!, dark, 255, 2); c.line(x0! + 1, y0!, x1! + 1, y1!, hi, 100);
  }
  // The chest, split by a shadow.
  c.line(40, 55, 46, 58, dark, 180); c.line(60, 55, 54, 58, dark, 180); c.line(50, 57, 50, 72, dark, 140);
  c.poly([[45.5, 43.5], [54.5, 43.5], [50, 56]], tone('#e8e0cf'), { round: 2 });
  // The collar stands up and folds open.
  for (const d of [-1, 1]) {
    const x = (v: number) => 50 + d * v;
    c.poly([[x(4.5), 39], [x(9), 43], [x(7), 47], [x(0.5), 57], [x(2.5), 47]], tone(mix(COAT[n]!, '#ffffff', 0.1)), { round: 2 });
    c.line(x(4.5), 39, x(2.5), 47, dark); c.line(x(2.5), 47, x(0.5), 57, dark);
  }
  if (n <= 1) for (const y of [49, 52]) { const w = (56 - y) * 0.3; c.line(50 - w, y, 50 + w, y + 1.5, '#8a6a48'); c.line(50 + w, y, 50 - w, y + 1.5, '#8a6a48'); }
  if (n === 0) {
    // A patch, sewn on by hand.
    box(c, 54, 61, 59, 66, tone('#a89470'), 1);
    for (let v = 54.5; v < 59; v += 1.5) { c.dot(v, 60.5, '#4a3420'); c.dot(v, 66.5, '#4a3420'); }
  }
  if (n === 1) {
    for (let y = 50; y < 70; y += 2.5) { c.dot(40, y, hi); c.dot(60, y, hi); }
    c.poly([[38, 50], [41, 47], [62, 69], [59, 72]], tone('#3a2a1c'), { round: 2 });
    box(c, 48.5, 58, 52.5, 62, tone('#c0a060'), 1);
  }
  if (n >= 2) for (let y = 60; y < 71; y += 1.5) for (let x = 43 + (y % 3 ? 0.5 : 0); x < 58; x += 1.5) { c.dot(x, y, hi); c.dot(x + 0.5, y + 0.5, dark); }
  box(c, 40, 72, 60, 78, tone('#3a2a1c'), 2);
  for (let x = 42; x < 46; x += 2) { c.dot(x, 75, '#c0a060'); c.dot(100 - x, 75, '#c0a060'); }
  box(c, 47, 71.5, 53, 78.5, metal, 2); box(c, 48.5, 73.5, 51.5, 76.5, tone('#2b2118'), 1); c.line(50, 72, 50, 76, METAL[n]!);
  // A pouch at the hip.
  c.poly([[40, 78], [45, 78], [46, 83], [44, 85.5], [41, 85.5], [39, 83]], tone('#6b4a2e'), { round: 2 });
  c.line(40, 80.5, 45, 80.5, '#2a1c10'); c.dot(42.5, 81.5, '#d4a42c');
  if (n >= 2) for (const d of [-1, 1]) {
    const x = (v: number) => 50 + d * v;
    // Pauldrons of overlapping plates.
    c.poly([[x(9), 44], [x(18), 43.5], [x(22), 49], [x(21.5), 54], [x(11), 51]], metal, { round: 4 });
    c.poly([[x(13), 51], [x(22), 53], [x(21), 58], [x(14), 56]], metal, { round: 3 });
    c.line(x(11), 47.5, x(20), 51, mix(METAL[n]!, '#05040a', 0.55)); c.line(x(11), 45.5, x(18), 45, mix(METAL[n]!, '#ffffff', 0.55));
    c.line(x(14), 54, x(21), 55.5, mix(METAL[n]!, '#05040a', 0.55));
    for (const [u, v] of [[11.5, 49], [16, 51], [19.5, 52.5]]) c.dot(x(u!), v!, '#ffffff');
    if (n >= 3) { c.poly([[x(16), 44], [x(23), 37], [x(21), 49]], metal, { round: 2 }); c.poly([[x(20), 48], [x(27), 45], [x(22), 53]], metal, { round: 2 }); }
  }
  if (n === 3) for (let y = 61.5; y <= 68; y += 3) { c.line(43, y, 50, y + 2.5, '#e0606c'); c.line(50, y + 2.5, 57, y, '#e0606c'); }
  if (n === 4) {
    const gold = '#ffd166', shade = '#a8781c';
    for (const d of [-1, 1]) {
      const x = (v: number) => 50 + d * v;
      c.line(x(10), 79, x(17.5), hem - 1, gold, 255, 2); c.line(x(8.5), 79, x(16), hem - 1, shade);
      c.line(x(3), hem - 6, x(17), hem - 1, gold, 255, 2);
      c.line(x(8), 47, x(9.5), 70, gold);
      // Filigree on the skirt.
      for (const [u, v] of [[7, 87], [9, 93], [8, 99]]) { c.line(x(u! - 1.5), v!, x(u!), v! - 1.5, shade); c.line(x(u!), v! - 1.5, x(u! + 1.5), v!, gold); c.line(x(u! + 1.5), v!, x(u!), v! + 1.5, shade); c.line(x(u!), v! + 1.5, x(u! - 1.5), v!, gold); c.dot(x(u!), v!, '#fff8d0'); }
    }
    c.line(50, 79, 50, hem - 7, gold);
    c.glow(50, 66, 6 + (chest ? 1.5 : 0), '#8fe8ff', 0.7);
    c.poly([[50, 62.5], [53.5, 66], [50, 69.5], [46.5, 66]], ramp('#0c3c5c', '#2c90c0', '#8fe8ff', '#ffffff'), { round: 2 });
    c.dot(49, 65, '#ffffff'); c.dot(49.5, 65, '#ffffff');
  }
  if (gear.cloak > 0) {
    for (const d of [-1, 1]) { c.ellipse(50 + d * 8.5, 45.5, 2.2, 2.2, tone(METAL[t.cloak]!)); c.dot(50 + d * 8.5 - 1, 44.5, '#ffffff'); }
    c.line(43.5, 45.5, 56.5, 45.5, METAL[t.cloak]!);
  }

  // Hands, with gloves over them.
  for (const d of [-1, 1]) {
    const x = 50 + d * 23.5, hand = gear.gloves > 0 ? tone(LEATHER[t.gloves]!) : skin;
    const fold = mix(gear.gloves > 0 ? LEATHER[t.gloves]! : SKINS[look.skin]!, '#05040a', 0.45);
    if (d > 0) {
      c.poly([[x - 3, 82], [x + 3, 82], [x + 4, 87], [x + 2.5, 92], [x - 2, 92], [x - 3.5, 87]], hand, { round: 2 });
      c.ellipse(x - d * 3.5, 85.5, 1.3, 2.6, hand);
      for (const u of [-1.5, 0, 1.5]) c.line(x + u, 87.5, x + u, 91.5, fold);
    }
    if (gear.gloves > 0) {
      const cuff = tone(t.gloves >= 1 ? METAL[t.gloves]! : mix(LEATHER[0]!, '#ffffff', 0.2));
      c.poly([[x - d * 4 - 1, 79], [x + d * 2, 77], [x + d * 4.5, 81], [x - d * 2, 83.5]], cuff, { round: 2 });
      if (t.gloves >= 2) c.ellipse(x + d * 0.5, 85, 1.4, 1.4, tone(METAL[t.gloves]!));
    }
  }

  // The head's features, then the hair over it.
  c.dy = head;
  face(c, look, blink);
  const over: Sheet = new Map();
  cap(over, locks, hair.scalp[0], hair.scalp[1]);
  for (const l of hair.front) lock(over, locks, l, hang(l));
  lay(put, over, locks);
  if (hair.tie) for (let y = 3; y <= 10; y++) for (let x = 15; x <= 21; x++) put(x, y, x === 15 || y === 3 ? '#e8606c' : x === 21 || y === 10 ? '#6a1420' : '#c23b4a');

  c.dy = chest - 8;
  if (gear.charm > 0) {
    const m = t.charm, stone = tone(METAL[m]!);
    for (let k = 0; k <= 5; k++) for (const d of [-1, 1]) c.ellipse(50 + d * 6 * (1 - k / 5.5), 53 + k * 1.3, 0.8, 0.8, stone, { edge: false, bias: k % 2 ? 0.3 : -0.1 });
    if (m >= 3) c.glow(50, 65, 9 + (head ? 1.5 : 0), METAL[m]!, 0.55);
    c.poly([[50, 59], [55, 64], [50, 71], [45, 64]], stone, { round: 3 });
    c.poly([[50, 61.5], [52.5, 64], [50, 67.5], [47.5, 64]], tone(mix(METAL[m]!, '#ffffff', 0.25)), { edge: false, round: 2 });
    c.dot(48, 63, '#ffffff'); c.dot(48.5, 63, '#ffffff'); c.dot(48, 63.5, '#ffffff');
  }

  c.dy = chest;
  if (gear.journal > 0) {
    const m = t.journal, at = (u: number, v: number): [number, number] => [56 + u * 0.99 - v * 0.14, 76 + u * 0.14 + v * 0.99];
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
    const at = (u: number, v: number): [number, number] => [25.6 + u * 0.914 + v * 0.407, 84.5 - u * 0.407 + v * 0.914];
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
    // The wrist comes down behind the guard, from the cuff into the side of the fist.
    const bare = gear.gloves > 0 ? LEATHER[t.gloves]! : SKINS[look.skin]!, hand = gear.gloves > 0 ? tone(bare) : skin, fold = mix(bare, '#05040a', 0.45);
    c.poly([[25.5, 81], [30, 80], [31, 87], [27.5, 89]], hand, { round: 2 });
    c.tube([at(0, -1), at(0, 3), at(0, 7), at(0, 11)], 2.2, 2.2, tone('#3a2a1c'));
    for (const v of [9.5, 11]) c.line(...at(-2, v), ...at(2, v - 1.5), '#8a6a48');
    c.ellipse(...at(0, 12.5), 3, 3, tone(METAL[m]!));
    c.dot(...at(-1, 11.5), '#ffffff');
    // A fist around the grip, right under the guard: four fingers across it and the thumb over the top.
    c.poly([at(-3.5, 0), at(2.5, -0.5), at(4.5, 2.5), at(4, 7.5), at(1.5, 9), at(-3, 8.5), at(-4.5, 6.5), at(-4.5, 2)], hand, { round: 2.5 });
    for (const v of [2.6, 4.7, 6.8]) c.line(...at(-4, v), ...at(1.2, v), fold);
    c.tube([at(3.4, 3.5), at(3.2, 1), at(1, 0.6), at(-1.8, 1.2)], 1.5, 1.2, hand);
    if (gear.gloves > 0 && t.gloves >= 2) c.ellipse(...at(2.6, 5.5), 1.3, 1.3, tone(METAL[t.gloves]!));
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
