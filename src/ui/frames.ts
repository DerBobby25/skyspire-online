// The beat of everything that moves. Figures and what happens to them move sixty times a second, also on faster
// screens, all of it in the same frames: with beats of their own, things would change one after another and the page
// would be put together anew on nearly every frame of the screen. What is meant to glide (the weather, damage numbers,
// bars, the jolt of a hit, what the styles animate) moves on every screen frame. The player's frame limit caps both.
import { fps } from './fps.svelte';

const PLAIN = 60;

type Listener = (time: number) => void;

/** Lets through `rate` calls a second on average, whatever the screen's own rate is; all of them for a rate of 0. */
function gate(): (time: number, rate: number) => boolean {
  let next = 0;
  return (time, rate) => {
    if (!rate) return true;
    const step = 1000 / rate;
    // Frames never come quite on time.
    if (time < next - 2) return false;
    // After a pause, or at a lower rate than asked for, it starts afresh instead of catching up.
    next = next + step < time ? time + step : next + step;
    return true;
  };
}

const running = new Set<Listener>();
const gliding = new Set<Listener>();
const glideDue = gate();
const plainDue = gate();
let frame = 0;

function beat(time: number): void {
  frame = requestAnimationFrame(beat);
  if (!glideDue(time, fps.limit)) return;
  for (const each of gliding) each(time);
  if (!plainDue(time, Math.min(PLAIN, fps.limit || PLAIN))) return;
  for (const each of running) each(time);
}

/**
 * Calls `run` on every beat, or with `glide` as often as the limit and the screen allow, until the returned function
 * is called. Frames are only asked for while someone listens.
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

/** The animations of the browser's that the beat moves. */
const moved = new WeakSet<Animation>();

/**
 * Moves an animation of the browser's on the beat. Left to itself it moves on every screen frame, which on fast screens
 * costs a good part of the frame rate. It may be cancelled as usual.
 */
export function paced(animation: Animation, glide = false): Animation {
  // Where it already is, should it have been set to start part of the way in.
  const began = performance.now() - Number(animation.currentTime ?? 0);
  const end = Number(animation.effect!.getComputedTiming().endTime);
  const target = (animation.effect as KeyframeEffect).target;
  moved.add(animation);
  animation.pause();
  const stop = eachFrame(() => {
    if (animation.playState === 'idle') return stop();
    // With the limit lifted, the browser takes over again.
    if (glide && !fps.limit) {
      stop();
      moved.delete(animation);
      return animation.play();
    }
    const at = performance.now() - began;
    if (at >= end) {
      stop();
      animation.finish();
    } else if (!target?.closest('.asleep')) animation.currentTime = at;
  }, glide);
  return animation;
}

/** For what is meant to glide: left to the browser unless there is a limit to hold it to. */
export const glide = (animation: Animation): Animation => (fps.limit ? paced(animation, true) : animation);

/** Holds what the styles animate to the limit too. Called whenever something starts, and when the limit is set. */
export function limitStyles(): void {
  if (!fps.limit) return;
  for (const animation of document.getAnimations()) {
    const styled = animation instanceof CSSAnimation || animation instanceof CSSTransition;
    if (styled && !moved.has(animation) && animation.playState === 'running') paced(animation, true);
  }
}

for (const event of ['animationstart', 'transitionrun']) document.addEventListener(event, limitStyles, true);
