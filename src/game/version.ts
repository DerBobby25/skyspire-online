import { version } from '../../package.json';

/** The game's version, set in package.json. Raise it there when publishing changes. */
export const APP_VERSION: string = version;

/**
 * Saves last played before this version are told to start over. Raise it (never above APP_VERSION)
 * when an update changes so much that old saves should not be carried on.
 */
export const FRESH_SAVE_VERSION = '0.1.1';

const parts = (v: string) => v.split('.').map(Number);

/** Whether a save last played with `played` is from before the last change that calls for a new one. */
export function isOutdated(played: string): boolean {
  // Saves from before versions have none.
  if (!/^\d+\.\d+\.\d+$/.test(played)) return true;
  const [a, b] = [parts(played), parts(FRESH_SAVE_VERSION)];
  const i = a.findIndex((n, k) => n !== b[k]);
  return i >= 0 && a[i]! < b[i]!;
}
