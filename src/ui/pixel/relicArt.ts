// The relics in pixels: a shape in three shades for each kind of jewellery, and what plays behind the rarer ones.
import { RARITIES } from '../../game/relics';
import type { RelicKind } from '../../game/relicNames';
import { mix, tone } from './heroArt';
import { Canvas } from './paint.mjs';

export const SLOT_SIZE = 36;
export const SLOT_FRAMES = 24;
export const SLOT_FPS = 8;

const RAINBOW = ['#ff3b5c', '#ffb52e', '#fff15a', '#5fff7a', '#35c8ff', '#b56bff'];
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
type Points = [number, number][];

const ICON = 24;
/** Is this pixel part of a shape? */
type Shape = (x: number, y: number) => boolean;

const oval = (cx: number, cy: number, rx: number, ry: number): Shape => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
/** An oval band `w` pixels wide. */
const hoop = (cx: number, cy: number, rx: number, ry: number, w: number): Shape => {
  const outer = oval(cx, cy, rx, ry), inner = oval(cx, cy, rx - w, ry - w);
  return (x, y) => outer(x, y) && !inner(x, y);
};
const poly = (...points: Points): Shape => (x, y) => {
  let inside = false;
  points.forEach(([ax, ay], i) => {
    const [bx, by] = points.at(i - 1)!;
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  });
  return inside;
};
const line = (ax: number, ay: number, bx: number, by: number, w: number): Shape => (x, y) => {
  const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
  return Math.hypot(ax + (bx - ax) * t - x, ay + (by - ay) * t - y) <= w / 2;
};
const gem = (cx: number, cy: number, rx: number, ry = rx): Shape => (x, y) => Math.abs(x - cx) / rx + Math.abs(y - cy) / ry <= 1;

/** Each kind: the metal it is made of, and the stones set into it. */
const KINDS: Record<RelicKind, { metal: Shape[]; stones: Shape[] }> = {
  ring: { metal: [hoop(11.5, 15, 8, 7.5, 3), poly([7, 8], [16, 8], [14, 11], [9, 11])], stones: [poly([8.5, 2], [14.5, 2], [17.5, 5], [11.5, 10.5], [5.5, 5])] },
  necklace: { metal: [line(3, 2, 6, 9, 2), line(6, 9, 11.5, 13, 2), line(20, 2, 17, 9, 2), line(17, 9, 11.5, 13, 2), gem(11.5, 17.5, 6)], stones: [gem(11.5, 17.5, 3)] },
  bracelet: { metal: [hoop(11.5, 12, 10.5, 8, 3.5)], stones: [gem(11.5, 18.5, 4), oval(4, 15.5, 1.6, 1.6), oval(19, 15.5, 1.6, 1.6)] },
  earring: { metal: [(x, y) => hoop(12, 5.5, 4, 4, 1.8)(x, y) && !(x < 12 && y > 5), line(12, 9.5, 12, 12, 2), poly([11.5, 10], [18, 17], [15.5, 22], [7.5, 22], [5, 17])], stones: [gem(11.5, 17, 3.5)] },
  brooch: { metal: [gem(11.5, 11.5, 3, 11.5), gem(11.5, 11.5, 11.5, 3), line(5, 5, 18, 18, 2.4), line(18, 5, 5, 18, 2.4), oval(11.5, 11.5, 6, 6)], stones: [oval(11.5, 11.5, 3.2, 3.2)] },
  belt: { metal: [(x, y) => (x < 4 || x > 19) && y >= 9 && y <= 15, (x, y) => x >= 4 && x <= 19 && y >= 5 && y <= 19 && !(x >= 7 && x <= 16 && y >= 8 && y <= 16), (x, y) => x >= 7 && x <= 16 && (y === 11 || y === 12)], stones: [gem(11.5, 12, 3.5)] },
  circlet: { metal: [poly([1.5, 19], [1.5, 5.5], [7, 12], [11.5, 3], [16, 12], [21.5, 5.5], [21.5, 19]), (x, y) => x >= 2 && x <= 21 && y >= 18 && y <= 21, oval(2.5, 5, 1.8, 1.8), oval(11.5, 3, 1.8, 1.8), oval(20.5, 5, 1.8, 1.8)], stones: [gem(11.5, 14.5, 3.2)] },
  talisman: { metal: [hoop(11.5, 4, 3.5, 3.5, 1.8), poly([5, 7], [18, 7], [21, 10], [15.5, 20], [11.5, 23], [7.5, 20], [2, 10])], stones: [gem(11.5, 13.5, 4, 5)] },
};

/** A piece of jewellery: three shades, lit from the upper left, with a dark outline. */
export function paintKind(kind: RelicKind, rarity: number): Canvas {
  const c = new Canvas(ICON, ICON);
  const color = rarity === 5 ? '#ffe4f4' : RARITIES[rarity]!.color;
  const stone = rarity === 5 ? '#ff4fa3' : mix(color, '#ffffff', 0.25);
  const shades = (base: string) => [mix(base, '#140a2a', 0.42), base, mix(base, '#ffffff', 0.55)].map(rgb);
  const metal = shades(color), jewel = shades(mix(stone, rarity === 5 ? '#ff4fa3' : '#2a1850', rarity === 5 ? 0 : 0.18));
  const { metal: bands, stones } = KINDS[kind];
  // All but the earring with its hook are the same on both sides: the right half takes its shape from the left, so
  // that no side comes out a pixel wider. The light is still worked out for each side on its own.
  const inside = (shapes: Shape[], x: number, y: number) => {
    const u = kind !== 'earring' && x > 11 ? ICON - 1 - x : x;
    return u >= 0 && y >= 0 && u < ICON && y < ICON && shapes.some((s) => s(u, y));
  };
  const any = (x: number, y: number) => inside(bands, x, y) || inside(stones, x, y);
  for (let y = 0; y < ICON; y++) for (let x = 0; x < ICON; x++) {
    const layer = inside(stones, x, y) ? stones : inside(bands, x, y) ? bands : null;
    if (!layer) {
      if (any(x - 1, y) || any(x + 1, y) || any(x, y - 1) || any(x, y + 1)) c.set(x, y, rgb('#0a0612'));
      continue;
    }
    // A rim towards the light is bright, one away from it dark; a stone also has a dark seam around it.
    const lit = !inside(layer, x - 1, y) || !inside(layer, x, y - 1);
    const shaded = !inside(layer, x + 1, y) || !inside(layer, x, y + 1) || !inside(layer, x + 1, y + 1);
    const seam = layer === bands && (inside(stones, x - 1, y) || inside(stones, x + 1, y) || inside(stones, x, y - 1) || inside(stones, x, y + 1));
    c.set(x, y, (layer === stones ? jewel : metal)[seam || (shaded && !lit) ? 0 : lit && !shaded ? 2 : 1]!);
  }
  // A glint on each stone.
  for (const s of stones) {
    search: for (let y = 0; y < ICON; y++) for (let x = 0; x < ICON; x++) {
      if (s(x, y) && s(x + 1, y + 1) && s(x + 1, y + 2) && s(x, y + 1)) { c.set(x + 1, y + 1, [255, 255, 255]); break search; }
    }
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
