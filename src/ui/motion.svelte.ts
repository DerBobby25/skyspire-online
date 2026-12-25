// How much moves, as the player has set it. Components that move things from script ask `motion.level`; styles go by
// the data-motion attribute on the page, mostly in motion.css.

export const MOTIONS = [
  { id: 'full', name: 'Full', text: 'Everything moves.' },
  { id: 'reduced', name: 'Reduced', text: 'Drops the costlier effects: less weather, a calmer sky and fewer glows and flashes.' },
  { id: 'minimal', name: 'Minimal', text: 'For performance: only what you need to follow the game, standing still.' },
] as const;
export type Motion = (typeof MOTIONS)[number]['id'];

const KEY = 'skyspire-animations';
const stored = localStorage.getItem(KEY);

export const motion = $state({ level: MOTIONS.find((m) => m.id === stored)?.id ?? ('full' as Motion) });
document.documentElement.dataset.motion = motion.level;

export function setMotion(level: Motion): void {
  motion.level = level;
  document.documentElement.dataset.motion = level;
  localStorage.setItem(KEY, level);
}
