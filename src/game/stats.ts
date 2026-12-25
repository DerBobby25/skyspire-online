import Decimal from 'break_infinity.js';
import { BALANCE } from './balance';
import { hpMultiplier, powerMultiplier, shieldBlock } from './gear';
import { bonusRanks, relicTotals } from './relics';
import type { GameState } from './state';

export function computeStats(s: GameState) {
  const rank = (id: string) => (s.skills[id] ?? 0) + bonusRanks(s.equipped, s.skills, id);
  const relic = relicTotals(s.equipped);
  const percent = (value: number) => 1 + value / 100;
  /** 1 if a single node is learned, else 0. */
  const has = (id: string) => Math.min(1, s.skills[id] ?? 0);
  const speed = (1 + 0.01 * s.gear.boots + relic.speed / 100) * (1 + 0.15 * has('flurry')) * (1 - 0.25 * has('immovable'));
  return {
    attack: powerMultiplier(s.gear.blade)
      .times(5 + 2 * (s.level - 1))
      .times(1 + 0.05 * rank('edge'))
      .times(1 + 0.02 * rank('endlessEdge'))
      .times((1 + 0.3 * has('heavy')) * (1 + 0.5 * has('glass')) * (1 - 0.2 * has('perfect')) * (1 - 0.25 * has('midas')))
      .times(percent(relic.attack)),
    maxHp: hpMultiplier(s.gear.coat)
      .times(60 + 12 * (s.level - 1))
      .times(1 + 0.07 * rank('vigor'))
      .times(1 + 0.02 * rank('endlessGuard'))
      .times((1 + 0.15 * has('wall')) * (1 + 0.03 * rank('veteran')) * (1 - 0.3 * has('glass')) * (1 - 0.2 * has('phoenix')))
      .times(percent(relic.hp)),
    attackInterval: BALANCE.heroAttackInterval / speed / (s.haste > 0 ? 2 : 1),
    critChance: Math.min(1, 0.05 + 0.02 * rank('eye') + 0.2 * has('perfect') + relic.critChance / 100),
    critMultiplier: 1.5 + 0.1 * rank('brutal') + 0.03 * s.gear.ring + relic.critDamage / 100,
    cleaveMultiplier: 6 * (1 + 0.2 * rank('mastery')),
    block: shieldBlock(s.gear.shield).times((1 + 0.05 * rank('bulwark')) * (1 + 0.4 * has('wall')) * (1 + has('immovable'))).times(percent(relic.block)),
    evasion: (0.4 * s.gear.cloak + 0.5 * rank('footwork') + relic.evasion) * (1 + 0.25 * has('windstep')),
    accuracy: 0.5 * s.gear.gloves + rank('aim') + relic.accuracy,
    damageTaken: (1 - 0.02 * rank('parry')) * (1 - 0.15 * has('immovable')),
    regen: BALANCE.regenPerSecond + 0.0015 * rank('recovery'),
    coinMultiplier: new Decimal(1 + 0.04 * s.gear.charm)
      .times(1 + 0.05 * rank('scavenger'))
      .times(1 + 0.03 * rank('endlessGreed'))
      .times(1 + 0.04 * rank('hoard'))
      .times((1 + 0.25 * has('trade')) * (1 + has('midas')) * (1 - 0.3 * has('trail')))
      .times(percent(relic.coins)),
    xpMultiplier:
      (1 + 0.02 * s.gear.journal) * (1 + 0.03 * rank('student')) * (1 + 0.03 * rank('veteran')) * (1 + 0.3 * has('trail')) *
      percent(relic.xp),
    killsNeeded: Math.max(1, Math.ceil((BALANCE.killsPerFloor - rank('path')) / (1 + has('trail')))),
    costMultiplier: 1 - 0.01 * rank('haggle'),
    overkillCap: BALANCE.maxOverkill * (1 + has('momentum')),
    /** Attacks cannot miss. */
    sureHit: has('perfect') > 0,
    /** Extra damage against bosses, as a share. */
    bossDamage: 0.08 * rank('bounty'),
    /** Share of the attack struck back when hit. */
    counter: 0.1 * rank('counter'),
    /** A killing blow can be survived once per fight. */
    undying: has('phoenix') > 0,
  };
}

export type Stats = ReturnType<typeof computeStats>;
