/**
 * Plays a fixed set of runs and compares them with an earlier time, to prove that a speed-up changed nothing.
 *
 *   npm run sim:same -- [--save]
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import { isMainThread } from 'node:worker_threads';
import { jobsFor, Pool, savedRun } from './pool';

async function main(): Promise<void> {
  const snapshots = savedRun();
  // A spread over all kinds of players, in a fixed order.
  const jobs = jobsFor(1, {}).filter((job, i) => i % 3 === 0 && (snapshots.length > 0 || job.profile.persona !== 'replay'));
  const pool = new Pool(Math.max(1, Math.floor(os.availableParallelism() / 2)), 60, 12, snapshots);
  const start = Date.now();
  const records = await pool.run(jobs);
  pool.close();
  const hash = createHash('sha256').update(JSON.stringify(records)).digest('hex').slice(0, 16);
  console.log(`${jobs.length} runs in ${((Date.now() - start) / 1000).toFixed(1)} s, result ${hash}`);
  const file = 'simulator/out/same.txt';
  fs.mkdirSync('simulator/out', { recursive: true });
  if (process.argv.includes('--save') || !fs.existsSync(file)) {
    fs.writeFileSync(file, hash);
    console.log('Saved for comparison.');
  } else if (fs.readFileSync(file, 'utf8') === hash) console.log('Identical to the saved result.');
  else {
    console.log('DIFFERENT from the saved result.');
    process.exitCode = 1;
  }
}

if (isMainThread) await main();
