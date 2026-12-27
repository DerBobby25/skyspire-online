/**
 * Plays the game thousands of times and reports on it. See simulator/README.md.
 *
 *   npm run sim -- [--seeds 20] [--floors 150] [--hours 40] [--title name] [--only thinker,normal]
 *                  [--set balance.enemyHpGrowth=1.2] [--baseline] [--threads 8] [--quick]
 */
import fs from 'node:fs';
import path from 'node:path';
import { isMainThread } from 'node:worker_threads';
import { aggregate, best, check, type Target } from './aggregate';
import { apply, type Overrides } from './knobs';
import { jobsFor, Pool, savedRun, usualThreads } from './pool';
import { report, type Result } from './report';

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const value = (name: string, fallback: string) => {
    const at = args.indexOf(`--${name}`);
    return at >= 0 ? args[at + 1]! : fallback;
  };
  const overrides: Overrides = {};
  args.forEach((arg, i) => {
    if (arg !== '--set') return;
    const [knob, amount] = args[i + 1]!.split('=');
    overrides[knob!] = Number(amount);
  });
  // A quick check of a minute or two: few players, to floor 100, without the exploiters.
  const quick = args.includes('--quick');
  const seeds = Number(value('seeds', quick ? '2' : '20'));
  const floors = Number(value('floors', quick ? '100' : '150'));
  const hours = Number(value('hours', quick ? '20' : '40'));
  const title = value('title', quick ? 'quick' : 'current');
  const only = args.includes('--only') ? value('only', '').split(',') : quick ? ['normal', 'thinker', 'wild', 'replay'] : undefined;
  const threads = Number(value('threads', String(usualThreads())));
  apply(overrides);

  const snapshots = savedRun();
  if (!snapshots.length) console.log('No saves in ../skyspire-saves: the replay player is left out.');
  const jobs = jobsFor(seeds, overrides, only).filter((job) => snapshots.length || job.profile.persona !== 'replay');
  console.log(`${jobs.length} runs on ${threads} threads`);
  const pool = new Pool(threads, floors, hours, snapshots);
  const start = Date.now();
  let shown = 0;
  const records = await pool.run(jobs, (done) => {
    if (done / jobs.length < shown + 0.1) return;
    shown = done / jobs.length;
    console.log(`  ${done}/${jobs.length} after ${Math.round((Date.now() - start) / 1000)} s`);
  });
  pool.close();

  const { groups, variants } = best(aggregate(records, floors));
  const targets = JSON.parse(fs.readFileSync('simulator/targets.json', 'utf8')) as Target[];
  const result: Result = {
    when: new Date().toLocaleString('en-GB'),
    title,
    floors,
    runs: records.length,
    seconds: Math.round((Date.now() - start) / 1000),
    overrides,
    groups,
    variants,
    checks: check(groups, targets),
  };
  fs.mkdirSync('simulator/out', { recursive: true });
  const baselineFile = 'simulator/out/baseline.json';
  const before = !args.includes('--baseline') && fs.existsSync(baselineFile) ? (JSON.parse(fs.readFileSync(baselineFile, 'utf8')) as Result) : undefined;
  if (args.includes('--baseline')) fs.writeFileSync(baselineFile, JSON.stringify(result));
  fs.writeFileSync(`simulator/out/${title}.json`, JSON.stringify(result));
  fs.writeFileSync(`simulator/out/${title}.html`, report(result, before));
  for (const c of result.checks) console.log(`${c.ok ? 'ok  ' : 'MISS'} ${c.label}: ${c.value}`);
  console.log(`Report: ${path.resolve(`simulator/out/${title}.html`)}`);
}

if (isMainThread) await main();
