import { describe, expect, it } from 'vitest';
import {
  RAID, abandonRaid, buyPotion, canRaid, drinkPotion, dropPotion, enterRaid, goDeeper, inRaid, leaveWithLoot, pressBlow, raidOn, raidPath, raidTick, releaseBlow,
} from './raid';
import { deserialize, serialize } from './save';
import { newGame, type GameState } from './state';

function atRaid(): GameState {
  const s = newGame();
  s.highestFloor = s.floor = 101;
  enterRaid(s);
  return s;
}

/** Puts the hero before the gatekeeper, with a blow about to be answered. */
function atBlow(raid = 0): GameState {
  const s = atRaid();
  const run = s.raid.run!;
  run.raid = raid;
  run.at = run.steps.length - 2;
  run.phase = 'march';
  raidOn(s);
  run.fight!.intro = 0;
  run.fight!.nextBlow = 0;
  raidTick(s, 0.1);
  return s;
}

const landed = (s: GameState) => {
  for (let i = 0; i < 40 && s.raid.run!.fight!.blow; i++) raidTick(s, 0.1);
  return s.raid.run!.fight!.last;
};

describe('raids', () => {
  it('open after the boss of floor 100', () => {
    const s = newGame();
    s.highestFloor = 100;
    expect(canRaid(s)).toBe(false);
    s.highestFloor = 101;
    expect(canRaid(s)).toBe(true);
    // The second is no place to start from.
    expect(canRaid(s, 1)).toBe(false);
  });

  it('keep their way to the rules', () => {
    for (let n = 0; n < 500; n++) {
      const path = raidPath();
      expect(path).toHaveLength(13);
      const sections = [0, 4, 8].map((from) => path.slice(from, from + 3));
      for (const section of sections) {
        expect(section).toContain('monster');
        expect(section.filter((step) => step === 'shop').length).toBeLessThanOrEqual(1);
      }
      expect(sections[0]).not.toContain('shop');
      expect(path.filter((step) => step === 'shop').length).toBeGreaterThan(0);
      expect([path[3], path[7], path[11], path[12]]).toEqual(['campfire', 'campfire', 'campfire', 'boss']);
    }
  });

  it('grade the answer to a blow by its moment, and only the first one', () => {
    for (const [at, grade] of [[RAID.windUp, 'perfect'], [RAID.windUp - 0.2, 'good'], [0.2, 'miss']] as const) {
      const s = atBlow();
      pressBlow(s, at);
      pressBlow(s, RAID.windUp);
      expect(landed(s)).toBe(grade);
    }
    const twice = atBlow(1);
    pressBlow(twice, RAID.windUp - 0.4);
    pressBlow(twice, RAID.windUp);
    expect(landed(twice)).toBe('perfect');
    const held = atBlow(2);
    pressBlow(held, 0.3);
    releaseBlow(held, RAID.windUp);
    expect(landed(held)).toBe('perfect');
  });

  it('do not let damage skip a phase', () => {
    const s = atBlow();
    const fight = s.raid.run!.fight!;
    s.raid.run!.hero.attack = fight.enemyMaxHp.times(10);
    for (let i = 0; i < 40 && fight.phase === 0; i++) raidTick(s, 0.1);
    expect(fight.phase).toBe(1);
    expect(fight.enemyHp.div(fight.enemyMaxHp).toNumber()).toBeCloseTo(2 / 3);
  });

  it('give an enemy time to appear and to fall', () => {
    const s = atRaid();
    const run = s.raid.run!;
    run.steps[0] = 'monster';
    raidOn(s);
    const fight = run.fight!;
    // A new hero would not last a second there.
    run.hp = run.hero.maxHp = fight.enemyMaxHp.times(1e20);
    run.hero.attack = fight.enemyMaxHp.times(10);
    for (let i = 0; i < 24; i++) raidTick(s, 0.1);
    expect(fight.enemyHp.eq(fight.enemyMaxHp)).toBe(true);
    for (let i = 0; i < 2000 && fight.dying === 0; i++) raidTick(s, 0.1);
    expect(run.phase).toBe('fight');
    expect(run.glint).toBe(0);
    for (let i = 0; i < 25; i++) raidTick(s, 0.1);
    expect(run.phase).not.toBe('fight');
    expect(run.glint).toBe(RAID.glint);
  });

  it('let a potion be thrown away to make room', () => {
    const s = atRaid();
    const run = s.raid.run!;
    Object.assign(run, { phase: 'shop', glint: 100, potions: ['dodge', 'dodge', 'dodge'], shop: [{ id: 'heal', sold: false }] });
    buyPotion(s, 0);
    expect(run.potions).not.toContain('heal');
    dropPotion(s, 1);
    buyPotion(s, 0);
    expect(run.potions).toEqual(['dodge', 'dodge', 'heal']);
  });

  it('hand out the loot only to those who leave with it', () => {
    for (const leave of [true, false]) {
      const s = atRaid();
      const run = s.raid.run!;
      run.coins = run.coins.plus(1000);
      run.phase = 'gate';
      if (leave) leaveWithLoot(s);
      else {
        goDeeper(s);
        abandonRaid(s);
      }
      expect(s.coins.toNumber()).toBe(leave ? 1000 : 0);
      expect(inRaid(s)).toBe(false);
    }
  });

  it('survive a reload in the middle of a fight', () => {
    const s = atBlow();
    s.raid.run!.potions = ['heal'];
    const again = deserialize(serialize(s));
    expect(again.raid.run!.fight!.blow!.elapsed).toBe(s.raid.run!.fight!.blow!.elapsed);
    again.raid.run!.hp = again.raid.run!.hp.div(2);
    drinkPotion(again, 0);
    expect(again.raid.run!.potions).toEqual([]);
  });
});
