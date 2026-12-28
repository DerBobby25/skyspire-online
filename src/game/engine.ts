import Decimal from 'break_infinity.js';
import {
  BALANCE, afterBlock, fightGrowth, bossDamageFactor, bossMaxHp, bossGrowthSpan, enemyAccuracy, enemyBlock, enemyDamage, enemyEvasion,
  killCoins, killXp, missChance, xpToNext, healPerSecond } from './balance';
import { inDungeon } from './dungeon';
import { inRaid } from './raid';
import { floorInfo, isSummit } from './floors';
import { noteBoss, noteFloor } from './history';
import {
  BOSS_DROP_CHANCE, DROP_CHANCE, INVENTORY_SIZE, LEGENDARY, MYTHIC, promoted, RARITIES, RELIC_SLOTS, relicScore, rerolled, rollRelic, sellPrice, type Relic,
} from './relics';
import { GEAR, gearDef, type GearId } from './gear';
import { isOpen, nextCost, pointsSpent, skillDef, type ArtId } from './skills';
import { aetherEarned, AUTOBUY_SECONDS, comfortPrice, LEVEL_PRICE, RARITY_PRICES, REROLL_PRICE, SLOTS_PER_PURCHASE, type ComfortId } from './shop';
import { BURN_TICK, BURN_TICKS, offeredSouls, soulSlots, ownedSouls } from './souls';
import { newFight, type GameState, type HitEvent } from './state';
import { computeStats, type Stats } from './stats';

export const ARTS: Record<ArtId, { name: string; cooldown: number }> = {
  cleave: { name: 'Crescent Cleave', cooldown: 8 },
  wind: { name: 'Second Wind', cooldown: 20 },
  rush: { name: 'Gale Rush', cooldown: 30 },
};
const ART_IDS = Object.keys(ARTS) as ArtId[];
const RUSH_SECONDS = 6;

export function addLog(s: GameState, message: string): void {
  s.log = [message, ...s.log].slice(0, 100);
}

function addHit(s: GameState, target: HitEvent['target'], amount: Decimal, crit = false, kind: HitEvent['kind'] = 'damage'): void {
  // Capped, so nothing piles up when no one collects them.
  s.hits = [...s.hits.slice(-11), { target, kind, amount, crit }];
}

// ---- floors and fights ----

/** Whether the highest floor's boss can be fought. A summit has no monsters to work through first. */
export const bossUnlocked = (s: GameState): boolean => isSummit(s.highestFloor) || s.exploration >= computeStats(s).killsNeeded;

/** Standing before a summit's closed gate: nothing fights until the boss is challenged. */
export const atGate = (s: GameState): boolean => !s.fight.isBoss && isSummit(s.floor);

export function canChallengeBoss(s: GameState): boolean {
  // A summit boss that was beaten before can be called again from its own floor.
  return (atGate(s) || bossUnlocked(s)) && !s.fight.isBoss && s.respawn <= 0;
}

export function challengeBoss(s: GameState): void {
  if (!canChallengeBoss(s)) return;
  if (!atGate(s)) s.floor = s.highestFloor;
  s.retreated = false;
  const hp = bossMaxHp(s.floor);
  s.fight = { ...newFight(s.floor), isBoss: true, enemyHp: hp, enemyMaxHp: hp };
  s.heroHp = computeStats(s).maxHp;
  s.wait = 0;
  addLog(s, `Boss fight: ${floorInfo(s.floor).boss}!`);
}

export function goToFloor(s: GameState, floor: number): void {
  const target = Math.min(Math.max(1, Math.floor(floor)), s.highestFloor);
  s.retreated = false;
  if (target === s.floor) return;
  if (s.fight.isBoss) {
    noteBoss(s, -1, s.fight.enemyHp.div(s.fight.enemyMaxHp).toNumber());
    s.bossCooldown = BALANCE.bossRetryDelay;
  }
  s.floor = target;
  s.fight = newFight(target);
  s.wait = 0;
}

