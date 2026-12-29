/**
 * Raid runs: a fixed way through one place after another, potions instead of buffs, and at the end of each a gatekeeper
 * whose heavy blows are answered by hand. The loot is only safe once the hero leaves with it.
 */
import Decimal from 'break_infinity.js';
import {
  BALANCE, afterBlock, bossRamp, enemyAccuracy, enemyBlock, enemyDamage, enemyEvasion, enemyMaxHp, fightGrowth, healPerSecond, missChance } from './balance';
import { buffDef } from './dungeonBuffs';
import { curseDef } from './dungeonEvents';
import { farmReward, inDungeon, skillDamage, snapshot, type Hero } from './dungeon';
import { ARTS, addLog, gainXp, windFits, windShare } from './engine';
import { noteRaid } from './history';
import { BOONS, BOON_POWER, COMMON_POTIONS, POTIONS, POTION_IDS, MONSTER_BEATS, RAIDS, WARES, WARES_SHOWN, WARE_IDS, describeRaid, rollRaidEvent, type PotionId, type RaidEffect, type RaidEvent } from './raidContent';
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
  hp: { monster: 34, boss: 504 },
  damage: { monster: 1.44, boss: 1 },
  /**
   * Heroes of the same floor differ many times over in damage, so enemy health follows the hero's for the larger part:
   * `heroShare` of it (0: fixed by the floor, 1: every fight takes the same time). At 1 a fight lasts `seconds`.
   */
  seconds: { monster: 145, boss: 720 },
  /** How much stronger the monsters of each section are than those of the first, per section. */
  perSection: { hp: 0.14, damage: 0.08 },
  /** The stretches of the way, each ending at a fire. The first half leads through the forest. */
  sections: 6,
  heroShare: 0.7,
  /** A gatekeeper never has less health than the hero's blows deal in this many seconds, however far beyond them they are. */
  bossMinSeconds: 4 * 60,
  /** Toll of the Living: what the Bellwarden's harm is multiplied by with the hero at no, at half and at all health. */
  toll: { empty: 0.7, half: 1, full: 1.5 },
  /** Each ordinary hit of a gatekeeper takes at least this share of max HP, however well the hero blocks. */
  bossBite: 0.02,
  /** Seconds after which an enemy hits twice as hard as at the start. */
  growthSeconds: 60,
  bossGrowthSeconds: 240,
  /** Share of max HP a gatekeeper's blows take when they are not answered. */
  blows: [0.22, 0.29, 0.4, 0.34],
  /** Seconds between two blows in each of the three phases. */
  blowEvery: [13, 11, 8.5, 7.5],
  /**
   * A portal's keeper spends that much less time between blows, in each of the four phases, and goes on striking while
   * one winds up, this much slower.
   */
  portal: { often: [0.6, 0.6, 0.4, 0.35], pace: 0.6 },
  /** How much faster than a monster a gatekeeper strikes, in each of the three phases. */
  bossHaste: [1.15, 1.4, 1.7, 1.9],
  windUp: 1.8,
  /**
   * In the last phase of a portal's keeper, after so many blows the next one is a binding: the hero does not strike and
   * the keeper heals that share of the phase's life each second, until the chains have been struggled with so often.
   */
  bind: { every: 3, presses: 24, heal: 0.025 },
  /** Second Wind comes back far more slowly in a raid: at its usual pace it was a healing potion every few seconds. */
  windCooldown: 60,
  /** A monster's special attack: how soon the first comes, how often after, and how many ordinary hits it is worth. */
  special: { first: 4, every: 12, hits: 3 },
  /**
   * The festering deep. Every step breathes in a spore, each making all harm a little worse; a gatekeeper sheds more
   * the longer the fight lasts, and with every blow that lands. A monster's special hits less there, as it poisons too.
   */
  spores: { max: 30, harm: 0.03, bossEvery: 11, blow: 2, antidote: 10, hits: 2 },
  /** Poison takes a share of max HP each second. A dose lasts `seconds`; doses add up in time, not in strength. */
  poison: { perSecond: 0.02, seconds: 8, max: 3 },
  /** How long the ring of a rhythm's beat takes to close. */
  approach: 1.1,
  /** How far off an answer may be, in seconds. */
  perfect: 0.11,
  good: 0.26,
  /** A held beat has to be held at least this long. */
  holdLeast: 0.5,
  /** Share of a blow that still lands after a good answer; a perfect one takes all of it away. */
  goodShare: 0.33,
  /** Seconds an enemy takes to appear and to fall. Nothing else happens meanwhile. */
  spawn: { monster: 2.5, boss: 4 },
  /** How long the name of the gatekeeper stands once it has appeared; only then does the fight begin. */
  herald: 8,
  dying: { monster: 2.2, boss: 3.5 },
  /** How much of a soul's freeze takes hold of a gatekeeper: in full, a fast hero would keep it from ever striking. */
  bossFreeze: 0.25,
  /** Nobody strikes while a gatekeeper changes. */
  /** Into the second and into the third phase: as long as the gatekeeper is heard changing shape. */
  phasePause: [7.2, 8.4, 9.4],
  /** A chain is broken by holding on to what it binds for this long; the hero does not strike meanwhile. */
  chainSeconds: 2.5,
  /** Every so many raids, a later run may start from. */
  checkpoint: 3,
  first: { coinSeconds: 8 * 60, xpSeconds: 60 * 60, levels: 8 },
  repeat: { coinSeconds: 2 * 60, xpSeconds: 15 * 60, levels: 2 },
};

