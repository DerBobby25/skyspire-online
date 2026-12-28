// A monster in a fight: its shadow or glow, its figure and what surrounds it.
import { motion } from '../../motion.svelte';
import { figureOf } from '../../PixelMonster.svelte';
import { paintedOnce, picture } from '../pictures';
import type { Sprite } from '../scene';
import { effects, type Place, type Rank } from './effects';

/** What the figure casts: a soft light or shade of this colour, moved down by `drop` pixels. `halo` lays a wider one of a second colour around it, for an aura. */
export type Shadow = { colour: string; drop: number; halo?: string } | null;

export type Monster = {
  theme: number;
  index: number;
  rank: Rank;
  /** The part of the 120×100 drawing that has to fit. */
  view: readonly [x: number, y: number, width: number, height: number];
  shadow: Shadow;
};

/** The canvas reaches beyond the box of the monster by these shares of its width and height, for what surrounds it. */
export const marginOf = (rank: Rank) => (rank === 'summit' ? { side: 0.55, top: 0.55, bottom: 0.6 } : { side: 0.3, top: 0.3, bottom: 0.2 });

const FRAMES = 8;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

export function monsterScene({ theme, index, rank, view, shadow }: Monster, time: number, width: number): Sprite[] {
  const margin = marginOf(rank);
  const fit = width / (1 + margin.side * 2), k = fit / view[2], top = (fit * view[3]) / view[2] * margin.top;
  const at: Place = { x: (units) => fit * margin.side + (units - view[0]) * k, y: (units) => top + (units - view[1]) * k, k };
  // How finely the effects are painted: in half steps, so that a slightly different size needs no new pictures.
  const res = Math.max(1, Math.round(k * devicePixelRatio * 2) / 2);
  const out = effects('back', theme, rank, time, at, res);

  const figure = figureOf(theme, index, rank);
  const image = picture(figure.href);
  if (image) {
    const still = motion.level === 'minimal' || reduced.matches;
    // Eight frames in 0.8 seconds, as on the shared clock of the other sprites.
    const frame = still ? 0 : Math.floor(time / 100) % FRAMES;
    const wide = image.naturalWidth / FRAMES, high = image.naturalHeight;
    const w = figure.width * figure.size * k, h = figure.height * figure.size * k;
    const x = at.x(60 - (figure.width * figure.size) / 2), y = at.y(92 - figure.ground * figure.size);
    if (shadow) {
      // The blur is meant in pixels of the screen; the picture of the shadow has those of the figure's picture.
      const scale = w / wide, blur = Math.max(1, Math.round(12 / scale)), room = blur * (shadow.halo ? 4 : 2);
      const soft = paintedOnce(`shadow ${figure.href} ${frame} ${shadow.colour} ${shadow.halo} ${blur}`, wide + room * 2, high + room * 2, (c) => {
        // Only the shadow lands on this canvas: the figure itself is drawn beyond its edge.
        c.shadowOffsetX = wide + room * 2;
        const cast = (colour: string, size: number) => {
          c.shadowColor = colour;
          c.shadowBlur = size;
          c.drawImage(image, frame * wide, 0, wide, high, -wide - room, room, wide, high);
        };
        // An aura is laid on more than once, so that it is dense close to the figure.
        if (shadow.halo) for (let i = 0; i < 2; i++) cast(shadow.halo, blur * 5);
        cast(shadow.colour, blur * 2);
        if (shadow.halo) cast(shadow.colour, blur * 2);
      });
      out.push({ image: soft, x: x - room * scale, y: y - room * scale + shadow.drop, w: soft.width * scale, h: soft.height * scale, smooth: true });
    }
    out.push({ image, x, y, w, h, from: [frame * wide, 0, wide, high] });
  }
  return out.concat(effects('front', theme, rank, time, at, res));
}
