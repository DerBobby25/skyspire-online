/**
 * Raid runs: a fixed way through one place after another, potions instead of buffs, and at the end of each a gatekeeper
 * whose heavy blows are answered by hand. The loot is only safe once the hero leaves with it.
 */
import Decimal from 'break_infinity.js';
import {
  BALANCE, afterBlock, bossRamp, enemyAccuracy, enemyBlock, enemyDamage, enemyEvasion, enemyMaxHp, fightGrowth, healPerSecond, missChance } from './balance';
import { buffDef } from './dungeonBuffs';
import { farmReward, inDungeon, skillDamage, snapshot, type Hero } from './dungeon';
import { ARTS, addLog, gainXp, windFits, windShare } from './engine';
import { noteRaid } from './history';
import { BOONS, BOON_POWER, POTIONS, POTION_IDS, RAIDS, describeRaid, rollRaidEvent, type PotionId, type RaidEffect, type RaidEvent } from './raidContent';
import type { ArtId } from './skills';
import { BURN_TICK, BURN_TICKS } from './souls';
import type { ArtState, GameState, HitEvent } from './state';

export const RAID = {
  /** The tower floor to have cleared before raids open. */
  floor: 100,
  potionSlots: 3,
  glint: 30,
  /** How often a won fight leaves a chest with a potion behind. */
  chest: 0.45,
  /** Enemy strength relative to a tower monster of the raid's floor. */
  hp: { monster: 28, boss: 504 },
  damage: { monster: 1.44, boss: 1 },
  /**
   * Heroes of the same floor differ many times over in damage, so enemy health follows the hero's for the larger part:
   * `heroShare` of it (0: fixed by the floor, 1: every fight takes the same time). At 1 a fight lasts `seconds`.
   */
  seconds: { monster: 120, boss: 720 },
  /** How much stronger the monsters of each section are than those of the first, per section. */
  perSection: { hp: 0.1, damage: 0.08 },
  /** The stretches of the way, each ending at a fire. The first half leads through the forest. */
  sections: 6,
  heroShare: 0.7,
  /** Seconds after which an enemy hits twice as hard as at the start. */
  growthSeconds: 60,
  bossGrowthSeconds: 240,
  /** Share of max HP a gatekeeper's blows take when they are not answered. */
  blows: [0.22, 0.29, 0.4] as [number, number, number],
  /** Seconds between two blows in each of the three phases. */
  blowEvery: [13, 11, 8.5] as [number, number, number],
  /** How much faster than a monster a gatekeeper strikes, in each of the three phases. */
  bossHaste: [1.15, 1.4, 1.7] as [number, number, number],
  windUp: 1.8,
  /** How long the ring of a rhythm's beat takes to close. */
  approach: 0.7,
  /** How far off an answer may be, in seconds. */
  perfect: 0.09,
  good: 0.22,
  /** Seconds an enemy takes to appear and to fall. Nothing else happens meanwhile. */
  spawn: { monster: 2.5, boss: 4 },
  /** How long the name of the gatekeeper stands once it has appeared; only then does the fight begin. */
  herald: 7.2,
  dying: { monster: 2.2, boss: 3.5 },
  /** How much of a soul's freeze takes hold of a gatekeeper: in full, a fast hero would keep it from ever striking. */
  bossFreeze: 0.25,
  /** Nobody strikes while a gatekeeper changes. */
  phasePause: 4,
  /** Every so many raids, a later run may start from. */
  checkpoint: 3,
  first: { coinSeconds: 8 * 60, xpSeconds: 60 * 60, levels: 8 },
  repeat: { coinSeconds: 2 * 60, xpSeconds: 15 * 60, levels: 2 },
};

export type RaidStep = 'monster' | 'event' | 'shop' | 'campfire' | 'boss';

export type Grade = 'perfect' | 'good' | 'miss';