export type RaidStep = 'monster' | 'event' | 'shop' | 'shady' | 'campfire' | 'boss';

export type Grade = 'perfect' | 'good' | 'miss';

/** What a chain can lie on: a sword art, or the potion in a slot. */
export type ChainId = ArtId | 'slot0' | 'slot1' | 'slot2';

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
  /** The gatekeeper's phase, from 0: three of them, or four at a portal. */
  phase: number;
  /** The chain the hero is wrenching at, and for how long already. */
  breaking?: { id: ChainId; time: number } | null;
  /** Presses still needed to get out of a binding, and the blows since the last one. */
  bound?: number;
  unbound?: number;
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
  phase: 'march' | 'fight' | 'loot' | 'shop' | 'shady' | 'event' | 'campfire' | 'gate' | 'over';
  hp: Decimal;
  potions: PotionId[];
  /** Seconds left of each potion in effect. */
  effects: Partial<Record<PotionId, number>>;
  /** The Obols of the run, the coin its traders take; the dungeons have their own Glint. */
  glint: number;
  boons: string[];
  curses: string[];
  /** Spores breathed in and not yet washed off, and the seconds of poison still to run. */
  spores: number;
  poison: number;
  /** What lies in chains. A chain stays on its potion when others leave the flask shelf. */
  chains: ChainId[];
  /** Going deeper, one curse may be left behind for nothing. */
  free: boolean;
  /** A potion found and not yet taken. */
  found: PotionId | null;
  shop: { id: PotionId; sold: boolean }[];
  /** The shady trader's offer, while one stands before them. */
  wares: { id: string; sold: boolean }[];
  event: RaidEvent | null;
  /** The titles of the events met in this run: none comes twice. */
  seen: string[];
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
  /** Sword arts the player fires by hand in raids; the rest go off on their own once that is unlocked. */
  manual: ArtId[];
}

export const newRaidProgress = (): RaidProgress => ({ run: null, cleared: [], paid: [], manual: [] });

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

/**
 * Sections of four steps with a fire after each, then the gatekeeper. One or two of the four are fights, the rest events,
 * and in every second section a trader: the one with the flasks and the shady one take turns, either of them first.
 */
export function raidPath(): RaidStep[] {
  const traders: RaidStep[] = Math.random() < 0.5 ? ['shop', 'shady'] : ['shady', 'shop'];
  return Array.from({ length: RAID.sections }, (_, section) => section)
    .flatMap((section): RaidStep[] => {
      const fights = Math.random() < 0.5 ? 1 : 2;
      const steps: RaidStep[] = Array.from({ length: 4 }, (_, i) => (i < fights ? 'monster' : 'event'));
      if (section % 2 === 1) steps[3] = traders[((section - 1) / 2) % 2]!;
      return [...shuffled(steps), 'campfire'];
    })
    .concat('boss');
}

export function enterRaid(s: GameState, raid = 0): void {
  if (!canRaid(s, raid)) return;
  const hero = snapshot(s);
  s.raid.run = {
    raid, hero, steps: raidPath(), at: -1, phase: 'march', hp: hero.maxHp, potions: [], effects: {}, glint: 0, boons: [], curses: [],
    spores: 0, poison: 0, chains: [], free: false, found: null, shop: [], wares: [], event: null, seen: [], notice: '', coins: new Decimal(0), xp: new Decimal(0), beaten: [], fight: null,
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
    damageTaken: hero.damageTaken * 0.88 ** boons('skin') * 1.12 ** c('exposed') * (on('guard') ? 0.5 : 1) * (1 + RAID.spores.harm * run.spores),
    dodge: on('dodge') ? 0.4 : 0,
  };
}