export function gainXp(s: GameState, amount: Decimal): void {
  s.xp = s.xp.plus(amount);
  const before = s.level;
  while (s.xp.gte(xpToNext(s.level))) {
    s.xp = s.xp.minus(xpToNext(s.level));
    s.level += 1;
  }
  if (s.level > before) {
    s.heroHp = computeStats(s).maxHp;
    addLog(s, `Level up! You are now level ${s.level}.`);
  }
}

export const inventorySize = (s: GameState): number => INVENTORY_SIZE + SLOTS_PER_PURCHASE * s.shop.owned.slots;

function freeSlot(inventory: Relic[]): number {
  const used = new Set(inventory.map((r) => r.slot));
  let slot = 0;
  while (used.has(slot)) slot++;
  return slot;
}

/** Takes in a new relic: sells it, equips it into a free slot, or stores it. */
export function collectRelic(s: GameState, relic: Relic): void {
  s.history.totals.relics[relic.rarity]!++;
  const name = `${relic.name} (${RARITIES[relic.rarity]!.name}, Lv ${relic.level})`;
  if (relic.rarity <= s.autoSell) {
    s.coins = s.coins.plus(sellPrice(relic));
    return;
  }
  addLog(s, `Found: ${name}.`);
  if (s.equipped.length < RELIC_SLOTS) {
    s.equipped = [...s.equipped, relic];
    return;
  }
  if (s.inventory.length >= inventorySize(s)) {
    // Mythic relics are one of a kind, so they are never sold to make room.
    const all = [...s.inventory, relic];
    const sellable = all.filter((r) => r.rarity < MYTHIC);
    const weakest = (sellable.length ? sellable : all).reduce((x, y) => (relicScore(y) < relicScore(x) ? y : x));
    s.coins = s.coins.plus(sellPrice(weakest));
    addLog(s, 'Inventory full: sold the weakest relic.');
    if (weakest === relic) return;
    s.inventory = s.inventory.filter((r) => r !== weakest);
  }
  s.inventory = [...s.inventory, { ...relic, slot: freeSlot(s.inventory) }];
}

/** Every monster counted gets its own chance to drop. */
function dropRelics(s: GameState, boss: boolean, count: number, factor: number): void {
  const chance = (boss ? BOSS_DROP_CHANCE : DROP_CHANCE) * factor;
  for (let i = 0; i < count; i++) {
    if (Math.random() >= chance) continue;
    const relic = rollRelic(s.nextRelicId++, s.floor, boss);
    addHit(s, 'enemy', new Decimal(relic.rarity), false, 'relic');
    collectRelic(s, relic);
  }
}

/** The one relic a summit boss leaves behind the first time it falls. */
function dropMythic(s: GameState): void {
  const relic = rollRelic(s.nextRelicId++, s.floor, true, Math.random, MYTHIC);
  addHit(s, 'enemy', new Decimal(relic.rarity), false, 'relic');
  collectRelic(s, relic);
}

function winFight(s: GameState, count: number): void {
  const stats = computeStats(s);
  const boss = s.fight.isBoss;
  // A summit boss beaten before clears nothing and drops nothing.
  const repeat = boss && s.floor < s.highestFloor;
  const reward = killReward(s, stats);
  s.coins = s.coins.plus(reward.coins.times(count));
  gainXp(s, reward.xp.times(count));
  if (count > 1) addHit(s, 'enemy', new Decimal(count), false, 'overkill');
  if (stats.soul.devour) s.heroHp = Decimal.min(stats.maxHp, s.heroHp.plus(stats.maxHp.times(stats.soul.devour)));
  s.history.totals.kills += count;
  if (boss) noteBoss(s, 1, s.heroHp.div(stats.maxHp).toNumber());
  if (boss && isSummit(s.floor)) {
    if (!repeat) dropMythic(s);
  } else dropRelics(s, boss, count, stats.dropFactor);

  if (repeat) {
    addLog(s, `${floorInfo(s.floor).boss} fell again. There was little left to take.`);
  } else if (boss) {
    addLog(s, `Floor ${s.floor} cleared!`);
    s.highestFloor += 1;
    noteFloor(s);
    s.floor = s.highestFloor;
    s.exploration = 0;
    s.bossCooldown = 0;
    for (const gear of GEAR) {
      if (gear.unlockFloor === s.highestFloor) addLog(s, `New equipment slot: ${gear.slot}.`);
    }
  } else if (s.floor === s.highestFloor && !bossUnlocked(s)) {
    // Overkill never spills past the boss room.
    s.exploration = Math.min(stats.killsNeeded, s.exploration + count);
    if (bossUnlocked(s)) addLog(s, `Boss room found on floor ${s.floor}.`);
  }
  s.fight = newFight(s.floor, s.fight.enemyIndex + 1);
}

