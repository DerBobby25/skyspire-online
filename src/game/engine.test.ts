import { advance, STEP } from './loop';
import Decimal from 'break_infinity.js';
import { describe, expect, it } from 'vitest';
import { bossRamp, BALANCE, afterBlock, bossMaxHp, enemyBlock, enemyDamage, enemyEvasion, killCoins, missChance } from './balance';
import {
  buyGear, canChallengeBoss, challengeBoss, collectRelic, enemyAttack, equipRelic, goToFloor, moveRelic, sellRelic, sortInventory, learn, respec, selectBuild, skillPoints, tick, unequipRelic, useArt,
} from './engine';
import { format } from './format';
import { RELIC_KINDS, THEMES } from './relicNames';
import { INVENTORY_SIZE, MYTHIC, effectValue, rollRelic, type Relic } from './relics';
import { computeStats } from './stats';
import { deserialize, serialize } from './save';
import { playIdle } from './simulate';
import { BOARD, KEYSTONE_COSTS, SKILLS, rankCost, spentOn } from './skills';
import { newFight, newGame, type GameState } from './state';
import { APP_VERSION, INCOMPATIBLE_SAVES_UP_TO, OUTDATED_SAVES_UP_TO, isIncompatible, isOutdated } from './version';

function play(s: GameState, seconds: number) {
  for (let i = 0; i < seconds * 10; i++) tick(s, 0.1);
}

describe('engine', () => {
  it('earns coins, XP and levels while idle', () => {
    const s = newGame();
    play(s, 60);
    expect(s.coins.gt(0)).toBe(true);
    expect(s.level).toBeGreaterThan(1);
  });

  it('climbs floors through boss fights', () => {
    const s = newGame();
    playIdle(s, 600);
    expect(s.highestFloor).toBeGreaterThan(5);
  });

  it('reports hits on both sides and marks critical ones', () => {
    const s = newGame();
    s.fight.enemyHp = new Decimal(1e9);
    s.critMeter = 0.99;
    play(s, 2);
    expect(s.hits.find((h) => h.target === 'enemy')?.crit).toBe(true);
    expect(s.hits.some((h) => h.target === 'hero')).toBe(true);
  });

  it('cannot travel above the highest unlocked floor', () => {
    const s = newGame();
    goToFloor(s, 50);
    expect(s.floor).toBe(1);
  });

  it('pauses the fight for the respawn time after a death', () => {
    const s = newGame();
    s.highestFloor = s.floor = 30;
    s.exploration = BALANCE.killsPerFloor;
    s.autoBoss = false;
    while (s.respawn === 0) tick(s, 0.1);
    const enemyHp = s.fight.enemyHp;
    challengeBoss(s); // must not skip the penalty
    play(s, BALANCE.respawnTime - 0.5);
    expect(s.heroHp.eq(0)).toBe(true);
    expect(s.fight.enemyHp.eq(enemyHp)).toBe(true);
    expect(deserialize(serialize(s)).respawn).toBeGreaterThan(0);
    play(s, 0.5);
    expect(s.respawn).toBe(0);
    expect(s.heroHp.gt(0)).toBe(true);
  });

  it('returns to the highest floor after a retreat', () => {
    const s = newGame();
    s.highestFloor = s.floor = 30;
    play(s, 10);
    expect(s.floor).toBeLessThan(30);
    expect(s.autoBoss).toBe(false);
    s.gear.blade = s.gear.coat = 200;
    s.autoBoss = true;
    play(s, BALANCE.bossRetryDelay + 5);
    expect(s.floor).toBe(s.highestFloor);
  });

  it('ends a fight that drags on, since the boss keeps getting stronger', () => {
    const s = newGame();
    s.highestFloor = s.floor = 40;
    s.gear.coat = 100; // lasts a while, but does far too little damage
    s.autoBoss = true;
    s.exploration = BALANCE.killsPerFloor;
    play(s, 600);
    expect(s.highestFloor).toBe(40);
    expect(s.fight.isBoss).toBe(false);
    expect(s.autoBoss).toBe(false);
  });
});

