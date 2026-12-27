import { describe, expect, it } from 'vitest';
import Decimal from 'break_infinity.js';
import { tick, toggleSoul } from './engine';
import { offeredSouls, soulPower, soulSlots } from './souls';
import { newGame } from './state';
import { computeStats } from './stats';

describe('souls', () => {
  it('open a second and third place with the fourth and eighth soul', () => {
    expect([0, 1, 3, 4, 7, 8, 10].map(soulSlots)).toEqual([0, 1, 1, 2, 2, 3, 3]);
  });

  it('count only when owned, once, and as many as there are places', () => {
    expect(offeredSouls([10, 20, 30, 40], [10, 10, 90, 20, 30])).toEqual([10, 20]);
  });

  it('are made stronger by the Heart of the Spire', () => {
    expect(soulPower([10]).thorns).toBe(0.25);
    expect(soulPower([10, 100]).thorns).toBeCloseTo(0.3125);
  });

  it('are offered and taken back, and change the hero', () => {
    const s = newGame();
    s.dungeon.cleared = [70];
    const before = computeStats(s);
    toggleSoul(s, 70);
    expect(s.dungeon.offered).toEqual([70]);
    expect(computeStats(s).attack.toNumber()).toBeCloseTo(before.attack.toNumber() * 1.6);
    expect(s.heroHp.lte(computeStats(s).maxHp)).toBe(true);
    toggleSoul(s, 70);
    expect(s.dungeon.offered).toEqual([]);
  });

  it('work in a tower fight', () => {
    const fight = (tier: number) => {
      const s = newGame();
      s.dungeon.cleared = [tier];
      s.dungeon.offered = [tier];
      s.fight.enemyHp = new Decimal(1e12);
      for (let i = 0; i < 100; i++) {
        s.heroHp = computeStats(s).maxHp;
        tick(s, 0.1);
      }
      return s;
    };
    const plain = fight(0), frozen = fight(30), thorny = fight(10);
    expect(frozen.fight.enemyTimer).toBeLessThan(plain.fight.enemyTimer);
    expect(thorny.fight.enemyHp.lt(plain.fight.enemyHp)).toBe(true);
  });
});
