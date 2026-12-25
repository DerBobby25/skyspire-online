import { version } from '../../package.json';

/** The game's version, set in package.json. Raise it there when publishing changes. */
export const APP_VERSION: string = version;

/*
 * Which old saves get a notice. Both settings name the last version concerned: a save last played with
 * it, or with anything older, is affected. Neither may reach APP_VERSION.
 */

/** Up to this version the player is advised to start over, but may carry on with the old save. */
export const OUTDATED_SAVES_UP_TO = '0.1.2';

/** Up to this version the save no longer works with the game: only starting over is left. */
export const INCOMPATIBLE_SAVES_UP_TO = '0.1.2';

const parts = (v: string) => v.split('.').map(Number);

function isUpTo(played: string, limit: string): boolean {
  // Saves from before versions have none.
  if (!/^\d+\.\d+\.\d+$/.test(played)) return true;
  const [a, b] = [parts(played), parts(limit)];
  const i = a.findIndex((n, k) => n !== b[k]);
  return i < 0 || a[i]! < b[i]!;
}

/** Whether a save last played with `played` cannot be carried on. */
export const isIncompatible = (played: string): boolean => isUpTo(played, INCOMPATIBLE_SAVES_UP_TO);

/** Whether a save last played with `played` calls for a notice at all. */
export const isOutdated = (played: string): boolean => isUpTo(played, OUTDATED_SAVES_UP_TO) || isIncompatible(played);
