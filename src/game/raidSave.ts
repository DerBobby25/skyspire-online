/** Stores raid progress, including a run in progress. Decimals are saved as strings. */
import { decimal, reviveHero } from './dungeonSave';
import { newRaidProgress, type RaidProgress, type RaidRun } from './raid';
import { RAIDS } from './raidContent';

function reviveRun(data: any): RaidRun {
  if (!Array.isArray(data.steps) || !Array.isArray(data.potions) || !Array.isArray(data.hero?.arts) || !RAIDS[data.raid]) throw new Error('Invalid run');
  const { fight, result } = data;
  return {
    ...data,
    hp: decimal(data.hp),
    seen: Array.isArray(data.seen) ? data.seen : [],
    wares: Array.isArray(data.wares) ? data.wares : [],
    spores: Number(data.spores) || 0,
    poison: Number(data.poison) || 0,
    free: data.free === true,
    chains: Array.isArray(data.chains) ? data.chains : [],
    coins: decimal(data.coins),
    xp: decimal(data.xp),
    hero: reviveHero(data.hero),
    // A run saved before enemies took time to appear and fall has neither.
    fight: fight && { intro: 0, dying: 0, ...fight, enemyHp: decimal(fight.enemyHp), enemyMaxHp: decimal(fight.enemyMaxHp), blow: fight.blow && { hit: 0, worst: 'perfect', ...fight.blow } },
    result: result && { ...result, coins: decimal(result.coins), xp: decimal(result.xp) },
  };
}

export function reviveRaid(data: any): RaidProgress {
  const progress = newRaidProgress();
  // Saves from before raids have none.
  if (typeof data !== 'object' || data === null) return progress;
  for (const key of ['cleared', 'paid'] as const) if (Array.isArray(data[key])) progress[key] = data[key].filter((i: unknown) => Number.isInteger(i));
  if (Array.isArray(data.manual)) progress.manual = data.manual.filter((id: unknown) => id === 'cleave' || id === 'wind' || id === 'rush');
  try {
    if (data.run) progress.run = reviveRun(data.run);
  } catch {
    // A damaged run is dropped; the rest of the save stays usable.
  }
  return progress;
}
