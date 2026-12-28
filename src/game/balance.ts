import { memo } from './memo';
import Decimal from 'break_infinity.js';
import { FLOORS_PER_THEME, isSummit } from './floors';

/** Tuning numbers for combat and floors. Equipment is in gear.ts, skills in skills.ts. */
export const BALANCE = {
  heroAttackInterval: 1 / 1.5,
  enemyAttackInterval: 1,
  /** Most monsters a single hit can count for. */
  maxOverkill: 7,
  /** Pause after losing a fight and still standing. */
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
  /**
   * Bosses and everything in a dungeon hit softer at first and harder the longer the fight lasts, faster and faster:
   * the share of their blow at the start, and the seconds after which a tower boss hits twice as hard as then.
   */
  fightStartShare: 0.8,
  bossGrowthSeconds: 30,
  bossRetryDelay: 30,
  enemyHpBase: 34,
  enemyHpGrowth: 1.2,
  /** Extra HP of the tower's normal monsters. Bosses and dungeons are measured without it. */
  monsterHpFactor: 1.15,
  enemyDamageGrowth: 1.145,
  killXpGrowth: 1.04,
  /** Boss HP relative to a normal enemy, rising over the first floors. */
  bossHpFactorStart: 7,
  bossHpFactorStep: 3,
  bossHpFactor: 12,
  bossDamageFactor: 2.25,
  bossRewardFactor: 10,
  /** A summit boss compared to a normal boss of the same floor. */
  summitHpFactor: 6.42,
  /** A summit boss grows this many times more slowly. */
  summitTimeFactor: 5,
  summitDamageFactor: 0.73,
  /** Reward for beating a summit boss again, in normal monsters: not worth farming. */
  summitRepeatReward: 1,
  /** How much stronger a sword art is than its plain numbers, clicked or not. */
  artPower: 1.25,
  killCoinsBase: 2,
  killCoinsGrowth: 1.17,
  killXpBase: 4,
  /** XP from a level to the next: `xpBase * level ^ xpExponent`. */
  xpBase: 10,
  xpExponent: 1.6,
  enemyDamageBase: 3,
  /** The hero without anything on: a base plus a step per level. */
  attackBase: 5,
  attackPerLevel: 1.7,
  hpBase: 60,
  hpPerLevel: 8,
  /** What a level of blade, coat and shield multiplies by, and what every milestone adds on top. */
  bladeGrowth: 1.08,
  coatGrowth: 1.067,
  shieldGrowth: 1.195,
  milestoneFactor: 2,
  /** Crescent Cleave against a boss, as a share of what it does to monsters. */
  cleaveBossShare: 0.25,
  /** The boss that ends a theme, every tenth floor, compared with the others. */
  themeBossHp: 1.7,
  themeBossDamage: 1.1,
  /** Bosses and dungeon enemies hit this much harder with every floor between the two, compounding. */
  bossRamp: 1.008,
  bossRampFrom: 10,
  bossRampUntil: 150,
  /** Against bosses: the share of regeneration and of healing by hits that is left, and the most attacks that miss. */
  bossHealShare: 0.7,
  bossMaxMiss: 0.52,
};

export const enemyMaxHp: (floor: number) => Decimal = memo(
  () => BALANCE.enemyHpGrowth * 1e6 + BALANCE.enemyHpBase,
  (floor) => Decimal.pow(BALANCE.enemyHpGrowth, floor - 1).times(BALANCE.enemyHpBase),
);
export const monsterMaxHp = (floor: number): Decimal => enemyMaxHp(floor).times(BALANCE.monsterHpFactor);
const themeBoss = (floor: number): boolean => floor % FLOORS_PER_THEME === 0 && !isSummit(floor);
export const bossMaxHp = (floor: number): Decimal =>
  enemyMaxHp(floor).times(
    Math.min(BALANCE.bossHpFactor, BALANCE.bossHpFactorStart + BALANCE.bossHpFactorStep * (floor - 1)) *
      (isSummit(floor) ? BALANCE.summitHpFactor : themeBoss(floor) ? BALANCE.themeBossHp : 1),
  );
/** What the depth of the Spire adds to the blows of bosses and of everything in a dungeon. */
export const bossRamp = (floor: number): number =>
  BALANCE.bossRamp ** Math.max(0, Math.min(floor, BALANCE.bossRampUntil) - BALANCE.bossRampFrom);
/** The share of its blow an enemy deals `seconds` into a fight, `span` being when it has doubled. */
export const fightGrowth = (seconds: number, span: number): number => BALANCE.fightStartShare * (1 + (seconds / span) ** 2);
/** The span of a tower boss; `bonus` seconds from skills slow it down. */
export const bossGrowthSpan = (floor: number, bonus: number): number =>
  BALANCE.bossGrowthSeconds * (isSummit(floor) ? BALANCE.summitTimeFactor : 1) + bonus;
export const bossDamageFactor = (floor: number): number =>
  BALANCE.bossDamageFactor * bossRamp(floor) * (isSummit(floor) ? BALANCE.summitDamageFactor : themeBoss(floor) ? BALANCE.themeBossDamage : 1);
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

export const enemyDamage: (floor: number) => Decimal = memo(
  () => BALANCE.enemyDamageGrowth * 1e6 + BALANCE.enemyDamageBase,
  (floor) => Decimal.pow(BALANCE.enemyDamageGrowth, floor - 1).times(BALANCE.enemyDamageBase),
);
export const killCoins: (floor: number) => Decimal = memo(
  () => BALANCE.killCoinsGrowth * 1e6 + BALANCE.killCoinsBase,
  (floor) => Decimal.pow(BALANCE.killCoinsGrowth, floor - 1).times(BALANCE.killCoinsBase),
);
export const killXp: (floor: number) => Decimal = memo(
  () => BALANCE.killXpGrowth * 1e6 + BALANCE.killXpBase,
  (floor) => Decimal.pow(BALANCE.killXpGrowth, floor - 1).times(BALANCE.killXpBase),
);

export const xpToNext = (level: number): Decimal => new Decimal(BALANCE.xpBase * Math.pow(level, BALANCE.xpExponent));
