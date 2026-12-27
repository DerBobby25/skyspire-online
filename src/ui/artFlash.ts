// A sword art that goes off shows it on its button, so that the automatic ones are not missed.
import { glide } from './frames';
import { motion } from './motion.svelte';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const last = new WeakMap<Element, number>();

/** For an art's button, with the seconds its cooldown still has: they only ever go up when the art was used. */
export const flashOnUse = (left: number) => (button: HTMLElement) => {
  const before = last.get(button);
  last.set(button, left);
  if (before === undefined || left <= before + 0.5 || !button.checkVisibility()) return;

  const light = button.appendChild(document.createElement('i'));
  light.setAttribute('aria-hidden', 'true');
  light.style.cssText = 'position: absolute; inset: -4px; pointer-events: none; border: 3px solid #fff2a8; background: #fff2a855; box-shadow: 0 0 14px 2px #ffd166;';
  const full = motion.level === 'full' && !reduced.matches;
  if (motion.level === 'minimal') {
    // No movement and no fading: it is lit for a moment and gone.
    setTimeout(() => light.remove(), 350);
    return;
  }
  const flash = glide(light.animate([{ opacity: 1 }, { opacity: 1, offset: 0.25 }, { opacity: 0 }], { duration: 600 }));
  flash.onfinish = () => light.remove();
  if (full) {
    // The button jumps out and settles again.
    glide(button.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22)', offset: 0.25 }, { transform: 'scale(0.96)', offset: 0.65 }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' }));
  }
};
