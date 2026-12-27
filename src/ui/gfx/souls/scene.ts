// The shrine of the Soul Offering: the hall, the flames of the offered souls rising from the chalice, and a flame for
// every soul on its card. The pictures are painted by scripts/pixel/altar.mjs.
import chalice from '../../../assets/altar/chalice.png';
import flames from '../../../assets/altar/flames.png';
import hall from '../../../assets/altar/hall.png';
import { SOULS } from '../../../game/souls';
import { motion } from '../../motion.svelte';
import { paintedOnce, picture } from '../pictures';
import type { Sprite } from '../scene';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

/** A flame's picture in the strip, and how many of them there are. */
const FLAME = { w: 32, h: 48, frames: 8 };
/** The strip's last row: the faint flame of an empty place. */
const DORMANT = SOULS.length;
/** How long a soul takes from its card to the chalice. */
const FLIGHT_MS = 700;

/** Where the card of the soul at this place in the list lies, as shares of the frame. */
export function cardPlace(i: number) {
  return { x: i < 5 ? 0.012 : 0.748, y: 0.108 + (i % 5) * 0.174, w: 0.24, h: 0.162 };
}

/** The flame of the chalice's place `i`, in pixels: the middle of its foot and its size. The first place is in the middle. */
export function chalicePlace(i: number, width: number, height: number) {
  const bowl = chaliceBox(width, height);
  const h = bowl.w * (i === 0 ? 0.66 : 0.52);
  return { x: width / 2 + [0, -0.3, 0.3][i]! * bowl.w, foot: bowl.y + bowl.h * 0.19, w: (h * FLAME.w) / FLAME.h, h };
}

/** The hall fills the frame, standing on its lower edge. */
const hallScale = (width: number, height: number) => Math.max(width / 960, height / 540);

function chaliceBox(width: number, height: number) {
  const w = Math.min(width * 0.34, height * 0.52), h = w * 0.75;
  // It stands on the circle painted on the floor.
  return { x: (width - w) / 2, y: height - 46 * hallScale(width, height) - h, w, h };
}

/** A soft round light in a soul's colour. */
const light = (colour: string) => paintedOnce(`soul light ${colour}`, 128, 128, (c) => {
  const fill = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  fill.addColorStop(0, `${colour}cc`);
  fill.addColorStop(0.45, `${colour}44`);
  fill.addColorStop(1, `${colour}00`);
  c.fillStyle = fill;
  c.fillRect(0, 0, 128, 128);
});

const ember = (colour: string) => paintedOnce(`soul ember ${colour}`, 2, 2, (c) => {
  c.fillStyle = colour;
  c.fillRect(0, 0, 2, 2);
});

/** Wildfire: flames licking up a monster that burns, over the box its figure stands in. */
export function burningScene(time: number, x: number, y: number, width: number, height: number): Sprite[] {
  const strip = picture(flames);
  if (!strip) return [];
  const row = SOULS.findIndex((soul) => soul.name === 'Wildfire');
  const moving = motion.level !== 'minimal' && !reduced.matches;
  // Where each flame stands, as shares of the box, and its height.
  return [[0.3, 0.9, 0.3], [0.7, 0.92, 0.34], [0.5, 1, 0.24]].map(([px, py, size], i) => {
    const h = height * size!, w = (h * FLAME.w) / FLAME.h;
    const frame = moving ? (Math.floor(time / 90) + i * 3) % FLAME.frames : 0;
    return { image: strip, x: x + width * px! - w / 2, y: y + height * py! - h, w, h, alpha: 0.85, from: [frame * FLAME.w, row * FLAME.h, FLAME.w, FLAME.h] };
  });
}

export interface Altar {
  /** The offered souls in their places, and all that are owned, both by their dungeons' floors. */
  offered: readonly number[];
  owned: readonly number[];
  places: number;
  /** When a soul was offered just now, on the page's clock. */
  arrived: ReadonlyMap<number, number>;
}

