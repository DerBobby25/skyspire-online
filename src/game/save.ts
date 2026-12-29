import Decimal from 'break_infinity.js';
import { BALANCE, bossMaxHp } from './balance';
import { reviveDungeon } from './dungeonSave';
import { reviveRaid } from './raidSave';
import { noGear, type GearId } from './gear';
import { noteSession, reviveHistory } from './history';
import { PREFIXES, RELIC_KINDS, type RelicKind } from './relicNames';
import { ARTS, inventorySize } from './engine';
import { reviveShop } from './shop';
import { INVENTORY_MAX, LEGENDARY, RARITIES, RELIC_SKILLS, RELIC_SLOTS, RELIC_STATS, type Relic, type RelicStat } from './relics';
import { SKILLS, pointsSpent, type ArtId, type Ranks } from './skills';
import { NAME_LENGTH, newFight, newGame, type Fight, type GameState } from './state';
import { cleanLook } from './look';
import { computeStats } from './stats';
import { APP_VERSION, isOutdated } from './version';

const KEY = 'skyspire-save';
const VERSION = 2;
/** Which skill tree the ranks belong to. */
const SKILL_TREE = 3;

/**
 * Progress, and whatever a reload must not change: health, cooldowns and a boss fight under way. A fight with a normal
 * monster starts over.
 */
export function serialize(s: GameState): string {
  return JSON.stringify({
    version: VERSION,
    skillTree: SKILL_TREE,
    // The game version this was last played with; `version` above is the format of the save.
    appVersion: s.appVersion,
    name: s.name,
    look: s.look,
    level: s.level,
    xp: s.xp.toString(),
    coins: s.coins.toString(),
    gear: s.gear,
    skills: s.skills,
    builds: s.builds.map((b, i) => (i === s.activeBuild ? s.skills : b)),
    activeBuild: s.activeBuild,
    equipped: s.equipped,
    inventory: s.inventory,
    autoSell: s.autoSell,
    nextRelicId: s.nextRelicId,
    floor: s.floor,
    highestFloor: s.highestFloor,
    exploration: s.exploration,
    autoBoss: s.autoBoss,
    autoArts: s.autoArts,
    retreated: s.retreated,
    respawn: s.respawn,
    health: s.respawn > 0 ? 0 : s.heroHp.div(computeStats(s).maxHp).toNumber(),
    bossCooldown: s.bossCooldown,
    wait: s.wait,
    haste: s.haste,
    arts: s.arts,
    meters: [s.critMeter, s.heroMissMeter, s.enemyMissMeter],
    boss: s.fight.isBoss ? { ...s.fight, enemyHp: s.fight.enemyHp.div(s.fight.enemyMaxHp).toNumber(), enemyMaxHp: undefined } : undefined,
    dungeon: s.dungeon,
    raid: s.raid,
    shop: s.shop,
    history: s.history,
  });
}

function count(value: unknown, min: number): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min) throw new Error('Invalid save');
  return value;
}

function amount(value: unknown): Decimal {
  if (typeof value !== 'string') throw new Error('Invalid save');
  const result = new Decimal(value);
  if (!Number.isFinite(result.mantissa) || result.lt(0)) throw new Error('Invalid save');
  return result;
}

/** A number of seconds or a share from a save, kept within what the game could have written. */
const within = (value: unknown, max: number, otherwise = 0): number =>
  typeof value === 'number' && value >= 0 ? Math.min(value, max) : otherwise;

/** The boss fight as it was left, so that loading neither saves a lost fight nor costs a won one. */
function bossFight(s: GameState, data: Record<string, unknown>): Fight {
  const hp = bossMaxHp(s.floor);
  return {
    isBoss: true,
    enemyIndex: within(data.enemyIndex, Number.MAX_SAFE_INTEGER),
    enemyHp: hp.times(within(data.enemyHp, 1, 1)),
    enemyMaxHp: hp,
    heroTimer: within(data.heroTimer, 10),
    enemyTimer: within(data.enemyTimer, BALANCE.enemyAttackInterval),
    elapsed: within(data.elapsed, 100_000),
    saved: data.saved === true,
    landed: within(data.landed, Number.MAX_SAFE_INTEGER),
    burn: within(data.burn, 100),
    burnTimer: within(data.burnTimer, 10),
  };
}

