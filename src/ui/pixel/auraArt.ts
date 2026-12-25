// What the equipped relics do to the hero, painted as a short loop: one picture behind the hero and one in front.
import type { RelicStat } from '../../game/relics';
import { HERO_PAD, mix, tone } from './heroArt';
import { Canvas, ramp } from './paint.mjs';

export const AURA_FRAMES = 24;
export const AURA_PAD = 24;
export const AURA_FPS = 10;

export interface Aura {
  /** Rarity of the best relic, -1 without any. */
  best: number;
  color: string;
  stats: Set<RelicStat>;
  runes: boolean;
}

/** The layer behind the hero: light in the colour of the rarest relic. */
export function paintBehind(aura: Aura, hero: Canvas, f: number): Canvas {
  const c = new Canvas(100, 140, AURA_PAD);
  const { best, color } = aura;
  const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const turn = (f / AURA_FRAMES) * Math.PI * 2;
  if (best >= 2) {
    const beat = best >= 3 ? 0.75 + Math.sin(turn * 2) * 0.25 : 0.8;
    // In a few hard steps, as pixel art does it.
    for (let y = 8; y <= 144; y++) for (let x = 0; x <= 100; x++) {
      const d = Math.hypot((x - 50) / 48, (y - 76) / 66);
      const step = Math.ceil((1 - d) * 4 + ((x + y) & 1) * 0.5);
      if (d < 1 && step > 0) c.set(x, y, rgb(color), Math.round(Math.min(4, step) * 17 * beat));
    }
  }
  if (best >= 1) {
    for (let a = 0; a < 360; a += 0.7) {
      const u = Math.cos(a / 57.3), v = Math.sin(a / 57.3);
      c.set(50 + u * 38, 132 + v * 7, rgb(color), 235);
      if ((a + f * 7.5) % 45 < 25) c.set(50 + u * 31, 132 + v * 5.4, rgb(mix(color, '#ffffff', 0.4)), 200);
    }
  }
  if (best >= 4) {
    const fire = tone(color);
    // Tall tongues of fire, wide enough to show on both sides of the figure.
    for (let i = 0; i < 17; i++) {
      const x = 1 + i * 6.1, side = Math.abs(i - 8) / 8;
      const h = 34 + side * 46 + ((i * 37) % 7) * 5 + Math.sin(turn * 3 + i * 2.1) * 10, sway = Math.sin(turn * 2 + i) * 6;
      const y = 136 - side * side * 5;
      c.tube([[x, y], [x + 5, y - h * 0.4], [x - 5 + sway, y - h * 0.65], [x + sway, y - h]], 6.5, 0.5, fire, { edge: false, alpha: 175 });
      c.tube([[x, y], [x + 3, y - h * 0.25], [x - 3 + sway / 2, y - h * 0.4], [x + sway / 2, y - h * 0.6]], 3, 0.5, tone(mix(color, '#fff6c0', 0.55)), { edge: false, alpha: 170 });
    }
  }
  if (best >= 3) {
    // A burning outline around the figure.
    const solid = (x: number, y: number) => {
      const u = x + HERO_PAD, v = y + HERO_PAD;
      return u >= 0 && v >= 0 && u < hero.w && v < hero.h && hero.px[(v * hero.w + u) * 4 + 3]! > 200;
    };
    for (let y = -4; y < 134; y++) for (let x = -4; x < 104; x++) {
      if (solid(x, y)) continue;
      const near = (r: number) => solid(x - r, y) || solid(x + r, y) || solid(x, y - r) || solid(x, y + r);
      const d = near(1) ? 0 : near(2) ? 1 : near(3) ? 2 : -1;
      if (d >= 0) c.set(x, y, rgb(d === 0 ? mix(color, '#ffffff', 0.45) : color), [235, 170, 90][d]!);
    }
  }
  return c;
}

