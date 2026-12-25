// The relics in pixels: each kind of jewellery in the colour of its rarity, and what plays behind the rarer ones.
import { RARITIES } from '../../game/relics';
import type { RelicKind } from '../../game/relicNames';
import { mix, tone } from './heroArt';
import { Canvas, ramp } from './paint.mjs';

export const SLOT_SIZE = 36;
export const SLOT_FRAMES = 24;
export const SLOT_FPS = 8;

const RAINBOW = ['#ff3b5c', '#ffb52e', '#fff15a', '#5fff7a', '#35c8ff', '#b56bff'];
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
type Points = [number, number][];

/** A piece of jewellery, 32 pixels square, in the metal of its rarity and set with a stone. */
export function paintKind(kind: RelicKind, rarity: number): Canvas {
  const c = new Canvas(32, 32);
  const color = rarity === 5 ? '#ffd8ee' : RARITIES[rarity]!.color;
  const metal = tone(color), dark = mix(color, '#05040a', 0.55);
  const stone = rarity === 5 ? tone('#ff4fa3') : ramp('#10283c', mix(color, '#05243c', 0.45), mix(color, '#8fe8ff', 0.4), '#ffffff');
  const gem = (x: number, y: number, r: number) => {
    c.poly([[x, y - r], [x + r, y], [x, y + r], [x - r, y]], stone, { round: r });
    c.set(x - 1, y - 1, [255, 255, 255]);
  };
  const ball = (x: number, y: number, r: number) => c.ellipse(x, y, r, r, metal, { round: r });
  /** A band: points along an oval, each a small bead, from angle `from` to `to`. */
  const band = (cx: number, cy: number, rx: number, ry: number, width: number, from = 0, to = 360) => {
    const points: Points = [];
    for (let a = from; a <= to; a += 3) points.push([cx + Math.cos(a / 57.3) * rx, cy + Math.sin(a / 57.3) * ry]);
    // Edge first, so that the beads do not cut into each other.
    for (const [x, y] of points) c.ellipse(x, y, width + 1, width + 1, ramp('#06050c', '#06050c', '#06050c'), { edge: false });
    for (const [x, y] of points) {
      const light = (cx - x) / rx + (cy - y) / ry;
      c.ellipse(x, y, width, width, metal, { edge: false, flat: Math.max(0.1, Math.min(1, 0.55 + light * 0.32)) });
    }
  };
  if (kind === 'ring') {
    band(15.5, 20, 8.5, 8, 2);
    c.poly([[11, 12], [20, 12], [18, 15], [13, 15]], metal, { round: 2 });
    gem(15.5, 8, 6);
  } else if (kind === 'necklace') {
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      for (const x of [3 + 12.5 * t, 28 - 12.5 * t]) ball(x, 3 + Math.sin((t * Math.PI) / 2) * 16, 1.6);
    }
    c.poly([[15.5, 17], [22, 23], [15.5, 30], [9, 23]], metal, { round: 3 });
    gem(15.5, 23, 3.5);
  } else if (kind === 'bracelet') {
    band(15.5, 16, 12, 8.5, 2.6);
    for (const [x, y, r] of [[15.5, 24.5, 4], [6, 21, 2], [25, 21, 2]]) gem(x!, y!, r!);
  } else if (kind === 'earring') {
    band(16, 7, 4.5, 4.5, 1.2, 90, 360);
    c.tube([[16, 11], [16, 13], [16, 14], [16, 16]], 1, 1, metal);
    c.poly([[16, 14], [23, 23], [20, 29], [12, 29], [9, 23]], metal, { round: 4 });
    gem(16, 23, 4.5);
  } else if (kind === 'brooch') {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4, far = i % 2 ? 11 : 15, x = 15.5 + Math.cos(a) * far, y = 15.5 + Math.sin(a) * far;
      const side: Points = [[15.5 - Math.sin(a) * 3.5, 15.5 + Math.cos(a) * 3.5], [x, y], [15.5 + Math.sin(a) * 3.5, 15.5 - Math.cos(a) * 3.5]];
      c.poly(side, metal, { round: 2 });
    }
    ball(15.5, 15.5, 7);
    gem(15.5, 15.5, 4.5);
  } else if (kind === 'belt') {
    for (const [x0, x1] of [[0, 9], [22, 31]]) {
      c.poly([[x0!, 10], [x1!, 10], [x1!, 22], [x0!, 22]], tone(mix(color, '#7a4a20', 0.45)), { round: 3 });
      c.line(x0! + 1, 12, x1! - 1, 12, mix(color, '#ffffff', 0.25));
      c.line(x0! + 1, 20, x1! - 1, 20, dark);
      for (let x = x0! + 2; x < x1!; x += 3) c.set(x, 16, rgb(color));
    }
    c.poly([[7, 5], [24, 5], [26, 8], [26, 24], [24, 27], [7, 27], [5, 24], [5, 8]], metal, { round: 3 });
    c.poly([[12, 11], [19, 11], [19, 21], [12, 21]], tone(dark), { round: 2 });
    gem(15.5, 16, 4);
  } else if (kind === 'circlet') {
    c.poly([[3, 24], [3, 8], [9, 15], [15.5, 3], [22, 15], [28, 8], [28, 24]], metal, { round: 3 });
    c.poly([[2, 22], [29, 22], [29, 27], [2, 27]], metal, { round: 2 });
    for (const [x, y] of [[3, 7], [15.5, 3], [28, 7]]) ball(x!, y!, 2);
    gem(15.5, 17, 4);
    for (const x of [7, 24]) gem(x, 24, 2);
  } else {
    band(15.5, 5, 3, 3, 1);
    c.poly([[7, 9], [24, 9], [27, 13], [21, 27], [15.5, 30], [10, 27], [4, 13]], metal, { round: 4 });
    c.poly([[10, 13], [21, 13], [18, 23], [15.5, 25], [13, 23]], tone(dark), { round: 2 });
    gem(15.5, 18, 4.5);
  }
  return c;
}

