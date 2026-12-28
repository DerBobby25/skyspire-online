/** Dungeon runs: a map of rooms, idle fights with carried-over HP, and buffs for this run only. */
import { BURN_TICK, BURN_TICKS, soulOf, type SoulPower } from './souls';
import Decimal from 'break_infinity.js';
import {
  BALANCE, afterBlock, bossRamp, enemyAccuracy, fightGrowth, enemyBlock, enemyDamage, enemyEvasion, enemyMaxHp, killCoins, killXp, missChance, xpToNext, healPerSecond } from './balance';
import { offerBuffs, power, buffDef, type OwnedBuff } from './dungeonBuffs';
import { GLINT, describe, rollEvent, rollShop, type DungeonEvent, type Effect, type ShopItem } from './dungeonEvents';
import { generateMap, type Room, type RoomKind } from './dungeonMap';
import { noteDungeon } from './history';
import { addLog, ARTS, gainXp, windFits, windShare } from './engine';
import type { ArtId } from './skills';
import type { ArtState, GameState, HitEvent } from './state';
import { computeStats } from './stats';

export const DUNGEON = {
  cooldownMs: 20 * 60 * 1000,
  /** What a victory is worth: coins as seconds of farming, XP as level-ups at most. */
  first: { coinSeconds: 3 * 60, xpSeconds: 30 * 60, levels: 8 },
  repeat: { coinSeconds: 60, xpSeconds: 10 * 60, levels: 2 },
  /** Seconds after which an enemy hits twice as hard as at the start. The boss, which lasts longer, grows more slowly. */
  growthSeconds: 60,
  bossGrowthSeconds: 75,
  /** Enemy strength relative to a tower monster of the dungeon's floor. */
  hp: { monster: 12, elite: 25, boss: 75 },
  damage: { monster: 1.8, elite: 2.5, boss: 2.9 },
  /** Every row deeper, enemies gain this much, compounding, to keep up with the buffs collected on the way. */
  hpPerRow: 1.08,
  damagePerRow: 1.045,
  /** How many floors above the enemies' own a hero should be to have good chances; shown in the lobby. */
  recommendedExtra: 6,
  /** How much of the tier factor goes into enemy health and into enemy damage, as exponents. */
  tierHpShare: 0.5,
  tierDamageShare: 0.25,
  /** The higher the tier factor, the faster the enemies grow: the exponent it divides the time by. */
  tierEnrageShare: 0.8,
};

/**
 * Higher dungeons need stronger enemies, because late heroes gain more from buffs than early ones.
 * The factor is split over health, damage and a faster growth (see the shares above), so fights do not drag.
 * The curve bends upwards and climbs steeply over the last twenty floors, so win rates stay level.
 */
export const tierFactor = (tier: number): number => {
  // The first dungeon is the way in, so its enemies are frailer, and the second gets no surcharge yet.
  if (tier <= 10) return 0.7;
  if (tier <= 20) return 1;
  const t = Math.min(tier, 100);
  return 1 + (t - 10) / 180 + 0.4 * ((t - 10) / 90) ** 2 + 1.7 * Math.max(0, (t - 80) / 20);
};

/** The hero's values, frozen on entry. */
export interface Hero {
  attack: Decimal;
  maxHp: Decimal;
  block: Decimal;
  attackInterval: number;
  critChance: number;
  critMultiplier: number;
  evasion: number;
  accuracy: number;
  damageTaken: number;
  regen: number;
  /** Missing in runs started before relics could ward. */
  bossWard?: number;
  cleaveMultiplier: number;
  coinMultiplier: Decimal;
  xpMultiplier: number;
  arts: ArtId[];
  /** Skill effects. Runs started before the skill tree have none. */
  sureHit?: boolean;
  bossDamage?: number;
  /** Missing in runs started before souls had powers. */
  soul?: SoulPower;
  counter?: number;
  execute?: number;
  opener?: number;
  lastStand?: number;
  rhythm?: number;
  leech?: number;
  revive?: number;
  artHeal?: number;
  cooldownFactor?: number;
}

