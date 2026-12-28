/**
 * How good a hero is, for the bots that weigh their choices. Everything is read from `computeStats`, so a new skill,
 * relic or piece of equipment that changes a stat is weighed without the bots being told about it.
 * `coverage.test.ts` fails when `Stats` gains a field that nothing here looks at.
 */
import Decimal from 'break_infinity.js';
import {
  BALANCE, afterBlock, fightGrowth, bossDamageFactor, bossMaxHp, bossGrowthSpan, enemyAccuracy, enemyBlock, enemyDamage, enemyEvasion,
  healPerSecond, killCoins, missChance, monsterMaxHp,
} from '../src/game/balance';
import { computeStats, type Stats } from '../src/game/stats';
import type { GameState } from '../src/game/state';
import type { ArtId } from '../src/game/skills';
import { ARTS, windShare } from '../src/game/engine';

export type Goal = 'push' | 'farm' | 'survive';
export type Lean = 'attack' | 'balanced' | 'tank';

/** How much each build cares about staying alive. */
export const LEAN_DEFENCE: Record<Lean, number> = { attack: 0.06, balanced: 0.25, tank: 0.7 };

const has = (s: GameState, id: ArtId) => (s.skills[id] ?? 0) > 0;

const ln = (value: Decimal): number => (value.lte(0) ? 0 : value.ln());

/** Damage a second against an enemy of `floor`. */
export function damagePerSecond(s: GameState, stats: Stats, floor: number, boss: boolean): Decimal {
  const hitChance = stats.sureHit ? 1 : 1 - missChance(enemyEvasion(floor), stats.accuracy);
  const rush = has(s, 'rush') ? 1 + (6 * BALANCE.artPower) / (ARTS.rush.cooldown * stats.cooldownFactor) : 1;
  const hits = (rush * hitChance) / stats.attackInterval;
  const crit = 1 + stats.critChance * (stats.critMultiplier - 1);
  const chain = (4 + stats.soul.chain) / 5;
  const rhythm = 1 + stats.rhythm / 5;
  const conditional = 1 + 0.35 * stats.execute + 0.05 * stats.opener + 0.2 * stats.lastStand;
  const bossBonus = boss ? 1 + stats.bossDamage : 1;
  const hit = afterBlock(stats.attack.times(crit * chain * rhythm * conditional * bossBonus), enemyBlock(floor));
  let total = hit.times(hits);
  // Counters strike as often as the enemy does, burns run as long as criticals keep coming.
  if (stats.counter) total = total.plus(stats.attack.times(stats.counter * crit * bossBonus * hitChance));
  if (stats.soul.burn) total = total.plus(stats.attack.times(stats.soul.burn * Math.min(1, stats.critChance * hits * 3)));
  if (has(s, 'cleave')) {
    total = total.plus(stats.attack.times((stats.cleaveMultiplier * BALANCE.artPower * crit * bossBonus * (boss ? BALANCE.cleaveBossShare : 1)) / (ARTS.cleave.cooldown * stats.cooldownFactor)));
  }
  return total;
}

/** Seconds the hero lasts against the boss of `floor`, at most `cap`. */
export function survival(s: GameState, stats: Stats, floor: number, cap: number): number {
  const miss = Math.min(BALANCE.bossMaxMiss, missChance(stats.evasion, enemyAccuracy(floor)));
  const hits = (stats.sureHit ? 1 : 1 - missChance(enemyEvasion(floor), stats.accuracy)) / stats.attackInterval;
  const frozen = stats.soul.freezeEvery ? Math.max(0.3, 1 - hits / stats.soul.freezeEvery) : 1;
  const blow = afterBlock(enemyDamage(floor).times(bossDamageFactor(floor)), stats.block).times(stats.damageTaken * stats.bossWard);
  const incoming = blow.times(((1 - miss) * frozen) / BALANCE.enemyAttackInterval);
  let healed = healPerSecond(stats.maxHp, stats.regen)
    .plus(stats.maxHp.times(stats.leech * hits + stats.soul.blood * stats.critChance * hits))
    .times(BALANCE.bossHealShare);
  if (has(s, 'wind')) healed = healed.plus(stats.maxHp.times(windShare(stats.artHeal) / (ARTS.wind.cooldown * stats.cooldownFactor)));
  // The boss grows stronger, so the seconds are counted through, in shares of the hero's health.
  const harm = incoming.div(stats.maxHp).toNumber();
  const heal = healed.div(stats.maxHp).toNumber();
  const span = bossGrowthSpan(floor, stats.bossTime);
  let left = 1 + stats.revive;
  for (let t = 0; t < cap; t += 2) {
    left = Math.min(1 + stats.revive, left - 2 * (harm * fightGrowth(t + 1, span) - heal));
    if (left <= 0) return t + 2;
  }
  return cap;
}

/** Monsters killed a second on `floor`, counting overkill. */
export function killsPerSecond(s: GameState, stats: Stats, floor: number): number {
  const hp = monsterMaxHp(floor);
  const crit = 1 + stats.critChance * (stats.critMultiplier - 1);
  const perHit = stats.attack.times(crit).div(hp).toNumber();
  const kills = perHit >= 1 ? Math.min(stats.overkillCap, Math.floor(perHit) + 1) : 1 / Math.ceil(1 / Math.max(perHit, 0.02));
  return kills / stats.attackInterval;
}

/** Seconds a boss of `floor` takes. */
export function bossSeconds(s: GameState, stats: Stats, floor: number): number {
  return bossMaxHp(floor).div(damagePerSecond(s, stats, floor, true)).toNumber();
}

/**
 * One number for a hero's state, the larger the better. It is logarithmic, so differences are relative gains.
 * `floor` is the floor the judgement is made for.
 */
export function score(s: GameState, goal: Goal, lean: Lean, floor = s.highestFloor, stats = computeStats(s)): number {
  const dps = ln(damagePerSecond(s, stats, floor, goal !== 'farm'));
  const needed = Math.min(180, bossSeconds(s, stats, floor));
  const alive = survival(s, stats, floor, 600);
  // Dying before the boss falls is worse than any amount of damage is good.
  const danger = Math.log(Math.min(1, Math.max(0.02, alive / (1.5 * Math.max(3, needed)))));
  const sturdy = ln(stats.maxHp) + 0.35 * Math.log(Math.max(1, alive));
  const coins = ln(stats.coinMultiplier);
  const xp = Math.log(stats.xpMultiplier);
  const cheap = -Math.log(stats.costMultiplier);
  const drops = Math.log(stats.dropFactor);
  const quick = -Math.log(stats.killsNeeded);
  const income = Math.log(Math.max(1e-6, killsPerSecond(s, stats, floor)));
  const defence = LEAN_DEFENCE[lean];
  if (goal === 'farm') return 0.5 * dps + income + 0.8 * coins + 0.8 * xp + cheap + 0.1 * drops + 0.2 * quick;
  if (goal === 'survive') return dps + 1.2 * sturdy + 3 * danger;
  return dps + defence * sturdy + 2 * danger + 0.25 * income + 0.2 * coins + 0.2 * xp + 0.25 * cheap + 0.03 * drops + 0.08 * quick;
}

/** The estimate of a boss fight's outcome: above 1 the boss should fall. */
export function odds(s: GameState, floor = s.highestFloor, stats = computeStats(s)): number {
  return survival(s, stats, floor, 600) / bossSeconds(s, stats, floor);
}

export { killCoins };
