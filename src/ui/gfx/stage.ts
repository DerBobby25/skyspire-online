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
 * For `{@attach}` on a canvas: `scene` is asked for what to show at a time, in CSS pixels of the canvas, up to sixty
 * times a second while things move. It is only painted when something in it has changed. A page may only use the card
 * for so many canvases at once: a `plain` one does without, and so does a `picture`, which also never moves.
 */
export const stage = (scene: (time: number, width: number, height: number) => Sprite[], kind?: 'picture' | 'plain') => (canvas: HTMLCanvasElement) => {
  // A canvas keeps the kind of context it first had, so the choice is made once.
  const painter = (!kind && gpu.on && webglPainter(canvas)) || flatPainter(canvas);
  const stands = () => kind === 'picture' || still();
  let last = '', drawn = 0, frame = 0;
  // A canvas of the card is empty again once it has been shown; who wants to copy it asks for it to be painted.
  const repaint = () => {
    last = '';
    show(performance.now());
  };
  canvas.addEventListener('repaint', repaint);
  // What the card held is gone when it comes back.
  const forgotten = () => (last = '');
  canvas.addEventListener('webglcontextrestored', forgotten);
  const seen = () => canvas.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true } as CheckVisibilityOptions);
  /** False if the canvas is not to be seen. */
  const show = (time: number) => {
    // Nothing is worked out for what is not seen.
    if (!seen()) return false;
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return false;
    const sprites = scene(time, width, height);
    // Painted anew only when the list differs from the last one: most figures change ten times a second or less.
    const now = `${width} ${height} ${devicePixelRatio} ${JSON.stringify(sprites, (key, value) => (key === 'image' ? identify(value) : value))}`;
    if (now !== last) {
      last = now;
      painter.paint(sprites, width, height, devicePixelRatio);
    }
    return true;
  };
  // Frames are asked for only while things move and are seen: asking alone already costs time on each one.
  const run = (time: number) => {
    frame = stands() ? 0 : requestAnimationFrame(run);
    if (!frame || time - drawn < LEAST) return;
    drawn = time;
    if (show(time)) return;
    cancelAnimationFrame(frame);
    frame = 0;
  };
  frame = requestAnimationFrame(run);
  // Standing still, a look ten times a second is enough. Out of sight, the shared clock watches for its return.
  const stop = every(50, (time) => {
    if (stands()) {
      if (time % 100 === 0) show(time);
    } else if (!frame && show(time)) frame = requestAnimationFrame(run);
  });
  return () => {
    canvas.removeEventListener('repaint', repaint);
    canvas.removeEventListener('webglcontextrestored', forgotten);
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
