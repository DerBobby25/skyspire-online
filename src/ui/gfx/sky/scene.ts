// The open starry sky of a summit fight and the shockwaves its boss sends out, over the whole window.
import { motion } from '../../motion.svelte';
import { bezier } from '../bezier';
import { paintedOnce } from '../pictures';
import type { Sprite } from '../scene';

export type Wave = { key: number; x: number; y: number };
export type Sky = {
  /** Where the sky tears open. */
  origin: { x: number; y: number };
  on: boolean;
  /** When `on` last changed, and how far the sky was open then. */
  since: number;
  from: number;
  /** Shockwaves under way and when each started. */
  waves: readonly (Wave & { start: number })[];
};

export const WAVE_MS = 1800;
export const CLOSE_MS = 1200;

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const opening = bezier(0.5, 0, 0.3, 1), closing = bezier(0.42, 0, 1, 1), rolling = bezier(0.3, 0.5, 0.6, 1);
const inOut = bezier(0.42, 0, 0.58, 1);

/** Repeatable scatter, so the sky looks the same every time. */
const random = (i: number) => {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};
const TWINKLES = Array.from({ length: 7 }, (_, i) => ({ left: random(i + 7), top: random(i + 907), late: random(i + 1907) * 4, size: 6 + Math.round(random(i + 2907) * 2) * 3 }));
const SHOOTING = [[0.19, 0.07, 0], [0.72, 0.02, 2.3], [0.51, 0.16, 4.1]] as const;

/** The radius that covers the window from anywhere in it. */
const all = (width: number, height: number) => 1.5 * Math.max(width, height);

/** How far the sky is open at `time`. */
export function radius({ on, since, from }: Sky, time: number, width: number, height: number): number {
  const full = all(width, height);
  if (reduced.matches || motion.level === 'minimal') return on ? full : 0;
  // It opens only once the flash of the arrival has cleared.
  if (on) return from + (full - from) * opening((time - since - 1300) / 2600);
  return from * (1 - closing((time - since) / CLOSE_MS));
}

/** The stars, which stand still, painted into one picture the size of the window. It is painted again for another. */
let stars: HTMLCanvasElement | undefined, version = 0;

export function paintStars(w: number, h: number): HTMLCanvasElement {
  if (stars && stars.width === w && stars.height === h) return stars;
  stars ??= document.createElement('canvas');
  version++;
  stars.width = w;
  stars.height = h;
  const c = stars.getContext('2d')!;
  /** A soft cloud: an ellipse of light, fading outwards. */
  const nebula = (x: number, y: number, rx: number, ry: number, rgb: string, turn = 0, strength = 1) => {
    c.save();
    c.translate(x * w, y * h);
    c.rotate(turn);
    c.scale(rx * w, ry * h);
    const fill = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (const [at, a] of [[0, 0.5], [0.5, 0.16], [1, 0]]) fill.addColorStop(at!, `rgba(${rgb},${a! * strength})`);
    c.fillStyle = fill;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  };
  nebula(0.5, 0.5, 0.69, 0.23, '138,77,255', -0.42);
  nebula(0.16, 0.22, 0.29, 0.36, '47,123,255');
  nebula(0.83, 0.78, 0.33, 0.38, '255,77,154');
  nebula(0.76, 0.37, 0.26, 0.47, '255,181,46', 0, 0.55);
  const area = (w * h) / (1600 * 900);
  let n = 0;
  for (const [count, size, alpha] of [[2600, 1, 0.55], [800, 2, 0.75], [160, 3, 0.95]]) {
    c.fillStyle = `rgba(228,234,255,${alpha})`;
    for (let i = 0; i < count! * area; i++, n++) c.fillRect(Math.floor(random(n) * w), Math.floor(random(n + 100_000) * h), size!, size!);
  }
  // The bright ones: small crosses.
  c.fillStyle = '#fff3c4';
  for (let i = 0; i < 50 * area; i++) {
    const x = Math.floor(random(i + 50_000) * w), y = Math.floor(random(i + 60_000) * h);
    c.fillRect(x - 1, y - 5, 2, 12);
    c.fillRect(x - 5, y - 1, 10, 2);
  }
  return stars;
}

/** A round picture, painted from the middle outwards. */
function round(key: string, size: number, paint: (c: CanvasRenderingContext2D, middle: number) => void) {
  return paintedOnce(key, size, size, (c) => paint(c, size / 2));
}
function radial(c: CanvasRenderingContext2D, middle: number, size: number, stops: readonly (readonly [number, string])[]) {
  const fill = c.createRadialGradient(middle, middle, 0, middle, middle, size);
  for (const [at, colour] of stops) fill.addColorStop(at, colour);
  c.fillStyle = fill;
  c.fillRect(0, 0, middle * 2, middle * 2);
}