/** The section of the way the hero is in, from 0: the fires behind them. */
export const raidSection = (run: RaidRun): number => run.steps.slice(0, Math.max(0, run.at)).filter((step) => step === 'campfire').length;

/** The potions that turn up in the raid the hero is in. */
const potionsOf = (run: RaidRun): PotionId[] => [...COMMON_POTIONS, ...(RAIDS[run.raid]!.festering ? (['antidote'] as const) : []), ...(RAIDS[run.raid]!.chains ? (['key'] as const) : [])];

/** How many phases the keeper of a raid goes through. */
export const raidPhases = (raid: number): number => (RAIDS[raid]!.portal ? 4 : 3);

export const slotChain = (slot: number): ChainId => `slot${slot}` as ChainId;
export const chained = (run: RaidRun, id: ChainId): boolean => run.chains.includes(id);

/** Lays one more chain: on a sword art or a flask that is still free. A key is never bound, or nothing could open. */
function shackle(run: RaidRun): void {
  const open = [...run.hero.arts, ...run.potions.flatMap((p, i) => (p === 'key' ? [] : [slotChain(i)]))].filter((id) => !chained(run, id));
  if (!open.length) return;
  run.chains = [...run.chains, open[Math.floor(Math.random() * open.length)]!];
}

/** Takes the potion in `slot` from the shelf; the chains on those after it move along. */
function takeFromShelf(run: RaidRun, slot: number): void {
  run.potions = run.potions.filter((_, i) => i !== slot);
  run.chains = run.chains.flatMap((id) => {
    if (!id.startsWith('slot')) return [id];
    const at = Number(id.slice(4));
    return at === slot ? [] : [slotChain(at > slot ? at - 1 : at)];
  });
}

/** Takes hold of a chain to wrench it off, or lets go again with null. */
export function raidBreak(s: GameState, id: ChainId | null): void {
  const run = s.raid.run;
  if (!run || run.phase !== 'fight') return;
  const fight = run.fight!;
  if (id === null) fight.breaking = null;
  else if (chained(run, id) && raidFighting(fight) && !fight.bound && fight.breaking?.id !== id) fight.breaking = { id, time: 0 };
}

/** One wrench at the chains that bind the whole hero. */
export function raidStruggle(s: GameState): void {
  const run = s.raid.run;
  const fight = run?.fight;
  if (run?.phase !== 'fight' || !fight?.bound || !raidFighting(fight)) return;
  fight.bound -= 1;
  if (!fight.bound) fight.nextBlow = RAID.blowEvery[fight.phase]! * RAID.portal.often[fight.phase]!;
}

const breathe = (run: RaidRun, amount: number): void => void (run.spores = Math.max(0, Math.min(RAID.spores.max, run.spores + amount)));
/** `share` of a dose of poison. */
const poison = (run: RaidRun, share = 1): void => void (run.poison = Math.min(RAID.poison.seconds * RAID.poison.max, run.poison + RAID.poison.seconds * share));

/** The step the hero is at. */
export const raidStep = (run: RaidRun): RaidStep | undefined => run.steps[run.at];

function newFight(run: RaidRun, boss: boolean): RaidFight {
  const floor = RAIDS[run.raid]!.floor;
  const { attack, attackInterval, critChance, critMultiplier } = run.hero;
  const perSecond = afterBlock(attack, enemyBlock(floor)).times((1 + critChance * (critMultiplier - 1)) / attackInterval);
  const fixed = enemyMaxHp(floor).times(boss ? RAID.hp.boss : RAID.hp.monster);
  const fitted = perSecond.times(boss ? RAID.seconds.boss : RAID.seconds.monster);
  const mixed = Decimal.pow(10, (1 - RAID.heroShare) * fixed.log10() + RAID.heroShare * fitted.log10())
    .times(boss ? 1 : 1 + RAID.perSection.hp * raidSection(run));
  const hp = boss ? Decimal.max(mixed, perSecond.times(RAID.bossMinSeconds)).times(RAIDS[run.raid]!.gatekeeperHealth ?? 1) : mixed;
  return {
    enemyHp: hp, enemyMaxHp: hp, heroTimer: 0, enemyTimer: 0, elapsed: 0, landed: 0, haste: 0,
    arts: { cleave: { cooldown: 0 }, wind: { cooldown: 0 }, rush: { cooldown: 0 } },
    intro: boss ? RAID.spawn.boss + RAID.herald : RAID.spawn.monster, dying: 0, phase: 0, pause: 0, blow: null, nextBlow: boss ? RAID.blowEvery[0] / 2 : RAID.special.first, blows: 0, last: null,
  };
}

