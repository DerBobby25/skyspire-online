/** Every number of the game the simulation can turn, addressed by a dotted name. */
import { BALANCE } from '../src/game/balance';
import { DUNGEON } from '../src/game/dungeon';
import { GEAR } from '../src/game/gear';
import { RAID } from '../src/game/raid';

export type Overrides = Record<string, number>;

const roots: Record<string, any> = {
  balance: BALANCE,
  dungeon: DUNGEON,
  raid: RAID,
  gear: Object.fromEntries(GEAR.map((g) => [g.id, g])),
};

function place(path: string): [any, string] {
  const parts = path.split('.');
  const last = parts.pop()!;
  let at: any = roots;
  for (const part of parts) at = at?.[part];
  if (typeof at?.[last] !== 'number') throw new Error(`Unknown knob: ${path}`);
  return [at, last];
}

export const read = (path: string): number => {
  const [at, key] = place(path);
  return at[key];
};

let touched: [any, string, number][] = [];

/** Sets these knobs, undoing whatever was set before. */
export function apply(overrides: Overrides): void {
  for (const [at, key, value] of touched.reverse()) at[key] = value;
  touched = [];
  for (const [path, value] of Object.entries(overrides)) {
    const [at, key] = place(path);
    touched.push([at, key, at[key]]);
    at[key] = value;
  }
}
