// What surrounds a monster in a fight, behind it or in front of it, in the units of its 120×100 drawing.
import { motion } from '../../motion.svelte';
import { bezier } from '../bezier';
import { paintedOnce } from '../pictures';
import type { Sprite } from '../scene';

export type Rank = 'monster' | 'elite' | 'boss' | 'overlord' | 'ancient' | 'summit';
type Box = readonly [x: number, y: number, width: number, height: number];
/** Where a point of the drawing lies on the canvas, and how large a unit is there. */
export type Place = { x: (units: number) => number; y: (units: number) => number; k: number };

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const out = bezier(0, 0, 0.58, 1), inOut = bezier(0.42, 0, 0.58, 1);
const share = (time: number, seconds: number, delay: number) => (((time / 1000 - delay) / seconds) % 1 + 1) % 1;
/** A value along keyframes given as [share of the round, value], eased between each two. */
function keys(t: number, stops: readonly (readonly [number, number])[], ease: (p: number) => number) {
  let i = 1;
  while (stops[i]![0] < t) i++;
  const [a, from] = stops[i - 1]!, [b, to] = stops[i]!;
  return from + (to - from) * ease((t - a) / (b - a));
}

/** The swords circle on this path, pointing along it. */
const ORBIT = 'M-60 30 C-60 110 180 110 180 30 C180 -50 -60 -50 -60 30';
let steps: (readonly [x: number, y: number, angle: number])[] | undefined;

/** The path as evenly spaced steps, worked out once. */
export function orbit() {
  if (steps) return steps;
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', ORBIT);
  const length = path.getTotalLength(), count = 96;
  let turned = 0, last = 0;
  return (steps = Array.from({ length: count + 1 }, (_, i) => {
    const at = (i / count) * length;
    const p = path.getPointAtLength(at);
    const a = path.getPointAtLength((at - 0.5 + length) % length), b = path.getPointAtLength((at + 0.5) % length);
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    // Kept running on, so that no step turns the long way round.
    turned += i ? ((angle - last + Math.PI * 3) % (Math.PI * 2)) - Math.PI : angle;
    last = angle;
    return [p.x, p.y, turned] as const;
  }));
}

/** A picture of one piece, `res` of its pixels to a unit, with a little room for what reaches over `box`. */
const ROOM = 2;
function drawn(key: string, [x, y, w, h]: Box, res: number, paint: (c: CanvasRenderingContext2D) => void) {
  return paintedOnce(`effect ${key} ${res}`, Math.ceil((w + ROOM * 2) * res), Math.ceil((h + ROOM * 2) * res), (c) => {
    c.scale(res, res);
    c.translate(ROOM - x, ROOM - y);
    paint(c);
  });
}

type Move = { alpha?: number; scale?: number; angle?: number; dy?: number };

/** Puts the picture of `box` in its place, moved, scaled and turned about its middle. */
function piece(at: Place, image: HTMLCanvasElement, [x, y, w, h]: Box, { alpha = 1, scale = 1, angle = 0, dy = 0 }: Move = {}): Sprite {
  const wide = (w + ROOM * 2) * at.k * scale, high = (h + ROOM * 2) * at.k * scale;
  return { image, x: at.x(x + w / 2) - wide / 2, y: at.y(y + h / 2 + dy) - high / 2, w: wide, h: high, alpha, angle, smooth: true };
}

const ellipse = (c: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, colour: string, width: number, dash: number[] = [], offset = 0) => {
  c.strokeStyle = colour;
  c.lineWidth = width;
  c.setLineDash(dash);
  c.lineDashOffset = offset;
  c.beginPath();
  c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  c.stroke();
};
const fill = (c: CanvasRenderingContext2D, path: string, colour: string) => {
  c.fillStyle = colour;
  c.fill(new Path2D(path));
};

let gold = '';