export function soulScene(altar: Altar, time: number, width: number, height: number): Sprite[] {
  const sprites: Sprite[] = [];
  const moving = motion.level !== 'minimal' && !reduced.matches;
  const full = motion.level === 'full' && !reduced.matches;
  const s = hallScale(width, height);
  const back = picture(hall);
  if (back) sprites.push({ image: back, x: (width - 960 * s) / 2, y: height - 540 * s, w: 960 * s, h: 540 * s });
  const strip = picture(flames);
  if (!strip) return sprites;

  /** A flame of a row of the strip, standing with its foot at `foot`. */
  const flame = (row: number, x: number, foot: number, h: number, ahead: number) => {
    const w = (h * FLAME.w) / FLAME.h;
    const frame = moving ? (Math.floor(time / 100) + ahead) % FLAME.frames : 0;
    sprites.push({ image: strip, x: x - w / 2, y: foot - h, w, h, from: [frame * FLAME.w, row * FLAME.h, FLAME.w, FLAME.h] });
  };
  const glow = (colour: string, x: number, y: number, size: number, alpha: number) =>
    sprites.push({ image: light(colour), x: x - size / 2, y: y - size / 2, w: size, h: size, alpha, smooth: true });

  // The flames on the cards.
  SOULS.forEach((soul, i) => {
    const card = cardPlace(i);
    const owned = altar.owned.includes(soul.tier);
    const x = card.x * width + card.h * height * 0.42, foot = (card.y + card.h * 0.9) * height, h = card.h * height * 0.78;
    // An offered soul has left its card: only an ember stays behind.
    const away = altar.offered.includes(soul.tier);
    flame(owned && !away ? i : DORMANT, x, foot, h, i * 3);
  });

  // The flames in the chalice, the side ones behind the middle one.
  for (const place of [1, 2, 0]) {
    if (place >= altar.places) continue;
    const at = chalicePlace(place, width, height);
    const tier = altar.offered[place];
    const row = SOULS.findIndex((soul) => soul.tier === tier);
    if (row < 0) {
      flame(DORMANT, at.x, at.foot, at.h * 0.55, place * 3);
      continue;
    }
    const soul = SOULS[row]!;
    const since = time - (altar.arrived.get(soul.tier) ?? -FLIGHT_MS);
    if (full && since < FLIGHT_MS) {
      // It flies over from its card in an arc, growing on the way.
      const t = Math.max(0, since / FLIGHT_MS), eased = t * t * (3 - 2 * t);
      const card = cardPlace(row);
      const from = { x: card.x * width + card.h * height * 0.42, foot: (card.y + card.h * 0.9) * height, h: card.h * height * 0.78 };
      const x = from.x + (at.x - from.x) * eased;
      const foot = from.foot + (at.foot - from.foot) * eased - Math.sin(t * Math.PI) * height * 0.18;
      const h = from.h + (at.h - from.h) * eased;
      glow(soul.colour, x, foot - h / 2, h * 1.8, 0.8);
      flame(row, x, foot, h, 0);
      continue;
    }
    // A flash as it lands, then a slow pulse.
    const landed = full ? Math.max(0, 1 - (since - FLIGHT_MS) / 500) : 0;
    const pulse = full ? 0.55 + 0.15 * Math.sin(time / 420 + place * 2) : 0.55;
    glow(soul.colour, at.x, at.foot - at.h * 0.4, at.h * (1.9 + landed), Math.min(1, pulse + landed));
    flame(row, at.x, at.foot, at.h, place * 3);
    if (full) {
      for (let i = 0; i < 12; i++) {
        const p = (time / 2400 + i / 12 + place * 0.29) % 1;
        const size = 3 + (i % 3) * 2;
        sprites.push({ image: ember(soul.colour), x: at.x + Math.sin(i * 7 + p * 5) * at.w * 0.6, y: at.foot - at.h * 0.5 - p * height * 0.4, w: size, h: size, alpha: 1 - p });
      }
    }
  }

  const bowl = chaliceBox(width, height);
  const cup = picture(chalice);
  if (cup) sprites.push({ image: cup, ...bowl });
  return sprites;
}