describe('block, evasion and accuracy', () => {
  it('start small and grow later', () => {
    expect(enemyBlock(5).eq(0)).toBe(true);
    expect(enemyEvasion(1)).toBe(BALANCE.enemyEvasionBase);
    expect(enemyEvasion(60)).toBeGreaterThan(enemyEvasion(30));
  });

  it('subtracts accuracy from evasion and keeps within limits', () => {
    expect(missChance(75, 0)).toBeCloseTo(0.5);
    // Only the relative gap matters once the numbers are large.
    expect(missChance(10_000, 9_000)).toBeCloseTo(missChance(1_000_000, 900_000), 2);
    expect(missChance(10, 50)).toBe(0);
    expect(missChance(5000, 0)).toBe(BALANCE.maxMissChance);
  });

  it('block has diminishing returns and always lets 1 damage through', () => {
    expect(afterBlock(new Decimal(100), new Decimal(1)).toNumber()).toBeCloseTo(99, 1);
    expect(afterBlock(new Decimal(100), new Decimal(100)).toNumber()).toBeCloseTo(50);
    expect(afterBlock(new Decimal(100), new Decimal('1e30')).toNumber()).toBe(1);
  });

  it('shows misses in a fight', () => {
    const s = newGame();
    s.highestFloor = s.floor = 400; // enemies evade often up here
    s.autoBoss = true; // a summit: only its lord is there to fight
    s.gear.coat = 1000;
    s.fight.enemyHp = new Decimal('1e30');
    play(s, 4);
    expect(s.hits.some((h) => h.target === 'enemy' && h.kind === 'miss')).toBe(true);
  });
});

describe('overkill', () => {
  const strike = (attackLevels: number) => {
    const s = newGame();
    s.gear.blade = attackLevels;
    tick(s, BALANCE.heroAttackInterval);
    return s;
  };

  it('counts one monster when several hits are needed', () => {
    expect(strike(0).exploration).toBe(0);
  });

  it('counts extra monsters for a single big hit, up to the boss room', () => {
    // Floor 1 monsters have 39.1 HP and a level 1 hero hits for 5 * 1.08^n.
    expect(strike(25).exploration).toBe(2); // 68 damage, 1.7 health bars
    expect(strike(200).exploration).toBe(Math.min(BALANCE.maxOverkill, BALANCE.killsPerFloor));
    expect(strike(200).highestFloor).toBe(1);
  });

  it('starts the next fight without a pause', () => {
    expect(strike(200).wait).toBe(0);
  });
});

