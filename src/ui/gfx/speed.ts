// A browser may draw the page without the graphics card and still hand it out for WebGL (Firefox does), so that
// cannot be asked for. It shows in the frame rate instead, which is looked at once after the start.

/** Frames that take longer than this on average count as too slow: under 25 a second. */
const SLOW = 40;
/** The start is left to settle first, then this long is watched. */
const SETTLE = 3000, WATCH = 4000;

/** Calls `slow` if the game hardly gets any frames. Returns how to stop looking. */
export function watchSpeed(slow: () => void): () => void {
  let frame = 0, from = 0, last = 0, frames = 0;
  const step = (now: number) => {
    // A hidden page gets no frames, which says nothing about its speed: start again.
    if (!from || document.visibilityState !== 'visible' || now - last > 1000) {
      from = now;
      frames = 0;
    } else frames++;
    last = now;
    if (now - from < WATCH) frame = requestAnimationFrame(step);
    else if (frames && (now - from) / frames > SLOW) slow();
  };
  const timer = setTimeout(() => (frame = requestAnimationFrame(step)), SETTLE);
  return () => {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
  };
}
