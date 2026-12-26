// Puts a scene on a canvas and keeps it up to date.
import { motion } from '../motion.svelte';
import { every } from '../tick';
import { flatPainter } from './flat';
import { gpu } from './gpu';
import type { Sprite } from './scene';
import { webglPainter } from './webgl';

/** Sixty times a second is enough for everything that moves in the game, also on fast screens. */
const LEAST = 1000 / 60 - 2;

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
export const still = () => motion.level === 'minimal' || reduced.matches;

/**
 * For `{@attach}` on a canvas: `scene` is asked for what to show at a time, in CSS pixels of the canvas. While things
 * move it is painted sixty times a second; standing still, only when something in it has changed. A `picture` never
 * moves and is painted without the card, of which a page may only use so many at once.
 */
export const stage = (scene: (time: number, width: number, height: number) => Sprite[], picture = false) => (canvas: HTMLCanvasElement) => {
  // A canvas keeps the kind of context it first had, so the choice is made once.
  const painter = (!picture && gpu.on && webglPainter(canvas)) || flatPainter(canvas);
  const stands = () => picture || still();
  let last = '', drawn = 0, frame = 0;
  // A canvas of the card is empty again once it has been shown; who wants to copy it asks for it to be painted.
  const repaint = () => {
    last = '';
    show(performance.now());
  };
  canvas.addEventListener('repaint', repaint);
  const show = (time: number) => {
    // Nothing is worked out for what is not seen.
    if (!canvas.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true } as CheckVisibilityOptions)) return;
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const sprites = scene(time, width, height);
    if (stands()) {
      // Painted anew only when the list differs from the last one.
      const now = `${width} ${height} ${devicePixelRatio} ${JSON.stringify(sprites, (key, value) => (key === 'image' ? identify(value) : value))}`;
      if (now === last) return;
      last = now;
    } else last = '';
    painter.paint(sprites, width, height, devicePixelRatio);
  };
  // Frames are asked for only while things move: asking alone already costs time on each one.
  const run = (time: number) => {
    frame = stands() ? 0 : requestAnimationFrame(run);
    if (!frame || time - drawn < LEAST) return;
    drawn = time;
    show(time);
  };
  frame = requestAnimationFrame(run);
  // Standing still, a look ten times a second is enough.
  const stop = every(100, (time) => {
    if (stands()) show(time);
    else frame ||= requestAnimationFrame(run);
  });
  return () => {
    canvas.removeEventListener('repaint', repaint);
    cancelAnimationFrame(frame);
    stop();
    painter.destroy();
  };
};

const ids = new WeakMap<object, number>();
let next = 0;
function identify(image: object): number {
  let id = ids.get(image);
  if (id === undefined) ids.set(image, (id = next++));
  return id;
}