describe('relics', () => {
  const relic = (rarity: number, level: number, id = 1): Relic => ({
    id, rarity, level, kind: 'ring', name: 'Test Ring',
    effects: [{ stat: 'attack', roll: 1 }], skill: rarity >= 2 ? 'eye' : undefined,
  });

  it('lets a much newer common beat an old legendary', () => {
    expect(effectValue(relic(0, 40), relic(0, 40).effects[0]!)).toBeGreaterThan(
      effectValue(relic(4, 10), relic(4, 10).effects[0]!),
    );
  });

  it('gives bosses better rarities', () => {
    let seed = 1;
    const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    const average = (boss: boolean) =>
      Array.from({ length: 2000 }, (_, i) => rollRelic(i, 20, boss, random).rarity).reduce((a, b) => a + b) / 2000;
    expect(average(true)).toBeGreaterThan(average(false) + 0.4);
  });

  it('gives themed relics matching names, stats and skills', () => {
    let seed = 5;
    const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    const found = Array.from({ length: 3000 }, (_, i) => rollRelic(i + 1, 20, true, random));
    for (const relic of found) {
      expect(RELIC_KINDS[relic.kind].some((noun) => relic.name.includes(noun))).toBe(true);
      const theme = THEMES.find((t) => relic.name.endsWith(`of ${t.name}`));
      if (!theme) continue;
      expect(relic.effects.every((e) => theme.stats.includes(e.stat))).toBe(true);
      if (relic.skill) expect(theme.skills).toContain(relic.skill);
    }
    const themed = (rarity: number) => {
      const group = found.filter((r) => r.rarity === rarity);
      return group.filter((r) => r.name.includes(' of ')).length / group.length;
    };
    expect(themed(3)).toBeGreaterThan(themed(0) + 0.4);
  });

  it('names relics from older saves', () => {
    const s = newGame();
    collectRelic(s, relic(2, 8));
    const data = JSON.parse(serialize(s));
    delete data.equipped[0].name;
    delete data.equipped[0].kind;
    const loaded = deserialize(JSON.stringify(data));
    expect(loaded.equipped[0]!.name.length).toBeGreaterThan(3);
  });

  it('equips at most five, stores the rest and sells for coins', () => {
    const s = newGame();
    for (let i = 1; i <= 7; i++) collectRelic(s, relic(0, 5, i));
    expect(s.equipped).toHaveLength(5);
    expect(s.inventory).toHaveLength(2);
    equipRelic(s, 6);
    expect(s.equipped).toHaveLength(5);
    sellRelic(s, 6);
    expect(s.coins.gt(0)).toBe(true);
    expect(s.inventory).toHaveLength(1);
  });

  it('moves, swaps and sorts relics in the grid', () => {
    const s = newGame();
    for (let i = 1; i <= 8; i++) collectRelic(s, relic(0, i, i));
    const at = (slot: number) => s.inventory.find((r) => r.slot === slot)?.id;
    expect([at(0), at(1), at(2)]).toEqual([6, 7, 8]);
    moveRelic(s, 6, 20);
    moveRelic(s, 7, 20);
    expect([at(1), at(20)]).toEqual([6, 7]);
    equipRelic(s, 8, 1); // trade places with an equipped relic
    expect(s.equipped.map((r) => r.id)).toEqual([8, 2, 3, 4, 5]);
    expect(at(2)).toBe(1);
    unequipRelic(s, 2, 10);
    expect(at(10)).toBe(2);
    unequipRelic(s, 3, 10); // dropped on a stored relic: they swap
    expect(at(10)).toBe(3);
    expect(s.equipped.map((r) => r.id)).toContain(2);
    expect(deserialize(serialize(s)).inventory).toEqual(s.inventory);
    sortInventory(s);
    expect(at(0)).toBe(7);
    expect(s.inventory.map((r) => r.slot)).toEqual([0, 1, 2, 3]);
  });

  it('keeps the inventory limited and obeys auto-sell', () => {
    const s = newGame();
    for (let i = 1; i <= 50; i++) collectRelic(s, relic(0, i, i));
    expect(s.inventory).toHaveLength(INVENTORY_SIZE);
    s.autoSell = 0;
    const before = s.coins;
    collectRelic(s, relic(0, 99, 99));
    expect(s.coins.gt(before)).toBe(true);
    expect(s.inventory.some((r) => r.id === 99)).toBe(false);
  });

  it('adds free skill ranks only once the node is open', () => {
    const s = newGame();
    s.equipped = [relic(4, 10)];
    expect(computeStats(s).critChance).toBeCloseTo(0.05);
    s.level = 10;
    learn(s, 'edge', 5);
    expect(computeStats(s).critChance).toBeCloseTo(0.095);
  });

  it('survives saving and loading', () => {
    const s = newGame();
    collectRelic(s, relic(3, 12));
    s.shop.owned.autosell = 1;
    s.autoSell = 1;
    const loaded = deserialize(serialize(s));
    expect(loaded.equipped).toEqual(s.equipped);
    expect(loaded.autoSell).toBe(1);
  });
});

describe('equipment', () => {
  it('only buys what is affordable and unlocked', () => {
    const s = newGame();
    expect(buyGear(s, 'blade')).toBe(0);
    s.coins = new Decimal(1000);
    expect(buyGear(s, 'blade')).toBe(1);
    expect(buyGear(s, 'charm')).toBe(0);
  });

  it('respects the maximum level', () => {
    const s = newGame();
    s.highestFloor = 50;
    s.coins = new Decimal('1e100');
    expect(buyGear(s, 'boots', 500)).toBe(100);
  });
});

