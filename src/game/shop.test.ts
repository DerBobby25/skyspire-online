import Decimal from 'break_infinity.js';
import { describe, expect, it } from 'vitest';
import { aether, buyComfort, collectRelic, inventorySize, raiseLevel, raiseRarity, rerollEffect, saveSoulSet, tick, useSoulSet, windFits } from './engine';
import { INVENTORY_SIZE, LEGENDARY, RARITIES, rollRelic } from './relics';
import { deserialize, serialize } from './save';
import { newGame } from './state';

const rich = () => {
  const s = newGame();
  s.dungeon.cleared = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 150, 200];
  return s;
};

describe('the Aether shop', () => {
  it('counts the floors of the first clears, less what was spent', () => {
    const s = newGame();
    s.dungeon.cleared = [10, 20];
    expect(aether(s)).toBe(30);
    expect(buyComfort(s, 'advance')).toBe(true);
    expect([aether(s), s.autoBoss]).toEqual([25, true]);
    expect(buyComfort(s, 'advance')).toBe(false);
    expect(buyComfort(s, 'slots')).toBe(false);
    expect(aether(s)).toBe(25);
  });

  it('buys equipment by itself, leaving out what is not ticked', () => {
    const s = rich();
    buyComfort(s, 'autobuy');
    s.shop.skipped = ['coat'];
    s.coins = new Decimal(1000);
    for (let i = 0; i < 101; i++) tick(s, 0.1);
    expect(s.gear.blade).toBeGreaterThan(0);
    expect(s.gear.coat).toBe(0);
  });

  it('stops buying while switched off, also after a save', () => {
    const s = rich();
    buyComfort(s, 'autobuy');
    s.shop.paused = true;
    s.coins = new Decimal(1000);
    for (let i = 0; i < 101; i++) tick(s, 0.1);
    expect(s.gear.blade).toBe(0);
    expect(deserialize(serialize(s)).shop.paused).toBe(true);
  });

  it('makes room for more relics and keeps them through a save', () => {
    const s = rich();
    buyComfort(s, 'slots');
    expect(inventorySize(s)).toBe(INVENTORY_SIZE + 5);
    for (let i = 0; i < 45; i++) collectRelic(s, rollRelic(i + 1, 10, false));
    expect(s.inventory.length).toBe(INVENTORY_SIZE + 5);
    expect(deserialize(serialize(s)).inventory.length).toBe(INVENTORY_SIZE + 5);
  });

  it('improves a relic, up to Legendary', () => {
    const s = rich();
    s.highestFloor = 50;
    collectRelic(s, rollRelic(1, 10, false, Math.random, 0));
    const stat = s.equipped[0]!.effects[0]!.stat;
    expect(rerollEffect(s, 1, 0)).toBe(true);
    expect(s.equipped[0]!.effects[0]!.stat).not.toBe(stat);
    expect(raiseLevel(s, 1)).toBe(true);
    expect(raiseLevel(s, 1)).toBe(false);
    while (raiseRarity(s, 1));
    const relic = s.equipped[0]!;
    expect([relic.rarity, relic.effects.length, relic.level]).toEqual([LEGENDARY, RARITIES[LEGENDARY]!.effects, 50]);
    expect(relic.skill).toBeTruthy();
    expect(deserialize(serialize(s)).equipped[0]).toEqual(relic);
  });

  it('saves and brings back sets of souls', () => {
    const s = rich();
    buyComfort(s, 'sets');
    s.dungeon.offered = [10, 20];
    saveSoulSet(s, 0);
    s.dungeon.offered = [30];
    useSoulSet(s, 0);
    expect(s.dungeon.offered).toEqual([10, 20]);
    expect(deserialize(serialize(s)).shop.sets).toEqual([[10, 20]]);
  });
});

describe('automatic sword arts', () => {
  it('heal with Second Wind only when nothing of it is wasted', () => {
    const max = new Decimal(1000);
    expect(windFits(new Decimal(600), max, 0)).toBe(false);
    expect(windFits(new Decimal(560), max, 0)).toBe(true);
  });
});