/** The layer in front: one effect for each kind of bonus among the relics. */
export function paintFront(aura: Aura, f: number): Canvas {
  const c = new Canvas(100, 140, AURA_PAD);
  const { stats } = aura, t = f / AURA_FRAMES, turn = t * Math.PI * 2;
  /** Where something that repeats `times` in a loop is, from 0 to 1. */
  const phase = (times: number, offset: number) => (t * times + offset) % 1;
  const star = (x: number, y: number, r: number, color: string) => {
    for (let k = -r; k <= r; k++) { c.dot(x + k, y, color); c.dot(x, y + k, color); }
    c.dot(x, y, '#ffffff');
  };

  if (aura.runes) {
    for (let a = 0; a < 360; a += 0.8) {
      if ((a + f * 3.75) % 30 < 18) c.dot(50 + Math.cos(a / 57.3) * 33, 132 + Math.sin(a / 57.3) * 6.5, '#c79bff');
    }
    for (let i = 0; i < 4; i++) {
      const a = turn / 4 + (i * Math.PI) / 2, x = 50 + Math.cos(a) * 33, y = 132 + Math.sin(a) * 6.5;
      c.glow(x, y, 5, '#c79bff', 0.6); star(Math.round(x), Math.round(y), 2, '#e4ccff');
    }
  }
  if (stats.has('block')) {
    const points: [number, number][] = [[50, 2], [94, 29], [94, 101], [50, 137], [6, 101], [6, 29]];
    const shine = 130 + Math.round(Math.sin(turn) * 60);
    const edge = (a: [number, number], b: [number, number]) => c.line(a[0], a[1], b[0], b[1], '#8fd4f8', shine);
    points.forEach((p, i) => { edge(p, points[(i + 1) % 6]!); c.glow(p[0], p[1], 4, '#8fd4f8', 0.5); });
    edge(points[5]!, [50, 52]); edge(points[1]!, [50, 52]); edge([50, 52], points[3]!);
  }
  if (stats.has('hp')) {
    const p = phase(2, 0), r = 8 + p * 24;
    if (p < 0.7) for (let a = 0; a < 360; a += 2) c.set(50 + Math.cos(a / 57.3) * r, 68 + Math.sin(a / 57.3) * r, [255, 91, 110], Math.round(230 * (1 - p / 0.7)));
  }
  if (stats.has('attack')) {
    for (const [x, y, o] of [[18, 98, 0], [12, 70, 0.3], [30, 114, 0.55], [22, 46, 0.8]]) {
      const p = phase(1, o!), v = y! - p * 30;
      if (p < 0.85) {
        c.glow(x!, v, 6, '#ff6b4a', 0.5);
        c.poly([[x!, v - 9], [x! + 1.6, v - 1.6], [x! + 5, v], [x! + 1.6, v + 1.6], [x!, v + 6], [x! - 1.6, v + 1.6], [x! - 5, v], [x! - 1.6, v - 1.6]], ramp('#8a2004', '#ff6b20', '#ffb040', '#fff0c0'), { round: 2, edge: false });
        c.dot(x!, v, '#ffffff');
      }
    }
  }
  if (stats.has('xp')) {
    for (const [x, y, o] of [[78, 112, 0.1], [88, 90, 0.45], [68, 126, 0.75]]) {
      const p = phase(1, o!), v = y! - p * 34;
      if (p < 0.85) { c.glow(x!, v, 6, '#6fb8ff', 0.65); c.ellipse(x!, v, 2.4, 2.4, ramp('#0c2c5c', '#2c70c8', '#6fb8ff', '#e0f4ff')); }
    }
  }
  if (stats.has('coins')) {
    for (let i = 0; i < 3; i++) {
      const a = turn / 1 + (i * Math.PI * 2) / 3, x = 50 + Math.cos(a) * 46, y = 96 + Math.sin(a) * 13;
      // The coin turns as it goes round.
      const w = 1.4 + Math.abs(Math.cos(a * 2)) * 3.4;
      c.ellipse(x, y, w, 4.8, ramp('#4a3004', '#a87810', '#e0ac2c', '#ffd166', '#fff4c0'));
      if (w > 2.5) c.line(x, y - 2, x, y + 2, '#7a5a10');
    }
  }
  if (stats.has('critChance')) {
    const bolt = (points: number[][]) => {
      for (let i = 1; i < points.length; i++) {
        const [ax, ay] = points[i - 1]!, [bx, by] = points[i]!;
        c.line(ax! + 1, ay!, bx! + 1, by!, '#ffd21c'); c.line(ax!, ay!, bx!, by!, '#fffbd0');
      }
      c.glow(points[1]![0]!, points[1]![1]!, 9, '#fff27a', 0.5);
    };
    if (f === 4 || f === 6) bolt([[14, 18], [25, 33], [18, 34], [28, 52]]);
    if (f === 15 || f === 17) bolt([[88, 50], [78, 65], [85, 66], [75, 84]]);
  }
  if (stats.has('critDamage')) {
    const p = phase(2, 0.2);
    if (p < 0.6) {
      const x = 17, y = 52, r = 4 + p * 12;
      c.glow(x, y, r + 5, '#ffd166', 0.5 * (1 - p));
      c.poly(Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2 + p, k = i % 2 ? r * 0.45 : r;
        return [x + Math.cos(a) * k, y + Math.sin(a) * k] as [number, number];
      }), ramp('#6a4606', '#c8900e', '#ffd166', '#fff6c0'), { round: 2 });
    }
  }
  if (stats.has('accuracy')) {
    const x = 57, y = 37, r = 6 + Math.round(Math.cos(turn) * 2), spin = turn / 4;
    for (let a = 0; a < 360; a += 4) c.dot(x + Math.cos(a / 57.3) * r, y + Math.sin(a / 57.3) * r, '#ff5b6e');
    for (let i = 0; i < 4; i++) {
      const a = spin + (i * Math.PI) / 2;
      c.line(x + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2), x + Math.cos(a) * (r + 4), y + Math.sin(a) * (r + 4), '#ff5b6e');
    }
  }
  if (stats.has('evasion')) {
    for (const [x, y, len, o] of [[-6, 64, 46, 0], [58, 100, 46, 0.4], [6, 118, 36, 0.7]]) {
      const head = phase(2, o!) * (len! + 22);
      for (let u = Math.max(0, head - 22); u < Math.min(len!, head); u++) {
        const v = y! - Math.sin((u / len!) * Math.PI) * 6;
        c.dot(x! + u, v, '#eaf8ff'); if (u > head - 12) c.dot(x! + u, v + 1, '#9cccf0');
      }
    }
  }
  return c;
}
