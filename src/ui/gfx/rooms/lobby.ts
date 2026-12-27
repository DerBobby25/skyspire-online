// The gate of a dungeon as it is chosen: the hall of its area with the soul's flames beside the gate. The boss or its
// grave stands in front, put there by DungeonLobby.svelte.
import flames from '../../../assets/altar/flames.png';
import { SOULS, soulOf } from '../../../game/souls';
import { motion } from '../../motion.svelte';
import { hallScene } from '../hall/scene';
import { weather } from '../hall/weather';
import { paintedOnce, picture } from '../pictures';
import type { Sprite } from '../scene';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

export interface Gate {
  tier: number;
  theme: number;
  colour: string;
  locked: boolean;
  cleared: boolean;
}

/** Where the floor line lies, and how large the arch is drawn, on a canvas of this size. */
export function gatePlace(width: number, height: number) {
  const floor = height * 0.85;
  return { floor, scale: Math.min(floor / 390, width / 520) };
}

const light = (colour: string) => paintedOnce(`gate light ${colour}`, 128, 128, (c) => {
  const fill = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  fill.addColorStop(0, `${colour}bb`);
  fill.addColorStop(0.45, `${colour}33`);
  fill.addColorStop(1, `${colour}00`);
  c.fillStyle = fill;
  c.fillRect(0, 0, 128, 128);
});
const dot = (colour: string) => paintedOnce(`gate dot ${colour}`, 2, 2, (c) => {
  c.fillStyle = colour;
  c.fillRect(0, 0, 2, 2);
});

export function gateScene() {
  const hall = hallScene();
  return (gate: Gate, time: number, width: number, height: number): Sprite[] => {
    const { floor, scale } = gatePlace(width, height);
    const moving = motion.level !== 'minimal' && !reduced.matches;
    const full = motion.level === 'full' && !reduced.matches;
    const cx = width / 2;
    // A boss still waiting makes the arch grow teeth and lights its fires.
    const waiting = !gate.locked && !gate.cleared;
    const out = hall({ theme: gate.theme, boss: waiting, summit: false, cx, floor, scale }, time, width, height);
    if (gate.locked) {
      out.push({ image: dot('#05030c'), x: 0, y: 0, w: width, h: height, alpha: 0.62 });
      return out;
    }

    // Two flames in the colour of the soul to be won; once it is claimed only their faint trace is left.
    const soul = soulOf(gate.tier);
    const colour = soul?.colour ?? gate.colour;
    const strip = picture(flames);
    if (soul && strip) {
      const row = gate.cleared ? SOULS.length : SOULS.indexOf(soul);
      for (const side of [-1, 1]) {
        const x = cx + side * 205 * scale, foot = floor + 14 * scale, h = 84 * scale, w = (h * 32) / 48;
        const frame = moving ? (Math.floor(time / 100) + (side > 0 ? 3 : 0)) % 8 : 0;
        if (!gate.cleared) {
          const size = h * 2.2 * (full ? 1 + 0.07 * Math.sin(time / 300 + side) : 1);
          out.push({ image: light(colour), x: x - size / 2, y: foot - h / 2 - size / 2, w: size, h: size, smooth: true });
        }
        out.push({ image: strip, x: x - w / 2, y: foot - h, w, h, from: [frame * 32, row * 48, 32, 48] });
      }
    }
    out.push(...weather(gate.theme, time, width, height));
    if (full && waiting) {
      // The soul's power rises from the floor before the gate.
      for (let i = 0; i < 24; i++) {
        const p = (time / 3200 + i * 0.618) % 1;
        const size = (3 + (i % 3) * 2) * scale;
        const x = cx + Math.sin(i * 7.3) * 190 * scale + Math.sin(p * 6 + i) * 14 * scale;
        out.push({ image: dot(colour), x, y: floor - p * 260 * scale, w: size, h: size, alpha: Math.sin(p * Math.PI) });
      }
    }
    return out;
  };
}
