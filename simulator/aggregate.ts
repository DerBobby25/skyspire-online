/** Many runs of the same kind of player, boiled down, and the targets checked against them. */
import type { Behaviour, Habit, Persona, RunRecord } from './run';
import type { Lean } from './value';

export interface Group {
  persona: Persona;
  behaviour: Behaviour;
  lean: Lean;
  habits?: Habit[];
  runs: number;
  reached: number;
  stuck: number;
  /** Median hours to every fifth floor; null where fewer than half got there. */
  hours: (number | null)[];
  /** Median level at those floors. */
  level: (number | null)[];
  /** Median share of HP the boss cost, per fifth floor and the four before it. */
  lost: (number | null)[];
  /** Share of boss fights there that needed more than one try, and that were over within two seconds. */
  retried: (number | null)[];
  instant: (number | null)[];
  /** Median seconds a boss fight took there. */
  seconds: (number | null)[];
  /** Share of won boss fights there that took longer than two minutes. */
  long: (number | null)[];
  old: (number | null)[];
  deaths: number;
  /** How much longer the floor of a theme's boss takes than the others, from floor 20 on. */
  wall: number | null;
  dungeonWins: number | null;
  dungeonRuns: number;
}

export const EVERY = 5;

const median = (values: number[]): number | null => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
};
const round = (value: number | null, digits = 3) => (value === null ? null : Number(value.toFixed(digits)));
const share = (values: boolean[]): number | null => (values.length ? values.filter(Boolean).length / values.length : null);

export const keyOf = (g: { persona: Persona; behaviour: Behaviour; lean: Lean; habits?: Habit[] }) =>
  `${g.persona}|${g.behaviour}|${g.lean}|${g.habits?.join('+') ?? ''}`;

function wallOf(run: RunRecord): number | undefined {
  const theme: number[] = [], other: number[] = [];
  for (let f = 20; f + 1 < run.floors.length; f++) (f % 10 === 0 ? theme : other).push(run.floors[f + 1]![0] - run.floors[f]![0]);
  const usual = median(other), hard = median(theme);
  return usual && hard !== null ? hard / usual : undefined;
}

export function aggregate(records: RunRecord[], floors: number): Group[] {
  const groups = new Map<string, RunRecord[]>();
  for (const record of records) {
    const key = keyOf(record.profile);
    groups.set(key, [...(groups.get(key) ?? []), record]);
  }
  const marks = Array.from({ length: Math.floor(floors / EVERY) }, (_, i) => (i + 1) * EVERY);
  return [...groups.values()].map((runs) => {
    const at = (floor: number, index: 0 | 1) => {
      const values = runs.flatMap((r) => (r.floors[floor] ? [r.floors[floor]![index]] : []));
      // A median over the lucky few would flatter.
      return values.length * 2 >= runs.length ? median(values) : null;
    };
    const fights = (mark: number) =>
      runs.flatMap((r) => Array.from({ length: EVERY }, (_, i) => r.bosses[mark - i]).filter((b) => b !== undefined));
    const dungeons = runs.flatMap((r) => r.dungeons);
    return {
      ...runs[0]!.profile,
      runs: runs.length,
      reached: share(runs.map((r) => r.end === 'reached'))!,
      stuck: share(runs.map((r) => r.end === 'stuck'))!,
      hours: marks.map((f) => { const t = at(f, 0); return round(t === null ? null : t / 3600); }),
      level: marks.map((f) => round(at(f, 1), 0)),
      lost: marks.map((f) => round(median(fights(f).filter((b) => b.won).map((b) => b.lost)))),
      retried: marks.map((f) => round(share(fights(f).map((b) => b.tries > 1)))),
      instant: marks.map((f) => round(share(fights(f).filter((b) => b.won).map((b) => b.seconds < 2)))),
      seconds: marks.map((f) => round(median(fights(f).filter((b) => b.won).map((b) => b.seconds)), 1)),
      long: marks.map((f) => round(share(fights(f).filter((b) => b.won).map((b) => b.seconds > 120)))),
      old: marks.map((f) => round(median(runs.flatMap((r) => (r.old[f] === undefined ? [] : [r.old[f]!]))))),
      deaths: median(runs.map((r) => r.deaths))!,
      wall: round(median(runs.flatMap((r) => wallOf(r) ?? []))),
      dungeonWins: round(share(dungeons.map((d) => d.won))),
      dungeonRuns: median(runs.map((r) => r.dungeons.length))!,
    };
  });
}

/** Of the players with several sets of tricks only the fastest one counts; all of them are kept for comparison. */
export function best(all: Group[]): { groups: Group[]; variants: Group[] } {
  const variants = all.filter((g) => g.habits);
  const time = (g: Group) => (g.hours.at(-1) ?? Infinity);
  const chosen = new Map<string, Group>();
  for (const g of variants) {
    const key = `${g.persona}|${g.behaviour}|${g.lean}`;
    if (!chosen.has(key) || time(g) < time(chosen.get(key)!)) chosen.set(key, g);
  }
  return { groups: [...all.filter((g) => !g.habits), ...chosen.values()], variants };
}

// ---- targets ----

export type Metric = 'hours' | 'seconds' | 'long' | 'lost' | 'instant' | 'old' | 'stuck' | 'retried' | 'wall' | 'dungeonWins';

export interface Who {
  persona?: Persona;
  behaviour?: Behaviour;
  lean?: Lean;
}

export interface Target {
  label: string;
  metric: Metric;
  who: Who;
  /** For `hours`: the floor that has to be reached. */
  floor?: number;
  /** Set to judge `who` relative to these. */
  against?: Who;
  min?: number;
  max?: number;
  /** How much missing it counts in the search; 1 when left out. */
  weight?: number;
}

export interface Checked extends Target {
  value: number | null;
  ok: boolean;
}

function measure(groups: Group[], target: Target, who: Who): number | null {
  const chosen = groups.filter((g) => (Object.keys(who) as (keyof Who)[]).every((k) => g[k] === who[k]));
  if (!chosen.length) return null;
  if (target.metric === 'stuck') return chosen.reduce((sum, g) => sum + g.stuck * g.runs, 0) / chosen.reduce((sum, g) => sum + g.runs, 0);
  if (target.metric === 'hours') return median(chosen.flatMap((g) => g.hours[(target.floor ?? 100) / EVERY - 1] ?? []));
  if (target.metric === 'wall' || target.metric === 'dungeonWins') {
    return median(chosen.flatMap((g) => g[target.metric as 'wall' | 'dungeonWins'] ?? []));
  }
  // A rare thing would vanish in a median, so long fights are averaged.
  if (target.metric === 'long') {
    const all = chosen.flatMap((g) => g.long.slice(3).filter((v) => v !== null));
    return all.length ? all.reduce((sum, v) => sum + v, 0) / all.length : null;
  }
  // The first floors teach the game, so they do not count.
  return median(chosen.flatMap((g) => g[target.metric as 'lost' | 'instant' | 'old' | 'retried' | 'seconds'].slice(3).filter((v) => v !== null)));
}

export function check(groups: Group[], targets: Target[]): Checked[] {
  return targets.map((target) => {
    let value = measure(groups, target, target.who);
    if (target.against && value !== null) {
      const base = measure(groups, target, target.against);
      value = base ? value / base : null;
    }
    const ok = value !== null && value >= (target.min ?? -Infinity) && value <= (target.max ?? Infinity);
    return { ...target, value: round(value), ok };
  });
}