// The pieces that are not as large as the window.
const depth = () => round('sky depth', 512, (c, m) => radial(c, m, m, [[0, '#241650'], [0.45, '#0a0724'], [1, '#020109']]));
const bar = () => paintedOnce('sky bar', 1, 1, (c) => {
  c.fillStyle = '#fff6d8';
  c.fillRect(0, 0, 1, 1);
});
const streak = () => paintedOnce('sky streak', 256, 4, (c) => {
  const fill = c.createLinearGradient(0, 0, 256, 0);
  fill.addColorStop(0, '#fff3c400');
  fill.addColorStop(1, '#fff3c4');
  c.fillStyle = fill;
  c.roundRect(0, 0, 256, 4, 2);
  c.fill();
});
/** A ring of light 20 parts across, with 3 parts of glow on either side of its line. */
const rim = () => round('sky rim', 520, (c, m) => {
  const part = m / 13;
  c.strokeStyle = '#fff3c4';
  c.lineWidth = 0.4 * part;
  c.shadowColor = '#c9a6ff';
  c.shadowBlur = 3 * part;
  c.beginPath();
  c.arc(m, m, 9.8 * part, 0, Math.PI * 2);
  // Twice, for the glow on both sides to be as strong.
  c.stroke();
  c.stroke();
});
/** A bright front with a violet wake. */
const wave = () => round('sky wave', 512, (c, m) => radial(c, m, m, [[0.66, '#9a5cff00'], [0.8, '#9a5cff38'], [0.9, '#c9a6ff99'], [0.94, '#fff3c4'], [0.97, '#ffb52ea0'], [1, '#ffb52e00']]));

/** Paints all pictures of the sky ahead of its first showing. */
export function prepareSky(width: number, height: number) {
  paintStars(width, height);
  depth(), bar(), streak(), rim(), wave();
}

function circle(x: number, y: number, r: number): number[] {
  return Array.from({ length: 96 }, (_, i) => [x + Math.cos((i / 96) * Math.PI * 2) * r, y + Math.sin((i / 96) * Math.PI * 2) * r]).flat();
}

export function skyScene(sky: Sky, time: number, width: number, height: number): Sprite[] {
  const sprites: Sprite[] = [];
  const { x, y } = sky.origin;
  const full = motion.level === 'full', moving = motion.level !== 'minimal' && !reduced.matches;
  const open = radius(sky, time, width, height);
  if (open > 0) {
    // The hole only has to be cut while it does not yet cover the window.
    const covered = open >= Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
    const clip = covered ? undefined : circle(x, y, open);
    const inside = (px: number, py: number) => covered || Math.hypot(px - x, py - y) < open;
    const far = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
    sprites.push({ image: depth(), x: x - far, y: y - far, w: far * 2, h: far * 2, smooth: true, clip });
    sprites.push({ image: paintStars(width, height), version, x: 0, y: 0, w: width, h: height, clip });
    for (const star of TWINKLES) {
      const sx = star.left * width, sy = star.top * height;
      if (!inside(sx, sy)) continue;
      const t = ((time / 1000 + star.late) / 2) % 2;
      const alpha = full && !reduced.matches ? 0.1 + 0.9 * inOut(t > 1 ? 2 - t : t) : 1;
      sprites.push({ image: bar(), x: sx, y: sy + star.size / 2 - 1, w: star.size, h: 2, alpha }, { image: bar(), x: sx + star.size / 2 - 1, y: sy, w: 2, h: star.size, alpha });
    }
    if (!moving) return sprites.concat(waves(sky, time, width, height));
    const big = Math.max(width, height);
    for (const [left, top, delay] of SHOOTING) {
      const passed = time / 1000 - delay;
      const t = (passed / 6) % 1;
      if (passed < 0 || t >= 0.14) continue;
      const alpha = t < 0.03 ? t / 0.03 : 1 - (t - 0.03) / 0.11;
      const w = big * 0.09, sx = left * width + (big * 0.2 * t) / 0.14, sy = top * height + (big * 0.1 * t) / 0.14;
      if (inside(sx + w / 2, sy)) sprites.push({ image: streak(), x: sx, y: sy, w, h: 2.5, alpha, angle: (26.5 * Math.PI) / 180, smooth: true });
    }
    // A ring of light on the rim of the opening.
    const t = (time - sky.since - 1300) / 2600;
    if (sky.on && t > 0 && t < 1) {
      const scale = 15 * opening(t), size = big * 0.26 * scale;
      const alpha = t < 0.7 ? 1 - 0.2 * opening(t / 0.7) : 0.8 * (1 - opening((t - 0.7) / 0.3));
      sprites.push({ image: rim(), x: x - size / 2, y: y - size / 2, w: size, h: size, alpha, smooth: true });
    }
  }
  return sprites.concat(waves(sky, time, width, height));
}

/** Each rolls past the corner furthest from where it starts. Only the full setting has them. */
function waves({ waves }: Sky, time: number, width: number, height: number): Sprite[] {
  if (motion.level !== 'full' || reduced.matches) return [];
  return waves.flatMap(({ x, y, start }) => {
    const passed = (time - start) / WAVE_MS;
    if (passed < 0 || passed >= 1) return [];
    const p = rolling(passed);
    const reach = Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) * 1.15;
    const size = 2 * reach * (0.08 + 0.92 * p);
    // Stays strong until it has crossed the screen.
    const alpha = p < 0.75 ? 1 - (0.15 * p) / 0.75 : 0.85 * (1 - (p - 0.75) / 0.25);
    return [{ image: wave(), x: x - size / 2, y: y - size / 2, w: size, h: size, alpha, smooth: true }];
  });
}
