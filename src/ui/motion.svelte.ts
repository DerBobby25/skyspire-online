// How much moves, as the player has set it. Components that move things from script ask `motion.level`; styles go by
// the data-motion attribute on the page, mostly in motion.css. Without a graphics card it is always minimal, and
// what the player had set is kept for when there is one.
import { gpu } from './gfx/gpu';

export const MOTIONS = [
  { id: 'full', name: 'Full', text: 'Everything moves.' },
  { id: 'reduced', name: 'Reduced', text: 'Drops the costlier effects: less weather, a calmer sky and fewer glows and flashes.' },
  { id: 'minimal', name: 'Minimal', text: 'For performance: only what you need to follow the game, standing still.' },
] as const;
export type Motion = (typeof MOTIONS)[number]['id'];

const KEY = 'skyspire-animations';
const stored = localStorage.getItem(KEY);

const chosen: Motion = MOTIONS.find((m) => m.id === stored)?.id ?? 'full';
export const motion = $state({ level: gpu.on ? chosen : ('minimal' as Motion) });
document.documentElement.dataset.motion = motion.level;

/** For this visit only: what the player had chosen stays stored. */
export function calm(on: boolean): void {
  motion.level = !gpu.on || on ? 'minimal' : ((localStorage.getItem(KEY) as Motion | null) ?? 'full');
  document.documentElement.dataset.motion = motion.level;
}

export function setMotion(level: Motion): void {
  if (!gpu.on) return;
  motion.level = level;
  document.documentElement.dataset.motion = level;
  localStorage.setItem(KEY, level);
}
