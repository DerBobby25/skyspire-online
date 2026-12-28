/** Stores dungeon progress, including a run in progress. Decimals are saved as strings. */
import Decimal from 'break_infinity.js';
import { offeredSouls } from './souls';
import { newDungeonProgress, type DungeonProgress, type Run } from './dungeon';

export const decimal = (value: unknown): Decimal => {
  if (typeof value !== 'string') throw new Error('Invalid run');
  const result = new Decimal(value);
  if (!Number.isFinite(result.mantissa)) throw new Error('Invalid run');
  return result;
};

export const reviveHero = (hero: any) => ({
  ...hero,
  attack: decimal(hero.attack),
  maxHp: decimal(hero.maxHp),
  block: decimal(hero.block),
  coinMultiplier: decimal(hero.coinMultiplier),
});

function reviveRun(data: any): Run {
  if (!Array.isArray(data.rooms) || !Array.isArray(data.buffs) || !Array.isArray(data.hero?.arts)) throw new Error('Invalid run');
  const { fight, result } = data;
  return {
    // Runs started before shops and events have none of these.
    glint: 0,
    curses: [],
    shop: [],
    event: null,
    notice: '',
    ...data,
    hp: decimal(data.hp),
    hero: reviveHero(data.hero),
    fight: fight && { ...fight, enemyHp: decimal(fight.enemyHp), enemyMaxHp: decimal(fight.enemyMaxHp) },
    result: result && { ...result, coins: decimal(result.coins), xp: decimal(result.xp) },
  };
}

export function reviveDungeon(data: any): DungeonProgress {
  const progress = newDungeonProgress();
  // Saves from before dungeons have none.
  if (typeof data !== 'object' || data === null) return progress;
  if (Array.isArray(data.cleared)) progress.cleared = data.cleared.filter(Number.isInteger);
  // The souls themselves follow from the cleared dungeons.
  if (Array.isArray(data.offered)) progress.offered = offeredSouls(progress.cleared, data.offered);
  for (const [tier, time] of Object.entries(data.readyAt ?? {})) {
    if (typeof time === 'number') progress.readyAt[Number(tier)] = time;
  }
  try {
    if (data.run) progress.run = reviveRun(data.run);
  } catch {
    // A damaged run is dropped; the rest of the save stays usable.
  }
  return progress;
}