function loseFight(s: GameState, reason: string): void {
  addLog(s, reason);
  if (s.fight.isBoss) {
    noteBoss(s, 0, s.fight.enemyHp.div(s.fight.enemyMaxHp).toNumber());
    s.bossCooldown = BALANCE.bossRetryDelay;
  }
  if (s.heroHp.lte(0)) s.history.totals.deaths++;
  // A defeat ends auto-advance, so nothing is retried until the player says so.
  if (s.autoBoss) {
    s.autoBoss = false;
    addLog(s, 'Auto-advance switched off.');
  }
  // Defeated on a farming floor: step down so idle play never gets stuck.
  // A summit has nothing to farm at its gate, so losing there steps down as well.
  if ((!s.fight.isBoss || isSummit(s.floor)) && s.floor > 1) {
    // Retreating past a summit: there would be nothing to farm at its gate.
    s.floor -= isSummit(s.floor - 1) && s.floor > 2 ? 2 : 1;
    s.retreated = true;
    s.bossCooldown = BALANCE.bossRetryDelay;
    addLog(s, `Retreating to floor ${s.floor}.`);
  }
  s.fight = newFight(s.floor, s.fight.enemyIndex);
  if (s.heroHp.gt(0)) {
    s.wait = BALANCE.defeatDelay;
    return;
  }
  s.respawn = BALANCE.respawnTime;
  s.wait = 0;
  s.haste = 0;
}

/** Advances a miss meter; a full meter means this attack misses. */
function misses(s: GameState, meter: 'heroMissMeter' | 'enemyMissMeter', chance: number): boolean {
  s[meter] += chance;
  if (s[meter] < 1) return false;
  s[meter] -= 1;
  return true;
}

/** Damage of the current enemy, before block. */
export const enemyAttack = (s: GameState): Decimal =>
  enemyDamage(s.floor).times(
    s.fight.isBoss ? bossDamageFactor(s.floor) * fightGrowth(s.fight.elapsed, bossGrowthSpan(s.floor, computeStats(s).bossTime)) : 1,
  );

export function killReward(s: GameState, stats: Stats): { coins: Decimal; xp: Decimal } {
  const factor = !s.fight.isBoss ? 1
    : s.floor < s.highestFloor ? BALANCE.summitRepeatReward
    : BALANCE.bossRewardFactor;
  return {
    coins: killCoins(s.floor).times(factor).times(stats.coinMultiplier),
    xp: killXp(s.floor).times(factor * stats.xpMultiplier),
  };
}

