// The stall of the Aether shop: the keeper behind the counter, the crystals floating beside them and the burst of a
// purchase. The pictures are painted by scripts/pixel/shop.mjs.
import crystal from '../../../assets/shop/crystal.png';
import hall from '../../../assets/shop/hall.png';
import keeper from '../../../assets/shop/keeper.png';
import { motion } from '../../motion.svelte';
import { paintedOnce, picture } from '../pictures';
import type { Sprite } from '../scene';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const BURST_MS = 900;

const light = (colour: string) => paintedOnce(`shop light ${colour}`, 128, 128, (c) => {
  const fill = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  fill.addColorStop(0, `${colour}cc`);
  fill.addColorStop(0.4, `${colour}40`);
  fill.addColorStop(1, `${colour}00`);
  c.fillStyle = fill;
  c.fillRect(0, 0, 128, 128);
});

const dot = (colour: string) => paintedOnce(`shop dot ${colour}`, 2, 2, (c) => {
  c.fillStyle = colour;
  c.fillRect(0, 0, 2, 2);
});

/** `bought` is when something was last bought, on the page's clock. */
export function shopScene(bought: number, time: number, width: number, height: number): Sprite[] {
  const sprites: Sprite[] = [];
  const moving = motion.level !== 'minimal' && !reduced.matches;
  const full = motion.level === 'full' && !reduced.matches;
  // The hall fills the frame, centred; everything else is placed in its 960 by 540.
  const s = Math.max(width / 960, height / 540);
  const left = (width - 960 * s) / 2, top = (height - 540 * s) / 2;
  const at = (x: number, y: number) => [left + x * s, top + y * s] as const;
  const back = picture(hall);
  if (back) sprites.push({ image: back, x: left, y: top, w: 960 * s, h: 540 * s });

  const glow = (colour: string, x: number, y: number, size: number, alpha: number) => {
    const [px, py] = at(x, y);
    sprites.push({ image: light(colour), x: px - (size * s) / 2, y: py - (size * s) / 2, w: size * s, h: size * s, alpha, smooth: true });
  };
  // The two lanterns on their chains.
  for (const [i, x] of [344, 616].entries()) {
    const flicker = full ? 0.72 + 0.12 * Math.sin(time / 170 + i * 2) + 0.08 * Math.sin(time / 67 + i * 5) : 0.78;
    glow('#ffb04a', x, 104, 130, flicker);
    const [px, py] = at(x - 8, 92);
    sprites.push({ image: dot('#3a2410'), x: px, y: py, w: 16 * s, h: 24 * s });
    sprites.push({ image: dot('#ffd978'), x: px + 4 * s, y: py + 5 * s, w: 8 * s, h: 14 * s });
  }

  const burst = full ? Math.max(0, 1 - (time - bought) / BURST_MS) : 0;
  glow('#3fd0d8', 480, 290, 260 + 120 * burst, Math.min(1, 0.35 + burst));

  const figure = picture(keeper);
  if (figure) {
    // Breathing: up and down by a single pixel of the picture.
    const breath = moving && Math.floor(time / 1100) % 2 ? 1 : 0;
    const [x, y] = at(392, 402 - 187 + breath);
    sprites.push({ image: figure, x, y, w: 176 * s, h: 187 * s });
    // Two lights in the hood; now and then they close.
    const shut = moving && time % 4200 < 140;
    for (const eye of [469, 491]) {
      const ey = 402 - 187 + 74 + breath;
      if (!shut) glow('#8affe8', eye, ey, 22, 0.9);
      const [px, py] = at(eye - 3, ey - (shut ? 0 : 2));
      sprites.push({ image: dot('#d8fff6'), x: px, y: py, w: 6 * s, h: (shut ? 1 : 4) * s });
    }
  }

  const gem = picture(crystal);
  if (gem) {
    for (const [i, [x, y, size]] of [[372, 214, 1], [590, 196, 1.15], [408, 140, 0.7], [556, 132, 0.6]].entries()) {
      const bob = moving ? Math.round(Math.sin(time / 700 + i * 1.7) * 5) : 0;
      glow('#3fd0d8', x!, y! + bob, 70 * size!, 0.55);
      const [px, py] = at(x! - 12 * size!, y! - 18 * size! + bob);
      sprites.push({ image: gem, x: px, y: py, w: 24 * size! * s, h: 36 * size! * s });
    }
  }

  if (full) {
    // Motes of Aether rising from behind the counter.
    for (let i = 0; i < 18; i++) {
      const p = (time / 5200 + i / 18) % 1;
      const [px, py] = at(380 + ((i * 73) % 200) + Math.sin(i + p * 6) * 10, 390 - p * 260);
      sprites.push({ image: dot('#8affe8'), x: px, y: py, w: (i % 3 ? 3 : 5), h: (i % 3 ? 3 : 5), alpha: Math.sin(p * Math.PI) });
    }
    if (burst) {
      for (let i = 0; i < 28; i++) {
        const angle = (i / 28) * Math.PI * 2, far = (1 - burst) * (90 + (i % 4) * 35);
        const [px, py] = at(480 + Math.cos(angle) * far, 290 + Math.sin(angle) * far * 0.8);
        sprites.push({ image: dot(i % 3 ? '#8affe8' : '#ffe9a0'), x: px, y: py, w: 4 * s, h: 4 * s, alpha: burst });
      }
    }
  }
  return sprites;
}