/** A blow that is on its way. */
export interface Blow {
  /** Counts the blows of a fight, so that each is told from the last. */
  id: number;
  kind: number;
  elapsed: number;
  /** When the answer was begun: the first of two presses, or the start of holding. */
  pressed: number | null;
  /** How many beats of its rhythm have been met, and the worst of those answers. */
  hit: number;
  worst: Grade;
  grade: Grade | null;
}

export interface RaidFight {
  enemyHp: Decimal;
  enemyMaxHp: Decimal;
  heroTimer: number;
  enemyTimer: number;
  elapsed: number;
  landed: number;
  haste: number;
  arts: Record<ArtId, ArtState>;
  burn?: number;
  burnTimer?: number;
  saved?: boolean;
  /** Seconds left until the enemy has appeared, and until it has fallen. */
  intro: number;
  dying: number;
  /** The gatekeeper's phase, 0 to 2. */
  phase: number;
  pause: number;
  blow: Blow | null;
  nextBlow: number;
  blows: number;
  /** How the last blow was answered, for the screen. */
  last: Grade | null;
}

export interface RaidResult {
  outcome: 'left' | 'died';
  cleared: number;
  coins: Decimal;
  xp: Decimal;
}

export interface RaidRun {
  /** Index into RAIDS. */
  raid: number;
  hero: Hero;
  steps: RaidStep[];
  /** The step the hero is at or has just finished; -1 before the first. */
  at: number;
  phase: 'march' | 'fight' | 'loot' | 'shop' | 'event' | 'campfire' | 'gate' | 'over';
  hp: Decimal;
  potions: PotionId[];
  /** Seconds left of each potion in effect. */
  effects: Partial<Record<PotionId, number>>;
  glint: number;
  boons: string[];
  curses: string[];
  /** A potion found and not yet taken. */
  found: PotionId | null;
  shop: { id: PotionId; sold: boolean }[];
  event: RaidEvent | null;
  notice: string;
  /** What is carried: lost on death, the hero's once they leave. */
  coins: Decimal;
  xp: Decimal;
  /** Raids beaten in this run. */
  beaten: number[];
  fight: RaidFight | null;
  critMeter: number;
  heroMissMeter: number;
  enemyMissMeter: number;
  result: RaidResult | null;
}

export interface RaidProgress {
  run: RaidRun | null;
  /** Raids whose gatekeeper has fallen at least once. */
  cleared: number[];
  /** Raids whose loot has been brought home at least once. */
  paid: number[];
}

export const newRaidProgress = (): RaidProgress => ({ run: null, cleared: [], paid: [] });

export const inRaid = (s: GameState): boolean => s.raid.run !== null && s.raid.run.phase !== 'over';
export const raidsOpen = (s: GameState): boolean => s.highestFloor > RAID.floor;
/** The raids a run may start with: the first, and after every third the next. */
export const raidStarts = (s: GameState): number[] =>
  RAIDS.map((_, i) => i).filter((i) => i % RAID.checkpoint === 0 && (i === 0 || s.raid.cleared.includes(i - 1)));
export const canRaid = (s: GameState, raid = 0): boolean =>
  s.raid.run === null && !inDungeon(s) && !s.fight.isBoss && raidsOpen(s) && raidStarts(s).includes(raid);

const shuffled = <T>(list: T[]): T[] => {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j]!, list[i]!];
  }
  return list;
};

/** Sections of three steps with a fire after each, then the gatekeeper. */
export function raidPath(): RaidStep[] {
  const sections = Array.from({ length: RAID.sections }, (_, i) => i);
  // Two or three shops, never in the first section.
  const shops = shuffled(sections.slice(1)).slice(0, Math.random() < 0.5 ? 2 : 3);
  return sections
    .flatMap((section): RaidStep[] => {
      const steps: RaidStep[] = ['monster', Math.random() < 0.5 ? 'monster' : 'event', Math.random() < 0.5 ? 'monster' : 'event'];
      if (shops.includes(section)) steps[2] = 'shop';
      return [...shuffled(steps), 'campfire'];
    })
    .concat('boss');
}