export interface DungeonFight {
  burn?: number;
  burnTimer?: number;
  enemyHp: Decimal;
  enemyMaxHp: Decimal;
  heroTimer: number;
  /** The Undying keystone already saved the hero in this fight. */
  saved?: boolean;
  enemyTimer: number;
  elapsed: number;
  /** Hits that landed, for effects that count them. */
  landed: number;
  haste: number;
  arts: Record<ArtId, ArtState>;
}

export interface Result {
  won: boolean;
  first: boolean;
  coins: Decimal;
  xp: Decimal;
}

export interface Run {
  /** The tower floor that unlocks this dungeon. */
  tier: number;
  hero: Hero;
  rooms: Room[];
  /** Room the hero is in or has just finished; null before the first. */
  at: number | null;
  phase: 'map' | 'fight' | 'reward' | 'shop' | 'event' | 'campfire' | 'over';
  /** Money that only exists in this run. */
  glint: number;
  curses: string[];
  shop: ShopItem[];
  event: DungeonEvent | null;
  /** What just happened, shown above the map. */
  notice: string;
  hp: Decimal;
  buffs: OwnedBuff[];
  fight: DungeonFight | null;
  /** Buffs to pick from after a won fight. */
  choices: string[];
  revived: boolean;
  critMeter: number;
  heroMissMeter: number;
  enemyMissMeter: number;
  result: Result | null;
}

export interface DungeonProgress {
  run: Run | null;
  /** The souls offered to the chalice, by their dungeons' floors. */
  offered: number[];
  /** Tiers beaten at least once. */
  cleared: number[];
  /** Per tier, the time (ms since 1970) its cooldown ends. */
  readyAt: Record<number, number>;
}

export const newDungeonProgress = (): DungeonProgress => ({ run: null, offered: [], cleared: [], readyAt: {} });

/** True while a run is going on; the tower stands still then. */
export const inDungeon = (s: GameState): boolean => s.dungeon.run !== null && s.dungeon.run.phase !== 'over';

/** One dungeon every 10 floors up to 100, then every 50. */
export function unlockedTiers(highestFloor: number): number[] {
  const tiers: number[] = [];
  for (let tier = 10; tier <= highestFloor; tier += tier < 100 ? 10 : 50) tiers.push(tier);
  return tiers;
}

export const nextTier = (highestFloor: number): number => {
  let tier = 10;
  while (tier <= highestFloor) tier += tier < 100 ? 10 : 50;
  return tier;
};

/** The floor whose strength a dungeon asks for: 13, 25, 37, ... and from 100 on 21 more. */
export const difficultyFloor = (tier: number): number => Math.round(tier <= 100 ? tier * 1.2 + 1 : tier + 21);

export const cooldownLeft = (s: GameState, tier: number, now: number): number =>
  Math.max(0, (s.dungeon.readyAt[tier] ?? 0) - now);

export function canEnter(s: GameState, tier: number, now: number): boolean {
  // Not while a boss is fought: it would wait, wounded, until the dungeon is over.
  // Nor in the middle of a raid.
  return !inDungeon(s) && (s.raid.run === null || s.raid.run.phase === 'over') && !s.fight.isBoss && unlockedTiers(s.highestFloor).includes(tier) && cooldownLeft(s, tier, now) === 0;
}

export function snapshot(s: GameState): Hero {
  // Without haste, which belongs to the fight in the tower.
  const stats = computeStats({ ...s, haste: 0 });
  return {
    attack: stats.attack,
    maxHp: stats.maxHp,
    block: stats.block,
    attackInterval: stats.attackInterval,
    critChance: stats.critChance,
    critMultiplier: stats.critMultiplier,
    evasion: stats.evasion,
    accuracy: stats.accuracy,
    damageTaken: stats.damageTaken,
    regen: stats.regen,
    bossWard: stats.bossWard,
    cleaveMultiplier: stats.cleaveMultiplier,
    sureHit: stats.sureHit,
    bossDamage: stats.bossDamage,
    counter: stats.counter,
    execute: stats.execute,
    opener: stats.opener,
    lastStand: stats.lastStand,
    rhythm: stats.rhythm,
    leech: stats.leech,
    revive: stats.revive,
    artHeal: stats.artHeal,
    cooldownFactor: stats.cooldownFactor,
    soul: stats.soul,
    coinMultiplier: stats.coinMultiplier,
    xpMultiplier: stats.xpMultiplier,
    arts: (Object.keys(ARTS) as ArtId[]).filter((id) => (s.skills[id] ?? 0) > 0),
  };
}

