// The game's side of the painting worker. Finished pictures are kept, because the portrait, its afterimages and the
// screens showing it all ask for the same ones.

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

/** `dress` is the JSON of which pieces are worn, how each looks and the four numbers of the face. */
export const requestHero = (dress: string, listener: Listener) => request({ kind: 'hero', key: `hero ${dress}`, dress }, listener);
/** `magic` is the JSON of the best rarity, the kinds of bonus and whether there are skills; `dress` the figure to outline. */
export const requestAura = (magic: string, dress: string, listener: Listener) =>
  request({ kind: 'aura', key: `aura ${magic} ${dress}`, magic, dress }, listener);
