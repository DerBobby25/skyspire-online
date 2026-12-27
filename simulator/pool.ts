/** Who is played how often, and the threads that play them. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { apply, type Overrides } from './knobs';
import { play, type Behaviour, type Habit, type Persona, type Profile, type RunRecord, type Snapshot } from './run';
import type { Lean } from './value';

export interface Job {
  profile: Profile;
  seed: number;
  overrides: Overrides;
}

const BEHAVIOURS: Behaviour[] = ['active', 'casual', 'rusher', 'farmer'];
const LEANS: Lean[] = ['attack', 'balanced', 'tank'];

/** Every kind of player, and how often each is played per seed. */
export function profiles(): { profile: Profile; times: number }[] {
  const list: { profile: Profile; times: number }[] = [];
  const add = (persona: Persona, behaviour: Behaviour, lean: Lean, times = 1) => list.push({ profile: { persona, behaviour, lean }, times });
  for (const behaviour of BEHAVIOURS) {
    for (const lean of LEANS) {
      add('thinker', behaviour, lean);
      add('normal', behaviour, lean);
    }
    // One unlucky player proves nothing, so there are many.
    add('wild', behaviour, 'balanced', 3);
  }
  const tricks = (persona: Persona, lean: Lean, habits: Habit[]) => list.push({ profile: { persona, behaviour: 'active', lean, habits }, times: 0.5 });
  for (const lean of LEANS) {
    for (const habits of [[], ['switch'], ['rounds'], ['switch', 'rounds']] as Habit[][]) tricks('minmax', lean, habits);
    for (const habit of ['discount', 'swap', 'reload', 'sell', 'pause'] as Habit[]) tricks('abuser', lean, ['switch', habit]);
    tricks('abuser', lean, ['switch', 'discount', 'swap', 'reload', 'sell', 'pause']);
  }
  add('replay', 'active', 'attack', 0.5);
  return list;
}

export function savedRun(): Snapshot[] {
  const folder = path.resolve('..', 'skyspire-saves');
  if (!fs.existsSync(folder)) return [];
  return fs
    .readdirSync(folder)
    .flatMap((file) => {
      const match = /^run1-floor(\d+)\.txt$/.exec(file);
      return match ? [{ floor: Number(match[1]), text: fs.readFileSync(path.join(folder, file), 'utf8') }] : [];
    })
    .sort((a, b) => a.floor - b.floor);
}

/** How long each run took the last time, to order the next ones. Only the speed depends on it, never a result. */
const TIMES = 'simulator/out/durations.json';
const durations: Record<string, number> = fs.existsSync(TIMES) ? JSON.parse(fs.readFileSync(TIMES, 'utf8')) : {};
const keyOf = ({ profile: p, seed }: Job) => [p.persona, p.behaviour, p.lean, p.habits?.join('+') ?? '', seed].join('|');
/** Unknown runs are guessed by their kind: those without dungeons get stuck and take longest. */
const expected = (job: Job): number =>
  durations[keyOf(job)] ?? (job.profile.behaviour === 'rusher' ? 3000 : job.profile.persona === 'wild' ? 2000 : 1000);

/**
 * Two of every three threads: on a processor with two threads a core, more of them hardly help and only load the
 * machine.
 */
export const usualThreads = (): number => Math.max(1, Math.ceil((os.availableParallelism() * 2) / 3));

export class Pool {
  private workers: Worker[];
  constructor(threads: number, private floors: number, private hours: number, snapshots: Snapshot[]) {
    this.workers = Array.from({ length: threads }, () => new Worker(new URL(import.meta.url), { workerData: { floors, hours, snapshots } }));
  }

  run(jobs: Job[], progress?: (done: number) => void): Promise<RunRecord[]> {
    const results: RunRecord[] = new Array(jobs.length);
    // The longest ones first, so no thread is left with one at the end. The order of the results stays that of the jobs.
    const queue = jobs.map((_, i) => i).sort((a, b) => expected(jobs[b]!) - expected(jobs[a]!));
    let next = 0, done = 0;
    return new Promise((resolve, reject) => {
      const feed = (worker: Worker) => {
        if (next >= jobs.length) return;
        const index = queue[next++]!;
        worker.postMessage({ index, job: jobs[index] });
      };
      for (const worker of this.workers) {
        worker.removeAllListeners('message');
        worker.removeAllListeners('error');
        worker.on('error', reject);
        worker.on('message', ({ index, record, took }: { index: number; record: RunRecord; took: number }) => {
          results[index] = record;
          durations[keyOf(jobs[index]!)] = took;
          done++;
          progress?.(done);
          if (done === jobs.length) {
            fs.mkdirSync(path.dirname(TIMES), { recursive: true });
            fs.writeFileSync(TIMES, JSON.stringify(durations));
            resolve(results);
          } else feed(worker);
        });
        feed(worker);
      }
    });
  }

  close(): void {
    for (const worker of this.workers) void worker.terminate();
  }
}

export function jobsFor(seeds: number, overrides: Overrides, only?: string[]): Job[] {
  return profiles()
    .filter(({ profile }) => !only || only.includes(profile.persona))
    .flatMap(({ profile, times }) =>
      Array.from({ length: Math.max(1, Math.round(seeds * times)) }, (_, i) => ({ profile, seed: 1000 + i * 7919, overrides })),
    )
    .sort((a, b) => Number(b.profile.behaviour === 'casual') - Number(a.profile.behaviour === 'casual'));
}

// The bundle of either command is also what its threads run.
if (!isMainThread) {
  const { floors, hours, snapshots } = workerData as { floors: number; hours: number; snapshots: Snapshot[] };
  parentPort!.on('message', ({ index, job }: { index: number; job: Job }) => {
    apply(job.overrides);
    const start = Date.now();
    const record = play(job.profile, job.seed, { floors, hours }, snapshots);
    parentPort!.postMessage({ index, record, took: Date.now() - start });
  });
}
