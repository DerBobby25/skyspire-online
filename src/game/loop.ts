/** The one step of the game, shared by the page and the simulation. */
import { dungeonTick, inDungeon } from './dungeon';
import { tick } from './engine';
import { inRaid, raidTick } from './raid';
import type { GameState } from './state';

/** Seconds per step. */
export const STEP = 0.1;
/** The most seconds a tab that was away catches up on. */
export const MAX_CATCH_UP = 3600;

/** The tower stands still during a dungeon run and a raid, to the moment the raid's end is left behind. */
export function advance(s: GameState, dt: number, now: number): void {
  s.history.play += dt;
  if (inDungeon(s)) dungeonTick(s, dt, now);
  else if (inRaid(s)) raidTick(s, dt);
  else if (!s.raid.run) tick(s, dt);
}
