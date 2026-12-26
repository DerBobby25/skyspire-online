// Steps through the frames of a picture strip inside an svg. A CSS animation there is worked out anew on every
// screen frame, hundreds of times a second on fast screens, though the picture only changes a few times.
import { motion } from './motion.svelte';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

/** For `{@attach}`: a strip of `frames` pictures, each `width` wide, shown once through in `seconds`. */
export const flipbook = (frames: number, seconds: number, width: number) => (node: SVGElement) => {
  if (frames <= 1 || motion.level === 'minimal' || reduced.matches) return;
  const each = (seconds * 1000) / frames;
  let shown = 0;
  const timer = setInterval(() => {
    // Counted from a shared start, so that what belongs together stays in step. What is marked data-still only
    // moves under the mouse.
    const frame = node.closest('[data-still]:not(:hover)') ? 0 : Math.floor(performance.now() / each) % frames;
    if (frame !== shown) node.style.transform = `translateX(${-(shown = frame) * width}px)`;
  }, each / 2);
  return () => {
    clearInterval(timer);
    node.style.transform = '';
  };
};

/**
 * The same for a strip of pictures in the page itself: an element `frames` times as wide as what it shows. A CSS
 * animation has the whole picture around it put together anew on every screen frame, even between two steps.
 */
export const filmstrip = (frames: number, seconds: number) => (node: HTMLElement) => {
  if (reduced.matches) return;
  const each = (seconds * 1000) / frames;
  let shown = 0;
  const timer = setInterval(() => {
    const frame = Math.floor(performance.now() / each) % frames;
    // What is hidden stands still.
    if (frame === shown || node.closest('.asleep')) return;
    node.style.transform = `translateX(${-(shown = frame) * (100 / frames)}%)`;
  }, each / 2);
  return () => {
    clearInterval(timer);
    node.style.transform = '';
  };
};
