// Steps through the frames of a picture strip inside an svg. A CSS animation there is worked out anew on every
// screen frame, hundreds of times a second on fast screens, though the picture only changes a few times.
import { motion } from './motion.svelte';
import { every } from './tick';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

/** A frame's length on the clock's steps: 112.5 ms becomes 100. */
const stepped = (ms: number) => Math.max(1, Math.round(ms / 50)) * 50;

/** For `{@attach}`: a strip of `frames` pictures, each `width` wide, shown once through in `seconds`. */
export const flipbook = (frames: number, seconds: number, width: number) => (node: SVGElement) => {
  if (frames <= 1 || motion.level === 'minimal' || reduced.matches) return;
  const each = stepped((seconds * 1000) / frames);
  let shown = 0;
  const stop = every(each, (time) => {
    // What is marked data-still only moves under the mouse.
    const frame = node.closest('[data-still]:not(:hover)') ? 0 : Math.floor(time / each) % frames;
    if (frame !== shown) node.style.transform = `translateX(${-(shown = frame) * width}px)`;
  });
  return () => {
    stop();
    node.style.transform = '';
  };
};

/**
 * The same for a strip of pictures in the page itself: an element `frames` times as wide as what it shows. A CSS
 * animation has the whole picture around it put together anew on every screen frame, even between two steps.
 */
export const filmstrip = (frames: number, seconds: number, ahead = 0) => (node: HTMLElement) => {
  if (motion.level === 'minimal' || reduced.matches) return;
  const each = stepped((seconds * 1000) / frames);
  let shown = 0;
  const stop = every(each, (time) => {
    const frame = Math.floor((time + ahead) / each) % frames;
    // What is hidden stands still.
    if (frame === shown || node.closest('.asleep')) return;
    node.style.transform = `translateX(${-(shown = frame) * (100 / frames)}%)`;
  });
  return () => {
    stop();
    node.style.transform = '';
  };
};

/** For `{@attach}`: the picture in an element bobs up by `rise` percent and back, in four hard steps each way. */
export const bobbing = (seconds: number, rise: number, ahead = 0) => (node: HTMLElement) => {
  if (motion.level !== 'full' || reduced.matches) return;
  const picture = node.querySelector<HTMLElement>(':scope > img:not(.level, .stats)');
  if (!picture) return;
  let shown = 0;
  const stop = every(stepped((seconds * 1000) / 4), (time) => {
    const round = (time + ahead) / (seconds * 1000), part = round % 1;
    const step = Math.floor((Math.floor(round) % 2 ? 1 - part : part) * 4);
    if (step === shown || node.closest('.asleep')) return;
    // The relic sits a little high to begin with.
    picture.style.translate = `0 ${-6 - ((rise - 6) * (shown = step)) / 4}%`;
  });
  return () => {
    stop();
    picture.style.translate = '';
  };
};