/** Walks on to the next step. */
export function raidOn(s: GameState): void {
  const run = s.raid.run;
  if (!run || run.phase !== 'march' || run.at >= run.steps.length - 1) return;
  run.at += 1;
  run.notice = '';
  const step = raidStep(run)!;
  if (RAIDS[run.raid]!.festering && step !== 'campfire' && step !== 'boss') breathe(run, 1);
  if (step === 'campfire') run.phase = 'campfire';
  else if (step === 'shop') {
    // Down in the deep the antidote is always among the flasks, and in the abyss the key. No flask is offered twice.
    const sure: PotionId | undefined = RAIDS[run.raid]!.festering ? 'antidote' : RAIDS[run.raid]!.chains ? 'key' : undefined;
    const offer = shuffled(COMMON_POTIONS.filter((id) => id !== sure)).slice(0, 3);
    if (sure) offer[2] = sure;
    run.shop = offer.map((id) => ({ id, sold: false }));
    run.phase = 'shop';
  } else if (step === 'shady') {
    run.wares = shuffled([...WARE_IDS]).slice(0, WARES_SHOWN).map((id) => ({ id, sold: false }));
    run.phase = 'shady';
  } else if (step === 'event') {
    run.event = rollRaidEvent(run.seen, RAIDS[run.raid]!.festering, RAIDS[run.raid]!.chains);
    run.seen = [...run.seen, run.event.title];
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
  addLog(s, outcome !== 'left' ? 'The raid was too much.' : RAIDS[run.raid]!.portal ? 'You unlocked the portal and returned home.' : 'You left the raid with your loot.');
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
  run.notice = `+${RAID.glint} Obols`;
  if (Math.random() < RAID.chest) {
    const found = potionsOf(run);
    run.found = found[Math.floor(Math.random() * found.length)]!;
    run.phase = 'loot';
  } else run.phase = 'march';
}

/** Takes health from the enemy. A gatekeeper is never pushed past the end of a phase. Reports whether the fight turned. */
function wound(s: GameState, run: RaidRun, damage: Decimal, crit: boolean, kind: HitEvent['kind'] = 'damage'): boolean {
  const fight = run.fight!;
  addHit(s, 'enemy', damage, crit, kind);
  fight.enemyHp = fight.enemyHp.minus(damage);
  const phases = raidPhases(run.raid);
  if (raidStep(run) === 'boss' && fight.phase < phases - 1) {
    const floor = fight.enemyMaxHp.times((phases - 1 - fight.phase) / phases);
    if (fight.enemyHp.lte(floor)) {
      fight.enemyHp = floor;
      fight.phase += 1;
      fight.pause = raidPause(run, fight.phase);
      fight.blow = null;
      fight.breaking = null;
      fight.burn = 0;
      fight.nextBlow = RAID.blowEvery[fight.phase]! * (RAIDS[run.raid]!.portal ? RAID.portal.often[fight.phase]! : 1) / 2;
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
export const raidFighting = (fight: RaidFight): boolean => !held && fight.intro <= 0 && fight.dying <= 0;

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
  run.phase === 'fight' && run.hero.arts.includes(id) && !chained(run, id) && raidFighting(run.fight!) && !run.fight!.bound && run.fight!.arts[id].cooldown <= 0 && run.fight!.pause <= 0;

/** Seconds a sword art takes to come back in a raid. */
export const raidCooldown = (run: RaidRun, id: ArtId): number => (id === 'wind' ? RAID.windCooldown : ARTS[id].cooldown) * (run.hero.cooldownFactor ?? 1);
/** Whether a sword art goes off on its own in raids. */
export const raidAuto = (s: GameState, id: ArtId): boolean => s.shop.owned.arts > 0 && !s.raid.manual.includes(id);
export function toggleRaidAuto(s: GameState, id: ArtId): void {
  s.raid.manual = s.raid.manual.includes(id) ? s.raid.manual.filter((other) => other !== id) : [...s.raid.manual, id];
}

export function useRaidArt(s: GameState, id: ArtId): void {
  const run = s.raid.run;
  if (!run || !raidArtReady(run, id)) return;
  const fight = run.fight!;
  const stats = raidStats(run);
  const bonus = BALANCE.artPower;
  fight.arts[id] = { cooldown: raidCooldown(run, id) };
  if (id === 'wind') heal(s, run, stats.maxHp.times(windShare(stats.artHeal ?? 0)), true);
  if (id === 'rush') fight.haste = 6 * bonus;
  if (id === 'cleave') strike(s, run, stats.attack.times(stats.cleaveMultiplier * bonus * (raidStep(run) === 'boss' ? BALANCE.cleaveBossShare : 1)));
}

export function drinkPotion(s: GameState, slot: number): void {
  const run = s.raid.run;
  const id = run?.potions[slot];
  if (!run || run.phase !== 'fight' || !id || chained(run, slotChain(slot)) || !raidFighting(run.fight!)) return;
  // A second of the same would be wasted while the first still works.
  if ((run.effects[id] ?? 0) > 0) return;
  takeFromShelf(run, slot);
  if (id === 'key') run.chains = [];
  else if (id === 'heal') heal(s, run, raidStats(run).maxHp.times(0.4), true);
  else if (id === 'antidote') {
    run.poison = 0;
    breathe(run, -RAID.spores.antidote);
  } else run.effects = { ...run.effects, [id]: POTIONS[id].seconds };
}

/** Throws a carried potion away, at any time: to make room. */
export function dropPotion(s: GameState, slot: number): void {
  const run = s.raid.run;
  if (!run || run.phase === 'over' || !run.potions[slot] || chained(run, slotChain(slot))) return;
  takeFromShelf(run, slot);
}

/** Takes the found potion, in place of another if every slot is full. */
export function takePotion(s: GameState, replace?: number): void {
  const run = s.raid.run;
  if (!run || run.phase !== 'loot' || !run.found) return;
  if (run.potions.length < RAID.potionSlots) run.potions = [...run.potions, run.found];
  else if (replace !== undefined && run.potions[replace] && !chained(run, slotChain(replace))) run.potions = run.potions.map((p, i) => (i === replace ? run.found! : p));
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

/** A boon for the rest of the run; more life comes as life. */
function giveBoon(run: RaidRun, id: string): void {
  const before = raidStats(run).maxHp;
  run.boons = [...run.boons, id];
  run.hp = run.hp.plus(raidStats(run).maxHp.minus(before));
}

export function buyWare(s: GameState, index: number): void {
  const run = s.raid.run;
  const item = run?.wares[index];
  const ware = item && WARES[item.id];
  if (!run || run.phase !== 'shady' || !item || !ware || item.sold || run.glint < ware.price) return;
  run.glint -= ware.price;
  giveBoon(run, item.id);
  run.wares = run.wares.map((other) => (other === item ? { ...item, sold: true } : other));
}

/** Walks away from either trader. */
export function leaveRaidShop(s: GameState): void {
  const run = s.raid.run;
  if (run?.phase !== 'shop' && run?.phase !== 'shady') return;
  run.wares = [];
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
    if (effect.type === 'spores') breathe(run, effect.amount);
    // It waits in the blood: it only runs while there is a fight.
    if (effect.type === 'poison') poison(run);
    if (effect.type === 'potion') {
      run.found = effect.id;
      run.phase = 'loot';
    }
    if (effect.type === 'boon' && BOONS.includes(effect.id) && buffDef(effect.id)) giveBoon(run, effect.id);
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
  run.notice = option.effects.length ? option.effects.map(describeRaid).join(' · ') : option.label === 'Move on' ? 'You walk away.' : 'Nothing happens.';
  // Last, with whatever else the choice has done to the hero already counted.
  if (option.effects.some((effect) => effect.type === 'fight')) {
    run.fight = newFight(run, false);
    run.phase = 'fight';
  }
}

export function raidRest(s: GameState): void {
  const run = s.raid.run;
  if (!run || run.phase !== 'campfire') return;
  run.hp = raidStats(run).maxHp;
  run.poison = 0;
  run.free = false;
  run.phase = 'march';
}

/** Instead of resting, in the abyss: the anvil strikes off every chain, and the night brings no healing. */
export function raidForge(s: GameState): void {
  const run = s.raid.run;
  if (!run || run.phase !== 'campfire' || !RAIDS[run.raid]!.chains) return;
  run.chains = [];
  run.free = false;
  run.notice = 'The chains fall from you on the anvil.';
  run.phase = 'march';
}

/** Instead of resting, in the deep: the spring takes all spores and poison off, and the night brings no healing. */
export function raidWash(s: GameState): void {
  const run = s.raid.run;
  if (!run || run.phase !== 'campfire' || !RAIDS[run.raid]!.festering) return;
  run.spores = 0;
  run.poison = 0;
  run.free = false;
  run.notice = 'The spring takes the spores with it.';
  run.phase = 'march';
}

/** The one curse left behind for nothing on the way deeper; the fire still waits after it. */
export function raidShed(s: GameState, id: string): void {
  const run = s.raid.run;
  const at = run?.curses.indexOf(id) ?? -1;
  if (!run || run.phase !== 'campfire' || !run.free || at < 0) return;
  run.curses = run.curses.filter((_, i) => i !== at);
  run.free = false;
  run.notice = `You leave ${curseDef(id)?.name ?? 'it'} behind at the gate.`;
}

/** Instead of resting: the smoke of grave sage takes one curse off the hero, and the night brings no healing. */
export function raidCleanse(s: GameState, id: string): void {
  const run = s.raid.run;
  const at = run?.curses.indexOf(id) ?? -1;
  // No sage grows in the deep: there the camp has its spring instead.
  if (!run || run.phase !== 'campfire' || at < 0 || RAIDS[run.raid]!.festering) return;
  run.curses = run.curses.filter((_, i) => i !== at);
  run.free = false;
  run.notice = `The smoke takes ${curseDef(id)?.name ?? 'it'} with it.`;
  run.phase = 'march';
}

/** Behind a fallen gatekeeper: on into the next raid, by its fire. */
export function goDeeper(s: GameState): void {
  const run = s.raid.run;
  if (!run || run.phase !== 'gate' || run.raid + 1 >= RAIDS.length) return;
  run.raid += 1;
  run.steps = raidPath();
  run.at = -1;
  // What the deep puts on the hero stays in it, and the next land begins at a fire.
  run.spores = 0;
  run.poison = 0;
  run.chains = [];
  run.free = run.curses.length > 0;
  run.notice = '';
  run.phase = 'campfire';
}

export function leaveWithLoot(s: GameState): void {
  const run = s.raid.run;
  if (run?.phase === 'gate') finish(s, run, 'left');
}

// ---- the gatekeeper's blows ----

/** What an answer given at `seconds` after the warning is worth, against the moment the blow lands. */
const graded = (off: number): Grade => (Math.abs(off) <= RAID.perfect ? 'perfect' : Math.abs(off) <= RAID.good ? 'good' : 'miss');
const worse = (a: Grade, b: Grade): Grade => (a === 'miss' || b === 'miss' ? 'miss' : a === 'good' || b === 'good' ? 'good' : 'perfect');

/** The moments at which a blow is answered. */
export const blowBeats = (raid: number, kind: number): number[] => RAIDS[raid]!.rhythms?.[kind] ?? [RAID.windUp];

/** Which of the four monsters of a raid stands at this step. */
export const raidMonster = (run: RaidRun): number => Math.max(0, run.at) % 4;
/** The beats of a blow that are held and let go rather than pressed, by their place in it. */
export const raidHolds = (run: RaidRun, kind: number): number[] => (raidStep(run) === 'boss' ? RAIDS[run.raid]!.holds?.[kind] ?? [] : []);
/** The moments of a blow of the current fight. */
export const raidBeats = (run: RaidRun, kind: number): number[] => (raidStep(run) === 'boss' ? blowBeats(run.raid, kind) : MONSTER_BEATS[raidMonster(run)]!);

/** A key or button goes down, `seconds` after the warning appeared. The first answer counts: hammering the key gains
 * nothing.
 */
export function pressBlow(s: GameState, seconds: number): void {
  const run = s.raid.run;
  const blow = run?.fight?.blow;
  if (!run || !blow || blow.grade) return;
  // A held beat only begins here; it is judged as it is let go.
  if (raidHolds(run, blow.kind).includes(blow.hit)) return void (blow.pressed ??= seconds);
  // Each press is for the next beat; one that misses it ends the whole answer.
  answered(blow, graded(seconds - raidBeats(run, blow.kind)[blow.hit]!), raidBeats(run, blow.kind).length);
}

/** The key or button comes up again; only a held beat cares. */
export function releaseBlow(s: GameState, seconds: number): void {
  const run = s.raid.run;
  const blow = run?.fight?.blow;
  if (!run || !blow || blow.grade || blow.pressed === null) return;
  const beats = raidBeats(run, blow.kind);
  // Held for too short a time is no holding at all.
  const grade = seconds - blow.pressed < RAID.holdLeast ? 'miss' : graded(seconds - beats[blow.hit]!);
  blow.pressed = null;
  answered(blow, grade, beats.length);
}

/** One beat more is answered; the whole answer is as good as its weakest beat. */
function answered(blow: NonNullable<RaidFight['blow']>, grade: Grade, beats: number): void {
  blow.worst = worse(blow.worst, grade);
  blow.hit += 1;
  if (grade === 'miss' || blow.hit === beats) blow.grade = blow.worst;
}

function land(s: GameState, run: RaidRun): void {
  const fight = run.fight!;
  const blow = fight.blow!;
  const grade = blow.grade ?? 'miss';
  fight.blow = null;
  fight.last = grade;
  if (grade === 'perfect') return addHit(s, 'hero', new Decimal(0), false, 'miss');
  const festering = !!RAIDS[run.raid]!.festering;
  // The blow is worked out before what it leaves behind.
  const stats = raidStats(run);
  if (festering) {
    poison(run, grade === 'good' ? 0.5 : 1);
    if (grade === 'miss' && raidStep(run) === 'boss') breathe(run, RAID.spores.blow);
  }
  if (RAIDS[run.raid]!.chains && grade === 'miss') shackle(run);
  if (raidStep(run) !== 'boss') {
    // A special attack weighs as much as a few of the monster's ordinary hits.
    const hit = Decimal.max(afterBlock(raidEnemyAttack(run), stats.block), stats.maxHp.times(RAIDS[run.raid]!.monsterBite ?? 0)).times(stats.damageTaken);
    return hurt(s, run, hit.times((festering ? RAID.spores.hits : RAID.special.hits) * (grade === 'good' ? RAID.goodShare : 1)));
  }
  const share = RAID.blows[blow.kind]! * (grade === 'good' ? RAID.goodShare : 1) * stats.damageTaken * (stats.bossWard ?? 1) * raidToll(run);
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

/** Whether a portal's keeper is in their last phase, where the powers of the two before them return. */
export const echoes = (run: RaidRun): boolean => raidStep(run) === 'boss' && !!RAIDS[run.raid]!.portal && run.fight?.phase === 3;

/**
 * The Bellwarden rings for the living: the more life the hero holds, the harder they strike, and they grow gentler as it
 * runs out. So nobody sits out this fight at full health. 1 in every other fight.
 */
export function raidToll(run: RaidRun): number {
  // The last phase of a portal's keeper calls the bell back.
  if (raidStep(run) !== 'boss' || (run.raid !== 0 && !echoes(run))) return 1;
  const share = Math.max(0, Math.min(1, run.hp.div(raidStats(run).maxHp).toNumber()));
  const { empty, half, full } = RAID.toll;
  return share < 0.5 ? empty + (half - empty) * share * 2 : half + (full - half) * (share - 0.5) * 2;
}

/** What the enemy of the current fight hits for right now, before the hero's block. */
export function raidEnemyAttack(run: RaidRun): Decimal {
  const boss = raidStep(run) === 'boss';
  const floor = RAIDS[run.raid]!.floor;
  return enemyDamage(floor).times(
    (boss ? RAID.damage.boss : RAID.damage.monster * (1 + RAID.perSection.damage * raidSection(run))) * fightGrowth(run.fight!.elapsed, boss ? RAID.bossGrowthSeconds : RAID.growthSeconds) * bossRamp(floor),
  );
}

/** How long nobody strikes while the gatekeeper changes into its `phase` (1 being its second shape). */
export const raidPause = (run: RaidRun, phase: number): number => (RAIDS[run.raid]!.pauses ?? RAID.phasePause)[phase - 1]!;

/** Advances the current raid fight by `dt` seconds. HP only regenerates here. */
/**
 * While the story of a fight is being told, nothing is struck: the enemy is still `lurking` and does not rise, or it has
 * `risen` and waits. A gatekeeper's story is `telling`: they rise, and their name is only shown once it is over. Only the
 * screen holds it, so it is no part of the run: without a screen, as in the simulation,
 * fights begin at once.
 */
let held: '' | 'lurking' | 'risen' | 'telling' = '';
export const holdRaid = (as: typeof held): void => void (held = as);

export function raidTick(s: GameState, dt: number): void {
  const run = s.raid.run;
  if (!run || run.phase !== 'fight') return;
  const fight = run.fight!;
  if (held === 'lurking') return;
  if (fight.intro > 0) {
    fight.intro = Math.max(held === 'telling' ? RAID.herald : 0, fight.intro - dt);
    return;
  }
  if (held) return;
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
  const shed = Math.floor(fight.elapsed / RAID.spores.bossEvery);
  fight.elapsed += dt;
  if (boss && (RAIDS[run.raid]!.festering || echoes(run)) && Math.floor(fight.elapsed / RAID.spores.bossEvery) > shed) breathe(run, 1);
  if (run.poison > 0) {
    // It bites once a second.
    const before = Math.ceil(run.poison - 1e-6);
    run.poison = Math.max(0, run.poison - dt);
    const bites = before - Math.ceil(run.poison - 1e-6);
    if (bites > 0) {
      hurt(s, run, maxHp.times(RAID.poison.perSecond * bites));
      if (run.fight !== fight) return;
    }
  }
  fight.haste = Math.max(0, fight.haste - dt);
  for (const id of Object.keys(run.effects) as PotionId[]) run.effects[id] = Math.max(0, run.effects[id]! - dt);

  for (const id of run.hero.arts) {
    const art = fight.arts[id];
    art.cooldown = Math.max(0, art.cooldown - dt);
    if (art.cooldown > 0 || !raidAuto(s, id)) continue;
    if (id === 'wind' && !windFits(run.hp, maxHp, artHeal ?? 0)) continue;
    useRaidArt(s, id);
    if (fight.dying > 0 || fight.pause > 0) return;
  }

  const stats = raidStats(run);
  const floor = RAIDS[run.raid]!.floor;
  if (fight.breaking) {
    fight.breaking.time += dt;
    if (fight.breaking.time >= RAID.chainSeconds - 0.001) {
      const open = fight.breaking.id;
      run.chains = run.chains.filter((id) => id !== open);
      fight.breaking = null;
    }
  } else if (!fight.bound) fight.heroTimer += dt;
  if (fight.bound) {
    const phase = fight.enemyMaxHp.div(raidPhases(run.raid));
    fight.enemyHp = Decimal.min(phase, fight.enemyHp.plus(phase.times(RAID.bind.heal * dt)));
  }
  if (fight.burn && run.hero.soul && !fight.bound) {
    fight.burnTimer = (fight.burnTimer ?? 0) + dt;
    if (fight.burnTimer >= BURN_TICK - 0.001) {
      fight.burnTimer -= BURN_TICK;
      fight.burn -= 1;
      if (wound(s, run, afterBlock(stats.attack.times(run.hero.soul.burn * BURN_TICK), enemyBlock(floor)), false, 'burn')) return;
    }
  }
  if (fight.heroTimer >= stats.attackInterval && !fight.bound) {
    fight.heroTimer -= stats.attackInterval;
    if (strike(s, run, stats.attack)) return;
  }

  if (fight.blow) {
    fight.blow.elapsed += dt;
    const { elapsed, grade, hit, kind } = fight.blow;
    const beats = raidBeats(run, kind);
    // A missed beat lets the blow fall at once. Otherwise a press may come a little late.
    const due = grade === 'miss' ? 0 : grade ? beats.at(-1)! : (beats[hit] ?? RAID.windUp) + RAID.good;
    if (elapsed >= due - 0.001) land(s, run);
    // While it winds up, it does not strike; only a portal's keeper has hands enough for both.
    if (run.fight !== fight || !boss || !RAIDS[run.raid]!.portal) return;
  } else if (!fight.bound) {
    fight.nextBlow -= dt;
    if (fight.nextBlow <= 0) {
      if (echoes(run)) {
        if ((fight.unbound ?? 0) >= RAID.bind.every) {
          fight.bound = RAID.bind.presses;
          fight.unbound = 0;
          fight.breaking = null;
          return;
        }
        fight.unbound = (fight.unbound ?? 0) + 1;
      }
      // A monster has the one; a gatekeeper brings one more into the round with each phase.
      fight.blow = { id: fight.blows + 1, kind: boss ? fight.blows % (fight.phase + 1) : 0, elapsed: 0, pressed: null, hit: 0, worst: 'perfect', grade: null };
      fight.blows += 1;
      fight.nextBlow = boss ? RAID.blowEvery[fight.phase]! * (RAIDS[run.raid]!.portal ? RAID.portal.often[fight.phase]! : 1) : RAID.special.every;
      return;
    }
  }

  fight.enemyTimer += dt * (boss ? RAID.bossHaste[fight.phase]! : 1) * (fight.blow ? RAID.portal.pace : 1);
  if (fight.enemyTimer < BALANCE.enemyAttackInterval) return;
  fight.enemyTimer -= BALANCE.enemyAttackInterval;
  const evade = Math.min(boss ? BALANCE.bossMaxMiss : 1, missChance(stats.evasion, enemyAccuracy(floor)));
  run.enemyMissMeter += evade + (1 - evade) * stats.dodge;
  if (run.enemyMissMeter >= 1) {
    run.enemyMissMeter -= 1;
    addHit(s, 'hero', new Decimal(0), false, 'miss');
    return;
  }
  const blocked = afterBlock(raidEnemyAttack(run), stats.block);
  // Potions and wards still soften the least bite; block does not.
  const bitten = Decimal.max(blocked, stats.maxHp.times(boss ? RAID.bossBite : (RAIDS[run.raid]!.monsterBite ?? 0)));
  hurt(s, run, bitten.times(stats.damageTaken * (boss ? (stats.bossWard ?? 1) * raidToll(run) : 1)));
  if (run.fight === fight && fight.dying <= 0 && !fight.bound && stats.counter) strike(s, run, stats.attack.times(stats.counter));
}
