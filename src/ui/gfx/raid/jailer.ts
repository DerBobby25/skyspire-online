/**
 * The Jailer's three changes of shape, each as long as the pause it fills and in time with its sound (`jailer2`,
 * `jailer3`, `horrorshift`). Laid into the scene behind the fight, in its measures of 480 by 270. The figures and the
 * steps between them are painted by scripts/pixel/abyss.mjs.
 */
import { RAIDS } from '../../../game/raidContent';
import type { Sprite } from '../scene';

/** Where a shape stands: the middle of its picture and how large it is drawn. */
export interface Stance {
  x: number;
  y: number;
  scale: number;
}
const W = 480, H = 270, S = 4 / 3, PAD = 12;
/** A frame of a strip in the measures of the scene: the painting and the room about it. */
const WIDE = W + PAD * 2, HIGH = H + PAD * 2;
/** The angel stands a little small, its hands on the floor; what was inside it fills the screen. */
export const stance = (phase: number): Stance => (phase === 3 ? { x: W / 2, y: H / 2 + 6, scale: 1.04 } : { x: W / 2, y: 260 - (274 - HIGH / 2) * 0.9, scale: 0.9 });

/** How many seconds ago the change into `phase` began, if it still runs. */
export function changing(phase: number, turned: number, time: number): number | null {
  if (!phase || !turned) return null;
  const t = (time - turned) / 1000;
  return t < RAIDS[2]!.pauses![phase - 1]! ? Math.max(0, t) : null;
}

