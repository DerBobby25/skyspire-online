// The death of a beaten monster. The fight goes on at once, so what dies is a still copy of the monster laid over
// the one that follows; the game itself does not wait.
import { bezier } from './gfx/bezier';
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

const out = bezier(0, 0, 0.58, 1), into = bezier(0.42, 0, 1, 1);

/** The canvas the splinters are painted on, and where on it they start. */
const FIELD = { width: 520, height: 300, x: 260, y: 200 };
let field: HTMLCanvasElement | undefined;
let flying = 0;

/**
 * Square splinters flying off the middle of the figure and falling. They move sixty times a second, like the rest of
 * the figures: an animation of the browser's moves them on every screen frame, and on fast screens that made the frame
 * rate drop with every death.
 */
function burst(ghost: HTMLElement): void {
  if (!field) {
    field = document.createElement('canvas');
    field.style.cssText = `position: absolute; left: 50%; top: 68%; margin: ${-FIELD.y}px 0 0 ${-FIELD.x}px; width: ${FIELD.width}px; height: ${FIELD.height}px; pointer-events: none;`;
  }
  const canvas = field;
  ghost.after(canvas);
  cancelAnimationFrame(flying);
  const ratio = devicePixelRatio;
  canvas.width = Math.round(FIELD.width * ratio);
  canvas.height = Math.round(FIELD.height * ratio);
  const c = canvas.getContext('2d')!;
  const shards = Array.from({ length: SHARDS }, (_, i) => {
    const angle = Math.PI * (1.05 + (0.9 * i) / (SHARDS - 1)), reach = 90 + ((i * 47) % 80);
    return { x: Math.cos(angle) * reach * 1.4, y: Math.sin(angle) * reach, size: i % 3 ? 8 : 12, colour: i % 2 ? '#fff' : '#ffd45a' };
  });
  const began = performance.now();
  let drawn = 0;
  const fly = (now: number) => {
    const t = Math.max(0, now - began) / (DEATH_MS + 100);
    if (t >= 1) return canvas.remove();
    flying = requestAnimationFrame(fly);
    if (now - drawn < 1000 / 60 - 2) return;
    drawn = now;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.clearRect(0, 0, FIELD.width, FIELD.height);
    // Up and out, slowing down; then falling, faster and faster, and fading.
    const rising = t < 0.55, p = rising ? out(t / 0.55) : into((t - 0.55) / 0.45);
    c.globalAlpha = rising ? 1 : 1 - p;
    for (const shard of shards) {
      const x = FIELD.x + (rising ? shard.x * 0.7 * p : shard.x * (0.7 + 0.3 * p));
      const y = FIELD.y + (rising ? shard.y * p : shard.y + 70 * p);
      c.fillStyle = '#1a0d05';
      c.fillRect(x - 2, y - 2, shard.size + 4, shard.size + 4);
      c.fillStyle = shard.colour;
      c.fillRect(x, y, shard.size, shard.size);
    }
  };
  fly(began);
}