/** Keeps only known skills within their limits. */
function ranks(value: unknown): Ranks {
  if (typeof value !== 'object' || value === null) throw new Error('Invalid save');
  const result: Ranks = {};
  for (const def of SKILLS) {
    const rank = (value as Record<string, unknown>)[def.id];
    if (rank !== undefined) result[def.id] = Math.min(def.max, count(rank, 0));
  }
  return result;
}

function relics(value: unknown, limit: number): Relic[] {
  // Saves from before relics have none.
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new Error('Invalid save');
  return value.slice(0, limit).map((r) => {
    if (count(r?.rarity, 0) >= RARITIES.length || !Array.isArray(r.effects)) throw new Error('Invalid save');
    const effects = r.effects.map((e: { stat: RelicStat; roll: number }) => {
      if (!Object.hasOwn(RELIC_STATS, e?.stat) || !(e.roll >= 0.5 && e.roll <= 1.5)) throw new Error('Invalid save');
      return { stat: e.stat, roll: e.roll };
    });
    const skill = RELIC_SKILLS.includes(r.skill) ? (r.skill as string) : undefined;
    const id = count(r.id, 1);
    // Relics found before they had names get a fixed one based on their id.
    const kinds = Object.keys(RELIC_KINDS) as RelicKind[];
    const kind = Object.hasOwn(RELIC_KINDS, r.kind) ? (r.kind as RelicKind) : kinds[id % kinds.length]!;
    const name =
      // Legendaries were once called "Mythic ...", which is now a rarity of its own.
      typeof r.name === 'string' ? r.name.slice(0, 60).replace(/^Mythic /, r.rarity === LEGENDARY ? 'Exalted ' : 'Mythic ') : `${PREFIXES[r.rarity]![id % 4]} ${RELIC_KINDS[kind][id % 3]}`;
    const slot = Number.isInteger(r.slot) && r.slot >= 0 && r.slot < INVENTORY_MAX ? (r.slot as number) : undefined;
    return { id, rarity: r.rarity, level: count(r.level, 1), kind, name, slot, effects, skill };
  });
}

/** Gives every stored relic its own grid position, keeping valid ones. */
function placed(inventory: Relic[]): Relic[] {
  const used = new Set<number>();
  return inventory.map((relic) => {
    let slot = relic.slot;
    if (slot === undefined || used.has(slot)) {
      slot = 0;
      while (used.has(slot) || inventory.some((r) => r.slot === slot)) slot++;
    }
    used.add(slot);
    return { ...relic, slot };
  });
}