export function enterRaid(s: GameState, raid = 0): void {
  if (!canRaid(s, raid)) return;
  const hero = snapshot(s);
  s.raid.run = {
    raid, hero, steps: raidPath(), at: -1, phase: 'march', hp: hero.maxHp, potions: [], effects: {}, glint: 0, boons: [], curses: [],
    found: null, shop: [], event: null, notice: '', coins: new Decimal(0), xp: new Decimal(0), beaten: [], fight: null,
    critMeter: 0, heroMissMeter: 0, enemyMissMeter: 0, result: null,
  };
  addLog(s, `Entered the raid on ${RAIDS[raid]!.name}.`);
}

/** The hero's values with the run's boons, curses and potions applied. */
export function raidStats(run: RaidRun) {
  const { hero } = run;
  const boons = (id: string) => run.boons.filter((b) => b === id).length * BOON_POWER;
  const c = (id: string) => run.curses.filter((curse) => curse === id).length;
  const on = (id: PotionId) => (run.effects[id] ?? 0) > 0;
  return {
    ...hero,
    attack: hero.attack.times((1 + 0.25 * boons('edge')) * 0.85 ** c('dull') * (on('strength') ? 1.6 : 1)),
    maxHp: hero.maxHp.times((1 + 0.4 * boons('heart')) * 0.85 ** c('frail')),
    attackInterval: hero.attackInterval / (1 + 0.15 * boons('quick')) / 0.88 ** c('slow') / ((run.fight?.haste ?? 0) > 0 ? 2 : 1),
    critChance: Math.min(1, hero.critChance + 0.12 * boons('instinct')),
    critMultiplier: Math.max(1, hero.critMultiplier + 0.4 * boons('savage') - 0.4 * c('blunt')),
    damageTaken: hero.damageTaken * 0.88 ** boons('skin') * 1.12 ** c('exposed') * (on('guard') ? 0.5 : 1),
    dodge: on('dodge') ? 0.4 : 0,
  };
}

/** The section of the way the hero is in, from 0: the fires behind them. */
export const raidSection = (run: RaidRun): number => run.steps.slice(0, Math.max(0, run.at)).filter((step) => step === 'campfire').length;

/** The step the hero is at. */
export const raidStep = (run: RaidRun): RaidStep | undefined => run.steps[run.at];

function newFight(run: RaidRun, boss: boolean): RaidFight {
  const floor = RAIDS[run.raid]!.floor;
  const { attack, attackInterval, critChance, critMultiplier } = run.hero;
  const perSecond = afterBlock(attack, enemyBlock(floor)).times((1 + critChance * (critMultiplier - 1)) / attackInterval);
  const fixed = enemyMaxHp(floor).times(boss ? RAID.hp.boss : RAID.hp.monster);
  const fitted = perSecond.times(boss ? RAID.seconds.boss : RAID.seconds.monster);
  const hp = Decimal.pow(10, (1 - RAID.heroShare) * fixed.log10() + RAID.heroShare * fitted.log10())
    .times(boss ? 1 : 1 + RAID.perSection.hp * raidSection(run));
  return {
    enemyHp: hp, enemyMaxHp: hp, heroTimer: 0, enemyTimer: 0, elapsed: 0, landed: 0, haste: 0,
    arts: { cleave: { cooldown: 0 }, wind: { cooldown: 0 }, rush: { cooldown: 0 } },
    intro: boss ? RAID.spawn.boss + RAID.herald : RAID.spawn.monster, dying: 0, phase: 0, pause: 0, blow: null, nextBlow: RAID.blowEvery[0] / 2, blows: 0, last: null,
  };
}

/** Walks on to the next step. */
export function raidOn(s: GameState): void {
  const run = s.raid.run;
  if (!run || run.phase !== 'march' || run.at >= run.steps.length - 1) return;
  run.at += 1;
  run.notice = '';
  const step = raidStep(run)!;
  if (step === 'campfire') run.phase = 'campfire';
  else if (step === 'shop') {
    run.shop = shuffled([...POTION_IDS]).slice(0, 3).map((id) => ({ id, sold: false }));
    run.phase = 'shop';
  } else if (step === 'event') {
    run.event = rollRaidEvent();
    run.phase = 'event';
  } else {
    run.fight = newFight(run, step === 'boss');
    run.phase = 'fight';
  }
}

