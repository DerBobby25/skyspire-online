// The small signs on relics, as pixels in an SVG path, so that they take the colour of the text around them.
import type { RelicStat } from '../../game/relics';

const square = (x: number, y: number) => `M${x} ${y}h1v1h-1z`;
const fromRows = (rows: string[]) => rows.flatMap((row, y) => [...row].map((ch, x) => (ch === '#' ? square(x, y) : ''))).join('');

/** Drawn by hand, nine pixels square. */
export const STAT_MARKS: Record<RelicStat, string> = Object.fromEntries(
  Object.entries({
    attack: ['......###', '.....####', '....####.', '#..####..', '.#####...', '..###....', '..####...', '.##..#...', '##.......'],
    hp: ['.##...##.', '####.####', '#########', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....'],
    block: ['#########', '#...#...#', '#...#...#', '#########', '#...#...#', '.#..#..#.', '.##.#.##.', '..#####..', '....#....'],
    coins: ['....#....', '...###...', '..##.##..', '.##.#.##.', '##.###.##', '.##.#.##.', '..##.##..', '...###...', '....#....'],
    xp: ['....#....', '....#....', '...###...', '#########', '.#######.', '..#####..', '..##.##..', '.##...##.', '.#.....#.'],
    critChance: ['....#....', '..#####..', '.#..#..#.', '.#.....#.', '###.#.###', '.#.....#.', '.#..#..#.', '..#####..', '....#....'],
    critDamage: ['....#....', '.#..#..#.', '..#.#.#..', '...###...', '#########', '...###...', '..#.#.#..', '.#..#..#.', '....#....'],
    speed: ['#...#....', '##..##...', '.##..##..', '..##..##.', '...##..##', '..##..##.', '.##..##..', '##..##...', '#...#....'],
    evasion: ['.....##..', '.......#.', '#######..', '.........', '########.', '........#', '......##.', '.........', '#####....'],
    accuracy: ['.........', '..#####..', '.##...##.', '##..#..##', '#..###..#', '##..#..##', '.##...##.', '..#####..', '.........'],
  }).map(([stat, rows]) => [stat, fromRows(rows)]),
) as Record<RelicStat, string>;

const kept = new Map<string, string>();

/** A line drawing on a 24 by 24 field, set into `size` pixels square. There are too many skills to draw each. */
export function pixelate(path: string, size = 11): string {
  let pixels = kept.get(path);
  if (pixels === undefined) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const context = canvas.getContext('2d', { willReadFrequently: true })!;
    context.scale(size / 24, size / 24);
    context.lineWidth = (24 / size) * 1.25;
    context.lineCap = context.lineJoin = 'round';
    context.stroke(new Path2D(path));
    const { data } = context.getImageData(0, 0, size, size);
    pixels = '';
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (data[(y * size + x) * 4 + 3]! > 105) pixels += square(x, y);
    kept.set(path, pixels);
  }
  return pixels;
}