describe('skills', () => {
  it('keeps the point total consistent with rank costs', () => {
    for (const def of SKILLS) {
      let total = 0;
      for (let rank = 0; rank < Math.min(def.max, 57); rank++) total += rankCost(def, rank);
      expect(spentOn(def, Math.min(def.max, 57))).toBe(total);
    }
  });

  it('enforces points and the order of the tree', () => {
    const s = newGame();
    s.level = 4;
    expect(learn(s, 'eye')).toBe(0);
    expect(learn(s, 'edge', 10)).toBe(3);
    expect(skillPoints(s)).toBe(0);
    respec(s);
    expect(skillPoints(s)).toBe(3);
  });

  it('gives every build its own allocation of all points', () => {
    const s = newGame();
    s.level = 20;
    learn(s, 'edge', 8);
    selectBuild(s, 1);
    expect(s.skills).toEqual({});
    expect(skillPoints(s)).toBe(19);
    learn(s, 'vigor', 4);
    selectBuild(s, 0);
    expect(s.skills).toEqual({ edge: 8 });
    respec(s);
    selectBuild(s, 1);
    expect(s.skills).toEqual({ vigor: 4 });
    const loaded = deserialize(serialize(s));
    expect(loaded.activeBuild).toBe(1);
    expect(loaded.skills).toEqual({ vigor: 4 });
    expect(loaded.builds[0]).toEqual({});
  });

  it('frees the points of a save from before the skill tree', () => {
    const old = '{"version":2,"level":20,"xp":"0","coins":"0","gear":{},"skills":{"edge":3},"builds":[{"vigor":9},{"eye":1},null],"floor":1,"highestFloor":1,"exploration":0}';
    const s = deserialize(old);
    expect(s.activeBuild).toBe(0);
    // The old skill tree's ranks do not carry over: the points are free again.
    expect(s.builds).toEqual([{}, {}, {}]);
    expect(skillPoints(s)).toBe(19);
  });

  it('fires sword arts automatically and on click', () => {
    const s = newGame();
    s.level = 10;
    s.autoArts = true;
    s.fight.enemyHp = new Decimal(1e9);
    learn(s, 'edge', 3);
    learn(s, 'cleave');
    play(s, 0.1);
    expect(s.arts.cleave.cooldown).toBeGreaterThan(0);
    s.arts.cleave.cooldown = 0;
    const before = s.fight.enemyHp;
    useArt(s, 'cleave');
    expect(s.fight.enemyHp.lt(before)).toBe(true);
  });
});

describe('save', () => {
  it('restores progress including huge numbers', () => {
    const s = newGame();
    s.level = 1234;
    s.coins = new Decimal('1.5e500');
    s.gear.ring = 7;
    learn(s, 'edge', 5);
    const loaded = deserialize(serialize(s));
    expect(loaded.level).toBe(1234);
    expect(loaded.coins.eq(s.coins)).toBe(true);
    expect(loaded.gear.ring).toBe(7);
    expect(loaded.skills).toEqual({ edge: 5 });
  });

  it('upgrades a version 1 save', () => {
    const old = '{"version":1,"level":12,"xp":"3","coins":"50","weapon":9,"armor":8,"floor":7,"highestFloor":8,"exploration":2,"autoBoss":true}';
    const s = deserialize(old);
    expect(s.gear.blade).toBe(9);
    expect(s.gear.coat).toBe(8);
    expect(s.highestFloor).toBe(8);
  });

  it('loads a save from before the new equipment slots', () => {
    const old = '{"version":2,"level":5,"xp":"0","coins":"0","gear":{"blade":3,"coat":2,"boots":0,"ring":0,"charm":0,"journal":0},"skills":{},"builds":[null,null,null],"floor":4,"highestFloor":4,"exploration":0}';
    const s = deserialize(old);
    expect(s.gear.blade).toBe(3);
    expect(s.gear.shield).toBe(0);
  });

  it('rejects damaged data', () => {
    expect(() => deserialize('{"version":2,"level":-3}')).toThrow();
    expect(() => deserialize('nonsense')).toThrow();
  });
});

describe('format', () => {
  it('shortens large numbers', () => {
    expect(format(999)).toBe('999');
    expect(format(1500)).toBe('1.50\u202fK');
    expect(format(999999)).toBe('1.00\u202fM');
    expect(format(new Decimal('4.7e50'))).toBe('4.70e50');
  });
});