export function enterDungeon(s: GameState, tier: number, now: number): void {
  if (!canEnter(s, tier, now)) return;
  const hero = snapshot(s);
  s.dungeon.run = {
    tier, hero, rooms: generateMap(), at: null, phase: 'map', hp: hero.maxHp, buffs: [], fight: null,
    choices: [], glint: 0, curses: [], shop: [], event: null, notice: '', revived: false, critMeter: 0, heroMissMeter: 0, enemyMissMeter: 0, result: null,
  };
  addLog(s, `Entered the dungeon of floor ${tier}.`);
}

/** The hero's values with the run's buffs applied. */
export function runStats(run: Run) {
  const { hero } = run;
  const p = (id: string) => power(run.buffs, id);
  const c = (id: string) => run.curses.filter((curse) => curse === id).length;
  return {
    ...hero,
    attack: hero.attack.times((1 + 0.25 * p('edge')) * (1 + 0.2 * p('titan')) * (1 + 0.6 * p('berserk')) * 0.85 ** c('dull')),
    maxHp: hero.maxHp.times((1 + 0.4 * p('heart')) * (1 + 0.75 * p('titan')) * 0.85 ** c('frail')),
    attackInterval:
      hero.attackInterval / (1 + 0.15 * p('quick') + 0.2 * p('berserk')) / 0.88 ** c('slow') / ((run.fight?.haste ?? 0) > 0 ? 2 : 1),
    critChance: Math.min(1, hero.critChance + 0.12 * p('instinct')),
    critMultiplier: Math.max(1, hero.critMultiplier + 0.4 * p('savage') + 0.5 * p('rhythm') - 0.4 * c('blunt')),
    damageTaken: hero.damageTaken * 0.88 ** p('skin') * 1.12 ** c('exposed'),
    dodge: 1 - Math.pow(0.88, p('blur')),
    regen: hero.regen + 0.01 * p('mending'),
  };
}

export const currentRoom = (run: Run): Room | undefined => run.rooms.find((r) => r.id === run.at);

/** Rooms that can be walked into next. */
export function reachable(run: Run): number[] {
  if (run.phase !== 'map') return [];
  return currentRoom(run)?.next ?? run.rooms.filter((r) => r.row === 0).map((r) => r.id);
}

/** How much stronger the enemies of a map row are than those of the first. */
/** How a dungeon's extra strength splits up. In the easier first dungeon enemies also hit more softly. */
export const tierScale = (tier: number): { hp: number; damage: number } => {
  const factor = tierFactor(tier);
  return factor <= 1 ? { hp: factor, damage: tier <= 10 ? 0.9 : 1 } : { hp: factor ** DUNGEON.tierHpShare, damage: factor ** DUNGEON.tierDamageShare };
};

export const depthFactor = (row: number) => ({ hp: DUNGEON.hpPerRow ** row, damage: DUNGEON.damagePerRow ** row });

export const growthSpan = (kind: RoomKind | undefined, tier: number): number =>
  (kind === 'boss' ? DUNGEON.bossGrowthSeconds : DUNGEON.growthSeconds) / Math.max(1, tierFactor(tier)) ** DUNGEON.tierEnrageShare;

/** What the enemy of the current fight hits for right now, before the hero's block. */
export function dungeonEnemyAttack(run: Run): Decimal {
  const { kind, row } = currentRoom(run)!;
  const floor = run.tier;
  return enemyDamage(floor).times(
    DUNGEON.damage[kind as keyof typeof DUNGEON.damage] * depthFactor(row).damage * tierScale(run.tier).damage *
      fightGrowth(run.fight!.elapsed, growthSpan(kind, run.tier)) * bossRamp(floor),
  );
}

