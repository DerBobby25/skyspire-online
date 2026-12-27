// The frame rate: whether it is shown, and how often at most things move. Set in the settings and kept in this
// browser. Nothing is shown and nothing is limited unless asked for.

const SHOWN = 'skyspire-fps';
const LIMIT = 'skyspire-fps-limit';

/** Moves a second at most; 0 is no limit, so as often as the screen shows a frame. */
export const LIMITS = [30, 60, 120, 240, 0] as const;
export type Limit = (typeof LIMITS)[number];

const stored = Number(localStorage.getItem(LIMIT));

export const fps = $state({
  shown: localStorage.getItem(SHOWN) === 'on',
  limit: LIMITS.find((limit) => limit === stored) ?? (0 as Limit),
});

export function setFpsShown(shown: boolean): void {
  fps.shown = shown;
  localStorage.setItem(SHOWN, shown ? 'on' : 'off');
}

export function setFpsLimit(limit: Limit): void {
  fps.limit = limit;
  localStorage.setItem(LIMIT, String(limit));
}
