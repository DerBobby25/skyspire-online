/**
 * Reads the record a save carries (src/game/history.ts): `node simulator/cli.mjs savereport <file> [--json]`.
 * The file holds the text of Export save. It is only read, and belongs outside the repository.
 */
import fs from 'node:fs';
import type { History } from '../src/game/history';

const [file, flag] = process.argv.slice(2);
if (!file) throw new Error('Usage: node simulator/cli.mjs savereport <file> [--json]');
const save = JSON.parse(atob(fs.readFileSync(file, 'utf8').trim()));
const h = save.history as History | undefined;
if (!h) {
  console.log(`Version ${save.appVersion}, floor ${save.highestFloor}, level ${save.level}: this save has no record.`);
} else if (flag === '--json') {
  console.log(JSON.stringify(h));
} else {
  const time = (s: number) => `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}`;
  const date = (s: number) => new Date(s * 1000).toISOString().slice(0, 16).replace('T', ' ');
  console.log(`Version ${save.appVersion}, floor ${save.highestFloor}, level ${save.level}`);
  console.log(`Recorded since ${date(h.since)} (from floor ${h.from}), played ${time(h.play)} h, ${h.sessions.length} loads`);
  console.log(`Kills ${h.totals.kills}, deaths ${h.totals.deaths}, bosses won ${h.totals.bossWins} lost ${h.totals.bossLosses}, relics by rarity ${h.totals.relics.join('/')}`);

  console.log('\nFloor  played  level  deaths  boss tries  fight s  HP left');
  for (const [floor, play, , level, deaths] of h.floors) {
    if (floor! % 5 && floor !== save.highestFloor) continue;
    const fights = h.bosses.filter((b) => b[0] === floor! - 1);
    const win = fights.findLast((b) => b[1] === 1);
    console.log(`${String(floor).padStart(5)}  ${time(play!).padStart(6)}  ${String(level).padStart(5)}  ${String(deaths).padStart(6)}  ${String(fights.length).padStart(10)}  ${String(win?.[2] ?? '-').padStart(7)}  ${win ? `${Math.round(win[3]! * 100)}%` : '-'}`);
  }

  console.log('\nWalls (bosses lost three times or more)');
  const lost = new Map<number, number>();
  for (const b of h.bosses) if (b[1] === 0) lost.set(b[0]!, (lost.get(b[0]!) ?? 0) + 1);
  for (const [floor, times] of lost) if (times >= 3) console.log(`  floor ${floor}: ${times}`);

  console.log('\nDungeons: tier, result, played, level, row');
  for (const [tier, won, play, , level, row] of h.dungeons) console.log(`  ${tier}  ${won ? 'won ' : 'lost'}  ${time(play!)}  ${level}  ${row}`);
  console.log(`\n${h.builds.length} builds recorded (every fifth floor); --json shows everything.`);
}