describe('automatic sword arts', () => {
  const ready = (autoArts: boolean) => {
    const s = newGame();
    s.skills = { cleave: 1 };
    s.autoArts = autoArts;
    s.fight.enemyHp = s.fight.enemyMaxHp = s.fight.enemyMaxHp.times(1e6);
    for (let i = 0; i < 100; i++) tick(s, 0.1);
    return s;
  };

  it('fire by themselves only while switched on', () => {
    expect(ready(true).arts.cleave.cooldown).toBeGreaterThan(0);
    expect(ready(false).arts.cleave.cooldown).toBe(0);
  });

  it('keep the switch in the save, and lose it without having bought it', () => {
    const s = newGame();
    s.autoArts = true;
    expect(deserialize(serialize(s)).autoArts).toBe(false);
    s.shop.owned.arts = 1;
    expect(deserialize(serialize(s)).autoArts).toBe(true);
    s.autoArts = false;
    expect(deserialize(serialize(s)).autoArts).toBe(false);
  });
});

describe('hero look', () => {
  it('is kept by saving, and falls back to the default for unknown values', () => {
    const s = newGame();
    s.look = { skin: 2, face: 1, hair: 3, hairColor: 4 };
    expect(deserialize(serialize(s)).look).toEqual(s.look);
    const odd = JSON.parse(serialize(s));
    odd.look = { skin: 99, face: -1, hair: 'x' };
    expect(deserialize(JSON.stringify(odd)).look).toEqual(newGame().look);
    delete odd.look;
    expect(deserialize(JSON.stringify(odd)).look).toEqual(newGame().look);
  });
});

describe('hero name', () => {
  it('is kept by saving, and empty for saves from before names', () => {
    const s = newGame();
    s.name = 'Ayla';
    expect(deserialize(serialize(s)).name).toBe('Ayla');
    const old = JSON.parse(serialize(s));
    delete old.name;
    expect(deserialize(JSON.stringify(old)).name).toBe('');
  });
});

describe('summit floors', () => {
  const at = (highest: number, floor = highest) => {
    const s = newGame();
    s.highestFloor = highest;
    s.floor = floor;
    s.fight = newFight(floor);
    s.autoBoss = false;
    return s;
  };

  it('has no monsters, only a far greater boss that can be called at once', () => {
    const s = at(100);
    const hp = s.heroHp;
    for (let i = 0; i < 50; i++) tick(s, 0.1);
    expect(s.heroHp.gte(hp)).toBe(true);
    expect(canChallengeBoss(s)).toBe(true);
    challengeBoss(s);
    expect(s.fight.enemyMaxHp.div(bossMaxHp(99)).toNumber()).toBeCloseTo(BALANCE.summitHpFactor * BALANCE.enemyHpGrowth);
    expect(s.fight.elapsed).toBe(0);
    expect(enemyAttack(s).div(enemyDamage(100)).toNumber()).toBeCloseTo(BALANCE.summitDamageFactor * BALANCE.bossDamageFactor * bossRamp(100) * BALANCE.fightStartShare);
  });

  it('sends a beaten hero down to farm, and waits there until auto-advance is back on', () => {
    const s = at(100);
    s.autoBoss = true;
    tick(s, 0.1);
    expect(s.fight.isBoss).toBe(true);
    s.fight.elapsed = 100_000;
    s.fight.enemyTimer = BALANCE.enemyAttackInterval;
    tick(s, 0.1);
    expect(s.floor).toBe(99);
    expect(s.retreated).toBe(true);
    expect(s.autoBoss).toBe(false);
    // The fallen hero needs a moment.
    play(s, BALANCE.respawnTime + 1);
    expect(s.floor).toBe(99);
    // What the checkbox does.
    s.autoBoss = true;
    s.bossCooldown = 0;
    tick(s, 0.1);
    expect(s.floor).toBe(100);
    expect(s.fight.isBoss).toBe(true);
  });

  it('leaves a mythic relic behind the first time, and only then', () => {
    const beat = (s: GameState) => {
      s.level = 5000;
      s.gear.blade = 400;
      s.gear.coat = 400;
      challengeBoss(s);
      s.fight.enemyHp = new Decimal(1);
      for (let i = 0; i < 100 && s.fight.isBoss; i++) tick(s, 0.1);
      return [...s.equipped, ...s.inventory].filter((r) => r.rarity === MYTHIC);
    };
    const first = beat(at(100));
    expect(first).toHaveLength(1);
    expect(first[0]!.level).toBe(103);
    expect(first[0]!.effects).toHaveLength(4);
    expect(new Set(first[0]!.effects.map((e) => e.stat)).size).toBe(4);
    expect(beat(at(101, 100))).toHaveLength(0);
  });

  it('pays little and clears nothing when beaten again', () => {
    const s = at(101, 100);
    s.level = 5000;
    s.gear.blade = 400;
    s.gear.coat = 400;
    expect(canChallengeBoss(s)).toBe(true);
    challengeBoss(s);
    expect(s.floor).toBe(100);
    s.fight.enemyHp = new Decimal(1);
    s.heroMissMeter = 0;
    const before = s.coins;
    for (let i = 0; i < 100 && s.fight.isBoss; i++) tick(s, 0.1);
    expect(s.fight.isBoss).toBe(false);
    expect(s.highestFloor).toBe(101);
    expect(s.floor).toBe(100);
    const normal = killCoins(100).times(computeStats(s).coinMultiplier);
    expect(s.coins.minus(before).div(normal).toNumber()).toBeCloseTo(BALANCE.summitRepeatReward);
  });
});

