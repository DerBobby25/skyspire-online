// The death of a beaten monster. The fight goes on at once, so what dies is a still copy of the monster laid over
// the one that follows; the game itself does not wait.
import { motion } from './motion.svelte';

export const DEATH_MS = 450;

const SHARDS = 12;

/**
 * Lets a copy of `foe` flash, collapse onto the floor and burst into shards. Call it while `foe` still shows the beaten
 * monster. "Reduced" only lets it collapse; where nothing may move, do not call it at all.
 */
export function die(foe: HTMLElement): void {
  const full = motion.level === 'full';
  const ghost = foe.cloneNode(true) as HTMLElement;
  ghost.style.pointerEvents = 'none';
  ghost.style.transformOrigin = '50% 100%';
  ghost.style.willChange = 'transform, opacity';
  // A copied canvas is empty: the picture is painted now, while the monster is still the beaten one, and copied over.
  const pictures = foe.querySelectorAll('canvas');
  ghost.querySelectorAll('canvas').forEach((canvas, i) => {
    const picture = pictures[i]!;
    picture.dispatchEvent(new Event('repaint'));
    Object.assign(canvas, { width: picture.width, height: picture.height });
    canvas.getContext('2d')!.drawImage(picture, 0, 0);
  });
  foe.after(ghost);
  // It collapses onto the floor. Only what the graphics card can animate by itself: cutting the figure off at the
  // floor instead would have it drawn anew on every frame.
  const sunk = { opacity: 0, transform: 'translateY(4%) scale(1.15, 0.35)' };
  const run = ghost.animate(
    full
      ? [
          { transform: 'none', filter: 'brightness(5)' },
          { transform: 'translateX(7px)', filter: 'brightness(3)', offset: 0.2 },
          { transform: 'translateX(-7px)', filter: 'brightness(1)', offset: 0.4 },
          { ...sunk, filter: 'brightness(0.6)' },
        ]
      : [{ opacity: 1, transform: 'none' }, sunk],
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
