// Paints the hero and the relic effects away from the game's own thread, so that nothing stalls while a few dozen
// pictures are made.
import { RARITIES } from '../../game/relics';
import { AURA_FRAMES, paintBehind, paintFront, type Aura } from './auraArt';
import { HERO_FRAMES, paintHero } from './heroArt';
import type { Canvas } from './paint.mjs';
import type { Job, Painted } from './painter';

const scope = self as unknown as Worker;
const cancelled = new Set<string>();

/** Painted pictures of one size, side by side, as one image file. */
function strip(frames: Canvas[]): Promise<Blob> {
  const { w, h } = frames[0]!;
  const canvas = new OffscreenCanvas(w * frames.length, h);
  const context = canvas.getContext('2d')!;
  frames.forEach((frame, i) => context.putImageData(new ImageData(new Uint8ClampedArray(frame.px), w, h), i * w, 0));
  return canvas.convertToBlob();
}

/** Frame by frame, letting messages in between, so that a picture nobody waits for any more is dropped. */
async function loop(key: string, count: number, paint: (f: number) => Canvas): Promise<Canvas[] | null> {
  const frames: Canvas[] = [];
  for (let f = 0; f < count; f++) {
    frames.push(paint(f));
    await new Promise((done) => setTimeout(done));
    if (cancelled.has(key)) return null;
  }
  return frames;
}

async function hero(key: string, dress: string): Promise<void> {
  const [has, tiers, [skin, face, hair, hairColor]] = JSON.parse(dress);
  const paint = (f: number) => paintHero(has, tiers, { skin, face, hair, hairColor }, f);
  // A still picture first, which is there at once; the idle loop follows.
  scope.postMessage({ key, frames: 1, files: [await strip([paint(0)])], last: false } satisfies Painted);
  const frames = await loop(key, HERO_FRAMES, paint);
  if (frames) scope.postMessage({ key, frames: HERO_FRAMES, files: [await strip(frames)], last: true } satisfies Painted);
}

async function aura(key: string, magic: string, dress: string): Promise<void> {
  const [best, stats, runes] = JSON.parse(magic);
  const wanted: Aura = { best, color: RARITIES[best]?.color ?? '#ffffff', stats: new Set(stats), runes };
  const [has, tiers, hair] = dress ? JSON.parse(dress) : [];
  const figure = dress ? paintHero(has, tiers, { skin: 0, face: 0, hair, hairColor: 0 }) : undefined;
  const behind = best >= 1 ? await loop(key, AURA_FRAMES, (f) => paintBehind(wanted, figure!, f)) : [];
  const front = runes || wanted.stats.size ? await loop(key, AURA_FRAMES, (f) => paintFront(wanted, f)) : [];
  if (!behind || !front) return;
  const files = [behind.length ? await strip(behind) : null, front.length ? await strip(front) : null];
  scope.postMessage({ key, frames: AURA_FRAMES, files, last: true } satisfies Painted);
}

scope.onmessage = ({ data }: MessageEvent<Job>) => {
  if (data.kind === 'cancel') {
    cancelled.add(data.key);
    return;
  }
  cancelled.delete(data.key);
  if (data.kind === 'hero') hero(data.key, data.dress);
  else aura(data.key, data.magic, data.dress);
};
