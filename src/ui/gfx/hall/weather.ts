// What drifts through the air of each theme: fireflies, dust, snow, embers, bubbles or rain.
import { noise } from '../../biomes';
import { motion } from '../../motion.svelte';
import { bezier } from '../bezier';
import { paintedOnce } from '../pictures';
import type { Sprite } from '../scene';

type Kind = {
  name: string;
  count: number;
  seconds: number;
  /** Width and height for a particle of size 0.5, 1 or 1.5. */
  box: (size: number) => [number, number];
  colour: string;
  alpha?: number;
  /** A light around it: its blur, how far it spreads and its colour. */
  glow?: [number, number, string];
  path: 'fall' | 'rise' | 'pour' | 'blow' | 'wander';
};

const square = (side: number) => (size: number): [number, number] => [size * side, size * side];
/** Per theme. */
const KINDS: Kind[] = [
  { name: 'firefly', count: 28, seconds: 9, box: square(6), colour: '#e6ff8a', glow: [10, 3, '#b8f04a99'], path: 'wander' },
  { name: 'dust', count: 30, seconds: 22, box: square(6), colour: '#c9ab8a', alpha: 0.35, path: 'fall' },
  { name: 'snow', count: 70, seconds: 12, box: square(6), colour: '#eaf8ff', alpha: 0.75, path: 'fall' },
  { name: 'ember', count: 46, seconds: 8, box: square(6), colour: '#ffb347', glow: [8, 2, '#ff5a1f'], path: 'rise' },
  { name: 'bubble', count: 30, seconds: 13, box: square(11), colour: '#a8f0e4', alpha: 0.45, path: 'rise' },
  { name: 'rain', count: 90, seconds: 0.9, box: (s) => [1.5, s * 34], colour: '#cfc4ff99', path: 'pour' },
  { name: 'sand', count: 60, seconds: 6, box: (s) => [s * 14, 1.5], colour: '#ffdc9a', alpha: 0.6, path: 'blow' },
  { name: 'petal', count: 30, seconds: 14, box: (s) => [s * 9, s * 6], colour: '#c92a4a', alpha: 0.8, path: 'fall' },
  { name: 'steam', count: 24, seconds: 11, box: square(60), colour: '#cfd8e630', path: 'rise' },
  { name: 'stardust', count: 60, seconds: 16, box: square(6), colour: '#fff3c4', glow: [9, 2, '#c9a6ff'], path: 'rise' },
];

/** A particle's picture, with the room its light takes around it. */
function look(kind: Kind, size: number) {
  const [w, h] = kind.box(size);
  const room = kind.glow ? kind.glow[0] + kind.glow[1] : 0;
  const image = paintedOnce(`weather ${kind.name} ${size}`, Math.ceil(w + room * 2), Math.ceil(h + room * 2), (c) => {
    if (kind.glow) {
      const [blur, spread, colour] = kind.glow;
      c.shadowColor = colour;
      c.shadowBlur = blur;
      c.fillStyle = colour;
      c.fillRect(room - spread, room - spread, w + spread * 2, h + spread * 2);
      c.shadowBlur = 0;
    }
    c.fillStyle = kind.colour;
    if (kind.name === 'bubble') {
      c.strokeStyle = kind.colour;
      c.strokeRect(0.5, 0.5, w - 1, h - 1);
      return;
    }
    if (kind.name === 'rain' || kind.name === 'sand') {
      const fill = c.createLinearGradient(0, 0, kind.name === 'rain' ? 0 : w, kind.name === 'rain' ? h : 0);
      fill.addColorStop(0, '#0000');
      fill.addColorStop(1, kind.colour);
      c.fillStyle = fill;
    } else if (kind.name === 'steam') {
      const fill = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      fill.addColorStop(0, kind.colour);
      fill.addColorStop(1, '#0000');
      c.fillStyle = fill;
    } else if (kind.name === 'petal') {
      c.beginPath();
      for (const [i, [x, y]] of [[0, 0], [0.66, 0], [0.66, 0.34], [1, 0.34], [1, 1], [0.34, 1], [0.34, 0.66], [0, 0.66]].entries()) c[i ? 'lineTo' : 'moveTo'](x! * w, y! * h);
      c.fill();
      return;
    }
    c.fillRect(room, room, w, h);
  });
  return { image, room, w, h };
}

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const inOut = bezier(0.42, 0, 0.58, 1);
/** How far through its round something is that takes `seconds` and started `late` seconds before. */
const round = (time: number, seconds: number, late: number) => (((time / 1000 + late) / seconds) % 1 + 1) % 1;
/** A value along keyframes given as [share of the round, value]. */
function keys(t: number, stops: readonly (readonly [number, number])[], ease = (p: number) => p) {
  let i = 1;
  while (stops[i]![0] < t) i++;
  const [a, from] = stops[i - 1]!, [b, to] = stops[i]!;
  return from + (to - from) * ease((t - a) / (b - a));
}

