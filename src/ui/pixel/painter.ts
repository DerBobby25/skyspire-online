// The game's side of the painting worker. Finished pictures are kept, because the portrait, its afterimages and the
// screens showing it all ask for the same ones.

import { GEAR, MILESTONE, type GearId } from '../../game/gear';
import type { Look } from '../../game/look';
import type { Relic, RelicStat } from '../../game/relics';

export type Job =
  | { kind: 'hero'; key: string; dress: string }
  | { kind: 'aura'; key: string; magic: string; dress: string }
  | { kind: 'cancel'; key: string };
export interface Painted {
  key: string;
  frames: number;
  files: (Blob | null)[];
  last: boolean;
}
/** Image addresses of one or two strips of `frames` pictures each. */
export interface Strips {
  urls: string[];
  frames: number;
}
type Listener = (strips: Strips) => void;

const KEPT = 40;
const done = new Map<string, Strips>();
const waiting = new Map<string, Set<Listener>>();
let worker: Worker | undefined;

function start(): Worker {
  const painter = new Worker(new URL('./painter.worker.ts', import.meta.url), { type: 'module' });
  painter.onmessage = ({ data }: MessageEvent<Painted>) => {
    const strips = { urls: data.files.map((file) => (file ? URL.createObjectURL(file) : '')), frames: data.frames };
    for (const listener of waiting.get(data.key) ?? []) listener(strips);
    if (!data.last) return;
    waiting.delete(data.key);
    done.set(data.key, strips);
    if (done.size > KEPT) {
      const [oldest, old] = done.entries().next().value!;
      old.urls.forEach((url) => url && URL.revokeObjectURL(url));
      done.delete(oldest);
    }
  };
  return painter;
}

/** Calls `listener` with the pictures as they become ready. Returns how to stop waiting for them. */
function request(job: Exclude<Job, { kind: 'cancel' }>, listener: Listener): () => void {
  const ready = done.get(job.key);
  if (ready) {
    listener(ready);
    return () => {};
  }
  let listeners = waiting.get(job.key);
  if (!listeners) {
    waiting.set(job.key, (listeners = new Set()));
    (worker ??= start()).postMessage(job);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    // A moment later, in case another one asks for the same pictures right away.
    setTimeout(() => {
      if (listeners.size === 0 && waiting.get(job.key) === listeners) {
        waiting.delete(job.key);
        worker?.postMessage({ kind: 'cancel', key: job.key } satisfies Job);
      }
    });
  };
}

// What the pictures depend on, as strings, so that they are only painted anew when something that shows changes.
const worn = (gear: Record<GearId, number>) => Object.fromEntries(GEAR.map((g) => [g.id, gear[g.id] > 0 ? 1 : 0]));
/** One look per milestone, matching the five names of each piece. */
const tiers = (gear: Record<GearId, number>) => Object.fromEntries(GEAR.map((g) => [g.id, Math.min(4, Math.floor(gear[g.id] / MILESTONE))]));

/** Which pieces are worn, how each looks and the four numbers of the face. */
export const heroDress = (gear: Record<GearId, number>, look: Look) =>
  JSON.stringify([worn(gear), tiers(gear), [look.skin, look.face, look.hair, look.hairColor]]);

/** The best rarity, the kinds of bonus and whether there are skills; and the figure to outline, if there is one. */
export function auraParts(gear: Record<GearId, number>, look: Look, relics: Relic[]): { magic: string; dress: string } {
  const best = relics.reduce((top, r) => Math.max(top, r.rarity), -1);
  const stats = [...new Set<RelicStat>(relics.flatMap((r) => r.effects.map((e) => e.stat)))].sort();
  return {
    magic: JSON.stringify([best, stats, relics.some((r) => r.skill)]),
    dress: best >= 3 ? JSON.stringify([worn(gear), tiers(gear), look.hair]) : '',
  };
}

export const requestHero = (dress: string, listener: Listener) => request({ kind: 'hero', key: `hero ${dress}`, dress }, listener);
export const requestAura = (magic: string, dress: string, listener: Listener) =>
  request({ kind: 'aura', key: `aura ${magic} ${dress}`, magic, dress }, listener);

/** Paints and unpacks the hero and what the relics do to it, before either is shown. */
export function paintAhead(gear: Record<GearId, number>, look: Look, relics: Relic[]): Promise<void>[] {
  const ready = (ask: (listener: Listener) => void) =>
    new Promise<string[]>((done) =>
      ask((strips) => {
        // The hero comes as a still picture first; the loop is what is waited for.
        if (strips.frames > 1) done(strips.urls);
      }),
    ).then((urls) =>
      Promise.all(
        urls.filter(Boolean).map((url) => {
          const image = new Image();
          image.src = url;
          return image.decode().catch(() => {});
        }),
      ).then(() => {}),
    );
  const { magic, dress } = auraParts(gear, look, relics);
  const hero = ready((listener) => requestHero(heroDress(gear, look), listener));
  return relics.length ? [hero, ready((listener) => requestAura(magic, dress, listener))] : [hero];
}