type FightKind = 'monster' | 'elite' | 'boss';

function newDungeonFight(run: Run, kind: FightKind): DungeonFight {
  const hp = enemyMaxHp(difficultyFloor(run.tier)).times(DUNGEON.hp[kind] * tierScale(run.tier).hp * depthFactor(currentRoom(run)!.row).hp);
  const idle = (): ArtState => ({ cooldown: 0 });
  return {
    enemyHp: hp, enemyMaxHp: hp, heroTimer: 0, enemyTimer: 0, elapsed: 0, landed: 0, haste: 0,
    arts: { cleave: idle(), wind: idle(), rush: idle() },
  };
}

export function enterRoom(s: GameState, id: number): void {
  const run = s.dungeon.run;
  if (!run || !reachable(run).includes(id)) return;
  run.at = id;
  run.notice = '';
  const room = currentRoom(run)!;
  if (room.kind === 'campfire') run.phase = 'campfire';
  else if (room.kind === 'shop') {
    run.shop = rollShop(run.buffs);
    run.phase = 'shop';
  } else if (room.kind === 'event') {
    run.event = rollEvent(run.buffs);
    run.phase = 'event';
  } else {
    run.fight = newDungeonFight(run, room.kind);
    run.phase = 'fight';
  }
}

function addHit(s: GameState, target: HitEvent['target'], amount: Decimal, crit = false, kind: HitEvent['kind'] = 'damage'): void {
  s.hits = [...s.hits.slice(-11), { target, kind, amount, crit }];
}

function heal(s: GameState, run: Run, amount: Decimal, shown: boolean): void {
  const healed = Decimal.min(runStats(run).maxHp.minus(run.hp), amount);
  if (healed.lte(0)) return;
  run.hp = run.hp.plus(healed);
  if (shown) addHit(s, 'hero', healed, false, 'heal');
}

/**
 * Rewards follow what the hero would earn farming the dungeon's floor for a while.
 * XP is also capped in level-ups, because overkill makes farming weak floors worth far too much.
 */
export const reward = (run: Run, first: boolean, level: number): { coins: Decimal; xp: Decimal } =>
  farmReward(run.hero, difficultyFloor(run.tier), level, first ? DUNGEON.first : DUNGEON.repeat);

export function farmReward(hero: Hero, floor: number, level: number, { coinSeconds, xpSeconds, levels }: typeof DUNGEON.first) {
  const { attack, attackInterval, coinMultiplier, xpMultiplier } = hero;
  const perHit = attack.div(enemyMaxHp(floor)).toNumber();
  const kills = perHit >= 1 ? Math.min(BALANCE.maxOverkill, Math.floor(perHit) + 1) : 1 / Math.ceil(1 / Math.max(perHit, 0.1));
  const perSecond = kills / attackInterval;
  let cap = new Decimal(0);
  for (let i = 0; i < levels; i++) cap = cap.plus(xpToNext(level + i));
  return {
    coins: killCoins(floor).times(coinMultiplier).times(perSecond * coinSeconds).floor(),
    xp: Decimal.min(killXp(floor).times(xpMultiplier * perSecond * xpSeconds).floor(), cap.ceil()),
  };
}

function finish(s: GameState, run: Run, won: boolean, now: number): void {
  const first = won && !s.dungeon.cleared.includes(run.tier);
  let gained = { coins: new Decimal(0), xp: new Decimal(0) };
  if (won) {
    gained = reward(run, first, s.level);
    s.coins = s.coins.plus(gained.coins);
    gainXp(s, gained.xp);
    if (first) {
      s.dungeon.cleared = [...s.dungeon.cleared, run.tier];
      const soul = soulOf(run.tier);
      if (soul) addLog(s, `The soul of ${soul.boss} is yours.`);
    }
  }
  noteDungeon(s, run.tier, won, currentRoom(run)?.row ?? 0, run.hp.div(runStats(run).maxHp).toNumber());
  run.result = { won, first, ...gained };
  run.phase = 'over';
  run.fight = null;
  s.dungeon.readyAt = { ...s.dungeon.readyAt, [run.tier]: now + DUNGEON.cooldownMs };
  addLog(s, won ? `Dungeon of floor ${run.tier} cleared!` : `The dungeon of floor ${run.tier} was too much.`);
}

