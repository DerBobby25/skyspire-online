// Gets everything ready before it is shown, so that nothing pops in or stutters on the first visit: behind the loading
// screen all pictures are fetched and unpacked, and whatever is painted by the game itself is painted.
import { floorInfo, isSummit } from '../game/floors';
import { raidsOpen } from '../game/raid';
import type { GameState } from '../game/state';
import { RARITIES } from '../game/relics';
import { RELIC_KINDS, type RelicKind } from '../game/relicNames';
import { paintScenes } from './gfx/ahead';
import { picturesOf } from './gfx/hall/art';
import { prepareOssuary } from './gfx/raid/ossuary';
import { vortexSheet } from './gfx/raid/vortex';
import { fetched, forget } from './gfx/pictures';
import { orbit } from './gfx/monster/effects';
import { paintAhead } from './pixel/painter';
import { prepareBossTheme } from './sound';
import { dropArtOf } from './RelicDrop.svelte';
import { iconOf } from './RelicIcon.svelte';
import { loopOf } from './RelicSlot.svelte';
import { sheetsOf } from './PixelMonster.svelte';

const files = import.meta.glob<string>('../assets/*/**/*.png', { eager: true, query: '?url', import: 'default' });

/** However slow the connection, the game starts after this long and the rest keeps arriving behind it. */
const PATIENCE = 22_000;

const unpacked = new Set<string>();

/** A failure is tried again the next time. */
function unpack(url: string): Promise<void> {
  if (unpacked.has(url)) return Promise.resolve();
  unpacked.add(url);
  return fetched(url).decode().catch(() => {
    unpacked.delete(url);
    forget(url);
  });
}

/** The small relic pictures are painted on the spot, which takes a moment the first time each one shows. */
function paintRelics(): void {
  RARITIES.forEach((_, rarity) => {
    dropArtOf(rarity);
    if (rarity > 0) loopOf(rarity);
    for (const kind of Object.keys(RELIC_KINDS) as RelicKind[]) iconOf(kind, rarity);
  });
}

/**
 * Fetches every picture and the font, and paints the hero of `save`, telling how much of it is done. A picture that
 * fails does not hold up the game.
 */
export function loadAll(save: GameState, onProgress: (share: number) => void): Promise<void> {
  const waits = Object.values(files).map((url) => {
    const image = fetched(url);
    return new Promise<void>((done) => {
      if (image.complete) return done();
      image.addEventListener('load', () => done(), { once: true });
      image.addEventListener('error', () => {
        forget(url);
        done();
      }, { once: true });
    });
  });
  waits.push(document.fonts.load("1em 'Jersey 10'").then(() => {}, () => {}));
  paintRelics();
  // Worked out here and not when the first summit boss appears.
  orbit();
  waits.push(...paintAhead(save.gear, save.look, save.equipped));
  let arrived = 0;
  for (const wait of waits) void wait.then(() => onProgress(++arrived / waits.length));
  return Promise.race([Promise.all(waits).then(() => Promise.all(Object.values(files).map((url) => unpack(url)))).then(() => paintScenes(save)).then(() => prepareOssuary()).then(() => void vortexSheet()).then(() => (save.raid.run || raidsOpen(save) ? prepareBossTheme() : undefined)).catch(() => {}), new Promise<void>((done) => setTimeout(done, PATIENCE))]);
}

/** The hero as made just now, before the game shows them. */
export const paintHero = (save: GameState): Promise<unknown> => Promise.all(paintAhead(save.gear, save.look, save.equipped));

export function preloadFloor(floor: number): void {
  const { index } = floorInfo(floor);
  const summit = isSummit(floor);
  for (const url of [...picturesOf(index, summit), ...sheetsOf(index, summit)]) void unpack(url);
}
