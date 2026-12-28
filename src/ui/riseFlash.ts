// An enemy's blow that has grown flashes, so that it is not missed.
import { glide } from './frames';
import { motion } from './motion.svelte';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const last = new WeakMap<Element, { shown: string; value: number; at: number }>();

/** Often enough to be seen, seldom enough not to flicker. */
const EVERY_MS = 700;
const HOT = { color: '#ffd08a', textShadow: '0 0 4px #ff8a1f, 0 0 12px #ff7a1a, 0 0 22px #ff7a1a' };

/**
 * Writes a number into an element that may be growing: `shown` is the text, `value` what it stands for, left out while
 * the number does not grow. A growing number only changes when it flashes, so the two stay in step however fast it
 * climbs.
 */
export const flashOnRise = (shown: string, value: number | undefined) => (element: HTMLElement) => {
  const before = last.get(element);
  const now = performance.now();
  // Not growing, the first sight, or a new fight that starts lower: written as it is.
  if (value === undefined || !before || value < before.value) {
    element.textContent = shown;
    if (value === undefined) last.delete(element);
    else last.set(element, { shown, value, at: now });
    return;
  }
  if (shown === before.shown || now - before.at < EVERY_MS) return;
  element.textContent = shown;
  last.set(element, { shown, value, at: now });
  if (!element.checkVisibility()) return;

  if (motion.level === 'minimal') {
    // No movement and no fading: it is lit for a moment and gone.
    Object.assign(element.style, HOT);
    setTimeout(() => (element.style.color = element.style.textShadow = ''), 250);
    return;
  }
  glide(element.animate([HOT, { ...HOT, offset: 0.3 }, {}], { duration: 350 }));
  if (motion.level === 'full' && !reduced.matches) {
    glide(element.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.16)', offset: 0.25 }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' }));
  }
};
