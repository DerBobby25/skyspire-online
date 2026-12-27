import Decimal from 'break_infinity.js';
import { killCoins } from './balance';
import { PREFIXES, RELIC_KINDS, THEMES, THEME_CHANCE, type RelicKind, type Theme } from './relicNames';
import { SKILLS, isOpen, skillDef, type Ranks } from './skills';

export const RARITIES = [
  { name: 'Common', color: '#b8c0d0', effects: 1, power: 1, skillRanks: 0, sell: 1, weight: 70, bossWeight: 40 },
  { name: 'Uncommon', color: '#5fd17a', effects: 1, power: 1.35, skillRanks: 0, sell: 2, weight: 20, bossWeight: 30 },
  { name: 'Rare', color: '#4da6ff', effects: 2, power: 1.3, skillRanks: 1, sell: 5, weight: 7, bossWeight: 18 },
  { name: 'Epic', color: '#b57bff', effects: 2, power: 1.7, skillRanks: 2, sell: 12, weight: 2.5, bossWeight: 9 },
  { name: 'Legendary', color: '#ffa53d', effects: 3, power: 1.8, skillRanks: 3, sell: 30, weight: 0.5, bossWeight: 3 },
  // Never found by chance: only the first victory over a summit boss gives one.
  { name: 'Mythic', color: '#ff4fa3', effects: 4, power: 2.3, skillRanks: 5, sell: 150, weight: 0, bossWeight: 0 },
];

export const LEGENDARY = 4;
export const MYTHIC = 5;

export type RelicStat =
  | 'attack' | 'hp' | 'block' | 'coins' | 'xp'
  | 'critChance' | 'critDamage' | 'speed' | 'evasion' | 'accuracy' | 'regen' | 'ward';

/** Value of one effect at power 1: `scale * level ^ exponent`. */
export const RELIC_STATS: Record<RelicStat, { label: string; percent: boolean; scale: number; exponent: number }> = {
  attack: { label: 'attack', percent: true, scale: 0.32, exponent: 1 },
  hp: { label: 'max HP', percent: true, scale: 0.4, exponent: 1 },
  block: { label: 'block', percent: true, scale: 0.32, exponent: 1 },
  coins: { label: 'coins', percent: true, scale: 0.24, exponent: 1 },
  xp: { label: 'XP', percent: true, scale: 0.16, exponent: 0.92 },
  critChance: { label: 'critical chance', percent: true, scale: 0.032, exponent: 0.92 },
  critDamage: { label: 'critical damage', percent: true, scale: 0.48, exponent: 0.92 },
  speed: { label: 'attack speed', percent: true, scale: 0.04, exponent: 0.92 },
  evasion: { label: 'evasion', percent: false, scale: 0.12, exponent: 0.92 },
  accuracy: { label: 'accuracy', percent: false, scale: 0.12, exponent: 0.92 },
  regen: { label: 'HP regen per second', percent: true, scale: 0.002, exponent: 1 },
  ward: { label: 'boss resistance', percent: true, scale: 0.25, exponent: 0.92 },
};

export interface Relic {
  id: number;
  rarity: number;
  level: number;
  kind: RelicKind;
  name: string;
  /** Position in the inventory grid; unset while equipped. */
  slot?: number;
  /** `roll` spreads relics of the same level and rarity a little. */
  effects: { stat: RelicStat; roll: number }[];
  /** Skill that gets free ranks while this relic is equipped. */
  skill?: string;
}

export const RELIC_SLOTS = 5;
export const INVENTORY_SIZE = 30;
/** With every place bought in the shop. */
export const INVENTORY_MAX = INVENTORY_SIZE + 3 * 5;
export const DROP_CHANCE = 0.01;
export const BOSS_DROP_CHANCE = 0.5;
const LEVEL_SPREAD = 3;

/** Only nodes with many ranks, and not Pathfinder: extra ranks of it would remove the floor itself. */
export const RELIC_SKILLS = SKILLS.filter((s) => s.max > 1 && s.id !== 'path').map((s) => s.id);

export const effectValue = (relic: Relic, effect: Relic['effects'][number]): number => {
  const { scale, exponent } = RELIC_STATS[effect.stat];
  return scale * Math.pow(relic.level, exponent) * RARITIES[relic.rarity]!.power * effect.roll;
};

/** Rough overall strength, used to sort and to decide what to drop first. */
export const relicScore = (r: Relic): number => {
  const rarity = RARITIES[r.rarity]!;
  return Math.pow(r.level, 1.1) * rarity.power * rarity.effects;
};

export const sellPrice = (r: Relic): Decimal => killCoins(r.level).times(10 * RARITIES[r.rarity]!.sell);

const choose = <T>(list: T[], random: () => number): T => list[Math.floor(random() * list.length)]!;

