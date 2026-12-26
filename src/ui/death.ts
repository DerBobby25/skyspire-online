// The death of a beaten monster. The fight goes on at once, so what dies is a still copy of the monster laid over
// the one that follows; the game itself does not wait.
import { motion } from './motion.svelte';

export const DEATH_MS = 450;

const SHARDS = 12;

/**
 * Lets a copy of `foe` flash, sink into the floor and burst into shards. Call it while `foe` still shows the beaten
 * monster. "Reduced" only lets it sink; where nothing may move, do not call it at all.
 */
export function die(foe: HTMLElement): void {
  const full = motion.level === 'full';
  const ghost = foe.cloneNode(true) as HTMLElement;
  ghost.style.pointerEvents = 'none';
  foe.after(ghost);
  // Cut at its own lower edge while it sinks, so that it goes into the floor and not over what is below.
  const whole = 'inset(-50% -50% 0 -50%)';
  const sunk = { opacity: 0, transform: 'translateY(35%)', clipPath: 'inset(-50% -50% 35% -50%)' };
  const run = ghost.animate(
    full
      ? [
          { transform: 'none', clipPath: whole, filter: 'brightness(5)' },
          { transform: 'translateX(7px)', clipPath: whole, filter: 'brightness(3)', offset: 0.2 },
          { transform: 'translateX(-7px)', clipPath: whole, filter: 'brightness(1)', offset: 0.4 },
          { ...sunk, filter: 'brightness(0.6)' },
        ]
      : [{ opacity: 1, transform: 'none', clipPath: whole }, sunk],
    { duration: DEATH_MS, easing: 'ease-in', fill: 'forwards' },
  );
  run.onfinish = run.oncancel = () => ghost.remove();
  if (full) burst(ghost);
}

/** Square splinters flying off the middle of the figure and falling. */
function burst(ghost: HTMLElement): void {
  for (let i = 0; i < SHARDS; i++) {
    const shard = document.createElement('i');
    const size = i % 3 ? 8 : 12;
    shard.style.cssText = `position: absolute; left: 50%; top: 68%; width: ${size}px; height: ${size}px; pointer-events: none; background: ${i % 2 ? '#fff' : '#ffd45a'}; box-shadow: 0 0 0 2px #1a0d05;`;
    ghost.after(shard);
    const angle = Math.PI * (1.05 + (0.9 * i) / (SHARDS - 1)), reach = 90 + ((i * 47) % 80);
    const x = Math.cos(angle) * reach * 1.4, y = Math.sin(angle) * reach;
    const run = shard.animate(
      [
        { transform: 'translate(0, 0)', opacity: 1, easing: 'ease-out' },
        { transform: `translate(${x * 0.7}px, ${y}px)`, opacity: 1, offset: 0.55, easing: 'ease-in' },
        { transform: `translate(${x}px, ${y + 70}px)`, opacity: 0 },
      ],
      { duration: DEATH_MS + 100, fill: 'forwards' },
    );
    run.onfinish = run.oncancel = () => shard.remove();
  }
}
