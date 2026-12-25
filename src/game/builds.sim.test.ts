/**
 * Plays many skill builds from a new game and reports how fast each climbs.
 * SIM=1 SHARD=0/8 npx vitest run builds.sim --disableConsoleIntercept
 */
import { it } from 'vitest';
import { canLearn, learn } from './engine';
import { playIdle } from './simulate';
import { PATH_IDS, SKILLS, nextCost, skillDef } from './skills';
import { newGame, type GameState } from './state';

type Step = [id: string, rank: number];
const HOURS = 40;
const MARKS = [100, 150, 200, 250];

const rng = (seed: number) => {
  let r = seed;
  return () => (r = (r * 48271) % 2147483647) / 2147483647;
};

const full = (id: string): Step => [id, Math.min(skillDef(id)!.max, 10)];
const artOf: Record<string, string> = { edge: 'cleave', vigor: 'wind', scavenger: 'rush' };

/** The stretches of a path a player plans with. */
function segments(p: number) {
  const { trunk, ids } = PATH_IDS[p]!;
  const [first, second, side, notable, third, k1, forkA, forkB, great, k2, endless] = ids as string[];
  return {
    early: [[trunk, 3], [first!, 3], [second!, 3], [notable!, 1], [third!, 3], [k1!, 1]] as Step[],
    fill: [full(trunk), [artOf[trunk]!, 1], full(first!), full(second!), full(third!), full(side!)] as Step[],
    forks: [full(forkA!), full(forkB!), [great!, 1]] as Step[],
    master: [[k2!, 1]] as Step[],
    endless: endless!,
  };
}

/** Spends along a plan, saving up for its next step; then on everything left, cheapest first. */
function planned(plan: Step[], endless: string[]) {
  let next = 0;
  return (s: GameState) => {
    for (; next < plan.length; next++) {
      const [id, rank] = plan[next]!;
      while ((s.skills[id] ?? 0) < rank) if (!learn(s, id)) return;
    }
    let left = true;
    while (left) {
      const open = SKILLS.filter((d) => d.max !== Infinity && !d.tier && canLearn(s, d.id));
      open.sort((a, b) => nextCost(s.skills, a) - nextCost(s.skills, b));
      left = open.length > 0 && learn(s, open[0]!.id) > 0;
    }
    if (SKILLS.some((d) => d.max !== Infinity && !d.tier && (s.skills[d.id] ?? 0) < d.max)) return;
    for (let i = 0; i < 2000 && endless.some((id) => learn(s, id)); i++) {
      endless.push(endless.shift()!);
    }
  };
}

/** One path from start to end, then its neighbours. */
function specialist(p: number) {
  const order = [p, (p + 1) % 6, (p + 5) % 6];
  const all = order.map(segments);
  const [main, ...rest] = all;
  const plan = [...main!.early, ...main!.fill, ...main!.forks, ...main!.master, ...rest.flatMap((r) => [...r.early, ...r.fill])];
  return planned(plan, all.map((a) => a.endless));
}

/** A thought-out mix: paths in some order, each stretch only after the one before it. */
function mixer(seed: number) {
  const next = rng(seed);
  const queues = PATH_IDS.map((_, p) => {
    const s = segments(p);
    return [s.early, s.fill, s.forks, s.master];
  });
  const plan: Step[] = [];
  const endless: string[] = [];
  // Most mixers commit to few paths first, so early picks weigh heavily.
  const weight = queues.map(() => next() ** 3);
  while (queues.some((q) => q.length)) {
    const open = queues.flatMap((q, p) => (q.length ? [p] : []));
    const total = open.reduce((a, p) => a + weight[p]!, 0);
    let pick = next() * total;
    const p = open.find((i) => (pick -= weight[i]!) <= 0) ?? open.at(-1)!;
    if (queues[p]!.length === 4) endless.push(segments(p).endless);
    plan.push(...queues[p]!.shift()!);
  }
  return planned(plan, endless);
}

/** Clicks whatever can be bought, at random. */
function clicker(seed: number) {
  const next = rng(seed);
  return (s: GameState) => {
    for (let i = 0; i < 4000; i++) {
      const open = SKILLS.filter((d) => canLearn(s, d.id));
      if (!open.length) return;
      learn(s, open[Math.floor(next() * open.length)]!.id);
    }
  };
}

const JOBS: { name: string; group: string; spend: () => (s: GameState) => void }[] = [
  { name: 'no skills', group: 'none', spend: () => () => {} },
  { name: 'spreader', group: 'casual', spend: () => planned([], PATH_IDS.map((_, p) => segments(p).endless)) },
  ...[1, 2, 3, 4, 5].map((i) => ({ name: `clicker ${i}`, group: 'casual', spend: () => clicker(i * 977) })),
  ...PATH_IDS.map((p, i) => ({ name: p.name, group: 'specialist', spend: () => specialist(i) })),
  ...Array.from({ length: 24 }, (_, i) => ({ name: `mix ${i + 1}`, group: 'mixer', spend: () => mixer(i * 7919 + 13) })),
];

it.runIf(process.env.SIM)('compares skill builds', { timeout: 3_600_000 }, () => {
  const [shard, of] = (process.env.SHARD ?? '0/1').split('/').map(Number);
  for (const seed of [7, 99991]) {
    JOBS.forEach((job, index) => {
      if (index % of! !== shard) return;
      Math.random = rng(seed);
      const s = newGame();
      const spend = job.spend();
      const hours: number[] = [];
      const floors: number[] = [];
      for (let step = 1; step <= HOURS * 12; step++) {
        playIdle(s, 300, spend);
        while (hours.length < MARKS.length && s.highestFloor >= MARKS[hours.length]!) hours.push(step / 12);
        if (step % 60 === 0) floors.push(s.highestFloor);
      }
      const held = SKILLS.filter((d) => d.tier && s.skills[d.id]).map((d) => d.id);
      console.log('RUN ' + JSON.stringify({ name: job.name, group: job.group, seed, hours, floors, level: s.level, held }));
    });
  }
});