/** Throws on damaged or foreign data. */
export function deserialize(text: string): GameState {
  const data = JSON.parse(text);
  if (data?.version !== 1 && data?.version !== VERSION) throw new Error('Unknown save version');
  const s = newGame();
  // Saves from before names have none, so the game asks for one.
  s.name = typeof data.name === 'string' ? data.name.trim().slice(0, NAME_LENGTH) : '';
  s.look = cleanLook(data.look);
  s.level = count(data.level, 1);
  s.xp = amount(data.xp);
  s.coins = amount(data.coins);
  if (data.version === 1) {
    // Version 1 only had two pieces of equipment and no skills.
    s.gear.blade = count(data.weapon, 0);
    s.gear.coat = count(data.armor, 0);
  } else {
    for (const id of Object.keys(noGear()) as GearId[]) s.gear[id] = count(data.gear?.[id] ?? 0, 0);
    s.skills = ranks(data.skills);
    const affordable = (value: Ranks) => (pointsSpent(value) > s.level - 1 ? {} : value);
    s.skills = affordable(s.skills);
    s.builds = s.builds.map((_, i) => (data.builds?.[i] ? affordable(ranks(data.builds[i])) : {}));
    // Saves from before build tabs have no active build: what was learned becomes build 1.
    s.activeBuild = s.builds[data.activeBuild] ? data.activeBuild : 0;
    s.builds[s.activeBuild] = s.skills;
  }
  // Ranks of the old tree do not fit the new one: the points are simply free again.
  const rebuilt = data.skillTree !== SKILL_TREE && s.level > 1;
  if (data.skillTree !== SKILL_TREE) {
    s.skills = {};
    s.builds = s.builds.map(() => ({}));
  }
  s.equipped = relics(data.equipped, RELIC_SLOTS).map(({ slot, ...relic }) => relic);
  s.shop = reviveShop(data.shop);
  // Like the switches below, only there once bought.
  s.autoSell = s.shop.owned.autosell && Number.isInteger(data.autoSell) ? Math.min(LEGENDARY - 1, Math.max(-1, data.autoSell)) : -1;
  s.inventory = placed(relics(data.inventory, inventorySize(s)));
  s.nextRelicId = Math.max(1, ...[...s.equipped, ...s.inventory].map((r) => r.id + 1), count(data.nextRelicId ?? 1, 1));
  s.highestFloor = count(data.highestFloor, 1);
  s.floor = Math.min(count(data.floor, 1), s.highestFloor);
  s.exploration = count(data.exploration, 0);
  // Both switches only exist once bought in the shop.
  s.autoBoss = s.shop.owned.advance > 0 && data.autoBoss === true;
  s.autoArts = s.shop.owned.arts > 0 && data.autoArts !== false;
  s.retreated = data.retreated === true;
  // Reloading does not skip the respawn.
  s.respawn = typeof data.respawn === 'number' ? Math.min(BALANCE.respawnTime, Math.max(0, data.respawn)) : 0;
  s.dungeon = reviveDungeon(data.dungeon);
  s.raid = reviveRaid(data.raid);
  // Saves from before these were kept start rested.
  s.bossCooldown = within(data.bossCooldown, BALANCE.bossRetryDelay);
  s.wait = within(data.wait, BALANCE.defeatDelay);
  s.haste = within(data.haste, 60);
  for (const id of Object.keys(s.arts) as ArtId[]) s.arts[id] = { cooldown: within(data.arts?.[id]?.cooldown, ARTS[id].cooldown) };
  [s.critMeter, s.heroMissMeter, s.enemyMissMeter] = [0, 1, 2].map((i) => within(data.meters?.[i], 1)) as [number, number, number];
  // After the dungeon progress: the offered souls change the maximum and the time against a boss.
  s.fight = typeof data.boss === 'object' && data.boss !== null && s.respawn === 0 ? bossFight(s, data.boss) : newFight(s.floor);
  s.heroHp = s.respawn > 0 ? new Decimal(0) : computeStats(s).maxHp.times(within(data.health, 1, 1));
  const played = typeof data.appVersion === 'string' ? data.appVersion.slice(0, 20) : '';
  s.appVersion = isOutdated(played) ? played : APP_VERSION;
  s.log = ['Save loaded. Welcome back.'];
  s.history = reviveHistory(data.history, s.highestFloor);
  noteSession(s);
  if (rebuilt) s.log.unshift('The skill tree was rebuilt: your skill points are free again.');
  return s;
}

export function saveGame(s: GameState): void {
  localStorage.setItem(KEY, serialize(s));
}

export function loadGame(): GameState {
  const text = localStorage.getItem(KEY);
  if (!text) return newGame();
  try {
    return deserialize(text);
  } catch {
    // Keep the unreadable save instead of overwriting it.
    localStorage.setItem(`${KEY}-broken`, text);
    return newGame();
  }
}
