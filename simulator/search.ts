/**
 * Looks for knob values that meet the targets: tries many sets, keeps the best and tries its neighbours.
 *
 *   npm run sim:search -- [--rounds 30] [--per-round 8] [--seeds 2] [--space simulator/search.json]
 *
 * The space file names each knob with its lowest and highest value. The best set is written to simulator/out/search.json.
 */
import fs from 'node:fs';
import { isMainThread } from 'node:worker_threads';
import { aggregate, best, check, type Checked, type Target } from './aggregate';
import { read, type Overrides } from './knobs';
import { jobsFor, Pool, savedRun, usualThreads, type Job } from './pool';

interface Range {
  min: number;
  max: number;
  /** Where to begin; the game's own value when left out. */
  start?: number;
}

/** How far a set of runs is from the targets: 0 when all are met. */
function miss(checks: Checked[]): number {
  return checks.reduce((sum, c) => {
    if (c.ok) return sum;
    if (c.value === null) return sum + 3;
    const low = c.min ?? -Infinity, high = c.max ?? Infinity;
    const gap = c.value < low ? low - c.value : c.value - high;
    const size = Math.max(0.05, Number.isFinite(high) ? Math.abs(high) : Math.abs(low));
    return sum + Math.min(3, gap / size) * (c.weight ?? 1);
  }, 0);
}

/** Enough players to judge the targets by, and few enough to try hundreds of sets. */
function sample(seeds: number, overrides: Overrides): Job[] {
  return jobsFor(seeds, overrides, ['normal', 'thinker', 'wild', 'minmax']).filter(
    ({ profile: p }) =>
      (p.persona === 'wild' && p.behaviour === 'casual') ||
      (p.persona === 'minmax' && p.lean === 'balanced' && p.habits?.join() === 'switch') ||
      (p.persona === 'thinker' && p.lean === 'balanced' && (p.behaviour === 'casual' || p.behaviour === 'active')) ||
      (p.persona === 'normal' && p.lean === 'balanced'),
  );
}

async function main(): Promise<void> {
  const value = (name: string, fallback: string) => {
    const at = process.argv.indexOf(`--${name}`);
    return at >= 0 ? process.argv[at + 1]! : fallback;
  };
  const rounds = Number(value('rounds', '30'));
  const perRound = Number(value('per-round', '8'));
  const seeds = Number(value('seeds', '2'));
  const floors = Number(value('floors', '110'));
  const space = JSON.parse(fs.readFileSync(value('space', 'simulator/search.json'), 'utf8')) as Record<string, Range>;
  // Goes on from an earlier search.
  const from = value('from', '');
  if (from) for (const [name, x] of Object.entries((JSON.parse(fs.readFileSync(from, 'utf8')) as { overrides: Overrides }).overrides)) space[name]!.start = x;
  const targets = JSON.parse(fs.readFileSync('simulator/targets.json', 'utf8')) as Target[];
  const pool = new Pool(Number(value('threads', String(usualThreads()))), floors, Number(value('hours', '16')), savedRun());

  let r = Number(value('seed', '5'));
  const random = () => (r = (r * 48271) % 2147483647) / 2147483647;
  const names = Object.keys(space);
  const clamp = (name: string, x: number) => Math.min(space[name]!.max, Math.max(space[name]!.min, Number(x.toPrecision(5))));

  // A whole round at once, so no thread waits for the others of one set.
  const evaluate = async (sets: Overrides[]) => {
    const jobs = sets.map((set) => sample(seeds, set));
    const records = await pool.run(jobs.flat());
    let at = 0;
    return sets.map((overrides, i) => {
      const groups = best(aggregate(records.slice(at, (at += jobs[i]!.length)), floors)).groups;
      // The bug abuser is not part of the sample.
      const checks = check(groups, targets.filter((t) => t.who.persona !== 'abuser'));
      return { overrides, checks, miss: miss(checks) };
    });
  };

  let top = (await evaluate([Object.fromEntries(names.map((n) => [n, space[n]!.start ?? read(n)]))]))[0]!;
  console.log(`start: ${top.miss.toFixed(2)}`);
  for (let round = 1; round <= rounds; round++) {
    // Wide steps at first, finer ones later.
    const width = 0.5 * (1 - round / (rounds + 1)) + 0.05;
    const sets = Array.from({ length: perRound }, () => {
      const next = { ...top.overrides };
      const changes = 1 + Math.floor(random() * 4);
      for (let c = 0; c < changes; c++) {
        const name = names[Math.floor(random() * names.length)]!;
        next[name] = clamp(name, next[name]! + (random() * 2 - 1) * width * (space[name]!.max - space[name]!.min));
      }
      return next;
    });
    for (const result of await evaluate(sets)) if (result.miss < top.miss) top = result;
    const met = top.checks.filter((c) => c.ok).length;
    console.log(`${new Date().toTimeString().slice(0, 8)} round ${round}: ${top.miss.toFixed(2)} off, ${met}/${top.checks.length} met ${JSON.stringify(top.overrides)}`);
    console.log('   ' + top.checks.map((c) => (c.ok ? '+' : '-') + c.value).join(' '));
    fs.writeFileSync(value('out', 'simulator/out/search.json'), JSON.stringify(top, null, 1));
    if (top.miss === 0) break;
  }
  pool.close();
  for (const c of top.checks) console.log(`${c.ok ? 'ok  ' : 'MISS'} ${c.label}: ${c.value}`);
}

if (isMainThread) await main();