/** Deals damage and reports whether it ended the fight. */
function hit(s: GameState, damage: Decimal, stats: Stats): boolean {
  if (!stats.sureHit && misses(s, 'heroMissMeter', missChance(enemyEvasion(s.floor), stats.accuracy))) {
    addHit(s, 'enemy', new Decimal(0), false, 'miss');
    return false;
  }
  s.critMeter += stats.critChance;
  const crit = s.critMeter >= 1;
  if (crit) {
    s.critMeter -= 1;
    damage = damage.times(stats.critMultiplier);
  }
  s.fight.landed = (s.fight.landed ?? 0) + 1;
  if (s.fight.isBoss) damage = damage.times(1 + stats.bossDamage);
  if (stats.execute && s.fight.enemyHp.lt(s.fight.enemyMaxHp.times(0.35))) damage = damage.times(1 + stats.execute);
  if (stats.opener && s.fight.enemyHp.eq(s.fight.enemyMaxHp)) damage = damage.times(1 + stats.opener);
  if (stats.lastStand && s.heroHp.lt(stats.maxHp.times(0.5))) damage = damage.times(1 + stats.lastStand);
  if (stats.rhythm && s.fight.landed % 5 === 0) damage = damage.times(1 + stats.rhythm);
  if (s.fight.landed % 5 === 0) damage = damage.times(stats.soul.chain);
  const healing = s.fight.isBoss ? BALANCE.bossHealShare : 1;
  if (stats.leech) s.heroHp = Decimal.min(stats.maxHp, s.heroHp.plus(stats.maxHp.times(stats.leech * healing)));
  if (crit && stats.soul.blood) s.heroHp = Decimal.min(stats.maxHp, s.heroHp.plus(stats.maxHp.times(stats.soul.blood * healing)));
  if (crit && stats.soul.burn) s.fight.burn = BURN_TICKS;
  // Frozen: what the enemy had gathered for its next attack is gone, and a whole turn with it.
  if (stats.soul.freezeEvery && s.fight.landed % stats.soul.freezeEvery === 0) s.fight.enemyTimer -= BALANCE.enemyAttackInterval;
  damage = afterBlock(damage, enemyBlock(s.floor));
  addHit(s, 'enemy', damage, crit);
  const { enemyHp, enemyMaxHp: full, isBoss } = s.fight;
  s.fight.enemyHp = enemyHp.minus(damage);
  if (s.fight.enemyHp.gt(0)) return false;
  // Overkill: one hit on a fresh monster counts once more for every full health bar.
  const count = !isBoss && enemyHp.eq(full) && damage.gte(full)
    ? Math.min(stats.overkillCap, Math.floor(damage.div(full).toNumber()) + 1)
    : 1;
  winFight(s, count);
  return true;
}

/** Wildfire: what burns takes damage in quick bursts. Reports whether that ended the fight. */
function burn(s: GameState, stats: Stats, dt: number): boolean {
  const f = s.fight;
  if (!f.burn) return false;
  f.burnTimer = (f.burnTimer ?? 0) + dt;
  if (f.burnTimer < BURN_TICK - 0.001) return false;
  f.burnTimer -= BURN_TICK;
  f.burn -= 1;
  const damage = afterBlock(stats.attack.times(stats.soul.burn * BURN_TICK), enemyBlock(s.floor));
  addHit(s, 'enemy', damage, false, 'burn');
  f.enemyHp = f.enemyHp.minus(damage);
  if (f.enemyHp.gt(0)) return false;
  winFight(s, 1);
  return true;
}

// ---- sword arts ----

export const hasArt = (s: GameState, id: ArtId): boolean => (s.skills[id] ?? 0) > 0;

export function artReady(s: GameState, id: ArtId): boolean {
  return !inDungeon(s) && !inRaid(s) && !atGate(s) && hasArt(s, id) && s.arts[id].cooldown <= 0 && s.wait <= 0 && s.respawn <= 0;
}

/** The share of max HP Second Wind heals. */
export const windShare = (artHeal: number): number => (0.35 + artHeal) * BALANCE.artPower;

/** Whether so much HP is missing that none of the healing would be wasted. */
export const windFits = (hp: Decimal, maxHp: Decimal, artHeal: number): boolean => maxHp.minus(hp).gte(maxHp.times(Math.min(0.9, windShare(artHeal))));

export function useArt(s: GameState, id: ArtId): void {
  if (!artReady(s, id)) return;
  const stats = computeStats(s);
  const bonus = BALANCE.artPower;
  s.arts[id] = { cooldown: ARTS[id].cooldown * stats.cooldownFactor };
  if (id === 'cleave') hit(s, stats.attack.times(stats.cleaveMultiplier * bonus * (s.fight.isBoss ? BALANCE.cleaveBossShare : 1)), stats);
  if (id === 'wind') {
    const healed = Decimal.min(stats.maxHp.minus(s.heroHp), stats.maxHp.times(windShare(stats.artHeal)));
    s.heroHp = s.heroHp.plus(healed);
    if (healed.gt(0)) addHit(s, 'hero', healed, false, 'heal');
  }
  if (id === 'rush') s.haste = RUSH_SECONDS * bonus;
}

