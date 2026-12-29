import Decimal from 'break_infinity.js';
import { describe, expect, it } from 'vitest';
import {
  RAID, abandonRaid, blowBeats, buyPotion, canRaid, drinkPotion, dropPotion, enterRaid, buyWare, raidCleanse, raidRest, raidShed, raidWash, raidBeats, raidAuto, toggleRaidAuto, useRaidArt, goDeeper, inRaid, leaveWithLoot, pressBlow, raidOn, raidPath, raidSection, raidTick, takeOption, raidEnemyAttack, releaseBlow, holdRaid, raidToll, raidStats, closeRaid, raidBreak, raidPhases, raidStruggle, raidArtReady } from './raid';
import { STEP, advance } from './loop';
import { afterBlock, enemyBlock } from './balance';
import { RAIDS, rollRaidEvent } from './raidContent';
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
  // A portal's keeper strikes on while winding up: the test hero has to live through that.
  if (raid === 2) run.hp = run.hero.maxHp = run.hero.maxHp.times(1e30);
  raidOn(s);
  run.fight!.intro = 0;
  run.fight!.nextBlow = 0;
  raidTick(s, 0.1);
  return s;
}

const landed = (s: GameState) => {
  for (let i = 0; i < 60 && s.raid.run!.fight!.blow; i++) raidTick(s, 0.1);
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
      expect(path).toHaveLength(31);
      const sections = Array.from({ length: 6 }, (_, i) => path.slice(i * 5, i * 5 + 4));
      for (const section of sections) {
        const fights = section.filter((step) => step === 'monster').length;
        expect(fights).toBeGreaterThanOrEqual(1);
        expect(fights).toBeLessThanOrEqual(2);
      }
      // A trader in every second section, the two kinds taking turns.
      const traders = sections.map((section) => section.filter((step) => step === 'shop' || step === 'shady'));
      expect(traders.map((t) => t.length)).toEqual([0, 1, 0, 1, 0, 1]);
      const [a, b, c] = traders.flat();
      expect(a).not.toBe(b);
      expect(c).toBe(a);
      expect(path.filter((_, i) => i % 5 === 4)).toEqual(Array(6).fill('campfire'));
      expect(path.at(-1)).toBe('boss');
    }
  });

  it('never offer the same flask twice', () => {
    for (let raid = 0; raid < RAIDS.length; raid++) {
      for (let n = 0; n < 200; n++) {
        const s = atRaid();
        const run = s.raid.run!;
        Object.assign(run, { raid, phase: 'march', at: run.steps.indexOf('shop') - 1 });
        raidOn(s);
        expect(new Set(run.shop.map((item) => item.id)).size).toBe(3);
      }
    }
  });

  it('sell boons from under a coat, once each and only for enough Obols', () => {
    const s = atRaid();
    const run = s.raid.run!;
    Object.assign(run, { phase: 'shady', glint: 100, wares: [{ id: 'heart', sold: false }, { id: 'edge', sold: false }] });
    const max = raidStats(run).maxHp;
    buyWare(s, 0);
    buyWare(s, 0);
    buyWare(s, 1);
    expect(run.boons).toEqual(['heart']);
    expect(run.glint).toBe(20);
    expect(raidStats(run).maxHp.gt(max)).toBe(true);
    expect(run.hp.div(raidStats(run).maxHp).toNumber()).toBeCloseTo(1);
  });

  it('lift one curse at a camp instead of resting', () => {
    const s = atRaid();
    const run = s.raid.run!;
    const hp = run.hp.div(2);
    Object.assign(run, { phase: 'campfire', hp, curses: ['slow', 'slow', 'dull'] });
    raidCleanse(s, 'frail');
    expect(run.phase).toBe('campfire');
    raidCleanse(s, 'slow');
    expect(run.curses).toEqual(['slow', 'dull']);
    expect(run.hp.eq(hp)).toBe(true);
    expect(run.phase).toBe('march');
  });

  it('give a monster one special attack, worth three hits and answered in time', () => {
    for (const [presses, hits] of [[true, 0], [false, 3]] as const) {
      const s = atRaid();
      const run = s.raid.run!;
      run.steps[0] = 'monster';
      raidOn(s);
      const fight = run.fight!;
      Object.assign(fight, { intro: 0, enemyHp: fight.enemyHp.times(1e9), nextBlow: 0.05 });
      raidTick(s, 0.1);
      expect(fight.blow).not.toBeNull();
      if (presses) for (const beat of raidBeats(run, 0)) pressBlow(s, beat);
      // A hero who outlasts it.
      run.hp = run.hero.maxHp = raidEnemyAttack(run).times(1000);
      s.hits = [];
      for (let i = 0; i < 25 && fight.blow; i++) raidTick(s, 0.1);
      expect(fight.blow).toBeNull();
      // What is told as taken: hit points alone are too coarse for a hit on a hero far above the raid.
      const taken = s.hits.filter((h) => h.target === 'hero' && h.kind === 'damage').reduce((sum, h) => sum.plus(h.amount), new Decimal(0));
      const hit = afterBlock(raidEnemyAttack(run), raidStats(run).block).times(raidStats(run).damageTaken);
      expect(taken.div(hit).toNumber()).toBeCloseTo(hits);
    }
  });

  it('bring Second Wind back slowly and let each art be taken off the automatic', () => {
    const s = atRaid();
    const run = s.raid.run!;
    run.hero.arts = ['wind'];
    run.steps[0] = 'monster';
    raidOn(s);
    run.fight!.intro = 0;
    useRaidArt(s, 'wind');
    expect(run.fight!.arts.wind.cooldown).toBeCloseTo(RAID.windCooldown * (run.hero.cooldownFactor ?? 1));
    s.shop.owned.arts = 1;
    expect(raidAuto(s, 'wind')).toBe(true);
    toggleRaidAuto(s, 'wind');
    expect(raidAuto(s, 'wind')).toBe(false);
    expect(raidAuto(s, 'rush')).toBe(true);
  });

  it('meet no event twice, and can be attacked by one', () => {
    const titles: string[] = [];
    for (let n = 0; n < 17; n++) titles.push(rollRaidEvent(titles).title);
    expect(new Set(titles).size).toBe(17);
    const s = atRaid();
    const run = s.raid.run!;
    Object.assign(run, { at: 0, phase: 'event', event: { title: 'Old Woman', story: '', options: [{ label: 'Help her', effects: [{ type: 'fight' }] }] } });
    run.steps[0] = 'event';
    takeOption(s, 0);
    expect(run.phase).toBe('fight');
    expect(run.fight!.enemyHp.gt(0)).toBe(true);
  });

  it('grow their monsters stronger from section to section, but not the gatekeeper', () => {
    const at = (step: number) => {
      const s = atRaid();
      const run = s.raid.run!;
      run.steps[step] = step === run.steps.length - 1 ? 'boss' : 'monster';
      run.at = step - 1;
      raidOn(s);
      return { hp: run.fight!.enemyMaxHp.toNumber(), attack: raidEnemyAttack(run).toNumber(), section: raidSection(run) };
    };
    const first = at(0), last = at(25);
    expect(last.section).toBe(5);
    expect(last.hp / first.hp).toBeCloseTo(1 + 5 * RAID.perSection.hp);
    expect(last.attack / first.attack).toBeCloseTo(1 + 5 * RAID.perSection.damage);
    const boss = at(30);
    expect(boss.hp / first.hp).toBeGreaterThan(last.hp / first.hp);
  });

  it('let the Bellwarden strike harder the more life the hero holds, and never fall quickly', () => {
    const s = atRaid();
    const run = s.raid.run!;
    run.at = run.steps.length - 2;
    run.hero.attack = run.hero.attack.times(1e30);
    raidOn(s);
    const { attack, attackInterval, critChance, critMultiplier } = run.hero;
    const perSecond = afterBlock(attack, enemyBlock(RAIDS[0]!.floor)).times((1 + critChance * (critMultiplier - 1)) / attackInterval);
    // Far beyond the gatekeeper, their health is that of four minutes of blows.
    expect(run.fight!.enemyMaxHp.div(perSecond).toNumber()).toBeCloseTo(RAID.bossMinSeconds, 3);
    const toll = (share: number) => {
      run.hp = raidStats(run).maxHp.times(share);
      return raidToll(run);
    };
    expect(toll(1)).toBeCloseTo(RAID.toll.full);
    expect(toll(0.5)).toBeCloseTo(RAID.toll.half);
    expect(toll(0)).toBeCloseTo(RAID.toll.empty);
    run.steps[run.at] = 'monster';
    expect(toll(1)).toBe(1);
  });

  it('let no hero be so hard that the Bellwarden\'s hits do not tell', () => {
    const s = atRaid();
    const run = s.raid.run!;
    run.at = run.steps.length - 2;
    run.hero.block = run.hero.block.plus(1e30);
    run.hero.evasion = 0;
    raidOn(s);
    run.fight!.intro = 0;
    run.fight!.nextBlow = 1e9;
    run.hero.attackInterval = 1e9;
    run.hp = raidStats(run).maxHp.times(0.5);
    run.hero.regen = 0;
    const before = run.hp;
    for (let i = 0; i < 40 && run.hp.gte(before); i++) raidTick(s, 0.05);
    const lost = before.minus(run.hp).div(raidStats(run).maxHp).toNumber();
    expect(lost).toBeCloseTo(RAID.bossBite * raidStats(run).damageTaken * RAID.toll.half, 3);
  });

  it('hold back the name of a gatekeeper until their story is told', () => {
    const s = atRaid();
    const run = s.raid.run!;
    run.at = run.steps.length - 2;
    raidOn(s);
    holdRaid('telling');
    for (let i = 0; i < 400; i++) raidTick(s, 0.05);
    expect(run.fight!.intro).toBe(RAID.herald);
    holdRaid('');
    for (let i = 0; i < 161; i++) raidTick(s, 0.05);
    expect(run.fight!.intro).toBe(0);
  });

  it('grade the answer to a blow by its moment, and only the first one', () => {
    // Every beat of a rhythm: the answer is as good as its weakest press.
    const beats = blowBeats(0, 0);
    for (const [off, grade] of [[[0, 0, 0], 'perfect'], [[0, -0.15, 0], 'good'], [[0, 0.5, 0], 'miss']] as const) {
      const s = atBlow();
      beats.forEach((beat, i) => pressBlow(s, beat + off[i]!));
      expect(landed(s)).toBe(grade);
    }
    // A press far too early ends it, and what follows counts for nothing.
    const early = atBlow();
    pressBlow(early, 0.2);
    for (const beat of beats) pressBlow(early, beat);
    raidTick(early, 0.1);
    expect(early.raid.run!.fight!.blow).toBe(null);
    expect(early.raid.run!.fight!.last).toBe('miss');
    // So does a beat that is let pass.
    const late = atBlow();
    pressBlow(late, beats[0]!);
    expect(landed(late)).toBe('miss');
    // The Shepherd's strokes come in pairs, each pressed.
    const twice = atBlow(1);
    for (const beat of blowBeats(1, 0)) pressBlow(twice, beat);
    expect(landed(twice)).toBe('perfect');
    // The Jailer strings taps, holds and doubles together.
    for (const [kind, holds] of RAIDS[2]!.holds!.entries()) {
      const jailed = atBlow(2);
      jailed.raid.run!.fight!.blow!.kind = kind;
      for (const [i, beat] of blowBeats(2, kind).entries()) {
        if (!holds.includes(i)) pressBlow(jailed, beat);
        else {
          pressBlow(jailed, beat - 0.8);
          releaseBlow(jailed, beat);
        }
      }
      expect(landed(jailed)).toBe('perfect');
    }
    // A held beat that is only tapped is lost.
    const tapped = atBlow(2);
    pressBlow(tapped, blowBeats(2, 0)[0]!);
    pressBlow(tapped, 2.55);
    releaseBlow(tapped, 2.6);
    expect(tapped.raid.run!.fight!.blow!.grade).toBe('miss');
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

  it('breathe in spores in the deep alone, one a step, and take more harm from them', () => {
    for (const raid of [0, 1]) {
      const s = atRaid();
      const run = s.raid.run!;
      run.raid = raid;
      run.steps[0] = 'event';
      const before = raidStats(run).damageTaken;
      raidOn(s);
      expect(run.spores).toBe(raid);
      expect(raidStats(run).damageTaken / before).toBeCloseTo(1 + raid * RAID.spores.harm);
    }
  });

  it('let poison bite once a second until it has run out, and add doses in time only', () => {
    const s = atRaid();
    const run = s.raid.run!;
    run.steps[0] = 'monster';
    raidOn(s);
    const fight = run.fight!;
    run.hp = run.hero.maxHp = fight.enemyMaxHp.times(1e20);
    Object.assign(fight, { intro: 0, nextBlow: 1e9 });
    // Nothing else strikes meanwhile.
    fight.enemyTimer = -1e9;
    run.hero.attack = new Decimal(0);
    run.poison = RAID.poison.seconds;
    let lost = 0;
    for (let i = 0; i < 100; i++) {
      s.hits = [];
      raidTick(s, 0.1);
      for (const hit of s.hits) if (hit.target === 'hero' && hit.kind === 'damage') lost += hit.amount.div(raidStats(run).maxHp).toNumber();
    }
    expect(run.poison).toBe(0);
    expect(lost).toBeCloseTo(RAID.poison.perSecond * RAID.poison.seconds);
  });

  it('cure in the deep by antidote and by the spring, not by sage', () => {
    const s = atRaid();
    const run = s.raid.run!;
    Object.assign(run, { raid: 1, spores: 15, poison: 12, potions: ['antidote'], curses: ['slow'] });
    run.steps[0] = 'monster';
    raidOn(s);
    run.spores = 15;
    run.fight!.intro = 0;
    drinkPotion(s, 0);
    expect([run.poison, run.spores]).toEqual([0, 15 - RAID.spores.antidote]);
    Object.assign(run, { phase: 'campfire', fight: null });
    raidCleanse(s, 'slow');
    expect(run.curses).toEqual(['slow']);
    raidWash(s);
    expect([run.spores, run.phase]).toEqual([0, 'march']);
  });

  it('lead deeper to a fire, past one curse left behind for nothing', () => {
    const s = atRaid();
    const run = s.raid.run!;
    Object.assign(run, { phase: 'gate', curses: ['slow', 'dull'], hp: raidStats(run).maxHp.times(0.3) });
    goDeeper(s);
    expect([run.raid, run.phase, run.free]).toEqual([1, 'campfire', true]);
    raidShed(s, 'slow');
    raidShed(s, 'dull');
    expect([run.curses, run.phase]).toEqual([['dull'], 'campfire']);
    raidRest(s);
    expect(run.hp.eq(raidStats(run).maxHp)).toBe(true);
    expect(run.phase).toBe('march');
  });

  it('meet events of its own in the deep, enough for a whole way', () => {
    const titles: string[] = [];
    for (let n = 0; n < 14; n++) titles.push(rollRaidEvent(titles, true).title);
    const chained: string[] = [];
    for (let n = 0; n < 12; n++) chained.push(rollRaidEvent(chained, false, true).title);
    expect(new Set(chained).size).toBe(12);
    for (let n = 0; n < 20; n++) expect([...titles, ...chained.filter((t) => titles.includes(t))]).not.toContain(rollRaidEvent([], false, true).title);
    expect(new Set(titles).size).toBe(14);
    for (let n = 0; n < 17; n++) expect(titles).not.toContain(rollRaidEvent().title);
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

  it('chain a sword art or a potion for a missed blow in the abyss, and break it by holding on', () => {
    const s = atBlow(2);
    const run = s.raid.run!;
    run.potions = ['heal', 'guard'];
    run.hp = run.hero.maxHp = run.hero.maxHp.times(1e30);
    landed(s);
    expect(run.chains).toHaveLength(1);
    run.chains = ['slot1'];
    drinkPotion(s, 1);
    dropPotion(s, 1);
    expect(run.potions).toEqual(['heal', 'guard']);
    // It stays on its potion when another leaves the shelf.
    dropPotion(s, 0);
    expect([run.potions, run.chains]).toEqual([['guard'], ['slot0']]);
    run.fight!.nextBlow = 99;
    raidBreak(s, 'slot0');
    for (let i = 0; i < RAID.chainSeconds * 10; i++) raidTick(s, 0.1);
    expect(run.chains).toEqual([]);
    run.chains = ['cleave', 'slot0'];
    run.potions = ['guard', 'key'];
    drinkPotion(s, 1);
    expect(run.chains).toEqual([]);
  });

  it('put a fourth phase on the keeper of a portal, where the bell and the spores return', () => {
    const s = atBlow(2);
    const run = s.raid.run!;
    const fight = run.fight!;
    fight.blow = null;
    for (let phase = 1; phase < raidPhases(2); phase++) {
      fight.pause = 0;
      fight.enemyHp = fight.enemyMaxHp.times((4 - phase) / 4).plus(1);
      fight.heroTimer = 99;
      run.hero.attack = fight.enemyMaxHp;
      run.heroMissMeter = -9;
      raidTick(s, 0.1);
      expect(fight.phase).toBe(phase);
    }
    expect(raidToll(run)).toBeGreaterThan(1);
    expect(raidPhases(0)).toBe(3);
  });

  it('bind the hero in the last phase of a portal, who heals the keeper until struggled free', () => {
    const s = atBlow(2);
    const run = s.raid.run!;
    const fight = run.fight!;
    fight.blow = null;
    fight.phase = 3;
    fight.unbound = RAID.bind.every;
    fight.nextBlow = 0;
    const phase = fight.enemyMaxHp.div(4);
    fight.enemyHp = phase.div(2);
    raidTick(s, 0.1);
    expect(fight.bound).toBe(RAID.bind.presses);
    fight.heroTimer = 99;
    for (let i = 0; i < 10; i++) raidTick(s, 0.1);
    expect(fight.enemyHp.div(phase).toNumber()).toBeCloseTo(0.5 + RAID.bind.heal);
    expect(fight.blow).toBeNull();
    expect(raidArtReady(run, 'cleave')).toBe(false);
    for (let i = 0; i < RAID.bind.presses; i++) raidStruggle(s);
    expect(fight.bound).toBe(0);
    raidTick(s, 0.1);
    expect(fight.enemyHp.lt(phase.times(0.5 + RAID.bind.heal))).toBe(true);
  });

  it('let only the keeper of a portal strike on while a blow winds up, and bring their blows sooner', () => {
    for (const raid of [0, 2]) {
      const s = atBlow(raid);
      const run = s.raid.run!;
      const fight = run.fight!;
      fight.blow!.elapsed = 0;
      fight.enemyTimer = 0;
      for (let i = 0; i < 12; i++) raidTick(s, 0.1);
      expect(fight.blow).not.toBeNull();
      expect(fight.enemyTimer > 0 || run.hp.lt(raidStats(run).maxHp) || run.enemyMissMeter > 0).toBe(raid === 2);
      fight.blow = null;
      fight.nextBlow = 0;
      raidTick(s, 0.1);
      expect(fight.nextBlow).toBeCloseTo(RAID.blowEvery[0] * (raid === 2 ? RAID.portal.often[0]! : 1));
    }
  });

  it('keep the tower waiting until their end is left behind', () => {
    const s = atRaid();
    abandonRaid(s);
    s.wait = s.respawn = 0;
    const before = s.coins.plus(s.xp).plus(s.fight.enemyHp);
    for (let i = 0; i < 100; i++) advance(s, STEP, 0);
    expect(s.coins.plus(s.xp).plus(s.fight.enemyHp).eq(before)).toBe(true);
    closeRaid(s);
    for (let i = 0; i < 100; i++) advance(s, STEP, 0);
    expect(s.coins.plus(s.xp).plus(s.fight.enemyHp).eq(before)).toBe(false);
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
