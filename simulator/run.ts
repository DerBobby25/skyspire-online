/** One player playing the game from the first floor, without a screen. */
import { closeRun, cooldownLeft, difficultyFloor, enterDungeon, enterRoom, inDungeon, unlockedTiers } from '../src/game/dungeon';
import {
  aether, artReady, buyGear, canChallengeBoss, challengeBoss, gearUnlocked, goToFloor, hasArt, learn, raiseLevel,
  respec, selectBuild, sellRelic, skillPoints, tick, useArt, windFits,
} from '../src/game/engine';
import { GEAR, type GearId } from '../src/game/gear';
import { advance, STEP } from '../src/game/loop';
import { LEVEL_PRICE } from '../src/game/shop';
import { deserialize, serialize } from '../src/game/save';
import { newFight, newGame, type ArtState, type GameState } from '../src/game/state';
import { computeStats } from '../src/game/stats';
import { decide, type DungeonStyle } from './bots/dungeon';
import { raidTurn, type Reflex } from './bots/raid';
import { closeRaid, enterRaid, inRaid, raidsOpen } from '../src/game/raid';
import * as items from './bots/items';
import { followOrder, order, reason, rethink, wild } from './bots/skills';
import { odds, type Goal, type Lean } from './value';

export type Persona = 'abuser' | 'minmax' | 'thinker' | 'normal' | 'wild' | 'replay';
export type Behaviour = 'active' | 'casual' | 'rusher' | 'farmer';

export interface Profile {
  persona: Persona;
  behaviour: Behaviour;
  lean: Lean;
  /** Tricks of the players who exploit the game, each one tried on its own to see what it is worth. */
  habits?: Habit[];
}

/**
 * Meant by the game: `switch` between builds, `rounds` through every dungeon again. Not meant: `discount` (buy with
 * the cheap build on), `swap` (collect with the farming build on), `reload` (the page, to reset cooldowns), `sell`
 * (Aether turned into coins), `pause` (a dungeon in the middle of a boss fight, which waits).
 */
export type Habit = 'switch' | 'rounds' | 'discount' | 'swap' | 'reload' | 'sell' | 'pause';

/** A save of a real run, for the player that follows it. */
export interface Snapshot {
  floor: number;
  text: string;
}

export interface BossRecord {
  tries: number;
  won: boolean;
  /** Of the winning try: HP lost as a share of max HP (healing not counted against it), the lowest HP, and seconds. */
  lost: number;
  low: number;
  seconds: number;
}

export interface RunRecord {
  profile: Profile;
  seed: number;
  end: 'reached' | 'stuck' | 'time';
  time: number;
  floor: number;
  level: number;
  /** Seconds and level at which each floor was reached; index is the floor. */
  floors: [number, number][];
  bosses: Record<number, BossRecord>;
  /** HP lost against a boss fifteen floors back, measured every ten floors. */
  old: Record<number, number>;
  deaths: number;
  dungeons: { time: number; tier: number; floor: number; won: boolean; levels: number }[];
  /** Raid runs: how many gatekeepers fell and whether the loot came home. */
  raids: { time: number; floor: number; beaten: number; left: boolean; levels: number }[];
}

export interface Limits {
  floors: number;
  hours: number;
}

/** When the real run finished its dungeons: the floor it was about on. */
const REAL_DUNGEONS: [number, number][] = [[28, 10], [43, 20], [44, 30], [63, 40], [73, 50], [83, 60], [108, 80]];

const load = (text: string): GameState => deserialize(atob(text.trim()));
/** A page reload: what the save does not hold starts over. */
const reload = (s: GameState): GameState => deserialize(serialize(s));

const PACE: Record<Behaviour, { look: number; retry: number; farm: number; choice: number }> = {
  active: { look: 2, retry: 45, farm: 0, choice: 4 },
  casual: { look: 300, retry: 0, farm: 0, choice: 8 },
  rusher: { look: 2, retry: 30, farm: 0, choice: 4 },
  farmer: { look: 3, retry: 180, farm: 150, choice: 5 },
};

const FARM = 0, PUSH = 1, DIVE = 2;
const GOALS: Goal[] = ['farm', 'push', 'survive'];

