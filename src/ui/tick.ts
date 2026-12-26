// The one clock for everything that moves in steps. With timers of their own, sprites change just after one another
// and the page is painted again for each; on a shared clock their changes land in the same frame.
const STEP = 50;
const running = new Set<(step: number) => void>();
let timer: ReturnType<typeof setInterval> | undefined;

/**
 * Calls `run` every `ms`, rounded to the clock's steps, until the returned function is called. It is given the time on
 * the clock, so that what belongs together stays in step.
 */
export function every(ms: number, run: (time: number) => void): () => void {
  const steps = Math.max(1, Math.round(ms / STEP));
  // Nothing runs before the clock's next period.
  let last = Math.floor(Math.round(performance.now() / STEP) / steps);
  const due = (step: number) => {
    // A late timer may skip a step, so it is not the step's number that counts but the period it falls in.
    const period = Math.floor(step / steps);
    if (period !== last) {
      last = period;
      run(period * steps * STEP);
    }
  };
  running.add(due);
  timer ??= setInterval(() => {
    const step = Math.round(performance.now() / STEP);
    for (const each of running) each(step);
  }, STEP);
  return () => {
    running.delete(due);
    if (running.size) return;
    clearInterval(timer);
    timer = undefined;
  };
}