export function abandonRun(s: GameState, now: number): void {
  const run = s.dungeon.run;
  if (run && run.phase !== 'over') finish(s, run, false, now);
}

/** Leaves the result screen. */
export function closeRun(s: GameState): void {
  if (s.dungeon.run?.phase === 'over') s.dungeon.run = null;
}

/** What skills and souls add to a hit that landed, in a dungeon or a raid. */
export function skillDamage(
  damage: Decimal,
  stats: Hero,
  fight: { enemyHp: Decimal; enemyMaxHp: Decimal; landed: number },
  hp: Decimal,
  boss: boolean,
): Decimal {
  if (boss) damage = damage.times(1 + (stats.bossDamage ?? 0));
  if (fight.enemyHp.lt(fight.enemyMaxHp.times(0.35))) damage = damage.times(1 + (stats.execute ?? 0));
  if (fight.enemyHp.eq(fight.enemyMaxHp)) damage = damage.times(1 + (stats.opener ?? 0));
  if (hp.lt(stats.maxHp.times(0.5))) damage = damage.times(1 + (stats.lastStand ?? 0));
  if (fight.landed % 5 === 0) damage = damage.times(1 + (stats.rhythm ?? 0));
  if (stats.soul && fight.landed % 5 === 0) damage = damage.times(stats.soul.chain);
  return damage;
}

/** Deals damage and reports whether it won the fight. */
function strike(s: GameState, run: Run, damage: Decimal, now: number): boolean {
  const fight = run.fight!;
  const stats = runStats(run);
  const floor = difficultyFloor(run.tier);
  run.heroMissMeter += stats.sureHit ? 0 : missChance(enemyEvasion(floor), stats.accuracy);
  if (run.heroMissMeter >= 1) {
    run.heroMissMeter -= 1;
    addHit(s, 'enemy', new Decimal(0), false, 'miss');
    return false;
  }
  fight.landed += 1;
  run.critMeter += stats.critChance;
  let crit = run.critMeter >= 1;
  if (crit) run.critMeter -= 1;
  if (power(run.buffs, 'rhythm') && fight.landed % 3 === 0) crit = true;
  if (crit) damage = damage.times(stats.critMultiplier);
  const opener = power(run.buffs, 'opener');
  if (opener && fight.landed === 1) damage = damage.times(4 * opener);
  if (fight.enemyHp.lt(fight.enemyMaxHp.times(0.35))) damage = damage.times(1 + power(run.buffs, 'executioner'));
  damage = skillDamage(damage, stats, fight, run.hp, currentRoom(run)!.kind === 'boss');
  const soul = stats.soul;
  const healing = currentRoom(run)!.kind === 'boss' ? BALANCE.bossHealShare : 1;
  if (stats.leech) heal(s, run, stats.maxHp.times(stats.leech * healing), false);
  if (crit && soul?.blood) heal(s, run, stats.maxHp.times(soul.blood * healing), false);
  if (crit && soul?.burn) fight.burn = BURN_TICKS;
  if (soul?.freezeEvery && fight.landed % soul.freezeEvery === 0) fight.enemyTimer -= BALANCE.enemyAttackInterval;
  damage = afterBlock(damage, enemyBlock(floor));
  addHit(s, 'enemy', damage, crit);
  fight.enemyHp = fight.enemyHp.minus(damage);
  const vampire = power(run.buffs, 'vampire');
  if (vampire) heal(s, run, stats.maxHp.times(0.02 * vampire), false);
  if (fight.enemyHp.gt(0)) return false;
  winRoom(s, run, now);
  return true;
}