describe('version', () => {
  it('is written into every save', () => {
    expect(APP_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
    expect(JSON.parse(serialize(newGame())).appVersion).toBe(APP_VERSION);
  });

  it('keeps an old save marked as old until the player has decided', () => {
    const stored = (appVersion?: string) => JSON.stringify({ ...JSON.parse(serialize(newGame())), appVersion });
    for (const old of [undefined, '0.0.9', OUTDATED_SAVES_UP_TO, INCOMPATIBLE_SAVES_UP_TO]) {
      const s = deserialize(stored(old));
      expect(isOutdated(s.appVersion)).toBe(true);
      expect(isOutdated(deserialize(serialize(s)).appVersion)).toBe(true);
    }
    for (const recent of [APP_VERSION, '0.5.0', '1.0.0']) expect(deserialize(stored(recent)).appVersion).toBe(APP_VERSION);
    // A limit that reaches the running version would tell every new game to start over.
    expect(isOutdated(APP_VERSION)).toBe(false);
  });

  it('tells saves that cannot be carried on from those that only should not', () => {
    for (const old of ['', '0.1.1', INCOMPATIBLE_SAVES_UP_TO]) expect(isIncompatible(old)).toBe(true);
    expect(isIncompatible(APP_VERSION)).toBe(false);
  });
});

describe('skill tree', () => {
  const rich = () => {
    const s = newGame();
    s.level = 500;
    return s;
  };
  const path = (s: GameState, ...ids: string[]) => ids.forEach((id) => learn(s, id, 3));

  it('has a sound shape', () => {
    for (const def of SKILLS) {
      for (const parent of def.parents) expect(SKILLS.some((d) => d.id === parent)).toBe(true);
      expect(def.x).toBeGreaterThan(0);
      expect(def.x).toBeLessThan(BOARD.width);
      expect(def.y).toBeLessThan(BOARD.height);
    }
    // Every node can be reached from the core, given points for all of them.
    const s = rich();
    s.level = 20000;
    for (let round = 0; round < SKILLS.length; round++) for (const def of SKILLS) learn(s, def.id, def.max === Infinity ? 1 : def.max);
    expect(SKILLS.filter((d) => !s.skills[d.id])).toEqual([]);
  });

  it('leaves room between the nodes', () => {
    const tight = SKILLS.flatMap((a, i) => SKILLS.slice(i + 1).filter((b) => Math.hypot(a.x - b.x, a.y - b.y) < 90).map((b) => `${a.id} ${b.id}`));
    expect(tight).toEqual([]);
  });

  it('draws no connection across another one or through a node', () => {
    type P = { x: number; y: number };
    const links = SKILLS.flatMap((d) =>
      (d.parents.length ? d.parents : ['core']).map((p) => ({ from: p, to: d.id, a: (SKILLS.find((s) => s.id === p) ?? BOARD.core) as P, b: d as P })),
    );
    const side = (a: P, b: P, c: P) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
    const crossed = links.flatMap((l, i) =>
      links.slice(i + 1)
        .filter((m) => ![m.from, m.to].includes(l.from) && ![m.from, m.to].includes(l.to))
        .filter((m) => side(l.a, l.b, m.a) * side(l.a, l.b, m.b) < 0 && side(m.a, m.b, l.a) * side(m.a, m.b, l.b) < 0)
        .map((m) => `${l.from}-${l.to} x ${m.from}-${m.to}`),
    );
    const near = links.flatMap((l) =>
      SKILLS.filter((n) => n.id !== l.from && n.id !== l.to).filter((n) => {
        const dx = l.b.x - l.a.x, dy = l.b.y - l.a.y;
        const u = Math.max(0, Math.min(1, ((n.x - l.a.x) * dx + (n.y - l.a.y) * dy) / (dx * dx + dy * dy)));
        return Math.hypot(n.x - l.a.x - u * dx, n.y - l.a.y - u * dy) < 45;
      }).map((n) => `${l.from}-${l.to} through ${n.id}`),
    );
    expect([...crossed, ...near]).toEqual([]);
  });

  it('charges more for every further keystone', () => {
    const s = rich();
    path(s, 'edge', 'brutal', 'fury', 'heavy', 'cruelty');
    path(s, 'eye', 'aim', 'flurry', 'rhythm');
    const free = () => skillPoints(s);
    let before = free();
    expect(learn(s, 'glass')).toBe(1);
    expect(before - free()).toBe(KEYSTONE_COSTS[0]);
    before = free();
    expect(learn(s, 'perfect')).toBe(1);
    expect(before - free()).toBe(2 * KEYSTONE_COSTS[0]!);
  });

  it('opens a stronger keystone only behind the first one', () => {
    const s = rich();
    path(s, 'edge', 'brutal', 'fury', 'heavy', 'cruelty');
    expect(learn(s, 'shatter')).toBe(0);
    learn(s, 'glass');
    path(s, 'rage', 'warlord');
    expect(learn(s, 'shatter')).toBe(1);
  });

  it('applies keystones with their drawbacks', () => {
    const s = rich();
    path(s, 'edge', 'brutal', 'fury', 'heavy', 'cruelty');
    const before = computeStats(s);
    learn(s, 'glass');
    expect(computeStats(s).attack.div(before.attack).toNumber()).toBeCloseTo(1.4);
    expect(computeStats(s).maxHp.div(before.maxHp).toNumber()).toBeCloseTo(0.7);
  });

  it('lets the Undying survive one blow per fight', () => {
    const s = rich();
    s.skills = { phoenix: 1 };
    s.autoBoss = false;
    s.highestFloor = s.floor = 60;
    s.fight = newFight(60);
    while (!s.fight.saved) tick(s, 0.1);
    expect(s.respawn).toBe(0);
    while (s.respawn === 0) tick(s, 0.1);
  });
});

describe('the record of a climb', () => {
  it('notes a cleared floor and survives a reload', () => {
    const s = newGame();
    s.highestFloor = s.floor = 4;
    s.exploration = 1000;
    s.gear.blade = 200;
    challengeBoss(s);
    for (let i = 0; i < 200 && s.highestFloor === 4; i++) advance(s, STEP, 0);
    expect(s.history.floors.map((row) => row[0])).toEqual([5]);
    expect(s.history.bosses.map((row) => row.slice(0, 2))).toEqual([[4, 1]]);
    expect(s.history.builds.map((b) => b.floor)).toEqual([5]);
    const back = deserialize(serialize(s));
    expect(back.history.floors).toEqual(s.history.floors);
    expect(back.history.play).toBeCloseTo(s.history.play);
    expect(back.history.sessions).toHaveLength(1);
  });

  it('starts empty for a save without one', () => {
    const data = JSON.parse(serialize(newGame()));
    delete data.history;
    data.highestFloor = 30;
    expect(deserialize(JSON.stringify(data)).history.from).toBe(30);
  });
});