function tickArts(s: GameState, dt: number, maxHp: Decimal, artHeal: number): void {
  for (const id of ART_IDS) {
    const art = s.arts[id];
    art.cooldown = Math.max(0, art.cooldown - dt);
    if (!s.autoArts || !artReady(s, id)) continue;
    if (id === 'wind' && !windFits(s.heroHp, maxHp, artHeal)) continue;
    useArt(s, id);
  }
}

/** Advance the game by `dt` seconds. Keep `dt` small (about 0.1). */
export function tick(s: GameState, dt: number): void {
  const { maxHp, regen, artHeal } = computeStats(s);
  s.bossCooldown = Math.max(0, s.bossCooldown - dt);
  autoBuy(s, dt);

  if (s.respawn > 0) {
    // Rounding keeps the countdown from lingering on a tiny remainder.
    s.respawn = Math.max(0, Math.round((s.respawn - dt) * 1000) / 1000);
    if (s.respawn === 0) s.heroHp = maxHp;
    return;
  }
  // Full health has nothing to regenerate, which spares the sums most of the time.
  if (!s.heroHp.eq(maxHp)) {
    s.heroHp = Decimal.min(maxHp, s.heroHp.plus(healPerSecond(maxHp, regen).times(dt * (s.fight.isBoss ? BALANCE.bossHealShare : 1))));
  }

  if (s.wait > 0) {
    s.wait -= dt;
    return;
  }

  if (s.autoBoss && s.bossCooldown === 0) {
    if (s.retreated) goToFloor(s, s.highestFloor);
    if (s.floor === s.highestFloor && canChallengeBoss(s)) challengeBoss(s);
  }

  s.haste = Math.max(0, s.haste - dt);
  tickArts(s, dt, maxHp, artHeal);
  if (atGate(s)) return;

  const stats = computeStats(s);
  const f = s.fight;
  f.heroTimer += dt;
  f.enemyTimer += dt;
  if (burn(s, stats, dt)) return;

  if (f.heroTimer >= stats.attackInterval) {
    f.heroTimer -= stats.attackInterval;
    if (hit(s, stats.attack, stats)) return;
  }

  if (f.enemyTimer >= BALANCE.enemyAttackInterval) {
    f.enemyTimer -= BALANCE.enemyAttackInterval;
    const dodged = missChance(stats.evasion, enemyAccuracy(s.floor));
    if (misses(s, 'enemyMissMeter', f.isBoss ? Math.min(BALANCE.bossMaxMiss, dodged) : dodged)) {
      addHit(s, 'hero', new Decimal(0), false, 'miss');
    } else {
      const damage = afterBlock(enemyAttack(s), stats.block).times(stats.damageTaken * (f.isBoss ? stats.bossWard : 1));
      s.heroHp = s.heroHp.minus(damage);
      addHit(s, 'hero', damage);
    }
    if (s.heroHp.lte(0) && stats.revive > 0 && !f.saved) {
      f.saved = true;
      s.heroHp = stats.maxHp.times(stats.revive);
      addLog(s, 'Undying: you refuse to fall.');
    }
    if (s.heroHp.lte(0)) {
      s.heroHp = new Decimal(0);
      return loseFight(s, f.isBoss ? 'The boss defeated you.' : 'You were knocked out.');
    }
    if (stats.counter > 0 && hit(s, stats.attack.times(stats.counter), stats)) return;
  }

  if (f.isBoss) f.elapsed += dt;
}

// ---- relics ----

/** Equips from the inventory. With `replaceId` the two relics trade places. */
export function equipRelic(s: GameState, id: number, replaceId?: number): void {
  const relic = s.inventory.find((r) => r.id === id);
  if (!relic) return;
  const { slot, ...worn } = relic;
  const replaced = s.equipped.find((r) => r.id === replaceId);
  if (replaced) {
    s.equipped = s.equipped.map((r) => (r === replaced ? worn : r));
    s.inventory = s.inventory.map((r) => (r === relic ? { ...replaced, slot } : r));
  } else if (s.equipped.length < RELIC_SLOTS) {
    s.equipped = [...s.equipped, worn];
    s.inventory = s.inventory.filter((r) => r !== relic);
  }
}

