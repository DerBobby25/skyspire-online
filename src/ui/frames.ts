// The one beat for the figures and what happens to them: sixty times a second, also on faster screens, and all of it in
// the same frames. With beats of their own, things would change one after another and the page would be put together
// anew on nearly every frame of the screen. What is meant to glide takes every frame of the screen instead: the weather
// asks for that here, and the browser moves damage numbers, bars and the jolt of a hit by itself.

/** A little under a sixtieth of a second, as frames never come quite on time. */
const LEAST = 1000 / 60 - 2;

type Listener = (time: number) => void;
const running = new Set<Listener>();
const gliding = new Set<Listener>();
let frame = 0;
let drawn = 0;

function beat(time: number): void {
  frame = requestAnimationFrame(beat);
  for (const each of gliding) each(time);
  if (time - drawn < LEAST) return;
  drawn = time;
  for (const each of running) each(time);
}

/**
 * Calls `run` on every beat, or on every screen frame with `glide`, until the returned function is called. Frames are
 * only asked for while someone listens.
 */
export function eachFrame(run: Listener, glide = false): () => void {
  const listeners = glide ? gliding : running;
  listeners.add(run);
  frame ||= requestAnimationFrame(beat);
  return () => {
    listeners.delete(run);
    if (running.size || gliding.size) return;
    cancelAnimationFrame(frame);
    frame = 0;
  };
}

/**
 * Moves an animation of the browser's on the beat. Left to itself it moves on every screen frame, which on fast screens
 * costs a good part of the frame rate. It may be cancelled as usual.
 */
export function paced(animation: Animation): Animation {
  // Where it already is, should it have been set to start part of the way in.
  const began = performance.now() - Number(animation.currentTime ?? 0);
  const end = Number(animation.effect!.getComputedTiming().endTime);
  animation.pause();
  const stop = eachFrame(() => {
    if (animation.playState === 'idle') return stop();
    const at = performance.now() - began;
    if (at < end) animation.currentTime = at;
    else {
      stop();
      animation.finish();
    }
  });
  return animation;
}
