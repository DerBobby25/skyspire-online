import Decimal from 'break_infinity.js';
import { isSummit } from './floors';

/** Tuning numbers for combat and floors. Equipment is in gear.ts, skills in skills.ts. */
export const BALANCE = {
  heroAttackInterval: 1 / 1.5,
  enemyAttackInterval: 1,
  /** Most monsters a single hit can count for. */
  maxOverkill: 10,
  /** Pause after the boss timer runs out. */
  defeatDelay: 3,
  /** Pause after the hero dies. */
  respawnTime: 10,
  /** Evasion can never push the miss chance above this. */
  maxMissChance: 0.9,
  /** Smaller values make evasion stronger. */
  evasionSoftening: 75,
  /** Block always lets at least this much damage through. */
  minDamage: 1,
  // Enemy stats rise slowly. Block and accuracy are absent on the first floors.
  enemyBlockFrom: 10,
  enemyBlockStep: 0.0008,
  enemyBlockMax: 0.015,
  enemyEvasionBase: 4,
  /** Gentle until the hero can get accuracy (gloves), steeper afterwards. */
  enemyEvasionEarlyStep: 0.3,
  enemyEvasionEarlyUntil: 10,
  enemyEvasionStep: 0.2,
  enemyAccuracyFrom: 15,
  enemyAccuracyStep: 0.12,
  /** Share of max HP healed per second. */
  regenPerSecond: 0.01,
  /** Up to this much max HP the whole share is healed. */
  regenFullUpTo: 1000,
  /** Beyond it the share shrinks, so healing grows more slowly than max HP does. */
  regenFalloff: 0.2,
  killsPerFloor: 10,
  bossTimeLimit: 30,
  bossRetryDelay: 30,
  enemyHpBase: 34,
  enemyHpGrowth: 1.19,
  /** Extra HP of the tower's normal monsters. Bosses and dungeons are measured without it. */
  monsterHpFactor: 1.15,
  enemyDamageGrowth: 1.145,
  killXpGrowth: 1.04,
  /** Boss HP relative to a normal enemy, rising over the first floors. */
  bossHpFactorStart: 7,
  bossHpFactorStep: 3,
  bossHpFactor: 12,
  bossDamageFactor: 2.3,
  bossRewardFactor: 10,
  /** A summit boss compared to a normal boss of the same floor. */
  summitHpFactor: 6.42,
  summitTimeFactor: 5,
  summitDamageFactor: 0.73,
  /** Reward for beating a summit boss again, in normal monsters: not worth farming. */
  summitRepeatReward: 1,
  /** A ready art waits this long for a click before it fires by itself. */
  artAutoDelay: 3,
  artClickBonus: 1.25,
};

export const enemyMaxHp = (floor: number): Decimal => Decimal.pow(BALANCE.enemyHpGrowth, floor - 1).times(BALANCE.enemyHpBase);
export const monsterMaxHp = (floor: number): Decimal => enemyMaxHp(floor).times(BALANCE.monsterHpFactor);
export const bossMaxHp = (floor: number): Decimal =>
  enemyMaxHp(floor).times(
    Math.min(BALANCE.bossHpFactor, BALANCE.bossHpFactorStart + BALANCE.bossHpFactorStep * (floor - 1)) *
      (isSummit(floor) ? BALANCE.summitHpFactor : 1),
  );
export const bossTimeLimit = (floor: number): number =>
  BALANCE.bossTimeLimit * (isSummit(floor) ? BALANCE.summitTimeFactor : 1);
export const bossDamageFactor = (floor: number): number =>
  BALANCE.bossDamageFactor * (isSummit(floor) ? BALANCE.summitDamageFactor : 1);
/** Block value of an enemy, a growing share of its HP so it stays relevant. */
export const enemyBlock = (floor: number): Decimal =>
  enemyMaxHp(floor).times(
    Math.min(BALANCE.enemyBlockMax, Math.max(0, floor - BALANCE.enemyBlockFrom) * BALANCE.enemyBlockStep),
  );
export const enemyEvasion = (floor: number): number =>
  BALANCE.enemyEvasionBase +
  BALANCE.enemyEvasionEarlyStep * (Math.min(floor, BALANCE.enemyEvasionEarlyUntil) - 1) +
  BALANCE.enemyEvasionStep * Math.max(0, floor - BALANCE.enemyEvasionEarlyUntil);
export const enemyAccuracy = (floor: number): number =>
  Math.max(0, floor - BALANCE.enemyAccuracyFrom) * BALANCE.enemyAccuracyStep;

/** The evasion left over after accuracy, relative to the evasion, so it works at any size. */
export const missChance = (evasion: number, accuracy: number): number =>
  Math.min(BALANCE.maxMissChance, Math.max(0, (evasion - accuracy) / (evasion + BALANCE.evasionSoftening)));
/** hit² / (hit + block): small block takes off about its value, large block never everything. */
export const afterBlock = (damage: Decimal, block: Decimal): Decimal =>
  Decimal.max(damage.times(damage).div(damage.plus(block)), Decimal.min(damage, BALANCE.minDamage));

/** HP healed per second: a share of max HP that counts for less the larger the pool is. */
export const healPerSecond = (maxHp: Decimal, share: number): Decimal =>
  maxHp.times(share * Math.min(1, Decimal.pow(maxHp.div(BALANCE.regenFullUpTo), -BALANCE.regenFalloff).toNumber()));

export const enemyDamage = (floor: number): Decimal => Decimal.pow(BALANCE.enemyDamageGrowth, floor - 1).times(3);
export const killCoins = (floor: number): Decimal => Decimal.pow(1.15, floor - 1).times(2);
export const killXp = (floor: number): Decimal => Decimal.pow(BALANCE.killXpGrowth, floor - 1).times(4);

export const xpToNext = (level: number): Decimal => new Decimal(10 * Math.pow(level, 1.5));