function winRoom(s: GameState, run: Run, now: number): void {
  const { kind } = currentRoom(run)!;
  heal(s, run, runStats(run).maxHp.times(0.08 * power(run.buffs, 'rations') + (run.hero.soul?.devour ?? 0)), true);
  if (kind === 'boss') return finish(s, run, true, now);
  run.fight = null;
  const glint = GLINT[kind === 'elite' ? 'elite' : 'monster'];
  run.glint += glint;
  run.notice = `+${glint} Glint`;
  run.choices = offerBuffs(run.buffs, kind === 'elite');
  run.phase = 'reward';
}

/** Adds a buff; extra max HP arrives filled. */
function gainBuff(run: Run, id: string): void {
  const before = runStats(run).maxHp;
  run.buffs = [...run.buffs, { id, plus: false }];
  run.hp = run.hp.plus(runStats(run).maxHp.minus(before));
}

export function chooseBuff(s: GameState, id: string): void {
  const run = s.dungeon.run;
  if (!run || run.phase !== 'reward' || !run.choices.includes(id) || !buffDef(id)) return;
  gainBuff(run, id);
  run.choices = [];
  run.phase = 'map';
}

export function buyItem(s: GameState, index: number): void {
  const run = s.dungeon.run;
  const item = run?.shop[index];
  if (!run || run.phase !== 'shop' || !item || item.sold || run.glint < item.price) return;
  run.glint -= item.price;
  gainBuff(run, item.id);
  run.shop = run.shop.map((other) => (other === item ? { ...item, sold: true } : other));
}

export function leaveShop(s: GameState): void {
  const run = s.dungeon.run;
  if (run?.phase !== 'shop') return;
  run.shop = [];
  run.phase = 'map';
}

/** An option that costs more Glint than there is cannot be taken. */
export const canChoose = (run: Run, effects: Effect[]): boolean =>
  effects.every((e) => e.type !== 'glint' || run.glint + e.amount >= 0);

function apply(run: Run, effect: Effect): void {
  if (effect.type === 'buff') gainBuff(run, effect.id);
  if (effect.type === 'glint') run.glint += effect.amount;
  if (effect.type === 'curse') {
    run.curses = [...run.curses, effect.id];
    run.hp = Decimal.min(run.hp, runStats(run).maxHp);
  }
  if (effect.type === 'hp') {
    const { maxHp } = runStats(run);
    // Events wound but never kill: only fights end a run.
    run.hp = Decimal.max(Decimal.min(maxHp, run.hp.plus(maxHp.times(effect.share))), Decimal.min(run.hp, 1));
  }
}

export function chooseOption(s: GameState, index: number): void {
  const run = s.dungeon.run;
  const option = run?.event?.options[index];
  if (!run || run.phase !== 'event' || !option || !canChoose(run, option.effects)) return;
  for (const effect of option.effects) apply(run, effect);
  run.notice = option.effects.length ? option.effects.map(describe).join(' · ') : 'You walk away.';
  run.event = null;
  run.phase = 'map';
}

export function rest(s: GameState): void {
  const run = s.dungeon.run;
  if (!run || run.phase !== 'campfire') return;
  run.hp = runStats(run).maxHp;
  run.phase = 'map';
}

export function upgradeBuff(s: GameState, index: number): void {
  const run = s.dungeon.run;
  if (!run || run.phase !== 'campfire' || !run.buffs[index] || run.buffs[index].plus) return;
  const before = runStats(run).maxHp;
  run.buffs = run.buffs.map((b, i) => (i === index ? { ...b, plus: true } : b));
  run.hp = run.hp.plus(runStats(run).maxHp.minus(before));
  run.phase = 'map';
}

export function dungeonArtReady(run: Run, id: ArtId): boolean {
  return run.phase === 'fight' && run.hero.arts.includes(id) && run.fight!.arts[id].cooldown <= 0;
}