function addHit(s: GameState, target: HitEvent['target'], amount: Decimal, crit = false, kind: HitEvent['kind'] = 'damage'): void {
  s.hits = [...s.hits.slice(-11), { target, kind, amount, crit }];
}

function heal(s: GameState, run: RaidRun, amount: Decimal, shown: boolean): void {
  const healed = Decimal.min(raidStats(run).maxHp.minus(run.hp), amount);
  if (healed.lte(0)) return;
  run.hp = run.hp.plus(healed);
  if (shown) addHit(s, 'hero', healed, false, 'heal');
}

function finish(s: GameState, run: RaidRun, outcome: RaidResult['outcome']): void {
  const gained = outcome === 'left' ? { coins: run.coins, xp: run.xp } : { coins: new Decimal(0), xp: new Decimal(0) };
  if (outcome === 'left') {
    s.coins = s.coins.plus(gained.coins);
    gainXp(s, gained.xp);
    s.raid.paid = [...new Set([...s.raid.paid, ...run.beaten])];
  }
  noteRaid(s, run.raid, outcome === 'left' ? 2 : 0, run.fight?.elapsed ?? 0);
  run.result = { outcome, cleared: run.beaten.length, ...gained };
  run.phase = 'over';
  run.fight = null;
  addLog(s, outcome === 'left' ? 'You left the raid with your loot.' : 'The raid was too much.');
}

/** Gives the raid up: the loot stays behind. */
export function abandonRaid(s: GameState): void {
  const run = s.raid.run;
  if (run && run.phase !== 'over') finish(s, run, 'died');
}

/** Leaves the result screen. */
export function closeRaid(s: GameState): void {
  if (s.raid.run?.phase === 'over') s.raid.run = null;
}

function winFight(s: GameState, run: RaidRun): void {
  const fight = run.fight!;
  heal(s, run, raidStats(run).maxHp.times(run.hero.soul?.devour ?? 0), true);
  run.effects = {};
  if (raidStep(run) === 'boss') {
    const loot = farmReward(run.hero, RAIDS[run.raid]!.floor, s.level, s.raid.paid.includes(run.raid) ? RAID.repeat : RAID.first);
    run.coins = run.coins.plus(loot.coins);
    run.xp = run.xp.plus(loot.xp);
    run.beaten = [...run.beaten, run.raid];
    if (!s.raid.cleared.includes(run.raid)) s.raid.cleared = [...s.raid.cleared, run.raid];
    noteRaid(s, run.raid, 1, fight.elapsed);
    run.fight = null;
    run.phase = 'gate';
    return;
  }
  run.fight = null;
  run.glint += RAID.glint;
  run.notice = `+${RAID.glint} Glint`;
  if (Math.random() < RAID.chest) {
    run.found = POTION_IDS[Math.floor(Math.random() * POTION_IDS.length)]!;
    run.phase = 'loot';
  } else run.phase = 'march';
}

/** Takes health from the enemy. A gatekeeper is never pushed past the end of a phase. Reports whether the fight turned. */
function wound(s: GameState, run: RaidRun, damage: Decimal, crit: boolean, kind: HitEvent['kind'] = 'damage'): boolean {
  const fight = run.fight!;
  addHit(s, 'enemy', damage, crit, kind);
  fight.enemyHp = fight.enemyHp.minus(damage);
  if (raidStep(run) === 'boss' && fight.phase < 2) {
    const floor = fight.enemyMaxHp.times((2 - fight.phase) / 3);
    if (fight.enemyHp.lte(floor)) {
      fight.enemyHp = floor;
      fight.phase += 1;
      fight.pause = RAID.phasePause;
      fight.blow = null;
      fight.burn = 0;
      fight.nextBlow = RAID.blowEvery[fight.phase]! / 2;
      return true;
    }
  }
  if (fight.enemyHp.gt(0)) return false;
  fight.enemyHp = new Decimal(0);
  fight.dying = raidStep(run) === 'boss' ? RAID.dying.boss : RAID.dying.monster;
  fight.blow = null;
  return true;
}