const streak = () => paintedOnce('meteor', 2, 140, (c) => {
  const fill = c.createLinearGradient(0, 0, 0, 140);
  fill.addColorStop(0, '#0000');
  fill.addColorStop(1, '#fff6d8');
  c.fillStyle = fill;
  c.fillRect(0, 0, 2, 140);
});
const bright = () => paintedOnce('lightning', 1, 1, (c) => {
  c.fillStyle = '#d8d0ff';
  c.fillRect(0, 0, 1, 1);
});

export function weather(theme: number, time: number, width: number, height: number): Sprite[] {
  if (motion.level === 'minimal' || reduced.matches) return [];
  const kind = KINDS[theme]!;
  const out: Sprite[] = [];
  const vw = width / 100, vh = height / 100;
  // Lightning.
  if (theme === 5) {
    const alpha = keys(round(time, 9, 0), [[0, 0], [0.91, 0], [0.92, 0.16], [0.93, 0.02], [0.935, 0.1], [0.94, 0], [1, 0]]);
    if (alpha) out.push({ image: bright(), x: 0, y: 0, w: width, h: height, alpha });
  }
  // Shooting stars cross the throne.
  if (theme === 9) {
    for (const [left, top, late] of [[0.7, -0.05, 0], [1.1, 0.1, 3.4]] as const) {
      const t = round(time, 7, late);
      const alpha = keys(t, [[0, 0], [0.03, 1], [0.16, 0], [1, 0]]);
      if (!alpha) continue;
      const gone = Math.min(1, t / 0.16) * 70 * vh;
      out.push({ image: streak(), x: left * width - gone, y: top * height + gone, w: 2, h: 140, alpha, angle: Math.PI / 4, smooth: true });
    }
  }
  const count = motion.level === 'full' ? kind.count : Math.ceil(kind.count / 2);
  for (let i = 0; i < count; i++) {
    const seconds = kind.seconds * (0.7 + noise(i, 1) * 0.6);
    const size = Math.round((0.5 + noise(i, 4)) * 2) / 2;
    const { image, room, w, h } = look(kind, size);
    const t = round(time, seconds, seconds * noise(i, 5));
    let dx = 0, dy = 0, angle = 0, alpha = kind.alpha ?? 1;
    if (kind.path === 'pour') {
      dx = 20 * vh - 40 * vh * t;
      dy = -110 * vh + 220 * vh * t;
      angle = Math.PI / 18;
    } else if (kind.path === 'blow') {
      dx = -110 * vw + 220 * vw * t;
      dy = keys(t, [[0, 0], [0.5, 14], [1, 0]]);
    } else if (kind.path === 'wander') {
      dx = keys(t, [[0, 0], [0.3, 34], [0.65, -20], [1, 0]], inOut);
      dy = keys(t, [[0, 0], [0.3, -22], [0.65, -40], [1, 0]], inOut);
      alpha = keys(t, [[0, 0.15], [0.3, 0.95], [0.65, 0.4], [1, 0.15]], inOut);
    } else {
      const from = kind.path === 'fall' ? -110 * vh : 110 * vh;
      dx = keys(t, [[0, 0], [0.5, kind.path === 'fall' ? 30 : -26], [1, 0]]);
      dy = keys(t, [[0, from], [0.5, 0], [1, -from]]);
    }
    const x = noise(i, 2) * width + dx, y = noise(i, 3) * height + dy;
    // What has left the screen is not handed on.
    if (x > width + w || y > height + h || x < -w - room || y < -h - room) continue;
    out.push({ image, x: x - room, y: y - room, w: image.width, h: image.height, alpha, angle, smooth: true });
  }
  return out;
}