export function useDungeonArt(s: GameState, id: ArtId, now: number): void {
  const run = s.dungeon.run;
  if (!run || !dungeonArtReady(run, id)) return;
  const fight = run.fight!;
  const stats = runStats(run);
  const bonus = BALANCE.artPower;
  fight.arts[id] = { cooldown: ARTS[id].cooldown * (stats.cooldownFactor ?? 1) };
  if (id === 'wind') heal(s, run, stats.maxHp.times(windShare(stats.artHeal ?? 0)), true);
  if (id === 'rush') fight.haste = 6 * bonus;
  if (id === 'cleave') strike(s, run, stats.attack.times(stats.cleaveMultiplier * bonus * (currentRoom(run)!.kind === 'boss' ? BALANCE.cleaveBossShare : 1)), now);
}

/** Advances the current dungeon fight by `dt` seconds. HP only regenerates here. */
export function dungeonTick(s: GameState, dt: number, now: number): void {
  const run = s.dungeon.run;
  if (!run || run.phase !== 'fight') return;
  const fight = run.fight!;
  const { maxHp, regen, artHeal } = runStats(run);
  const bossRoom = currentRoom(run)!.kind === 'boss';
  if (!run.hp.eq(maxHp)) run.hp = Decimal.min(maxHp, run.hp.plus(healPerSecond(maxHp, regen).times(dt * (bossRoom ? BALANCE.bossHealShare : 1))));
  fight.elapsed += dt;
  fight.haste = Math.max(0, fight.haste - dt);

  for (const id of run.hero.arts) {
    const art = fight.arts[id];
    art.cooldown = Math.max(0, art.cooldown - dt);
    if (art.cooldown > 0 || !s.autoArts) continue;
    if (id === 'wind' && !windFits(run.hp, maxHp, artHeal ?? 0)) continue;
    useDungeonArt(s, id, now);
    if (run.fight !== fight) return;
  }

  const stats = runStats(run);
  const floor = difficultyFloor(run.tier);
  fight.heroTimer += dt;
  fight.enemyTimer += dt;
  if (fight.burn && run.hero.soul) {
    fight.burnTimer = (fight.burnTimer ?? 0) + dt;
    if (fight.burnTimer >= BURN_TICK - 0.001) {
      fight.burnTimer -= BURN_TICK;
      fight.burn -= 1;
      const damage = afterBlock(stats.attack.times(run.hero.soul.burn * BURN_TICK), enemyBlock(floor));
      addHit(s, 'enemy', damage, false, 'burn');
      fight.enemyHp = fight.enemyHp.minus(damage);
      if (fight.enemyHp.lte(0)) return winRoom(s, run, now);
    }
  }
  if (fight.heroTimer >= stats.attackInterval) {
    fight.heroTimer -= stats.attackInterval;
    if (strike(s, run, stats.attack, now)) return;
  }

  if (fight.enemyTimer < BALANCE.enemyAttackInterval) return;
  fight.enemyTimer -= BALANCE.enemyAttackInterval;
  // Dodge is a second, independent chance on top of evasion.
  const evade = Math.min(bossRoom ? BALANCE.bossMaxMiss : 1, missChance(stats.evasion, enemyAccuracy(floor)));
  run.enemyMissMeter += evade + (1 - evade) * stats.dodge;
  if (run.enemyMissMeter >= 1) {
    run.enemyMissMeter -= 1;
    addHit(s, 'hero', new Decimal(0), false, 'miss');
    return;
  }
  const raw = dungeonEnemyAttack(run);
  const damage = afterBlock(raw, stats.block).times(stats.damageTaken * (bossRoom ? (stats.bossWard ?? 1) : 1));
  run.hp = run.hp.minus(damage);
  addHit(s, 'hero', damage);
  if (run.hp.lte(0) && stats.revive && !fight.saved) {
    fight.saved = true;
    run.hp = stats.maxHp.times(stats.revive);
  }
  if (run.hp.gt(0)) {
    if (stats.counter) strike(s, run, stats.attack.times(stats.counter), now);
    return;
  }
  const phoenix = power(run.buffs, 'phoenix');
  if (phoenix && !run.revived) {
    run.revived = true;
    run.hp = stats.maxHp.times(0.4 * phoenix);
    return;
  }
  run.hp = new Decimal(0);
  finish(s, run, false, now);
}
