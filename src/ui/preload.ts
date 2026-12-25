// Fetches the pictures of a floor before it is shown. Without this the old scenery and monster stay on screen until
// the new ones have arrived.
import { floorInfo, isSummit } from '../game/floors';
import { picturesOf } from './Backdrop.svelte';
import { sheetsOf } from './PixelMonster.svelte';

/** Kept, so that the browser holds on to what it has fetched. All pictures together are only a few megabytes. */
const kept = new Map<string, HTMLImageElement>();

export function preloadFloor(floor: number): void {
  const { index } = floorInfo(floor);
  const summit = isSummit(floor);
  for (const url of [...picturesOf(index, summit), ...sheetsOf(index, summit)]) {
    if (kept.has(url)) continue;
    const image = new Image();
    kept.set(url, image);
    image.src = url;
    // Unpacked ahead of time as well. A failure is tried again the next time.
    image.decode().catch(() => kept.delete(url));
  }
}