/** Whether the two can get at each other: not while the enemy appears or falls. */
export const raidFighting = (fight: RaidFight): boolean => fight.intro <= 0 && fight.dying <= 0;

/** The hero's swing. Reports whether it ended the fight or a phase of it. */
function strike(s: GameState, run: RaidRun, damage: Decimal): boolean {
  const fight = run.fight!;
  const stats = raidStats(run);
  const floor = RAIDS[run.raid]!.floor;
  const boss = raidStep(run) === 'boss';
  run.heroMissMeter += stats.sureHit ? 0 : missChance(enemyEvasion(floor), stats.accuracy);
  if (run.heroMissMeter >= 1) {
    run.heroMissMeter -= 1;
    addHit(s, 'enemy', new Decimal(0), false, 'miss');
    return false;
  }
  fight.landed += 1;
  run.critMeter += stats.critChance;
  const crit = run.critMeter >= 1;
  if (crit) {
    run.critMeter -= 1;
    damage = damage.times(stats.critMultiplier);
  }
  damage = skillDamage(damage, stats, fight, run.hp, boss);
  const soul = stats.soul;
  const healing = boss ? BALANCE.bossHealShare : 1;
  if (stats.leech) heal(s, run, stats.maxHp.times(stats.leech * healing), false);
  if (crit && soul?.blood) heal(s, run, stats.maxHp.times(soul.blood * healing), false);
  if (crit && soul?.burn) fight.burn = BURN_TICKS;
  if (soul?.freezeEvery && fight.landed % soul.freezeEvery === 0) fight.enemyTimer -= BALANCE.enemyAttackInterval * (boss ? RAID.bossFreeze : 1);
  return wound(s, run, afterBlock(damage, enemyBlock(floor)), crit);
}

export const raidArtReady = (run: RaidRun, id: ArtId): boolean =>
  run.phase === 'fight' && run.hero.arts.includes(id) && raidFighting(run.fight!) && run.fight!.arts[id].cooldown <= 0 && run.fight!.pause <= 0;

export function useRaidArt(s: GameState, id: ArtId): void {
  const run = s.raid.run;
  if (!run || !raidArtReady(run, id)) return;
  const fight = run.fight!;
  const stats = raidStats(run);
  const bonus = BALANCE.artPower;
  fight.arts[id] = { cooldown: ARTS[id].cooldown * (stats.cooldownFactor ?? 1) };
  if (id === 'wind') heal(s, run, stats.maxHp.times(windShare(stats.artHeal ?? 0)), true);
  if (id === 'rush') fight.haste = 6 * bonus;
  if (id === 'cleave') strike(s, run, stats.attack.times(stats.cleaveMultiplier * bonus * (raidStep(run) === 'boss' ? BALANCE.cleaveBossShare : 1)));
}

export function drinkPotion(s: GameState, slot: number): void {
  const run = s.raid.run;
  const id = run?.potions[slot];
  if (!run || run.phase !== 'fight' || !id || !raidFighting(run.fight!)) return;
  // A second of the same would be wasted while the first still works.
  if ((run.effects[id] ?? 0) > 0) return;
  run.potions = run.potions.filter((_, i) => i !== slot);
  if (id === 'heal') heal(s, run, raidStats(run).maxHp.times(0.4), true);
  else run.effects = { ...run.effects, [id]: POTIONS[id].seconds };
}

/** Throws a carried potion away, at any time: to make room. */
export function dropPotion(s: GameState, slot: number): void {
  const run = s.raid.run;
  if (!run || run.phase === 'over' || !run.potions[slot]) return;
  run.potions = run.potions.filter((_, i) => i !== slot);
}

