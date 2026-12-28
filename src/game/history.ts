/**
 * The record of a climb, kept in the save and nowhere else: when floors and dungeons were cleared, how boss fights went
 * and what the hero wore on the way. Nothing in the game reads it. It is for looking into a save one is sent, with
 * `node simulator/cli.mjs savereport <file>`.
 *
 * Kept small, since the save is written often: rows of numbers, and only the newest of what happens again and again.
 */
import { offeredSouls } from './souls';
import type { GameState } from './state';

/** `play` is seconds of the game running, `at` the clock in seconds since 1970. */
export interface History {
  /** When the record began, and the highest floor then: saves from before it have no past. */
  since: number;
  from: number;
  play: number;
  totals: { kills: number; deaths: number; bossWins: number; bossLosses: number; /** By rarity. */ relics: number[] };
  /** A new highest floor: [floor, play, at, level, deaths so far]. */
  floors: number[][];
  /**
   * The end of a boss fight: [floor, outcome, seconds, left, play, level]. Outcome 1 is a win, 0 a defeat, -1 walking
   * away; `left` is the hero's share of HP after a win, else the boss's.
   */
  bosses: number[][];
  /** The end of a dungeon run: [tier, won, play, at, level, row reached, share of HP left]. */
  dungeons: number[][];
  /** A raid: [raid, outcome, seconds of the gatekeeper fight, play, at, level]. Outcome 1 beaten, 2 left with loot, 0 lost. */
  raids: number[][];
  /** The hero on reaching every fifth floor. */
  builds: Build[];
  /** A save loaded: [at, play, highest floor]. */
  sessions: number[][];
}

export interface Build {
  floor: number;
  play: number;
  level: number;
  coins: string;
  gear: number[];
  skills: Record<string, number>;
  /** Worn relics: [rarity, level, ...stat, roll] and the skill it raises, if any. */
  relics: (string | number)[][];
  souls: number[];
}

export const BUILD_EVERY = 5;
const KEEP = { floors: 2000, bosses: 600, dungeons: 400, raids: 200, builds: 120, sessions: 100 };

const clock = () => Math.round(Date.now() / 1000);
const round = (value: number) => Math.round(value * 100) / 100;

export const newHistory = (from = 1): History => ({
  since: clock(), from, play: 0, totals: { kills: 0, deaths: 0, bossWins: 0, bossLosses: 0, relics: [0, 0, 0, 0, 0, 0] },
  floors: [], bosses: [], dungeons: [], raids: [], builds: [], sessions: [],
});

function keep<T>(rows: T[], row: T, most: number): void {
  rows.push(row);
  if (rows.length > most) rows.splice(0, rows.length - most);
}

/** The highest floor has just risen. */
export function noteFloor(s: GameState): void {
  const h = s.history, floor = s.highestFloor;
  keep(h.floors, [floor, Math.round(h.play), clock(), s.level, h.totals.deaths], KEEP.floors);
  if (floor % BUILD_EVERY) return;
  keep(h.builds, {
    floor,
    play: Math.round(h.play),
    level: s.level,
    coins: s.coins.toString(),
    gear: Object.values(s.gear),
    skills: { ...s.skills },
    relics: s.equipped.map((r) => [r.rarity, r.level, ...r.effects.flatMap((e) => [e.stat, round(e.roll)]), ...(r.skill ? [r.skill] : [])]),
    souls: offeredSouls(s.dungeon.cleared, s.dungeon.offered),
  }, KEEP.builds);
}

/** To be called while the fight that ends is still there. */
export function noteBoss(s: GameState, outcome: 1 | 0 | -1, left: number): void {
  const h = s.history;
  if (outcome === 1) h.totals.bossWins++;
  if (outcome === 0) h.totals.bossLosses++;
  keep(h.bosses, [s.floor, outcome, round(s.fight.elapsed), round(left), Math.round(h.play), s.level], KEEP.bosses);
}

export function noteDungeon(s: GameState, tier: number, won: boolean, row: number, left: number): void {
  keep(s.history.dungeons, [tier, won ? 1 : 0, Math.round(s.history.play), clock(), s.level, row, round(left)], KEEP.dungeons);
}

export function noteRaid(s: GameState, raid: number, outcome: 0 | 1 | 2, seconds: number): void {
  keep(s.history.raids, [raid, outcome, round(seconds), Math.round(s.history.play), clock(), s.level], KEEP.raids);
}

export function noteSession(s: GameState): void {
  keep(s.history.sessions, [clock(), Math.round(s.history.play), s.highestFloor], KEEP.sessions);
}

const number = (value: unknown, otherwise = 0): number => (typeof value === 'number' && Number.isFinite(value) ? value : otherwise);
const rows = (value: unknown, most: number): number[][] =>
  Array.isArray(value) ? value.filter((row) => Array.isArray(row) && row.every((v) => typeof v === 'number')).slice(-most) : [];

/** A damaged record is dropped or cut down, never a reason to refuse the save. */
export function reviveHistory(value: unknown, highestFloor: number): History {
  if (typeof value !== 'object' || value === null) return newHistory(highestFloor);
  const data = value as Record<string, any>;
  const h = newHistory(number(data.from, highestFloor));
  h.since = number(data.since, h.since);
  h.play = number(data.play);
  for (const key of ['kills', 'deaths', 'bossWins', 'bossLosses'] as const) h.totals[key] = number(data.totals?.[key]);
  h.totals.relics = h.totals.relics.map((_, i) => number(data.totals?.relics?.[i]));
  h.floors = rows(data.floors, KEEP.floors);
  h.bosses = rows(data.bosses, KEEP.bosses);
  h.dungeons = rows(data.dungeons, KEEP.dungeons);
  h.raids = rows(data.raids, KEEP.raids);
  h.sessions = rows(data.sessions, KEEP.sessions);
  h.builds = Array.isArray(data.builds) ? data.builds.filter((b) => typeof b === 'object' && b !== null).slice(-KEEP.builds) : [];
  return h;
}