export function play(profile: Profile, seed: number, limits: Limits, snapshots: Snapshot[] = []): RunRecord {
  let r = (seed % 2147483646) + 1;
  Math.random = () => (r = (r * 48271) % 2147483647) / 2147483647;
  const random = () => Math.random();

  const { persona, behaviour, lean } = profile;
  const sharp = persona === 'minmax' || persona === 'abuser';
  const wise = persona === 'thinker' || sharp;
  const pace = PACE[behaviour];
  const style: DungeonStyle = wise ? 'wise' : persona === 'wild' ? 'wild' : 'normal';
  const list = order(lean);
  const real = persona === 'replay' ? snapshots.map((snap) => ({ floor: snap.floor, state: load(snap.text) })) : [];
  const realDungeons = [...REAL_DUNGEONS];

  const habit = (name: Habit) => profile.habits?.includes(name) ?? false;

  let s = newGame();
  s.name = 'Bot';
  const record: RunRecord = {
    profile, seed, end: 'time', time: 0, floor: 1, level: 1, floors: [[0, 1], [0, 1]], bosses: {}, old: {}, deaths: 0, dungeons: [], raids: [],
  };

  /** The level and time of the last lost boss fight: whoever lost wants to be stronger before trying again. */
  let beaten: { level: number; time: number } | undefined;
  let t = 0, nextLook = 0, nextChoice = 0, retryAt = 0, unlockedAt = -1, stayDownUntil = 0, fails = 0;
  let planned = -1, seenRelics = -1, seenSouls = -1, lastFloorAt = 0, rebuilt = 1;
  const lostDungeon = new Map<number, { level: number; time: number }>();
  let boss: { floor: number; max: number; lost: number; low: number; start: number; hp: number } | undefined;
  let dive: { tier: number; level: number } | undefined;

  // Raids: how good the hands are, and when the next run is worth it.
  const reflex: Reflex = {
    sigma: sharp ? 0.09 : persona === 'thinker' ? 0.13 : persona === 'wild' ? 0.3 : 0.18,
    away: behaviour === 'casual' ? 0.3 : behaviour === 'farmer' ? 0.15 : 0.02,
    // The bug abuser lets an auto-clicker do the struggling.
    mash: persona === 'abuser' ? 200 : persona === 'wild' ? 5 : sharp ? 8 : 7,
  };
  const seen = { blow: 0 };
  let raid: { level: number } | undefined;
  let beatenByRaid: { level: number; time: number } | undefined;

  // ---- builds of the players who switch ----

  let build = FARM;
  const switchTo = (next: number) => {
    if (!sharp || !habit('switch')) return;
    if (build !== next) {
      build = next;
      selectBuild(s, next);
      items.wearWisely(s, GOALS[next]!, lean);
      items.soulsWisely(s, GOALS[next]!, lean);
    }
    if (skillPoints(s) > 0) reason(s, { goal: GOALS[next]!, lean });
  };

  /** The abuser pays with the cheapest build on, then changes back. */
  const paid = (id: GearId): boolean => {
    const mine = s.skills;
    respec(s);
    followOrder(s, ['scavenger', 'haggle', 'barter', 'trade', 'hoard', 'midas', 'tycoon', 'mercenary', 'guild', 'dragon']);
    if (computeStats(s).costMultiplier >= computeStats({ ...s, skills: mine }).costMultiplier) s.skills = mine;
    const got = buyGear(s, id) > 0;
    s.skills = mine;
    return got;
  };

  const spendSkills = () => {
    if (persona === 'replay') {
      const ahead = (real.find((snap) => snap.floor > s.highestFloor) ?? real.at(-1)!).state;
      for (let learned = true; learned; ) {
        learned = false;
        for (const id of Object.keys(ahead.skills)) if ((s.skills[id] ?? 0) < ahead.skills[id]! && learn(s, id)) learned = true;
      }
      return;
    }
    if (skillPoints(s) <= 0 || planned === s.level) return;
    planned = s.level;
    if (persona === 'wild') wild(s, random);
    else if (persona === 'normal') followOrder(s, list);
    else {
      reason(s, { goal: sharp ? GOALS[build]! : 'push', lean });
      // Every so often the whole build is planned anew.
      if (s.level >= rebuilt * 1.4 + 10) {
        rebuilt = s.level;
        rethink(s, { goal: sharp ? GOALS[build]! : 'push', lean });
      }
    }
  };

  const spendMoney = () => {
    if (persona === 'replay') {
      const ahead = (real.find((snap) => snap.floor > s.highestFloor) ?? real.at(-1)!).state;
      for (;;) {
        const next = GEAR.filter((g) => gearUnlocked(s, g.id) && ahead.gear[g.id] > 0 && s.gear[g.id] < g.max)
          .map((g) => ({ id: g.id, share: (s.gear[g.id] + 1) / ahead.gear[g.id] }))
          .sort((a, b) => a.share - b.share)[0];
        if (!next || !buyGear(s, next.id)) return;
      }
    }
    if (persona === 'wild') items.buyWild(s, random);
    else if (persona === 'normal') items.buyAll(s);
    else items.buyWisely(s, 'push', lean, 200, habit('discount') ? paid : undefined);
  };

  const spendRelics = () => {
    if (persona === 'replay') {
      const behind = ([...real].reverse().find((snap) => snap.floor <= s.highestFloor + 5) ?? real[0]!).state;
      s.equipped = behind.equipped;
      s.dungeon.offered = behind.dungeon.offered;
      s.inventory = [];
      return;
    }
    const fresh = s.nextRelicId !== seenRelics;
    seenRelics = s.nextRelicId;
    if (persona === 'wild') {
      items.wearSometimes(s, random);
      items.soulsWild(s, random);
    } else if (persona === 'normal') {
      items.wearBestLooking(s);
      items.soulsByTaste(s, lean);
    } else {
      const goal = sharp ? GOALS[build]! : 'push';
      if (fresh) {
        items.wearWisely(s, goal, lean);
        items.sellJunk(s);
      }
      if (seenSouls !== s.dungeon.cleared.length) {
        seenSouls = s.dungeon.cleared.length;
        items.soulsWisely(s, goal, lean);
      }
    }
  };

  const spendAether = () => {
    if (persona === 'wild') items.shopWild(s, random);
    else if (wise) {
      items.shopWisely(s, 'push', lean);
      // Aether turned into coins: an old relic raised to today's floor sells for today's price.
      if (habit('sell') && s.shop.owned.autobuy) {
        const stale = s.inventory.find((relic) => relic.rarity >= 2 && relic.level < s.highestFloor * 0.6);
        if (stale && aether(s) >= LEVEL_PRICE && raiseLevel(s, stale.id)) sellRelic(s, stale.id);
      }
    } else items.shopInOrder(s);
    // Whoever picks their purchases does not leave them to Auto-buy.
    s.shop.paused = (wise && behaviour !== 'casual') || persona === 'replay';
  };

  const clickArts = () => {
    for (const id of ['cleave', 'rush', 'wind'] as const) {
      if (!hasArt(s, id) || !artReady(s, id)) continue;
      // Only now worth working out.
      const stats = computeStats(s);
      if (id === 'wind' && !windFits(s.heroHp, stats.maxHp, stats.artHeal)) continue;
      // Kept for the boss when its room is about to open.
      if (wise && id === 'cleave' && !s.fight.isBoss && canChallengeBoss(s)) continue;
      useArt(s, id);
    }
  };

  const fight = () => {
    if (s.retreated && t >= stayDownUntil) goToFloor(s, s.highestFloor);
    if (s.floor !== s.highestFloor || s.fight.isBoss) return;
    const ready = canChallengeBoss(s);
    if (ready && unlockedAt < 0) unlockedAt = t;
    // Auto-advance challenges at once, so it is only on for those who want exactly that.
    // Whoever only looks in now and then leaves that to the game, however much they think about the rest.
    const patient = behaviour === 'farmer' || (wise && behaviour !== 'casual');
    // Who has just lost farms first, unless they never farm; whoever only looks in leaves it to the game.
    const waiting = behaviour !== 'casual' && behaviour !== 'rusher' && beaten !== undefined &&
      s.level < beaten.level + Math.max(2, beaten.level * 0.04) && t - beaten.time < 900;
    s.autoBoss = s.shop.owned.advance > 0 && !patient && !waiting;
    if (!ready || waiting || t < retryAt || t - unlockedAt < pace.farm) return;
    if (wise) {
      switchTo(PUSH);
      // A fight that looks lost is not started, but hope is tried every few minutes.
      if (odds(s) < 0.8 && t - unlockedAt < 240) return switchTo(FARM);
    }
    if (habit('reload') && (s.bossCooldown > 0 || Object.values(s.arts).some((art: ArtState) => art.cooldown > 0))) s = reload(s);
    if (canChallengeBoss(s)) challengeBoss(s);
  };

  const raidNow = () => {
    if (behaviour === 'rusher' || persona === 'replay' || !raidsOpen(s) || inDungeon(s) || inRaid(s)) return;
    // A lost raid waits until the hero has grown. The abuser farms the first gatekeeper again and again: there is no cooldown.
    const lost = beatenByRaid;
    if (lost && !(habit('rounds') && record.raids.some((x) => x.left)) && s.level < lost.level * 1.08 && t - lost.time < 2400) return;
    // Those who do not live for it go once in a while.
    const last = record.raids.at(-1);
    if (last && !habit('rounds') && t - last.time < (behaviour === 'casual' ? 3600 : 900)) return;
    switchTo(DIVE);
    raid = { level: s.level };
    enterRaid(s);
    switchTo(FARM);
    nextChoice = t + pace.choice;
  };

  const enter = () => {
    if (behaviour === 'rusher' || inDungeon(s) || inRaid(s)) return;
    let tier: number | undefined;
    if (persona === 'replay') {
      if (realDungeons[0] && s.highestFloor >= realDungeons[0][0]) tier = realDungeons.shift()![1];
    } else {
      const ready = unlockedTiers(s.highestFloor).filter((x) => cooldownLeft(s, x, t * 1000) === 0);
      tier = ready.find((x) => {
        if (s.dungeon.cleared.includes(x)) return false;
        // Those who read the lobby wait for the floor it recommends; others go in once the tower feels easy.
        const from = wise ? difficultyFloor(x) - (sharp ? 2 : 1) : persona === 'normal' ? x + 4 : x;
        if (s.highestFloor < from) return false;
        const lost = lostDungeon.get(x);
        // A lost dungeon waits until the hero has clearly grown.
        return !lost || s.level >= lost.level * 1.25 || t - lost.time > 5400;
      });
      // Repeats pay levels too.
      // The newest one only: going round all of them would leave no time for the tower.
      if (tier === undefined && (sharp || behaviour === 'farmer')) tier = ready.find((x) => x === Math.max(...s.dungeon.cleared));
      if (tier === undefined && habit('rounds')) tier = ready.filter((x) => s.dungeon.cleared.includes(x)).at(-1);
    }
    if (tier === undefined) return;
    switchTo(DIVE);
    s.dungeon.readyAt = persona === 'replay' ? {} : s.dungeon.readyAt;
    dive = { tier, level: s.level };
    enterDungeon(s, tier, t * 1000);
    switchTo(FARM);
    nextChoice = t + pace.choice;
  };

  const look = () => {
    spendAether();
    spendRelics();
    spendSkills();
    spendMoney();
    s.autoArts = s.shop.owned.arts > 0;
    clickArts();
    // A dungeon first: the fight that would follow keeps the door shut.
    if (!s.fight.isBoss) enter();
    if (!s.fight.isBoss) raidNow();
    if (!inDungeon(s) && !inRaid(s)) fight();
  };

  while (t < limits.hours * 3600) {
    if (inDungeon(s)) {
      const run = s.dungeon.run!;
      if (run.phase !== 'fight' && t >= nextChoice) {
        nextChoice = t + pace.choice;
        const room = decide(s, style, random);
        if (room !== undefined) enterRoom(s, room);
      }
      if (run.phase === 'fight') {
        // Whoever sits in a dungeon presses the arts when they are ready, bought or not.
        s.autoArts = true;
        advance(s, STEP, t * 1000);
      }
    } else if (inRaid(s)) {
      const run = s.raid.run!;
      if (run.phase === 'fight') {
        s.autoArts = true;
        // What is drunk and answered happens at once; a potion is not a choice that takes thought.
        raidTurn(s, style, false, seen, reflex, random);
        advance(s, STEP, t * 1000);
      } else if (t >= nextChoice) {
        nextChoice = t + pace.choice;
        // Deeper for the daring: the wild always, the others once they have brought the loot of this one home.
        const deeper = !habit('rounds') && (persona === 'wild' || record.raids.some((x) => x.left && x.beaten > run.raid));
        raidTurn(s, style, deeper, seen, reflex, random);
      }
    } else {
      tick(s, STEP);
    }
    t += STEP;
    s.hits.length = 0;

    if (s.dungeon.run?.phase === 'over' && dive) {
      const won = s.dungeon.run.result!.won;
      record.dungeons.push({ time: t, tier: dive.tier, floor: s.highestFloor, won, levels: s.level - dive.level });
      if (!won) lostDungeon.set(dive.tier, { level: s.level, time: t });
      dive = undefined;
      closeRun(s);
    }

    if (s.raid.run?.phase === 'over' && raid) {
      const result = s.raid.run.result!;
      record.raids.push({ time: t, floor: s.highestFloor, beaten: result.cleared, left: result.outcome === 'left', levels: s.level - raid.level });
      beatenByRaid = result.outcome === 'left' ? undefined : { level: s.level, time: t };
      raid = undefined;
      closeRaid(s);
    }

    // ---- watching the boss fight ----
    if (s.fight.isBoss && !inDungeon(s) && !inRaid(s)) {
      if (!boss) {
        const max = computeStats(s).maxHp.toNumber();
        boss = { floor: s.floor, max, lost: 0, low: 1, start: t - STEP, hp: 1 };
        record.bosses[s.floor] ??= { tries: 0, won: false, lost: 0, low: 1, seconds: 0 };
        record.bosses[s.floor]!.tries++;
      }
      const share = s.heroHp.div(boss.max).toNumber();
      boss.lost += Math.max(0, boss.hp - share);
      boss.low = Math.min(boss.low, share);
      boss.hp = share;
      // About to run out of time: the dungeon pays levels, and the wounded boss waits.
      if (habit('pause') && s.heroHp.lt(boss.max * 0.15)) {
        const tier = unlockedTiers(s.highestFloor).find((x) => cooldownLeft(s, x, t * 1000) === 0 && s.dungeon.cleared.includes(x));
        if (tier !== undefined) {
          enterDungeon(s, tier, t * 1000);
          // Refused since this was closed; kept as a habit, so it shows if it ever opens again.
          if (inDungeon(s)) {
            dive = { tier, level: s.level };
            nextChoice = t + pace.choice;
          }
        }
      }
      // The reward is worked out at the killing blow, so the abuser puts the farming build on just before it.
      if (habit('swap') && build === PUSH && s.fight.enemyHp.lt(computeStats(s).attack)) switchTo(FARM);
    } else if (boss && !inDungeon(s) && !inRaid(s)) {
      const entry = record.bosses[boss.floor]!;
      if (s.highestFloor > boss.floor) {
        Object.assign(entry, { won: true, lost: boss.lost, low: Math.max(0, boss.low), seconds: t - boss.start });
        fails = 0;
        retryAt = 0;
        beaten = undefined;
      } else {
        fails++;
        retryAt = t + pace.retry;
        beaten = { level: s.level, time: t };
        if (s.heroHp.lte(0)) record.deaths++;
        if (fails % 4 === 0) {
          if (persona === 'wild') {
            respec(s);
            wild(s, random);
          } else if (persona === 'normal') {
            respec(s);
            followOrder(s, order(fails > 8 ? 'tank' : 'balanced'));
          } else if (wise) rethink(s, { goal: 'push', lean });
        }
      }
      boss = undefined;
      switchTo(FARM);
    } else if (s.respawn > 0 && stayDownUntil < t) {
      record.deaths++;
      stayDownUntil = t + 120;
    }

    // ---- floors ----
    while (record.floors.length <= s.highestFloor) {
      record.floors.push([t, s.level]);
      lastFloorAt = t;
      unlockedAt = -1;
      const reached = record.floors.length - 1;
      if (reached % 10 === 0 && reached > 20) record.old[reached] = oldBoss(s, reached - 15);
    }
    if (s.highestFloor >= limits.floors) {
      record.end = 'reached';
      break;
    }
    if (t - lastFloorAt > 8 * 3600) {
      record.end = 'stuck';
      break;
    }

    if (t >= nextLook) {
      // Everyone is there for the first quarter of an hour.
      nextLook = t + (t < 900 ? Math.min(pace.look, 5) : pace.look);
      if (!inDungeon(s)) look();
    }
  }
  record.time = t;
  record.floor = s.highestFloor;
  record.level = s.level;
  return record;
}

/** HP share a boss of an earlier floor costs this hero, 1 when it cannot be beaten. */
function oldBoss(state: GameState, floor: number): number {
  const keep = Math.random;
  const s = reload(state);
  // Rested, so only the floor's own boss is measured.
  s.bossCooldown = s.haste = 0;
  for (const art of Object.values(s.arts)) art.cooldown = 0;
  s.highestFloor = floor;
  goToFloor(s, floor);
  s.fight = newFight(floor);
  Object.assign(s, { exploration: 999, autoBoss: false, autoArts: true, respawn: 0, retreated: false, wait: 0 });
  s.heroHp = computeStats(s).maxHp;
  challengeBoss(s);
  const max = computeStats(s).maxHp.toNumber();
  let lost = 0, hp = 1;
  for (let i = 0; i < 6000 && s.fight.isBoss; i++) {
    tick(s, STEP);
    s.hits.length = 0;
    const share = s.heroHp.div(max).toNumber();
    lost += Math.max(0, hp - share);
    hp = share;
  }
  Math.random = keep;
  return s.highestFloor > floor ? lost : 1;
}