/** Takes the found potion, in place of another if every slot is full. */
export function takePotion(s: GameState, replace?: number): void {
  const run = s.raid.run;
  if (!run || run.phase !== 'loot' || !run.found) return;
  if (run.potions.length < RAID.potionSlots) run.potions = [...run.potions, run.found];
  else if (replace !== undefined && run.potions[replace]) run.potions = run.potions.map((p, i) => (i === replace ? run.found! : p));
  else return;
  run.found = null;
  run.phase = 'march';
}

export function leavePotion(s: GameState): void {
  const run = s.raid.run;
  if (run?.phase !== 'loot') return;
  run.found = null;
  run.phase = 'march';
}

export function buyPotion(s: GameState, index: number): void {
  const run = s.raid.run;
  const item = run?.shop[index];
  if (!run || run.phase !== 'shop' || !item || item.sold || run.glint < POTIONS[item.id].price || run.potions.length >= RAID.potionSlots) return;
  run.glint -= POTIONS[item.id].price;
  run.potions = [...run.potions, item.id];
  run.shop = run.shop.map((other) => (other === item ? { ...item, sold: true } : other));
}

export function leaveRaidShop(s: GameState): void {
  const run = s.raid.run;
  if (run?.phase !== 'shop') return;
  run.shop = [];
  run.phase = 'march';
}

export const canTake = (run: RaidRun, effects: RaidEffect[]): boolean =>
  effects.every((e) => e.type !== 'glint' || run.glint + e.amount >= 0);

export function takeOption(s: GameState, index: number): void {
  const run = s.raid.run;
  const option = run?.event?.options[index];
  if (!run || run.phase !== 'event' || !option || !canTake(run, option.effects)) return;
  run.event = null;
  run.phase = 'march';
  for (const effect of option.effects) {
    if (effect.type === 'glint') run.glint += effect.amount;
    if (effect.type === 'potion') {
      run.found = effect.id;
      run.phase = 'loot';
    }
    if (effect.type === 'boon' && BOONS.includes(effect.id) && buffDef(effect.id)) {
      const before = raidStats(run).maxHp;
      run.boons = [...run.boons, effect.id];
      run.hp = run.hp.plus(raidStats(run).maxHp.minus(before));
    }
    if (effect.type === 'curse') {
      run.curses = [...run.curses, effect.id];
      run.hp = Decimal.min(run.hp, raidStats(run).maxHp);
    }
    if (effect.type === 'hp') {
      const { maxHp } = raidStats(run);
      // Events wound but never kill: only fights end a run.
      run.hp = Decimal.max(Decimal.min(maxHp, run.hp.plus(maxHp.times(effect.share))), Decimal.min(run.hp, 1));
    }
  }
  run.notice = option.effects.length ? option.effects.map(describeRaid).join(' · ') : option.label === 'Walk away' ? 'You walk away.' : 'Nothing happens.';
}

export function raidRest(s: GameState): void {
  const run = s.raid.run;
  if (!run || run.phase !== 'campfire') return;
  run.hp = raidStats(run).maxHp;
  run.phase = 'march';
}

/** Behind a fallen gatekeeper: on into the next raid, by its fire. */
export function goDeeper(s: GameState): void {
  const run = s.raid.run;
  if (!run || run.phase !== 'gate' || run.raid + 1 >= RAIDS.length) return;
  run.raid += 1;
  run.steps = raidPath();
  run.at = -1;
  run.hp = raidStats(run).maxHp;
  run.notice = '';
  run.phase = 'march';
}

export function leaveWithLoot(s: GameState): void {
  const run = s.raid.run;
  if (run?.phase === 'gate') finish(s, run, 'left');
}

// ---- the gatekeeper's blows ----

/** What an answer given at `seconds` after the warning is worth, against the moment the blow lands. */
const graded = (off: number): Grade => (Math.abs(off) <= RAID.perfect ? 'perfect' : Math.abs(off) <= RAID.good ? 'good' : 'miss');
const worse = (a: Grade, b: Grade): Grade => (a === 'miss' || b === 'miss' ? 'miss' : a === 'good' || b === 'good' ? 'good' : 'perfect');
/** The gap between the two presses of a double answer. */
export const DOUBLE_GAP = 0.4;

