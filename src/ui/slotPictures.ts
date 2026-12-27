// The level and the signs on a relic's tile, painted once as pictures, shadows and all. As live text and drawings with
// a shadow filter, a full inventory of them cost a good part of the frame rate, though nothing about them moves.
import type { RelicStat } from '../game/relics';
import { SKILL_PATHS, STAT_PATHS, type IconName } from './iconPaths';

export interface Picture {
  url: string;
  /** In CSS pixels, shadow included. */
  width: number;
  height: number;
}

const ICONS: Record<RelicStat, IconName> = {
  attack: 'damage', hp: 'hp', block: 'block', coins: 'coins', xp: 'xp',
  critChance: 'critChance', critDamage: 'critDamage', speed: 'aps', evasion: 'evasion', accuracy: 'accuracy', regen: 'regen', ward: 'ward',
};

/** The colour of a sign, as RelicMark gives it. */
const COLOURS: Partial<Record<IconName, string>> = { damage: '#ff6b7d', hp: '#ff6b7d', coins: '#ffd166', critChance: '#ffd166', critDamage: '#ffd166', xp: '#6f9cff' };
const SKILL_COLOUR = '#6ee7a0';
const PLAIN = '#e6ecff';

/** Room around a picture for its shadow, in CSS pixels. */
export const PAD = 3;

const kept = new Map<string, Picture>();

function once(key: string, make: () => Picture): Picture {
  let picture = kept.get(key);
  if (!picture) kept.set(key, (picture = make()));
  return picture;
}

/** A canvas for something of this size in CSS pixels, drawn in them, at the screen's own resolution. */
function sheet(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width * devicePixelRatio);
  canvas.height = Math.ceil(height * devicePixelRatio);
  const c = canvas.getContext('2d')!;
  c.scale(devicePixelRatio, devicePixelRatio);
  return [canvas, c];
}

const done = (canvas: HTMLCanvasElement): Picture => ({ url: canvas.toDataURL(), width: canvas.width / devicePixelRatio, height: canvas.height / devicePixelRatio });

const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize);

export function levelPicture(text: string): Picture {
  return once(`level ${text} ${devicePixelRatio}`, () => {
    const family = "'Jersey 10', 'Segoe UI', system-ui, sans-serif";
    const measure = document.createElement('canvas').getContext('2d')!;
    measure.font = `100px ${family}`;
    // The page scales the font until a small x is half the size tall (font-size-adjust); a canvas does not by itself.
    const size = 0.9 * rem() * (50 / measure.measureText('x').actualBoundingBoxAscent), font = `${size}px ${family}`;
    measure.font = font;
    const [canvas, c] = sheet(measure.measureText(text).width + 2 * PAD, 1.08 * rem() + 2 * PAD);
    c.font = font;
    c.textBaseline = 'middle';
    const x = PAD, y = PAD + 0.54 * rem() + 1;
    c.fillStyle = '#000';
    for (const [dx, dy] of [[1, 1], [-1, -1], [1, -1], [-1, 1]] as const) c.fillText(text, x + dx, y + dy);
    c.fillStyle = '#fff';
    c.fillText(text, x, y);
    return done(canvas);
  });
}

/** The row of signs: what a relic raises, a granted skill last. `small` for the tiles that have the most of them. */
export function marksPicture(stats: readonly RelicStat[], skill: string | undefined, small: boolean): Picture {
  return once(`marks ${stats.join()} ${skill ?? ''} ${small} ${devicePixelRatio}`, () => {
    const size = (small ? 0.72 : 0.85) * rem(), gap = small ? 0 : 1;
    const marks = stats.map((stat) => ({ path: STAT_PATHS[ICONS[stat]], colour: COLOURS[ICONS[stat]] ?? PLAIN }));
    if (skill) marks.push({ path: SKILL_PATHS[skill]!, colour: SKILL_COLOUR });
    const width = marks.length * (size + gap) - gap + 2 * PAD, height = size + 2 * PAD;
    let [canvas, c] = sheet(width, height);
    c.lineWidth = 2.4;
    c.lineCap = c.lineJoin = 'round';
    marks.forEach((mark, i) => {
      c.save();
      c.translate(PAD + i * (size + gap), PAD);
      c.scale(size / 24, size / 24);
      c.strokeStyle = mark.colour;
      c.stroke(new Path2D(mark.path));
      c.restore();
    });
    // Two shadows, one after the other: a dark rim all around, then a little below. Given in device pixels.
    for (const [down, blur] of [[0, 4], [1, 2]] as const) {
      const [next, under] = sheet(width, height);
      under.shadowColor = '#000';
      under.shadowBlur = blur * devicePixelRatio;
      under.shadowOffsetY = down * devicePixelRatio;
      under.setTransform(1, 0, 0, 1, 0, 0);
      under.drawImage(canvas, 0, 0);
      canvas = next;
    }
    return done(canvas);
  });
}
