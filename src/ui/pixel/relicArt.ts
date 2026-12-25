// The relics in pixels: a plain shape for each kind of jewellery, and what plays behind the rarer ones.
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

// Plain shapes of sixteen pixels square: '#' is the relic, 'o' a light spot on its stone. The outline is added.
const KINDS: Record<RelicKind, string[]> = {
  ring: ['', '', '.....######.....', '....##oo####....', '....########....', '...####..####...', '...##......##...', '..##........##..', '..##........##..', '...##......##...', '...###....###...', '.....######.....'],
  necklace: ['', '..#..........#..', '..#..........#..', '..#..........#..', '...#........#...', '....#......#....', '.....#....#.....', '......#..#......', '.......##.......', '......#oo#......', '.....##o###.....', '......####......', '.......##.......'],
  bracelet: ['', '', '', '.....######.....', '...###....###...', '..##........##..', '..#..........#..', '..##........##..', '..####....####..', '...####oo####...', '.....##oo##.....', '.......##.......'],
  earring: ['', '......####......', '.....##..##.....', '..........#.....', '.........##.....', '........##......', '.......##.......', '......####......', '.....#oo###.....', '....##o#####....', '....########....', '.....######.....', '......####......'],
  brooch: ['', '.......##.......', '.......##.......', '...##..##..##...', '...###.##.###...', '....########....', '.....##oo##.....', '.#####oo######..', '.##############.', '.....######.....', '....########....', '...###.##.###...', '...##..##..##...', '.......##.......'],
  belt: ['', '', '', '', '....########....', '....#......#....', '#####..oo..#####', '#####..##..#####', '#####..##..#####', '....#......#....', '....########....'],
  circlet: ['', '', '', '.......##.......', '..#....##....#..', '..##..####..##..', '..###.####.###..', '..############..', '..#####oo#####..', '..############..', '', '..############..'],
  talisman: ['', '......####......', '......#..#......', '......####......', '...##########...', '...##########...', '...####oo####...', '....###oo###....', '....########....', '.....######.....', '......####......', '.......##.......'],
};

/** A piece of jewellery, flat in the colour of its rarity with a dark outline. */
export function paintKind(kind: RelicKind, rarity: number): Canvas {
  const c = new Canvas(16, 16);
  // Paler than the glow behind it, so that it stands out.
  const color = rarity === 5 ? '#ffffff' : mix(RARITIES[rarity]!.color, '#ffffff', 0.3);
  const on = (x: number, y: number) => (KINDS[kind][y]?.[x] ?? '.') !== '.';
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    if (on(x, y)) c.set(x, y, rgb(KINDS[kind][y]![x] === 'o' ? (rarity === 5 ? '#ff4fa3' : '#ffffff') : color));
    else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) c.set(x, y, rgb('#0a0612'));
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
