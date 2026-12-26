// The hero with what the equipped relics do to it: light behind, afterimages, the figure and what is in front of it.
import { motion } from '../../motion.svelte';
import { AURA_FPS, AURA_FRAMES, AURA_PAD } from '../../pixel/auraArt';
import { FINE } from '../../pixel/fine';
import { HERO_FPS, HERO_PAD } from '../../pixel/heroArt';
import type { Sprite } from '../scene';

/** A strip of pictures of the hero, with the tinted copy the afterimages are made of, if they are shown. */
export type Figure = { image: HTMLImageElement; frames: number; tinted?: HTMLCanvasElement };
export type Hero = {
  figure?: Figure;
  aura?: { behind: HTMLImageElement | null; front: HTMLImageElement | null };
  /** Rarity of the best relic, -1 without any. */
  best: number;
  /** A relic of attack speed leaves afterimages. */
  speed: boolean;
};

/** The part of the drawing that is fitted into the box of the hero (HERO_VIEW). */
const VIEW = { x: -10, y: -9, width: 120, height: 150 };
/** The canvas reaches beyond that box by these shares of it on each side, for the light around the figure. */
export const MARGIN = { side: 0.25, top: 0.2 };

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

export function tinted(image: HTMLImageElement): HTMLCanvasElement {
  const canvas = Object.assign(document.createElement('canvas'), { width: image.naturalWidth, height: image.naturalHeight });
  const c = canvas.getContext('2d')!;
  c.filter = 'hue-rotate(160deg) saturate(2)';
  c.drawImage(image, 0, 0);
  return canvas;
}

export function heroScene({ figure, aura, best, speed }: Hero, time: number, width: number, height: number): Sprite[] {
  const boxWidth = width / (1 + MARGIN.side * 2), boxHeight = height / (1 + MARGIN.top * 2);
  const k = Math.min(boxWidth / VIEW.width, boxHeight / VIEW.height);
  const left = (width - VIEW.width * k) / 2 - VIEW.x * k, top = (height - VIEW.height * k) / 2 - VIEW.y * k;
  const moving = motion.level !== 'minimal' && !reduced.matches;
  const sprites: Sprite[] = [];

  /** One frame of a strip whose pictures reach `pad` units around the 100×140 drawing. */
  const frame = (image: HTMLImageElement | HTMLCanvasElement, pad: number, number: number, extra?: Partial<Sprite>, shift = 0): Sprite => {
    const w = 100 + pad * 2, h = 140 + pad * 2;
    return { image, x: left - pad * k + shift, y: top - pad * k, w: w * k, h: h * k, from: [number * w * FINE, 0, w * FINE, h * FINE], ...extra };
  };
  const loop = moving ? Math.floor(time / (1000 / AURA_FPS)) % AURA_FRAMES : 0;
  // A mythic relic turns the light through all colours.
  const turning = best >= 5 && moving && motion.level === 'full';
  if (aura?.behind) sprites.push(frame(aura.behind, AURA_PAD, loop, turning ? { hue: ((time % 3000) / 3000) * Math.PI * 2 } : undefined));

  if (figure) {
    const still = figure.frames > 1 && moving ? Math.floor(time / (1000 / HERO_FPS)) % figure.frames : 0;
    // Two afterimages trailing to the sides, out and back in five steps of 0.7 seconds, half a round apart.
    if (speed && figure.tinted && motion.level === 'full') {
      for (const [side, ahead] of [[-1, 0], [1, 350]] as const) {
        const round = (time + ahead) / 700, part = round % 1;
        const out = reduced.matches ? 0 : Math.floor((Math.floor(round) % 2 ? 1 - part : part) * 5) / 5;
        sprites.push(frame(figure.tinted, HERO_PAD, still, { alpha: reduced.matches ? 0.3 : 0.05 + 0.33 * out }, side * 13 * out));
      }
    }
    sprites.push(frame(figure.image, HERO_PAD, still));
  }

  if (aura?.front) sprites.push(frame(aura.front, AURA_PAD, loop));
  return sprites;
}
