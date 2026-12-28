import Decimal from 'break_infinity.js';
import { BALANCE } from './balance';
import { hpMultiplier, powerMultiplier, shieldBlock } from './gear';
import { bonusRanks, relicTotals, type Relic } from './relics';
import { skillDef, type Factor, type Mod, type Ranks } from './skills';
import { offeredSouls, soulPower } from './souls';
import type { GameState } from './state';

/**
 * Both totals are asked for many times a second and change rarely, so the last answer is kept. Skills and worn relics
 * are replaced rather than edited, but the sum of the ranks is checked as well.
 */
const skillCache = new WeakMap<Ranks, { equipped: Relic[]; worn: number; ranks: number; totals: ReturnType<typeof addUpSkills> }>();
const relicCache = new WeakMap<Relic[], { worn: number; totals: ReturnType<typeof relicTotals> }>();

/** Changes whenever a rank or a worn relic does. */
function mark(values: Ranks): number {
  let sum = 0;
  for (const id in values) sum += values[id]! * 1009 + 1;
  return sum;
}
const worn = (equipped: Relic[]): number => equipped.reduce((sum, r, i) => sum + r.id * (i + 7) + r.level * 31 + r.rarity * 131, equipped.length);

function skillTotals(s: GameState) {
  const ranks = mark(s.skills), now = worn(s.equipped);
  const known = skillCache.get(s.skills);
  if (known && known.equipped === s.equipped && known.ranks === ranks && known.worn === now) return known.totals;
  const totals = addUpSkills(s);
  skillCache.set(s.skills, { equipped: s.equipped, worn: now, ranks, totals });
  return totals;
}

function cachedRelics(equipped: Relic[]) {
  const now = worn(equipped);
  const known = relicCache.get(equipped);
  if (known && known.worn === now) return known.totals;
  const totals = relicTotals(equipped);
  relicCache.set(equipped, { worn: now, totals });
  return totals;
}

/** What the learned skills and the ranks from relics add up to. */
function addUpSkills(s: GameState) {
  const add: Partial<Record<Mod, number>> = {};
  const factor: Partial<Record<Factor, number>> = {};
  const ids = new Set(Object.keys(s.skills));
  for (const relic of s.equipped) if (relic.skill) ids.add(relic.skill);
  for (const id of ids) {
    const def = skillDef(id);
    if (!def) continue;
    const ranks = (s.skills[id] ?? 0) + bonusRanks(s.equipped, s.skills, id);
    if (!ranks) continue;
    for (const key in def.gives) add[key as Mod] = (add[key as Mod] ?? 0) + def.gives[key as Mod]! * ranks;
    for (const key in def.factors) factor[key as Factor] = (factor[key as Factor] ?? 1) * def.factors[key as Factor]!;
  }
  return { add: (mod: Mod) => add[mod] ?? 0, times: (key: Factor) => factor[key] ?? 1 };
}

/**
 * Everything the numbers of a hero are made of, so that the last answer can be given while none of it has changed.
 * BALANCE is not watched: it only changes between two games of the simulation, never during one.
 */
const heroCache = new WeakMap<GameState, { of: unknown[]; stats: ReturnType<typeof workOut> }>();

const inOrder = (values: readonly number[]): number => values.reduce((sum, value) => sum * 131 + value, values.length);

export function computeStats(s: GameState) {
  const g = s.gear;
  const of = [
    s.level, s.haste > 0, g.blade, g.coat, g.shield, g.boots, g.ring, g.gloves, g.charm, g.cloak, g.journal,
    skillTotals(s), cachedRelics(s.equipped), inOrder(s.dungeon.cleared), inOrder(s.dungeon.offered),
  ];
  const known = heroCache.get(s);
  if (known && of.every((value, i) => value === known.of[i])) return known.stats;
  const stats = workOut(s);
  heroCache.set(s, { of, stats });
  return stats;
}

function workOut(s: GameState) {
  const { add, times } = skillTotals(s);
  const relic = cachedRelics(s.equipped);
  const soul = soulPower(offeredSouls(s.dungeon.cleared, s.dungeon.offered));
  const percent = (value: number) => 1 + value / 100;
  const speed = (1 + 0.01 * s.gear.boots + relic.speed / 100) * (1 + add('speed')) * times('speed');
  return {
    attack: powerMultiplier(s.gear.blade)
      .times(BALANCE.attackBase + BALANCE.attackPerLevel * (s.level - 1))
      .times((1 + add('attack')) * times('attack'))
      .times(percent(relic.attack))
      .times(1 + soul.glassAttack),
    maxHp: hpMultiplier(s.gear.coat)
      .times(BALANCE.hpBase + BALANCE.hpPerLevel * (s.level - 1))
      .times((1 + add('hp')) * times('hp'))
      .times(percent(relic.hp))
      .times(1 - soul.glassHp),
    attackInterval: BALANCE.heroAttackInterval / speed / (s.haste > 0 ? 2 : 1),
    critChance: Math.min(1, 0.05 + add('crit') + relic.critChance / 100),
    critMultiplier: 1.5 + add('critDamage') + 0.03 * s.gear.ring + relic.critDamage / 100,
    cleaveMultiplier: 6 * (1 + add('cleave')),
    block: shieldBlock(s.gear.shield).times((1 + add('block')) * times('block')).times(percent(relic.block)),
    evasion: (0.4 * s.gear.cloak + add('evasion') + relic.evasion) * (1 + add('evasionShare')) * times('evasion'),
    accuracy: 0.5 * s.gear.gloves + add('accuracy') + relic.accuracy,
    damageTaken: Math.max(0.4, 1 - add('armor')) * times('damageTaken'),
    regen: BALANCE.regenPerSecond + add('regen') + relic.regen / 100,
    /** What is left of a boss's blows after the wards of relics. */
    bossWard: 100 / (100 + relic.ward),
    coinMultiplier: new Decimal(1 + 0.04 * s.gear.charm)
      .times((1 + add('coins')) * times('coins'))
      .times(percent(relic.coins)),
    xpMultiplier: (1 + 0.02 * s.gear.journal) * (1 + add('xp')) * times('xp') * percent(relic.xp),
    killsNeeded: Math.max(1, Math.ceil((BALANCE.killsPerFloor - Math.floor(add('kills'))) * times('kills'))),
    costMultiplier: (1 - add('cost')) * times('cost'),
    overkillCap: Math.round((BALANCE.maxOverkill + add('overkill')) * (1 + soul.undertow)),
    /** Attacks cannot miss. */
    sureHit: add('sureHit') > 0,
    /** Extra damage, as shares: against bosses, below 35% HP, on unhurt enemies, while below half HP, on every 5th hit. */
    bossDamage: add('boss'),
    execute: add('execute'),
    opener: add('opener'),
    lastStand: add('lastStand'),
    rhythm: add('rhythm'),
    /** Share of the attack struck back when hit. */
    counter: add('counter') + soul.thorns,
    /** Share of max HP healed by every hit that lands. */
    leech: add('leech'),
    /** Share of max HP a killing blow leaves behind, once per fight. 0 for none. */
    revive: add('revive'),
    /** Added to Second Wind's healing. */
    artHeal: add('artHeal'),
    cooldownFactor: (1 - add('cooldown')) * (1 - soul.overclock),
    /** What the offered souls do beyond the numbers above. */
    soul,
    bossTime: add('bossTime'),
    dropFactor: 1 + add('drop'),
  };
}

export type Stats = ReturnType<typeof computeStats>;
