import { computeStats } from './stats';
import { describe, expect, it } from 'vitest';
import Decimal from 'break_infinity.js';
import { reward, abandonRun, buyItem, canChoose, canEnter, chooseBuff, chooseOption, leaveShop, closeRun, difficultyFloor, dungeonTick, enterDungeon, enterRoom, inDungeon, reachable, rest, runStats, unlockedTiers, upgradeBuff, DUNGEON } from './dungeon';
import { gainXp, challengeBoss } from './engine';
import { EVENTS, rollShop } from './dungeonEvents';
import { ROOM_GAP, generateMap, MAP_ROWS, paths } from './dungeonMap';
import { deserialize, serialize } from './save';
import { newGame, type GameState, newFight } from './state';

function ready(): GameState {
  const s = newGame();
  s.highestFloor = 10;
  s.floor = 10;
  return s;
}

/** A hero nothing can stand against. */
function strong(): GameState {
  const s = ready();
  enterDungeon(s, 10, 0);
  s.dungeon.run!.hero.attack = new Decimal(1e9);
  return s;
}

/** Walks the first path to the end, taking the first offer everywhere. */
function clear(s: GameState): void {
  const run = s.dungeon.run!;
  while (run.phase !== 'over') {
    if (run.phase === 'map') enterRoom(s, reachable(run)[0]!);
    else if (run.phase === 'reward') chooseBuff(s, run.choices[0]!);
    else if (run.phase === 'campfire') rest(s);
    else if (run.phase === 'shop') leaveShop(s);
    // Not always the same option: some cost more Glint than the run has.
    else if (run.phase === 'event') chooseOption(s, run.event!.options.findIndex((o) => canChoose(run, o.effects)));
    else dungeonTick(s, 0.1, 0);
  }
}

