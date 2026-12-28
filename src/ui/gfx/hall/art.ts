// The pictures of the tower hall, painted by scripts/pixel/scenery.mjs, and where they belong.

const files = import.meta.glob<string>('../../../assets/scenery/*.png', { eager: true, query: '?url', import: 'default' });
export const art = (name: string) => files[`../../../assets/scenery/${name}.png`]!;

/** Units of the gate's drawing per painted pixel, and the parts of that drawing the pictures cover. */
const UNIT = 1.5;
export type Rect = readonly [left: number, top: number, width: number, height: number];
export const VIEW: Rect = [39, -21, 422, 392];
export const FRAME: Rect = [-35, -36, 570, 411];
export const SUMMIT_FRAME: Rect = [-65, -144, 630, 519];
export const SIGIL: Rect = [-86, -156, 672, 672];
export const DECOR: Rect = [-330, -36, 1160, 440];
export const WALL = 384 * UNIT;
export const CEILING = { width: 384 * UNIT, height: 96 * UNIT };
export const FLOOR = { width: 2000 * UNIT, height: 460 * UNIT };

/** Nothing hangs from the open sky. */
export const hasCeiling = (theme: number) => theme !== 5 && theme !== 9;

/** Every picture the hall of an area can show, for fetching it ahead of time. */
export function picturesOf(theme: number, summit: boolean): string[] {
  const names = [`wall-${theme}`, `view-${theme}`, `floor-${theme}`, 'flame'];
  if (summit) names.push('summit-sigil', 'summit-door', 'summit-gate', 'summit-danger');
  else {
    names.push(`gate-${theme}`, `danger-${theme}`, `decor-${theme}`);
    if (theme !== 9) names.push(`crown-${theme}`);
    if (hasCeiling(theme)) names.push(`ceiling-${theme}`);
  }
  return names.map(art);
}