/** The moments at which a blow is answered. */
export const blowBeats = (raid: number, kind: number): number[] => RAIDS[raid]!.rhythms?.[kind] ?? [RAID.windUp];

/**
 * A key or button goes down, `seconds` after the warning appeared. The first answer counts: hammering the key gains
 * nothing.
 */
export function pressBlow(s: GameState, seconds: number): void {
  const run = s.raid.run;
  const blow = run?.fight?.blow;
  if (!run || !blow || blow.grade) return;
  const answer = RAIDS[run.raid]!.answer;
  if (answer === 'timed') {
    // Each press is for the next beat; one that misses it ends the whole answer.
    const beats = blowBeats(run.raid, blow.kind);
    const grade = graded(seconds - beats[blow.hit]!);
    blow.worst = worse(blow.worst, grade);
    blow.hit += 1;
    if (grade === 'miss' || blow.hit === beats.length) blow.grade = blow.worst;
  } else if (answer === 'hold') blow.pressed ??= seconds;
  else if (blow.pressed === null) blow.pressed = seconds;
  else blow.grade = worse(graded(blow.pressed - (RAID.windUp - DOUBLE_GAP)), graded(seconds - RAID.windUp));
}

/** The key or button comes up again; only holding cares. */
export function releaseBlow(s: GameState, seconds: number): void {
  const run = s.raid.run;
  const blow = run?.fight?.blow;
  if (!run || !blow || blow.grade || blow.pressed === null || RAIDS[run.raid]!.answer !== 'hold') return;
  // Held for too short a time is no holding at all.
  blow.grade = seconds - blow.pressed < 0.5 ? 'miss' : graded(seconds - RAID.windUp);
}

function land(s: GameState, run: RaidRun): void {
  const fight = run.fight!;
  const blow = fight.blow!;
  const grade = blow.grade ?? 'miss';
  fight.blow = null;
  fight.last = grade;
  if (grade === 'perfect') return addHit(s, 'hero', new Decimal(0), false, 'miss');
  const stats = raidStats(run);
  const share = RAID.blows[blow.kind]! * (grade === 'good' ? 0.5 : 1) * stats.damageTaken * (stats.bossWard ?? 1);
  hurt(s, run, stats.maxHp.times(share));
}

/** Damage to the hero; ends the run if it was too much. */
function hurt(s: GameState, run: RaidRun, damage: Decimal): void {
  const fight = run.fight!;
  const stats = raidStats(run);
  run.hp = run.hp.minus(damage);
  addHit(s, 'hero', damage);
  if (run.hp.lte(0) && stats.revive && !fight.saved) {
    fight.saved = true;
    run.hp = stats.maxHp.times(stats.revive);
  }
  if (run.hp.gt(0)) return;
  run.hp = new Decimal(0);
  s.history.totals.deaths += 1;
  finish(s, run, 'died');
}

/** What the enemy of the current fight hits for right now, before the hero's block. */
export function raidEnemyAttack(run: RaidRun): Decimal {
  const boss = raidStep(run) === 'boss';
  const floor = RAIDS[run.raid]!.floor;
  return enemyDamage(floor).times(
    (boss ? RAID.damage.boss : RAID.damage.monster * (1 + RAID.perSection.damage * raidSection(run))) * fightGrowth(run.fight!.elapsed, boss ? RAID.bossGrowthSeconds : RAID.growthSeconds) * bossRamp(floor),
  );
}