describe('dungeons', () => {
  it('unlocks every 10 floors, then every 50, and asks for more strength', () => {
    expect(unlockedTiers(9)).toEqual([]);
    expect(unlockedTiers(200).slice(-4)).toEqual([90, 100, 150, 200]);
    expect([10, 20, 30, 100, 150].map(difficultyFloor)).toEqual([13, 25, 37, 121, 171]);
  });

  it('builds maps whose every room leads to the boss', () => {
    for (let i = 0; i < 200; i++) {
      const rooms = generateMap();
      const boss = rooms.find((r) => r.kind === 'boss')!;
      expect(boss.row).toBe(MAP_ROWS);
      for (const room of rooms) {
        if (room !== boss) expect(room.next.length).toBeGreaterThan(0);
        for (const id of room.next) expect(rooms.find((r) => r.id === id)!.row).toBe(room.row + 1);
      }
      expect(rooms.filter((r) => r.row === 0).length).toBeGreaterThan(1);
    }
  });

  it('spaces campfires and shops and puts every kind of room on every path', () => {
    for (let i = 0; i < 500; i++) {
      for (const path of paths(generateMap())) {
        const kinds = path.map((r) => r.kind);
        expect(new Set(kinds)).toEqual(new Set(['monster', 'elite', 'shop', 'event', 'campfire', 'boss']));
        expect(kinds.at(-2)).toBe('campfire');
        for (const spaced of ['campfire', 'shop']) {
          const rows = kinds.flatMap((kind, row) => (kind === spaced ? [row] : []));
          for (let j = 1; j < rows.length; j++) expect(rows[j]! - rows[j - 1]!).toBeGreaterThan(ROOM_GAP);
        }
      }
    }
  });

  it('gives a strong hero no more than its level-ups for a first clear', () => {
    const s = ready();
    s.level = 40;
    enterDungeon(s, 10, 0);
    const run = s.dungeon.run!;
    run.hero.attack = run.hero.attack.times(1e9);
    const xp = reward(run, true, s.level).xp;
    gainXp(s, xp);
    expect(s.level).toBe(40 + DUNGEON.first.levels);
  });

  it('rewards the first clear with a soul and less after that', () => {
    const s = strong();
    clear(s);
    const first = s.dungeon.run!.result!;
    expect(first.won && first.first).toBe(true);
    expect(s.dungeon.cleared).toEqual([10]);
    expect(s.coins.eq(first.coins)).toBe(true);
    expect(s.level).toBeGreaterThan(1);
    closeRun(s);

    expect(canEnter(s, 10, DUNGEON.cooldownMs - 1)).toBe(false);
    enterDungeon(s, 10, DUNGEON.cooldownMs);
    s.dungeon.run!.hero.attack = new Decimal(1e9);
    clear(s);
    expect(s.dungeon.cleared).toEqual([10]);
    expect(s.dungeon.run!.result!.coins.lt(first.coins)).toBe(true);
  });

  it('ends on death and on giving up', () => {
    const s = ready();
    enterDungeon(s, 10, 0);
    enterRoom(s, reachable(s.dungeon.run!)[0]!);
    for (let i = 0; i < 3000 && inDungeon(s); i++) dungeonTick(s, 0.1, 0);
    expect(s.dungeon.run!.result?.won).toBe(false);
    expect(s.coins.eq(0)).toBe(true);
    expect(canEnter(s, 10, 0)).toBe(false);

    const quitter = ready();
    enterDungeon(quitter, 10, 0);
    abandonRun(quitter, 0);
    expect(inDungeon(quitter)).toBe(false);
  });

  it('keeps HP between rooms and applies buffs and upgrades', () => {
    const s = ready();
    enterDungeon(s, 10, 0);
    const run = s.dungeon.run!;
    run.hp = run.hp.div(2);
    dungeonTick(s, 10, 0);
    expect(run.hp.eq(run.hero.maxHp.div(2))).toBe(true);
    run.phase = 'reward';
    run.choices = ['heart'];
    chooseBuff(s, 'heart');
    expect(runStats(run).maxHp.toNumber()).toBeCloseTo(84);
    expect(run.hp.toNumber()).toBeCloseTo(54);
    run.phase = 'campfire';
    upgradeBuff(s, 0);
    expect(runStats(run).maxHp.toNumber()).toBeCloseTo(96);
  });

  it('sells buffs for Glint once', () => {
    const s = ready();
    enterDungeon(s, 10, 0);
    const run = s.dungeon.run!;
    run.phase = 'shop';
    run.shop = rollShop([]);
    run.glint = 60;
    buyItem(s, 0);
    buyItem(s, 0);
    buyItem(s, 1);
    expect(run.buffs.length).toBe(1);
    expect(run.glint).toBe(5);
    expect(deserialize(serialize(s)).dungeon.run!.shop).toEqual(run.shop);
  });

  it('can take every option of every event without killing the hero', () => {
    for (const event of EVENTS) {
      for (let i = 0; i < event([]).options.length; i++) {
        const s = ready();
        enterDungeon(s, 10, 0);
        const run = s.dungeon.run!;
        run.phase = 'event';
        run.event = event([]);
        run.glint = 500;
        run.hp = new Decimal(1);
        chooseOption(s, i);
        expect(run.phase).toBe('map');
        expect(run.hp.gte(1)).toBe(true);
        expect(run.hp.lte(runStats(run).maxHp)).toBe(true);
      }
    }
  });

  it('survives saving in the middle of a fight', () => {
    const s = ready();
    enterDungeon(s, 10, 0);
    enterRoom(s, reachable(s.dungeon.run!)[0]!);
    for (let i = 0; i < 20; i++) dungeonTick(s, 0.1, 0);
    const loaded = deserialize(serialize(s)).dungeon.run!;
    expect(loaded.phase).toBe('fight');
    // Saving as text may differ in the last digit.
    expect(loaded.hp.toNumber()).toBeCloseTo(s.dungeon.run!.hp.toNumber(), 8);
    expect(loaded.fight!.enemyHp.eq(s.dungeon.run!.fight!.enemyHp)).toBe(true);
    expect(loaded.hero.attack.eq(s.dungeon.run!.hero.attack)).toBe(true);
  });
});

describe('no way around a boss fight', () => {
  const fighting = () => {
    const s = newGame();
    s.highestFloor = s.floor = 25;
    s.exploration = 999;
    challengeBoss(s);
    return s;
  };

  it('keeps the dungeons shut while a boss is fought', () => {
    const s = fighting();
    expect(s.fight.isBoss).toBe(true);
    enterDungeon(s, 10, 0);
    expect(s.dungeon.run).toBeNull();
  });

  it('changes nothing by reloading', () => {
    const s = fighting();
    s.fight.enemyHp = s.fight.enemyMaxHp.times(0.25);
    s.fight.timeLeft = 7;
    s.heroHp = computeStats(s).maxHp.times(0.5);
    s.arts.cleave = { cooldown: 5 };
    const loaded = deserialize(serialize(s));
    expect(loaded.fight.isBoss).toBe(true);
    expect(loaded.fight.timeLeft).toBe(7);
    expect(loaded.fight.enemyHp.div(loaded.fight.enemyMaxHp).toNumber()).toBeCloseTo(0.25);
    expect(loaded.heroHp.div(computeStats(loaded).maxHp).toNumber()).toBeCloseTo(0.5);
    expect(loaded.arts.cleave.cooldown).toBe(5);
    loaded.fight = newFight(25);
    loaded.bossCooldown = 3;
    expect(deserialize(serialize(loaded)).bossCooldown).toBe(3);
  });
});