export function effects(layer: 'back' | 'front', theme: number, rank: Rank, time: number, at: Place, res: number): Sprite[] {
  gold ||= getComputedStyle(document.documentElement).getPropertyValue('--gold').trim();
  const sprites: Sprite[] = [];
  const full = motion.level === 'full', moving = motion.level !== 'minimal' && !reduced.matches;
  const summit = rank === 'summit';
  /** The last area of a cycle: everything there carries starlight. */
  const astral = theme === 9;
  /** The final boss is far larger than the others. */
  const last = astral && (rank === 'boss' || rank === 'ancient' || rank === 'summit');

  if (layer === 'front') {
    if (!summit) return sprites;
    // A ring of swords, sixteen seconds round and two between swords, and waves through the floor.
    if (full && !reduced.matches) {
      const box: Box = [-10, -18, 20, 35];
      const sword = drawn('sword', box, res, (c) => {
        const shape = new Path2D('M0 -16L3.5 6H-3.5Z M-8 6H8V9H-8Z M-1.5 9H1.5V15H-1.5Z');
        c.fillStyle = '#fff3c4';
        c.strokeStyle = '#b37a12';
        c.lineWidth = 0.9;
        c.fill(shape);
        c.stroke(shape);
      });
      const path = orbit();
      for (let i = 0; i < 8; i++) {
        const t = share(time, 16, -i * 2) * (path.length - 1), a = Math.floor(t), mix = t - a;
        const from = path[a]!, to = path[Math.min(a + 1, path.length - 1)]!;
        const [px, py, angle] = from.map((v, j) => v + (to[j]! - v) * mix) as [number, number, number];
        // It turns about the point of its drawing that runs along the path, 0.5 units below its middle.
        const middle: Box = [px + Math.sin(angle) * 0.5 - 10, py - Math.cos(angle) * 0.5 - 17.5, 20, 35];
        sprites.push(piece(at, sword, middle, { angle }));
      }
      const quake = drawn('quake', [6, 82, 108, 20], res, (c) => ellipse(c, 60, 92, 52, 9, '#ffd35a', 1.5));
      for (const i of [0, 1]) {
        const p = out(share(time, 2.4, i * 1.2));
        sprites.push(piece(at, quake, [6, 82, 108, 20], { alpha: 0.9 * (1 - p), scale: 0.5 + 1.9 * p }));
      }
    }
    return sprites;
  }

  if (astral) {
    for (const reverse of [false, true]) {
      const rx = reverse ? (last ? 62 : 46) : last ? 72 : 54, ry = reverse ? (last ? 60 : 37) : last ? 70 : 44;
      const box: Box = [60 - rx - 2, 46 - ry - 2, rx * 2 + 4, ry * 2 + 4];
      const ring = drawn(`ring ${rx} ${ry} ${reverse}`, box, res, (c) => ellipse(c, 60, 46, rx, ry, reverse ? '#c9a6ff99' : '#ffe3a099', reverse ? 1.6 : 0.8, reverse ? [2, 9] : [22, 6, 3, 6]));
      const turn = full && !reduced.matches ? share(time, reverse ? 17 : 24, 0) * Math.PI * 2 : 0;
      sprites.push(piece(at, ring, box, { angle: reverse ? -turn : turn }));
    }
    for (const [x, y, delay] of [[6, 20, 0], [112, 26, 0.4], [16, 72, 0.9], [104, 76, 1.3], [40, 2, 0.6], [86, 4, 1.6], [60, -6, 0.2]] as const) {
      const box: Box = [x - 5, y - 5, 10, 10];
      const star = drawn(`star ${x} ${y}`, box, res, (c) => fill(c, `M${x} ${y - 5}L${x + 1.4} ${y - 1.4}L${x + 5} ${y}L${x + 1.4} ${y + 1.4}L${x} ${y + 5}L${x - 1.4} ${y + 1.4}L${x - 5} ${y}L${x - 1.4} ${y - 1.4}Z`, '#fff6d8'));
      if (!full || reduced.matches) {
        sprites.push(piece(at, star, box));
        continue;
      }
      const t = share(time, 2.4, delay);
      const alpha = keys(t, [[0, 0], [0.6, 0], [0.8, 1], [1, 0]], inOut);
      if (!alpha) continue;
      sprites.push(piece(at, star, box, { alpha, scale: keys(t, [[0, 0.3], [0.6, 0.3], [0.8, 1.2], [1, 0.3]], inOut), angle: keys(t, [[0, 0], [0.6, 0], [0.8, Math.PI / 4], [1, 0]], inOut) }));
    }
  }

  if (rank === 'elite') {
    // Elites stand in a ring of rising embers. Its dashes wander twenty times a second.
    const offset = moving ? Math.floor(time / 50) % 16 : 0;
    const box: Box = [14, 79, 92, 22];
    sprites.push(piece(at, drawn(`elite ${offset}`, box, res, (c) => ellipse(c, 60, 90, 44, 9, gold, 1.5, [10, 6], -offset)), box));
    if (moving) {
      for (const [x, y, delay] of [[20, 84, 0], [34, 90, 0.7], [88, 90, 0.3], [102, 82, 1.1], [60, 94, 1.5]] as const) {
        const ember = drawn(`ember ${x}`, [x - 2, y - 2, 4, 4], res, (c) => fill(c, `M${x - 1.8} ${y}a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0Z`, gold));
        const t = share(time, 2, delay);
        sprites.push(piece(at, ember, [x - 2, y - 2, 4, 4], { alpha: keys(t, [[0, 0], [0.25, 1], [1, 0]], out), dy: -48 * out(t) }));
      }
    }
  }

  if (summit) {
    // Pillars of light and a sunburst behind the figure. They are large, so they stand still.
    for (const x of [-26, 4, 116, 146]) {
      const box: Box = [x - 12, -60, 24, 154];
      sprites.push(piece(at, drawn(`beam ${x}`, box, res, (c) => fill(c, `M${x - 6} -60H${x + 6}L${x + 12} 94H${x - 12}Z`, '#ffe9a8')), box, { alpha: 0.18 }));
    }
    const box: Box = [-66, -86, 252, 252];
    const burst = drawn('burst', box, res, (c) => {
      for (let i = 0; i < 24; i++) {
        c.save();
        c.translate(60, 40);
        c.rotate((i * 15 * Math.PI) / 180);
        c.translate(-60, -40);
        fill(c, `M60 40L${i % 2 ? 56 : 58} ${i % 2 ? -62 : -84}L${i % 2 ? 64 : 62} ${i % 2 ? -62 : -84}Z`, '#ffcf4d');
        c.restore();
      }
    });
    sprites.push(piece(at, burst, box, { alpha: 0.28 }));
  }
  return sprites;
}
