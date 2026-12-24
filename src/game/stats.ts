import Decimal from 'break_infinity.js';
import { BALANCE } from './balance';
import { hpMultiplier, powerMultiplier, shieldBlock } from './gear';
import { bonusRanks, relicTotals } from './relics';
import type { GameState } from './state';

export function computeStats(s: GameState) {
  const rank = (id: string) => (s.skills[id] ?? 0) + bonusRanks(s.equipped, s.skills, id);
  const relic = relicTotals(s.equipped);
  const percent = (value: number) => 1 + value / 100;
  const speed = 1 + 0.01 * s.gear.boots + relic.speed / 100;
  return {
    attack: powerMultiplier(s.gear.blade)
      .times(5 + 2 * (s.level - 1))
      .times(1 + 0.05 * rank('edge'))
      .times(1 + 0.02 * rank('endlessEdge'))
      .times(percent(relic.attack)),
    maxHp: hpMultiplier(s.gear.coat)
      .times(60 + 12 * (s.level - 1))
      .times(1 + 0.07 * rank('vigor'))
      .times(1 + 0.02 * rank('endlessGuard'))
      .times(percent(relic.hp)),
    attackInterval: BALANCE.heroAttackInterval / speed / (s.haste > 0 ? 2 : 1),
    critChance: Math.min(1, 0.05 + 0.02 * rank('eye') + relic.critChance / 100),
    critMultiplier: 1.5 + 0.1 * rank('brutal') + 0.03 * s.gear.ring + relic.critDamage / 100,
    cleaveMultiplier: 6 * (1 + 0.2 * rank('mastery')),
    block: shieldBlock(s.gear.shield).times(1 + 0.05 * rank('bulwark')).times(percent(relic.block)),
    evasion: 0.4 * s.gear.cloak + 0.5 * rank('footwork') + relic.evasion,
    accuracy: 0.5 * s.gear.gloves + rank('aim') + relic.accuracy,
    damageTaken: 1 - 0.02 * rank('parry'),
    regen: BALANCE.regenPerSecond + 0.0015 * rank('recovery'),
    coinMultiplier: new Decimal(1 + 0.04 * s.gear.charm)
      .times(1 + 0.05 * rank('scavenger'))
      .times(1 + 0.03 * rank('endlessGreed'))
      .times(percent(relic.coins)),
    xpMultiplier: (1 + 0.02 * s.gear.journal) * (1 + 0.03 * rank('student')) * percent(relic.xp),
    killsNeeded: BALANCE.killsPerFloor - rank('path'),
    costMultiplier: 1 - 0.01 * rank('haggle'),
  };
}

export type Stats = ReturnType<typeof computeStats>;