const made = new Map<string, HTMLCanvasElement>();
function paint(key: string, width: number, height: number, draw: (c: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  let canvas = made.get(key);
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    draw(canvas.getContext('2d')!);
    made.set(key, canvas);
  }
  return canvas;
}
const dot = (color: string) => paint(color, 1, 1, (c) => ((c.fillStyle = color), c.fillRect(0, 0, 1, 1)));
const ring = (color: string) => paint(`ring ${color}`, 256, 256, (c) => {
  c.strokeStyle = color;
  c.lineWidth = 9;
  c.beginPath();
  c.arc(128, 128, 120, 0, Math.PI * 2);
  c.stroke();
});
const soulFace = () => paint('soul', 18, 22, (c) => {
  c.fillStyle = '#e8d8ff';
  c.beginPath();
  c.ellipse(9, 11, 8, 10, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#08000c';
  for (const [x, y, w, h] of [[4, 7, 3, 4], [11, 7, 3, 4], [7, 14, 4, 5]] as const) c.fillRect(x, y, w, h);
});
const halo = () => paint('halo', 128, 128, (c) => {
  const glow = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  glow.addColorStop(0, 'rgba(255,110,20,0.4)');
  glow.addColorStop(1, 'rgba(255,110,20,0)');
  c.fillStyle = glow;
  c.fillRect(0, 0, 128, 128);
});

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const ease = (v: number) => v * v * (3 - 2 * v);
const chance = (i: number) => {
  const v = Math.sin(i * 127.1) * 43758.5453;
  return v - Math.floor(v);
};

export interface Stage {
  out: Sprite[];
  /** A strip of the Jailer's, by name. */
  strip: (name: string) => HTMLImageElement | null | undefined;
  /** How the scene's measures lie on the screen. */
  k: number;
  left: number;
  top: number;
  width: number;
  height: number;
}

export function drawChange(stage: Stage, phase: number, t: number, time: number, full: boolean): void {
  const { out, strip, k, left, top, width, height } = stage;
  const loop = Math.floor(time / 100) % 8;
  const put = (image: Sprite['image'], x: number, y: number, w: number, h: number, more: Partial<Sprite> = {}) =>
    out.push({ image, x: left + x * k, y: top + y * k, w: w * k, h: h * k, ...more });
  /** Frame `i` of a strip of `count`, about where its shape stands. */
  const figure = (name: string, i: number, count: number, at: Stance, grow = 1, alpha = 1) => {
    const img = strip(name);
    if (!img || alpha <= 0) return;
    const px = img.naturalWidth / count, w = (px / S) * at.scale * grow, h = (img.naturalHeight / S) * at.scale * grow;
    put(img, at.x - w / 2, at.y - h / 2, w, h, { from: [i * px, 0, px, img.naturalHeight], alpha });
  };
  const veil = (color: string, alpha: number) => {
    if (alpha > 0) out.push({ image: dot(color), x: 0, y: 0, w: width, h: height, alpha: Math.min(1, alpha) });
  };
  const angel = stance(0);
  /** A point of the angel's painting, where it lies in the scene. */
  const on = (x: number, y: number): [number, number] => [angel.x + (x - W / 2) * angel.scale, angel.y + (y + PAD - HIGH / 2) * angel.scale];
  /** Bits thrown out of a point: links, sparks, splinters. */
  const burst = (age: number, [x, y]: [number, number], count: number, colors: string[], speed: number, size: number, seed: number, fall = 180) => {
    if (age < 0 || age > 1.6) return;
    for (let i = 0; i < count; i++) {
      const a = chance(i + seed) * Math.PI * 2, v = speed * (0.35 + chance(i + seed + 9)), s = size * (0.5 + chance(i + seed + 3));
      put(dot(colors[i % colors.length]!), x + Math.cos(a) * v * age, y + Math.sin(a) * v * age + fall * age * age, s, s, { alpha: clamp(1.4 - age) });
    }
  };
  const wave = (age: number, [x, y]: [number, number], color: string) => {
    if (age < 0 || age > 0.8) return;
    const rx = 30 + age * 420, ry = 22 + age * 300;
    put(ring(color), x - rx, y - ry, rx * 2, ry * 2, { alpha: 1 - age / 0.8, smooth: true });
  };
  const soul = (x: number, y: number, size: number, alpha: number) => put(soulFace(), x - 6 * size, y - 7.5 * size, 12 * size, 15 * size, { alpha: clamp(alpha) });
  /** Only what has been laid into the scene since `from` is shaken. */
  const shake = (from: number, amount: number) => {
    if (!full || amount <= 0) return;
    const tick = Math.floor(t * 40), dx = (chance(tick) - 0.5) * amount * k, dy = (chance(tick + 7) - 0.5) * amount * k;
    for (let i = from; i < out.length; i++) {
      out[i]!.x += dx;
      out[i]!.y += dy;
    }
  };
  const from = out.length;

  if (phase === 1) {
    // He strains at the chains, they burst, and the wings beat open.
    if (t < 1.6) figure('jailer', loop, 8, angel, 1 + (full ? 0.03 * Math.sin(t * 16) * span(t, 0.4, 1.6) : 0));
    else if (t < 3.1) figure('jailer-unfold', Math.min(8, Math.floor(ease(span(t, 1.65, 2.7)) * 8.99)), 9, angel, 1 + (full ? 0.08 * Math.sin(span(t, 2.3, 3.1) * Math.PI) : 0));
    else figure('jailer2', loop, 8, angel);
    burst(t - 1.6, on(240, 205), 90, ['#8a8aa8', '#46465a', '#ff9420', '#ffe08a'], 290, 4.5, 1);
    wave(t - 2.6, on(240, 118), '#d0a0ff');
    burst(t - 2.6, on(240, 118), 60, ['#e8c8ff', '#a850ff'], 340, 3.5, 40, 40);
    shake(from, t < 1.6 ? span(t, 0, 1.6) * 3 : Math.max(0, 1 - (t - 1.6) * 1.4) * 10);
    if (full && t > 1.6) veil('#ffffff', 0.8 - (t - 1.6) * 3);
  } else if (phase === 2) {
    // Three blows from within, each bending the bars further; at the third they burst and the wings catch fire.
    const hits = [2.4, 2.9, 3.4], struck = hits.filter((h) => t >= h).length;
    const punch = 1 + (full ? Math.max(0, ...hits.map((h) => (t >= h ? 0.09 * Math.max(0, 1 - (t - h) * 5) : 0))) : 0);
    if (t < 2.4) figure('jailer2', loop, 8, angel, 1 + (full ? 0.02 * Math.sin(t * 9) * span(t, 0.5, 2) : 0));
    else if (t < 3.4) figure('jailer-crack', struck - 1, 3, angel, punch);
    else if (t < 4.4) figure('jailer-ignite', Math.min(3, Math.floor(span(t, 3.8, 4.4) * 3.99)), 4, angel, punch);
    else figure('jailer3', loop, 8, angel);
    hits.forEach((h, i) => {
      wave((t - h) * 1.6, on(240, 163), '#e8c8ff');
      burst(t - h, on(240, 163), 14 + i * 20, ['#8a8aa8', '#e8c8ff'], 180 + i * 60, 3.5, 60 + i);
    });
    const [x, y] = on(240, 163);
    for (let i = 0; i < 26; i++) {
      const age = t - 3.4 - chance(i) * 0.5;
      if (age < 0 || age > 1.4) continue;
      const a = chance(i + 3) * Math.PI * 2, far = 22 + age * (180 + chance(i + 5) * 140);
      soul(x + Math.cos(a) * far, y + Math.sin(a) * far * 0.7, 0.8 + age, 1 - age / 1.4);
    }
    for (const [wing, seed] of [[82, 90], [398, 190]] as const) burst(t - 3.9, on(wing, 96), 50, ['#ff9420', '#ffe08a', '#d84c08'], 150, 4, seed, -80);
    shake(from, Math.max(t < 2.4 ? span(t, 0.3, 2.4) * 2 : 0, ...hits.map((h, i) => (t >= h ? Math.max(0, 1 - (t - h) * 4) * (7 + i * 6) : 0))));
    if (full && t > 3.4) veil('#e8c8ff', 0.85 - (t - 3.4) * 2.5);
  } else if (t < 2.6) {
    // The souls are dragged back into him while he breaks open from within, and the view closes in.
    const zoom = 1 + (full ? ease(span(t, 0.8, 2.6)) * 0.28 : 0);
    figure('jailer-split', Math.min(3, Math.floor(span(t, 0.9, 2.4) * 3.99)), 4, { ...angel, y: angel.y + (zoom - 1) * 110 }, zoom);
    const [x, y] = on(240, 140);
    for (let i = 0; i < 30; i++) {
      const age = span(t, chance(i) * 1.2, chance(i) * 1.2 + 0.9);
      if (age <= 0 || age >= 1) continue;
      const a = chance(i + 3) * Math.PI * 2 + age * 2, far = 270 * (1 - age * age);
      soul(x + Math.cos(a) * far, y + Math.sin(a) * far * 0.7, 1.1 - age * 0.7, age * 4);
    }
    shake(from, span(t, 0.6, 2.6) * 12);
    veil('#000000', span(t, 2.45, 2.6));
  } else if (t < 4.5) {
    // Nothing but the eye. It opens, looks about, finds you, and shuts.
    veil('#000000', 1);
    const open = ease(span(t, 2.95, 3.25)) * (1 - span(t, 4.08, 4.16));
    const img = strip('jailer3');
    if (open > 0.02 && img) {
      const px = img.naturalWidth / 8, big = 1 + span(t, 3.7, 4.1) * 0.5;
      const x = W / 2 + (t < 3.7 ? Math.sin((t - 3.2) * 9) * 7 : 0), y = H / 2;
      put(halo(), x - 100 * big, y - 100 * big, 200 * big, 200 * big, { smooth: true });
      // Cut to the shape of the eye, so that nothing of the lids about it shows. It is painted in the middle, 66 down.
      const clip = Array.from({ length: 24 }, (_, i) => {
        const a = (i / 24) * Math.PI * 2;
        return [left + (x + Math.cos(a) * 39 * big) * k, top + (y + Math.sin(a) * 25.5 * big * open) * k];
      }).flat();
      put(img, x - 45 * big, y - 36 * big * open, 90 * big, 72 * big * open, { from: [(px / 2) - 30, (66 + PAD) * S - 24, 60, 48], clip });
    }
  } else {
    // And then it.
    const age = t - 4.5, rest = stance(3);
    const grow = !full ? 1 : age < 0.14 ? 0.2 + (age / 0.14) * 1.7 : age < 0.3 ? 1.9 - ((age - 0.14) / 0.16) * 0.65 : 1.25 - ease(span(age, 1.6, 3.3)) * 0.25;
    veil('#000000', 1 - span(age, 2.4, 3.4));
    const at = out.length;
    figure('jailer4', loop, 8, rest, grow, full ? 1 : span(age, 0, 0.8));
    if (full) {
      wave(age - 0.1, [W / 2, 150], '#ff3050');
      burst(age, [W / 2, 150], 120, ['#ff3050', '#e8c8ff', '#ffffff', '#46465a'], 480, 6, 7, 80);
      shake(at, Math.max(0, 1.3 - age) * 27 + 1.5);
      veil('#ffffff', 1 - age * 8);
      if (age > 0.12) veil('#c01030', 0.55 - (age - 0.12) * 1.1);
    }
  }
}
