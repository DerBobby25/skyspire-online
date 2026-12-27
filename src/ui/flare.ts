// The flare of a level-up: a few hard blinks. It was a soft glow fading up and down; mixing that large an area anew
// on every frame made the frame rate drop with every level-up.

/** [milliseconds in, opacity from then on]. */
type Steps = readonly (readonly [number, number])[];

const blinks = (steps: Steps) => (node: HTMLElement) => {
  const timers = steps.map(([at, opacity]) => setTimeout(() => (node.style.opacity = String(opacity)), at));
  return () => timers.forEach(clearTimeout);
};

/** The frame around the profile: on, off, on, half, gone. */
export const flare = blinks([[0, 1], [220, 0], [340, 1], [760, 0.5], [960, 0]]);
/** The light over the hero: one short flash. */
export const flash = blinks([[0, 1], [110, 0]]);
