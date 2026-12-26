// Fetches the pictures before they are shown. Without this the old scenery and monster stay on screen until the new
// ones have arrived. All of them are fetched while the loading screen is up. Unpacking them all would take far more
// memory than their download, so that happens only for what is likely to be shown next.
import { floorInfo, isSummit } from '../game/floors';
import type { GameState } from '../game/state';
import dungeonHall from '../assets/scenery/dungeon-hall.png';
import { picturesOf } from './Backdrop.svelte';
import { paintAhead } from './pixel/painter';
import { ANCIENTS, sheetsOf } from './PixelMonster.svelte';

const files = import.meta.glob<string>('../assets/*/**/*.png', { eager: true, query: '?url', import: 'default' });

/** However slow the connection, the game starts after this long and the rest keeps arriving behind it. */
const PATIENCE = 15_000;

/** Kept, so that the browser holds on to what it has fetched. All pictures together are only a few megabytes. */
const kept = new Map<string, HTMLImageElement>();
const unpacked = new Set<string>();

function fetched(url: string): HTMLImageElement {
  let image = kept.get(url);
  if (!image) {
    image = new Image();
    kept.set(url, image);
    image.src = url;
  }
  return image;
}

/** A failure is tried again the next time. */
function unpack(url: string): Promise<void> {
  if (unpacked.has(url)) return Promise.resolve();
  unpacked.add(url);
  return fetched(url).decode().catch(() => {
    unpacked.delete(url);
    kept.delete(url);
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
        kept.delete(url);
        done();
      }, { once: true });
    });
  });
  waits.push(document.fonts.load("1em 'Jersey 10'").then(() => {}, () => {}));
  waits.push(...paintAhead(save.gear, save.look, save.equipped));
  let arrived = 0;
  for (const wait of waits) void wait.then(() => onProgress(++arrived / waits.length));
  return Promise.race([Promise.all(waits).then(() => {}), new Promise<void>((done) => setTimeout(done, PATIENCE))]);
}

export function preloadFloor(floor: number): void {
  const { index } = floorInfo(floor);
  const summit = isSummit(floor);
  for (const url of [...picturesOf(index, summit), ...sheetsOf(index, summit)]) void unpack(url);
}

const whenIdle = (run: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(run) : setTimeout(run, 200));

/**
 * Unpacks what the dungeon and raid tabs show, one picture at a time while the browser has nothing else to do.
 * `themes` are those of the dungeons at the top of the list. Returns how to stop.
 */
export function preloadHalls(themes: number[]): () => void {
  const urls = [dungeonHall, ...themes.flatMap((theme) => [...picturesOf(theme, false), ANCIENTS[theme]!.href])];
  let stopped = false;
  const next = () => {
    const url = urls.shift();
    if (url && !stopped) void unpack(url).then(() => whenIdle(next));
  };
  whenIdle(next);
  return () => (stopped = true);
}