/** Takes a relic off, into `slot` if given. A relic already there is equipped instead. */
export function unequipRelic(s: GameState, id: number, slot?: number): void {
  const relic = s.equipped.find((r) => r.id === id);
  if (!relic) return;
  const occupant = s.inventory.find((r) => r.slot === slot);
  if (occupant) return equipRelic(s, occupant.id, id);
  if (s.inventory.length >= inventorySize(s)) return;
  s.equipped = s.equipped.filter((r) => r !== relic);
  s.inventory = [...s.inventory, { ...relic, slot: slot ?? freeSlot(s.inventory) }];
}

/** Moves a stored relic to another slot, swapping with whatever is there. */
export function moveRelic(s: GameState, id: number, slot: number): void {
  const relic = s.inventory.find((r) => r.id === id);
  if (!relic || slot < 0 || slot >= inventorySize(s)) return;
  s.inventory = s.inventory.map((r) => {
    if (r === relic) return { ...r, slot };
    return r.slot === slot ? { ...r, slot: relic.slot } : r;
  });
}

/** Strongest first, without gaps. */
export function sortInventory(s: GameState): void {
  s.inventory = [...s.inventory].sort((a, b) => relicScore(b) - relicScore(a)).map((r, slot) => ({ ...r, slot }));
}

/** Only relics in the inventory can be sold, so nothing in use is lost by a misclick. */
export function sellRelic(s: GameState, id: number): void {
  const relic = s.inventory.find((r) => r.id === id);
  if (!relic) return;
  s.coins = s.coins.plus(sellPrice(relic));
  s.inventory = s.inventory.filter((r) => r !== relic);
}

// ---- equipment ----

export const gearUnlocked = (s: GameState, id: GearId): boolean => s.highestFloor >= gearDef(id).unlockFloor;

export function gearCost(s: GameState, id: GearId): Decimal {
  const def = gearDef(id);
  return Decimal.pow(def.growth, s.gear[id]).times(def.baseCost * computeStats(s).costMultiplier);
}

export function buyGear(s: GameState, id: GearId, times = 1): number {
  let bought = 0;
  while (bought < times && gearUnlocked(s, id) && s.gear[id] < gearDef(id).max) {
    const cost = gearCost(s, id);
    if (s.coins.lt(cost)) break;
    s.coins = s.coins.minus(cost);
    s.gear[id] += 1;
    bought += 1;
  }
  return bought;
}

/** Buys the cheapest available upgrade until nothing is affordable. */
export function buyMaxGear(s: GameState, skipped: readonly GearId[] = []): void {
  for (;;) {
    const options = GEAR.filter((g) => !skipped.includes(g.id) && gearUnlocked(s, g.id) && s.gear[g.id] < g.max)
      .map((g) => ({ id: g.id, cost: gearCost(s, g.id) }))
      .sort((a, b) => a.cost.cmp(b.cost));
    if (!options[0] || !buyGear(s, options[0].id)) return;
  }
}

// ---- the Aether shop ----

export const aether = (s: GameState): number => aetherEarned(s.dungeon.cleared) - s.shop.spent;

function pay(s: GameState, price: number | undefined): boolean {
  if (price === undefined || aether(s) < price) return false;
  s.shop.spent += price;
  return true;
}

export function buyComfort(s: GameState, id: ComfortId): boolean {
  if (!pay(s, comfortPrice(s.shop, id))) return false;
  s.shop.owned[id] += 1;
  // What was just bought is switched on.
  if (id === 'advance') s.autoBoss = true;
  if (id === 'arts') s.autoArts = true;
  if (id === 'sets') s.shop.sets = [...s.shop.sets, []];
  return true;
}

function autoBuy(s: GameState, dt: number): void {
  if (!s.shop.owned.autobuy || s.shop.paused) return;
  s.shop.timer += dt;
  if (s.shop.timer < AUTOBUY_SECONDS[s.shop.owned.autobuy]!) return;
  s.shop.timer = 0;
  buyMaxGear(s, s.shop.skipped);
}

export function toggleAutoBuy(s: GameState, id: GearId): void {
  s.shop.skipped = s.shop.skipped.includes(id) ? s.shop.skipped.filter((other) => other !== id) : [...s.shop.skipped, id];
}