/** Themed relics read "Ring of Speed", others "Worn Band". Legendaries always carry a prefix. */
function relicName(kind: RelicKind, rarity: number, theme: Theme | undefined, random: () => number): string {
  const noun = choose(RELIC_KINDS[kind], random);
  const prefix = choose(PREFIXES[rarity]!, random);
  if (!theme) return `${prefix} ${noun}`;
  return `${rarity >= LEGENDARY ? `${prefix} ` : ''}${noun} of ${theme.name}`;
}

/** Random stats; a theme takes its own first, the two defining ones in random order. */
function rollStats(count: number, theme: Theme | undefined, random: () => number): RelicStat[] {
  if (!theme) {
    const pool = Object.keys(RELIC_STATS) as RelicStat[];
    return Array.from({ length: count }, () => pool.splice(Math.floor(random() * pool.length), 1)[0]!);
  }
  const [first, second, third] = theme.stats;
  const core = random() < 0.5 ? [first, second] : [second, first];
  const stats = [...core, third];
  // A theme names three stats; anything beyond that is drawn from the rest.
  const rest = (Object.keys(RELIC_STATS) as RelicStat[]).filter((s) => !stats.includes(s));
  while (stats.length < count) stats.push(rest.splice(Math.floor(random() * rest.length), 1)[0]!);
  return stats.slice(0, count);
}

/** A relic of `floor`. With `fixed` it has that rarity and the best level and rolls close to it. */
export function rollRelic(id: number, floor: number, boss: boolean, random = Math.random, fixed?: number): Relic {
  const weights = RARITIES.map((r) => (boss ? r.bossWeight : r.weight));
  let pick = random() * weights.reduce((a, b) => a + b, 0);
  let rarity = 0;
  while (rarity < weights.length - 1 && pick >= weights[rarity]!) pick -= weights[rarity++]!;

  if (fixed !== undefined) rarity = fixed;

  const theme = random() < THEME_CHANCE[rarity]! ? choose(THEMES, random) : undefined;
  const kind = choose(Object.keys(RELIC_KINDS) as RelicKind[], random);
  const effects = rollStats(RARITIES[rarity]!.effects, theme, random).map((stat) => ({
    stat,
    roll: Math.round((fixed === undefined ? 0.85 + random() * 0.3 : 1 + random() * 0.15) * 100) / 100,
  }));
  const spread = fixed === undefined ? Math.floor(random() * (2 * LEVEL_SPREAD + 1)) - LEVEL_SPREAD : LEVEL_SPREAD;
  const level = Math.max(1, floor + spread);
  const skill = RARITIES[rarity]!.skillRanks
    ? choose(theme ? theme.skills : RELIC_SKILLS, random)
    : undefined;
  return { id, rarity, level, kind, name: relicName(kind, rarity, theme, random), effects, skill };
}

/** A stat the relic does not have yet. */
function newStat(relic: Relic, random: () => number): RelicStat {
  const free = (Object.keys(RELIC_STATS) as RelicStat[]).filter((stat) => !relic.effects.some((e) => e.stat === stat));
  return choose(free, random);
}
const newRoll = (random: () => number): number => Math.round((0.85 + random() * 0.3) * 100) / 100;

/** The relic with its effect at `index` replaced by another one. */
export function rerolled(relic: Relic, index: number, random = Math.random): Relic {
  const effect = { stat: newStat(relic, random), roll: newRoll(random) };
  return { ...relic, effects: relic.effects.map((old, i) => (i === index ? effect : old)) };
}

/** The relic one rarity higher, with the effects and the skill that brings. */
export function promoted(relic: Relic, random = Math.random): Relic {
  const rarity = relic.rarity + 1;
  const next = { ...relic, rarity, effects: [...relic.effects] };
  while (next.effects.length < RARITIES[rarity]!.effects) next.effects.push({ stat: newStat(next, random), roll: newRoll(random) });
  if (RARITIES[rarity]!.skillRanks && !next.skill) next.skill = choose(RELIC_SKILLS, random);
  return next;
}

/** Summed effects of the equipped relics. */
export function relicTotals(equipped: Relic[]): Record<RelicStat, number> {
  const totals = Object.fromEntries(Object.keys(RELIC_STATS).map((k) => [k, 0])) as Record<RelicStat, number>;
  for (const relic of equipped) {
    for (const effect of relic.effects) totals[effect.stat] += effectValue(relic, effect);
  }
  return totals;
}

/** Free ranks for a skill. They count only once its node is open. */
export function bonusRanks(equipped: Relic[], skills: Ranks, id: string): number {
  const def = skillDef(id);
  if (!def || !isOpen(skills, def)) return 0;
  return equipped.reduce((sum, r) => (r.skill === id ? sum + RARITIES[r.rarity]!.skillRanks : sum), 0);
}