/** One frame of what plays behind a relic of rarity 1 and up: glow from the rim, rays, rings and sparks. */
export function paintSlotFx(rarity: number, f: number): Canvas {
  const c = new Canvas(SLOT_SIZE, SLOT_SIZE);
  const own = RARITIES[rarity]!.color, t = f / SLOT_FRAMES, mid = (SLOT_SIZE - 1) / 2;
  const at = (turn: number) => (rarity === 5 ? RAINBOW[Math.floor((((turn % 1) + 1) % 1) * RAINBOW.length)]! : own);
  // Faster and deeper the rarer it is.
  const beat = 0.5 + Math.sin(t * Math.PI * 2 * Math.max(1, rarity - 1)) * 0.5;
  const reach = [0, 4, 5, 6, 8, 9][rarity]!;
  for (let y = 0; y < SLOT_SIZE; y++) for (let x = 0; x < SLOT_SIZE; x++) {
    const rim = Math.min(x, y, SLOT_SIZE - 1 - x, SLOT_SIZE - 1 - y);
    const angle = Math.atan2(y - mid, x - mid) / (Math.PI * 2), dist = Math.hypot(x - mid, y - mid);
    // Rays turn slowly behind the two rarest.
    if (rarity >= 4 && dist > 5 && dist < 22 && ((((angle + t / 4) * 8) % 1) + 1) % 1 < 0.35) {
      c.set(x, y, rgb(at(angle + t / 4 + 0.5)), Math.round((dist > 14 ? 55 : 95) * (rarity === 5 ? 1.35 : 1)));
    }
    // The glow, in a few hard steps with a dithered border between them.
    const step = Math.ceil(((reach - rim) / reach) * 4 + ((x + y) & 1) * 0.6 - 0.3);
    if (step > 0) c.set(x, y, rgb(at(angle + t)), Math.min(230, Math.round(step * (20 + beat * 18))));
    // Mythic: the rainbow runs round the frame.
    if (rarity === 5 && rim < 2) c.set(x, y, rgb(at(angle + t * 2)), rim ? 170 : 255);
  }
  if (rarity === 2) {
    // Rare: now and then a ring spreads from the relic.
    const p = (t * 1) % 1;
    if (p < 0.6) for (let a = 0; a < 360; a += 3) {
      const r = 6 + p * 18;
      c.set(mid + Math.cos(a / 57.3) * r, mid + Math.sin(a / 57.3) * r, rgb(mix(own, '#ffffff', 0.3)), Math.round(150 * (1 - p / 0.6)));
    }
  }
  const sparks: Points = [[28, 7], [6, 21], [24, 23], [11, 5], [31, 16], [17, 27]];
  const light = rarity === 5 ? '#ffffff' : rarity === 4 ? '#fff3c4' : mix(own, '#ffffff', 0.55);
  sparks.slice(0, [0, 0, 0, 2, 6, 6][rarity]!).forEach(([x, y], i) => {
    const p = (t * 2 + i * 0.37) % 1;
    if (p > 0.4) return;
    const size = p < 0.1 || p > 0.3 ? 1 : rarity >= 4 ? 3 : 2;
    for (let k = -size; k <= size; k++) {
      c.set(x + k, y, rgb(light));
      c.set(x, y + k, rgb(light));
    }
    c.set(x, y, [255, 255, 255]);
  });
  return c;
}

/** The big stone that shows when a relic drops. */
export function paintGem(color: string): Canvas {
  const c = new Canvas(24, 28);
  const colors = tone(color);
  c.poly([[11.5, 1], [22, 10], [11.5, 26], [1, 10]], colors, { round: 3 });
  c.poly([[11.5, 1], [16, 10], [11.5, 26], [7, 10]], tone(mix(color, '#ffffff', 0.3)), { round: 3, edge: false });
  c.line(2, 10, 21, 10, mix(color, '#ffffff', 0.55));
  for (const [x, y] of [[9, 6], [8, 7], [9, 7], [10, 7], [9, 8]]) c.set(x!, y!, [255, 255, 255]);
  return c;
}

/** The ring that spreads over the floor when a relic drops. */
export function paintRing(color: string): Canvas {
  const c = new Canvas(60, 16);
  for (let a = 0; a < 360; a += 0.8) {
    const u = Math.cos(a / 57.3), v = Math.sin(a / 57.3);
    c.set(29.5 + u * 29, 7.5 + v * 7, rgb(color));
    c.set(29.5 + u * 27, 7.5 + v * 5.6, rgb(mix(color, '#ffffff', 0.45)), 190);
  }
  return c;
}