/** Puts a changed relic where the old one was. */
function refine(s: GameState, id: number, price: number | undefined, change: (relic: Relic) => Relic): boolean {
  const old = [...s.equipped, ...s.inventory].find((r) => r.id === id);
  if (!old || !pay(s, price)) return false;
  const next = change(old);
  s.equipped = s.equipped.map((r) => (r === old ? next : r));
  s.inventory = s.inventory.map((r) => (r === old ? next : r));
  s.heroHp = Decimal.min(s.heroHp, computeStats(s).maxHp);
  return true;
}

const relicOf = (s: GameState, id: number) => [...s.equipped, ...s.inventory].find((r) => r.id === id);

export const rerollEffect = (s: GameState, id: number, index: number): boolean =>
  refine(s, id, relicOf(s, id)?.effects[index] ? REROLL_PRICE : undefined, (relic) => rerolled(relic, index));

export const raiseLevel = (s: GameState, id: number): boolean =>
  refine(s, id, (relicOf(s, id)?.level ?? Infinity) < s.highestFloor ? LEVEL_PRICE : undefined, (relic) => ({ ...relic, level: s.highestFloor }));

export const raiseRarity = (s: GameState, id: number): boolean =>
  refine(s, id, (relicOf(s, id)?.rarity ?? LEGENDARY) < LEGENDARY ? RARITY_PRICES[relicOf(s, id)!.rarity] : undefined, (relic) => promoted(relic));

export function saveSoulSet(s: GameState, index: number): void {
  if (index < s.shop.sets.length) s.shop.sets = s.shop.sets.map((set, i) => (i === index ? offeredSouls(s.dungeon.cleared, s.dungeon.offered) : set));
}

export function useSoulSet(s: GameState, index: number): void {
  const set = s.shop.sets[index];
  if (!set?.length) return;
  s.dungeon.offered = offeredSouls(s.dungeon.cleared, set);
  s.heroHp = Decimal.min(s.heroHp, computeStats(s).maxHp);
}

// ---- souls ----

/** Offers a soul to the chalice, or takes it back. Without a free place nothing happens. */
export function toggleSoul(s: GameState, tier: number): void {
  const offered = offeredSouls(s.dungeon.cleared, s.dungeon.offered);
  const owned = ownedSouls(s.dungeon.cleared);
  if (offered.includes(tier)) s.dungeon.offered = offered.filter((other) => other !== tier);
  else if (owned.some((soul) => soul.tier === tier) && offered.length < soulSlots(owned.length)) s.dungeon.offered = [...offered, tier];
  else return;
  s.heroHp = Decimal.min(s.heroHp, computeStats(s).maxHp);
}

// ---- skills and builds ----

export const skillPoints = (s: GameState): number => s.level - 1 - pointsSpent(s.skills);

export function canLearn(s: GameState, id: string): boolean {
  const def = skillDef(id);
  if (!def) return false;
  const rank = s.skills[id] ?? 0;
  return rank < def.max && isOpen(s.skills, def) && skillPoints(s) >= nextCost(s.skills, def);
}

export function learn(s: GameState, id: string, times = 1): number {
  let learned = 0;
  while (learned < times && canLearn(s, id)) {
    s.skills = { ...s.skills, [id]: (s.skills[id] ?? 0) + 1 };
    learned += 1;
  }
  return learned;
}

/** Free at any time, so builds are cheap to try. */
export function respec(s: GameState): void {
  s.skills = {};
  s.haste = 0;
  s.heroHp = Decimal.min(s.heroHp, computeStats(s).maxHp);
}

/** Every build spends the same skill points on its own. Switching is free. */
export function selectBuild(s: GameState, index: number): void {
  if (index === s.activeBuild || !s.builds[index]) return;
  s.builds = s.builds.map((b, i) => (i === s.activeBuild ? s.skills : b));
  s.skills = s.builds[index]!;
  s.activeBuild = index;
  // Cooldowns keep running, so switching cannot reset an art.
  if (!hasArt(s, 'rush')) s.haste = 0;
  s.heroHp = Decimal.min(s.heroHp, computeStats(s).maxHp);
}
