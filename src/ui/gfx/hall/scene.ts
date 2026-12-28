// The tower hall: the floor's landscape seen through a great arch under the stage.
import { BIOMES, SUMMIT_GATE, type Point } from '../../biomes';
import { motion } from '../../motion.svelte';
import { bezier } from '../bezier';
import { paintedOnce, picture } from '../pictures';
import type { Sprite } from '../scene';
import { art, CEILING, DECOR, FLOOR, FRAME, hasCeiling, SIGIL, SUMMIT_FRAME, VIEW, WALL, type Rect } from './art';

export type Hall = {
  theme: number;
  boss: boolean;
  summit: boolean;
  /** The boss that ends an area: its gate wears a crown of thorns while it waits. */
  greater?: boolean;
  /** Where the middle of the gate and the floor line are on the canvas, and how large the arch is drawn. */
  cx: number;
  floor: number;
  scale: number;
  /** A small still picture, instead of the hall behind the page. */
  preview?: boolean;
};

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const parting = bezier(0.6, 0, 0.3, 1), appearing = bezier(0, 0, 0.58, 1);

/** Returns what draws the hall. It remembers when the boss was called, for the doors and the fires. */
export function hallScene() {
  let called: boolean | undefined, since = -1e9;
  // The outline of the gate only changes with the hall's place.
  let holeKey = '', hole: number[] = [];

  return (hall: Hall, time: number, width: number, height: number): Sprite[] => {
    const { theme, boss, summit, greater = false, cx, floor, scale, preview = false } = hall;
    if (boss !== called) {
      // What is already so when the hall first shows does not happen again.
      since = called === undefined ? -1e9 : time;
      called = boss;
    }
    const biome = BIOMES[theme]!;
    const out: Sprite[] = [];
    // The arch is drawn around (250, 370) and then moved under the enemy, wherever the layout puts it.
    const tx = cx - 250 * scale, ty = floor - 370 * scale;
    const place = ([x, y, w, h]: Rect) => ({ x: tx + x * scale, y: ty + y * scale, w: w * scale, h: h * scale });
    // The previews shrink the pictures to less than their own size, where hard pixels would only flicker.
    const put = (name: string, at: { x: number; y: number; w: number; h: number }, more?: Partial<Sprite>) => {
      const image = picture(art(name));
      if (image) out.push({ image, ...at, smooth: preview, ...more });
    };
    const moving = !preview && motion.level !== 'minimal' && !reduced.matches;
    const step = (seconds: number) => Math.floor(time / (seconds * 250)) % 4;
    /** One of the four frames side by side in a strip. */
    const strip = (name: string, frame: number, at: { x: number; y: number; w: number; h: number }, more?: Partial<Sprite>) => {
      const image = picture(art(name));
      if (!image) return;
      const w = image.naturalWidth / 4;
      // With an outline the picture still lies over `at` as a whole.
      out.push({ image, ...at, from: [frame * w, 0, w, image.naturalHeight], smooth: preview, ...more });
    };

    const wall = picture(art(`wall-${theme}`));
    if (wall) {
      const k = (WALL * scale) / wall.naturalWidth;
      out.push({ image: wall, x: 0, y: 0, w: width, h: height, from: [-tx / k, -ty / k, width / k, height / k], tile: true, smooth: preview });
    }

    // A vast seal turns in the wall behind the gate.
    if (summit) put('summit-sigil', place(SIGIL), { alpha: 0.35, angle: moving && motion.level === 'full' ? (time / 80000) * Math.PI * 2 : 0 });

    const view = place(VIEW);
    const key = `${summit} ${theme} ${tx} ${ty} ${scale}`;
    if (key !== holeKey) {
      holeKey = key;
      hole = (summit ? SUMMIT_GATE : biome.gate).flatMap(([x, y]: Point) => [tx + x * scale, ty + y * scale]);
    }
    strip(`view-${theme}`, moving && motion.level === 'full' ? step(1.2) : 0, view, { clip: hole });
    if (summit) {
      // Two great doors that part when the boss is called.
      const gone = moving ? parting((time - since) / 1400) : 1;
      const open = (boss ? gone : 1 - gone) * 0.45 * view.w;
      put('summit-door', { ...view, x: view.x - open }, { clip: hole });
      put('summit-door', { ...view, x: view.x + open }, { clip: hole, flip: true });
    }

    if (summit) put('summit-gate', place(SUMMIT_FRAME));
    else put(`gate-${theme}`, place(FRAME));

    if (boss) {
      // A boss is waiting: the sky burns, the arch grows teeth and fires light up.
      const alpha = moving ? appearing((time - since) / 500) : 1;
      put(summit ? 'summit-danger' : `danger-${theme}`, place(summit ? SUMMIT_FRAME : FRAME), { alpha });
      if (greater && !summit) {
        put(`crown-${theme}`, place(SUMMIT_FRAME), { alpha });
        for (const x of [-34, 534]) strip('flame', moving ? step(0.6) : 0, place([x - 30, 32, 60, 140]), { alpha });
      }
      for (const x of [39, 461]) strip('flame', moving ? step(0.6) : 0, place([x - 18, 165, 36, 84]), { alpha });
    }

    const gap = paintedOnce(`colour ${biome.gap}`, 1, 1, (c) => {
      c.fillStyle = biome.gap;
      c.fillRect(0, 0, 1, 1);
    });
    out.push({ image: gap, x: 0, y: floor, w: width, h: Math.max(0, height - floor) });
    put(`floor-${theme}`, { x: cx - (FLOOR.width / 2) * scale, y: floor, w: FLOOR.width * scale, h: Math.max(FLOOR.height * scale, height - floor) });

    // A summit's gate stands alone.
    if (!summit) put(`decor-${theme}`, place(DECOR));

    const ceiling = hasCeiling(theme) ? picture(art(`ceiling-${theme}`)) : null;
    if (ceiling) {
      const k = (CEILING.width * scale) / ceiling.naturalWidth;
      out.push({ image: ceiling, x: 0, y: 0, w: width, h: CEILING.height * scale, from: [0, 0, width / k, ceiling.naturalHeight], tile: true, smooth: preview });
    }

    // The page's own background, laid thinly over the hall.
    if (!preview) out.push({ image: shade(width, height), x: 0, y: 0, w: width, h: height, smooth: true, alpha: boss ? 0.05 : 0.15 });
    return out;
  };
}

function shade(width: number, height: number) {
  const w = Math.ceil(width / 8), h = Math.ceil(height / 8);
  return paintedOnce(`shade ${w} ${h}`, w, h, (c) => {
    const fill = c.createRadialGradient(w / 2, 0, 0, w / 2, 0, Math.hypot(w / 2, h));
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    fill.addColorStop(0, '#1b2850');
    fill.addColorStop(0.6, bg);
    fill.addColorStop(1, bg);
    c.fillStyle = fill;
    c.fillRect(0, 0, w, h);
  });
}
