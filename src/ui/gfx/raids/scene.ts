// The raids to come: something waits behind a chained gate, with embers rising in front of it all. The pictures are
// painted by scripts/pixel/raids.mjs; the places below are those of its 800×400 scene.
import eyes from '../../../assets/raids/eyes.png';
import flames from '../../../assets/raids/flames.png';
import gate from '../../../assets/raids/gate.png';
import glow from '../../../assets/raids/glow.png';
import runes from '../../../assets/raids/runes.png';
import sky from '../../../assets/raids/sky.png';
import titan from '../../../assets/raids/titan.png';
import { motion } from '../../motion.svelte';
import { bezier } from '../bezier';
import { paintedOnce, picture } from '../pictures';
import type { Sprite } from '../scene';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const inOut = bezier(0.42, 0, 0.58, 1);

// Fixed spread, so the embers do not jump around.
const EMBERS = Array.from({ length: 46 }, (_, i) => ({
  left: ((i * 37 + 11) % 100) / 100,
  size: 3 * (1 + ((i * 7) % 2)),
  seconds: 5 + ((i * 13) % 9),
  ahead: ((i * 29) % 140) / 10,
  drift: ((i * 17) % 90) - 45,
}));

/** A square of light with a dim red rim two pixels wide. */
const ember = (size: number) => paintedOnce(`ember ${size}`, size + 4, size + 4, (c) => {
  c.fillStyle = '#c8380e66';
  c.fillRect(0, 0, size + 4, size + 4);
  c.clearRect(2, 2, size, size);
  c.fillStyle = '#ffb04a';
  c.fillRect(2, 2, size, size);
});

/** Darkens the edges, so the gate draws the eye. Stretched over the frame, whatever its shape. */
const shade = () => paintedOnce('raids shade', 256, 256, (c) => {
  c.scale(256, 256);
  c.translate(0.5, 0.55);
  c.scale(Math.SQRT2 * 0.5, Math.SQRT2 * 0.55);
  const fill = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  fill.addColorStop(0.35, '#0000');
  fill.addColorStop(1, '#000c');
  c.fillStyle = fill;
  c.fillRect(-2, -2, 4, 4);
});

/** `width` and `height` are those of the frame within its border; `padding` is what lies above and below its content. */
export function raidsScene(time: number, width: number, height: number, padding: number, rem: number): Sprite[] {
  const sprites: Sprite[] = [];
  // Twice as wide as tall, filling the frame and cut off where it reaches beyond it.
  const w = Math.max(width, 2 * (height - padding) + 6 * rem), h = w / 2;
  const left = (width - w) / 2, top = (height - h) / 2;
  const moving = motion.level !== 'minimal' && !reduced.matches;
  const full = motion.level === 'full' && !reduced.matches;
  const seconds = time / 1000;
  /** There and back, eased, `each` seconds one way. */
  const swing = (each: number) => {
    const t = (seconds / each) % 2;
    return inOut(t > 1 ? 2 - t : t);
  };
  const whole = (url: string, extra?: Partial<Sprite>, dy = 0) => {
    const image = picture(url);
    if (image) sprites.push({ image, x: left, y: top + dy, w, h, ...extra });
  };

  whole(sky);
  const circle = picture(runes);
  if (circle) sprites.push({ image: circle, x: left + 0.315 * w, y: top + 0.005 * h, w: 0.37 * w, h: 0.74 * h, alpha: 0.8, angle: full ? ((seconds % 80) / 80) * Math.PI * 2 : 0 });
  // The thing waiting behind it all.
  const breath = moving ? -0.015 * h * swing(5) : 0;
  whole(titan, undefined, breath);
  // The eyes dim once in a while.
  const t = (seconds / 3.4) % 1;
  const glare = !moving || t < 0.7 || t > 0.82 ? 1 : t < 0.76 ? 1 - 0.85 * inOut((t - 0.7) / 0.06) : 0.15 + 0.85 * inOut((t - 0.76) / 0.06);
  whole(eyes, { alpha: glare }, breath);
  whole(gate);
  whole(glow, { alpha: full ? 0.35 + 0.65 * swing(2) : 1 });
  const fire = picture(flames);
  if (fire) {
    // Four frames side by side, standing in the bowls of the braziers.
    const frame = moving ? Math.floor(seconds / 0.15) % 4 : 0, wide = fire.naturalWidth / 4;
    for (const x of [180, 620]) sprites.push({ image: fire, x: left + ((x - 28) / 800) * w, y: top + 0.64 * h, w: 0.07 * w, h: 0.16 * h, from: [frame * wide, 0, wide, fire.naturalHeight] });
  }
  if (full) {
    for (const e of EMBERS) {
      const p = ((seconds + e.ahead) / e.seconds) % 1;
      sprites.push({ image: ember(e.size), x: e.left * width + e.drift * p - 2, y: height + 10 - e.size - p * 1.05 * innerHeight - 2, w: e.size + 4, h: e.size + 4, alpha: 1 - p });
    }
  }
  sprites.push({ image: shade(), x: 0, y: 0, w: width, h: height, smooth: true });
  return sprites;
}
