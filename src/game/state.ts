import { newShop, type ShopState } from './shop';
import Decimal from 'break_infinity.js';
import { defaultLook, type Look } from './look';
import { monsterMaxHp } from './balance';
import { newDungeonProgress, type DungeonProgress } from './dungeon';
import { newRaidProgress, type RaidProgress } from './raid';
import { noGear, type GearId } from './gear';
import { newHistory, type History } from './history';
import type { Relic } from './relics';
import type { ArtId, Ranks } from './skills';
import { APP_VERSION } from './version';

export interface Fight {
  /** Seconds the enemy still burns, and the time since the last burst of it. */
  burn?: number;
  burnTimer?: number;
  isBoss: boolean;
  enemyIndex: number;
  enemyHp: Decimal;
  enemyMaxHp: Decimal;
  heroTimer: number;
  enemyTimer: number;
  /** Seconds a boss fight has lasted, which makes the boss stronger. */
  elapsed: number;
  /** The Undying keystone already saved the hero in this fight. */
  saved?: boolean;
  /** Hits that landed, for skills that count them. */
  landed?: number;
}

/** Something to show as a floating number. Not saved. */
export interface HitEvent {
  target: 'enemy' | 'hero';
  /** For `overkill` the amount is the monster count, for `relic` the rarity. */
  kind: 'damage' | 'burn' | 'heal' | 'miss' | 'overkill' | 'relic';
  amount: Decimal;
  crit: boolean;
}

export interface ArtState {
  cooldown: number;
}

export const BUILD_SLOTS = 3;
export const NAME_LENGTH = 16;

export interface GameState {
  /** The version last played with. It stays old until the player has seen the notice about it. */
  appVersion: string;
  /** The hero's name; empty until the player has chosen one. */
  name: string;
  look: Look;
  level: number;
  xp: Decimal;
  coins: Decimal;
  gear: Record<GearId, number>;
  /** Ranks of the active build; the rest of the game only looks at these. */
  skills: Ranks;
  /** One allocation per build. The active entry is only current after switching away. */
  builds: Ranks[];
  activeBuild: number;
  equipped: Relic[];
  inventory: Relic[];
  /** New relics up to this rarity are sold at once; -1 keeps everything. */
  autoSell: number;
  nextRelicId: number;
  arts: Record<ArtId, ArtState>;
  /** Seconds of Gale Rush left. */
  haste: number;
  /** Fills with critical chance; a full meter is a critical hit. */
  critMeter: number;
  /** Same principle for misses, one meter per attacker. */
  heroMissMeter: number;
  enemyMissMeter: number;
  /** Floor the hero is currently on. */
  floor: number;
  /** Highest floor unlocked. Its boss has not been beaten yet. */
  highestFloor: number;
  /** Kills on the highest floor, towards unlocking its boss. */
  exploration: number;
  autoBoss: boolean;
  /** Ready sword arts fire by themselves; otherwise only a click uses them. */
  autoArts: boolean;
  /** Set after a knockout, so auto-advance brings the hero back up. */
  retreated: boolean;
  bossCooldown: number;
  heroHp: Decimal;
  /** Pause after a kill or a failed boss. */
  wait: number;
  /** Seconds until the fallen hero is back. */
  respawn: number;
  fight: Fight;
  dungeon: DungeonProgress;
  raid: RaidProgress;
  shop: ShopState;
  /** What happened when, for looking into a save. Nothing in the game reads it. */
  history: History;
  log: string[];
  /** Recent hits, collected and cleared by the UI. */
  hits: HitEvent[];
}

export function newFight(floor: number, enemyIndex = 0): Fight {
  const hp = monsterMaxHp(floor);
  return { isBoss: false, enemyIndex, enemyHp: hp, enemyMaxHp: hp, heroTimer: 0, enemyTimer: 0, elapsed: 0 };
}

const idleArt = (): ArtState => ({ cooldown: 0 });

export function newGame(): GameState {
  return {
    appVersion: APP_VERSION,
    name: '',
    look: defaultLook(),
    level: 1,
    xp: new Decimal(0),
    coins: new Decimal(0),
    gear: noGear(),
    skills: {},
    builds: Array.from({ length: BUILD_SLOTS }, () => ({})),
    activeBuild: 0,
    equipped: [],
    inventory: [],
    autoSell: -1,
    nextRelicId: 1,
    arts: { cleave: idleArt(), wind: idleArt(), rush: idleArt() },
    haste: 0,
    critMeter: 0,
    heroMissMeter: 0,
    enemyMissMeter: 0,
    floor: 1,
    highestFloor: 1,
    exploration: 0,
    autoBoss: false,
    autoArts: false,
    retreated: false,
    bossCooldown: 0,
    heroHp: new Decimal(60),
    wait: 0,
    respawn: 0,
    fight: newFight(1),
    dungeon: newDungeonProgress(),
    raid: newRaidProgress(),
    shop: newShop(),
    history: newHistory(),
    log: ['Link established. Welcome to Skyspire.'],
    hits: [],
  };
}