/** Advances the current raid fight by `dt` seconds. HP only regenerates here. */
export function raidTick(s: GameState, dt: number): void {
  const run = s.raid.run;
  if (!run || run.phase !== 'fight') return;
  const fight = run.fight!;
  if (fight.intro > 0) {
    fight.intro = Math.max(0, fight.intro - dt);
    return;
  }
  if (fight.dying > 0) {
    fight.dying = Math.max(0, fight.dying - dt);
    if (fight.dying <= 0.001) winFight(s, run);
    return;
  }
  if (fight.pause > 0) {
    fight.pause = Math.max(0, fight.pause - dt);
    return;
  }
  const boss = raidStep(run) === 'boss';
  const { maxHp, regen, artHeal } = raidStats(run);
  const drunk = (run.effects.regen ?? 0) > 0 ? maxHp.times(0.05 * dt) : new Decimal(0);
  if (!run.hp.eq(maxHp)) run.hp = Decimal.min(maxHp, run.hp.plus(healPerSecond(maxHp, regen).times(dt * (boss ? BALANCE.bossHealShare : 1))).plus(drunk));
  fight.elapsed += dt;
  fight.haste = Math.max(0, fight.haste - dt);
  for (const id of Object.keys(run.effects) as PotionId[]) run.effects[id] = Math.max(0, run.effects[id]! - dt);

  for (const id of run.hero.arts) {
    const art = fight.arts[id];
    art.cooldown = Math.max(0, art.cooldown - dt);
    if (art.cooldown > 0 || !s.autoArts) continue;
    if (id === 'wind' && !windFits(run.hp, maxHp, artHeal ?? 0)) continue;
    useRaidArt(s, id);
    if (fight.dying > 0 || fight.pause > 0) return;
  }

  const stats = raidStats(run);
  const floor = RAIDS[run.raid]!.floor;
  fight.heroTimer += dt;
  if (fight.burn && run.hero.soul) {
    fight.burnTimer = (fight.burnTimer ?? 0) + dt;
    if (fight.burnTimer >= BURN_TICK - 0.001) {
      fight.burnTimer -= BURN_TICK;
      fight.burn -= 1;
      if (wound(s, run, afterBlock(stats.attack.times(run.hero.soul.burn * BURN_TICK), enemyBlock(floor)), false, 'burn')) return;
    }
  }
  if (fight.heroTimer >= stats.attackInterval) {
    fight.heroTimer -= stats.attackInterval;
    if (strike(s, run, stats.attack)) return;
  }

  if (boss) {
    if (fight.blow) {
      fight.blow.elapsed += dt;
      const { elapsed, grade, hit, kind } = fight.blow;
      const beats = blowBeats(run.raid, kind);
      // A missed beat lets the blow fall at once. Otherwise a press may come a little late.
      const due = grade === 'miss' ? 0 : grade ? beats.at(-1)! : (beats[hit] ?? RAID.windUp) + RAID.good;
      if (elapsed >= due - 0.001) land(s, run);
      // While it winds up, it does not strike.
      return;
    }
    fight.nextBlow -= dt;
    if (fight.nextBlow <= 0) {
      // Each phase brings one more blow into the round.
      fight.blow = { id: fight.blows + 1, kind: fight.blows % (fight.phase + 1), elapsed: 0, pressed: null, hit: 0, worst: 'perfect', grade: null };
      fight.blows += 1;
      fight.nextBlow = RAID.blowEvery[fight.phase]!;
      return;
    }
  }

  fight.enemyTimer += dt * (boss ? RAID.bossHaste[fight.phase]! : 1);
  if (fight.enemyTimer < BALANCE.enemyAttackInterval) return;
  fight.enemyTimer -= BALANCE.enemyAttackInterval;
  const evade = Math.min(boss ? BALANCE.bossMaxMiss : 1, missChance(stats.evasion, enemyAccuracy(floor)));
  run.enemyMissMeter += evade + (1 - evade) * stats.dodge;
  if (run.enemyMissMeter >= 1) {
    run.enemyMissMeter -= 1;
    addHit(s, 'hero', new Decimal(0), false, 'miss');
    return;
  }
  hurt(s, run, afterBlock(raidEnemyAttack(run), stats.block).times(stats.damageTaken * (boss ? (stats.bossWard ?? 1) : 1)));
  if (run.fight === fight && fight.dying <= 0 && stats.counter) strike(s, run, stats.attack.times(stats.counter));
}
