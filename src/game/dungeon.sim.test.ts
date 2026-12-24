import { it } from 'vitest';
import { BALANCE } from './balance';
import { challengeBoss, goToFloor, tick } from './engine';
import {
  DUNGEON, buyItem, canChoose, chooseBuff, chooseOption, closeRun, leaveShop, difficultyFloor, dungeonTick, enterDungeon, enterRoom, reachable, rest, runStats,
  upgradeBuff,
} from './dungeon';
import { deserialize, serialize } from './save';
import { playIdle } from './simulate';
import { newFight, newGame, type GameState } from './state';

// Hero strength is measured against ordinary bosses: a summit's would distort the floors around it.
BALANCE.summitHpFactor = BALANCE.summitTimeFactor = BALANCE.summitDamageFactor = 1;

/** Seconds spent fighting, per finished run. */
const durations: number[] = [];

/** A simple dungeon player: rests when hurt, takes elites when healthy, picks buffs at random. */
export function playRun(s: GameState, tier: number): boolean {
  enterDungeon(s, tier, 0);
  const run = s.dungeon.run!;
  let seconds = 0;
  while (run.phase !== 'over') {
    const hp = run.hp.div(runStats(run).maxHp).toNumber();
    if (run.phase === 'map') {
      const options = reachable(run).map((id) => run.rooms.find((r) => r.id === id)!);
      const wanted = hp < 0.6 ? 'campfire' : hp > 0.7 ? 'elite' : 'monster';
      const pick = options.find((r) => r.kind === wanted) ?? options[Math.floor(Math.random() * options.length)]!;
      enterRoom(s, pick.id);
    } else if (run.phase === 'shop') {
      // The legendary first, then whatever else is affordable.
      for (let i = run.shop.length - 1; i >= 0; i--) buyItem(s, i);
      leaveShop(s);
    } else if (run.phase === 'event') {
      const open = run.event!.options.flatMap((o, i) => (canChoose(run, o.effects) ? [i] : []));
      chooseOption(s, open[Math.floor(Math.random() * open.length)]!);
    } else if (run.phase === 'reward') chooseBuff(s, run.choices[Math.floor(Math.random() * run.choices.length)]!);
    else if (run.phase === 'campfire') {
      const open = run.buffs.findIndex((b) => !b.plus);
      if (hp < 0.65 || open < 0) rest(s);
      else upgradeBuff(s, open);
    } else {
      dungeonTick(s, 0.1, 0);
      seconds += 0.1;
    }
    s.hits = [];
  }
  if (run.result!.won) durations.push(seconds);
  return run.result!.won;
}

function beatsBoss(save: string, floor: number): boolean {
  const s = deserialize(save);
  s.highestFloor = floor;
  goToFloor(s, floor);
  s.fight = newFight(floor);
  s.exploration = 999;
  s.autoBoss = false;
  s.respawn = 0;
  challengeBoss(s);
  while (s.fight.isBoss && s.highestFloor === floor) tick(s, 0.1);
  return s.highestFloor > floor;
}

/** The highest floor whose boss this hero can defeat. */
function strength(save: string): number {
  let low = 0, high = 600;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (beatsBoss(save, mid)) low = mid;
    else high = mid - 1;
  }
  return low;
}

/** Saves of idle players at the moment their strength is closest to each wanted floor. */
function heroes(floors: number[]): Map<number, string[]> {
  const result = new Map<number, string[]>(floors.map((f) => [f, []]));
  for (const seed of [7, 1234, 99991]) {
    let r = seed;
    Math.random = () => (r = (r * 48271) % 2147483647) / 2147483647;
    const s = newGame();
    const best = new Map<number, { gap: number; save: string }>();
    for (let t = 0; t < 9000; t++) {
      playIdle(s, 20);
      // Late on, heroes grow slowly: measuring every step would take far too long.
      if (t > 1200 && t % 8) continue;
      const save = serialize(s);
      const reached = strength(save);
      for (const floor of floors) {
        const gap = Math.abs(reached - floor);
        if (gap < (best.get(floor)?.gap ?? Infinity)) best.set(floor, { gap, save });
      }
      if (reached > Math.max(...floors) + 5) break;
    }
    for (const floor of floors) {
      if (best.get(floor)!.gap > 3) console.log(`no hero close to floor ${floor} (off by ${best.get(floor)!.gap})`);
      result.get(floor)!.push(best.get(floor)!.save);
    }
  }
  return result;
}

export function winRate(saves: string[], tier: number, runs = 60): number {
  let wins = 0;
  for (const save of saves) {
    for (let i = 0; i < runs; i++) {
      const s = deserialize(save);
      s.highestFloor = Math.max(s.highestFloor, tier);
      if (playRun(s, tier)) wins++;
      closeRun(s);
    }
  }
  return Math.round((100 * wins) / (saves.length * runs));
}

it.runIf(process.env.SIM)('measures dungeon win rates', { timeout: 280_000 }, () => {
  const tiers = [10, 20, 30, 50, 100];
  const at = (tier: number) => [difficultyFloor(tier) - 3, difficultyFloor(tier), difficultyFloor(tier) + 3];
  const all = heroes([...new Set(tiers.flatMap(at))].sort((a, b) => a - b));
  const scales: number[][] = JSON.parse(process.env.SCALES ?? '[[1,1]]');
  const base = JSON.stringify(DUNGEON);
  if (process.env.ENRAGE) DUNGEON.enrageAfter = Number(process.env.ENRAGE);
  for (const [hp, damage] of scales) {
    for (const key of ['monster', 'elite', 'boss'] as const) {
      DUNGEON.hp[key] = JSON.parse(base).hp[key] * hp!;
      DUNGEON.damage[key] = JSON.parse(base).damage[key] * damage!;
    }
    durations.length = 0;
    const lines = tiers.map((tier) => `D${tier}: ${at(tier).map((f) => winRate(all.get(f)!, tier)).join('/')}%`);
    const minutes = durations.reduce((a, b) => a + b, 0) / durations.length / 60;
    console.log(`hp x${hp}, damage x${damage}: ${lines.join('  ')}  | fighting ${minutes.toFixed(1)} min per won run`);
  }
});
