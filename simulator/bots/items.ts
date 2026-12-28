/** Equipment, relics, souls and the Aether shop. */
import {
  aether, buyComfort, buyGear, buyMaxGear, gearCost, gearUnlocked, raiseLevel, raiseRarity, rerollEffect, sellRelic,
  toggleSoul,
} from '../../src/game/engine';
import { GEAR, type GearId } from '../../src/game/gear';
import { LEGENDARY, MYTHIC, RELIC_SLOTS, relicScore, type Relic } from '../../src/game/relics';
import { COMFORTS, comfortPrice, LEVEL_PRICE, RARITY_PRICES, type ComfortId } from '../../src/game/shop';
import { offeredSouls, ownedSouls, soulSlots } from '../../src/game/souls';
import type { GameState } from '../../src/game/state';
import { score, type Goal, type Lean } from '../value';

// ---- equipment ----

export const buyAll = (s: GameState): void => buyMaxGear(s);

export function buyWild(s: GameState, random: () => number): void {
  for (let i = 0; i < 60; i++) {
    // Sometimes the money just lies there for a while.
    if (random() < 0.08) return;
    const open = GEAR.filter((g) => gearUnlocked(s, g.id) && s.gear[g.id] < g.max && s.coins.gte(gearCost(s, g.id)));
    if (!open.length) return;
    buyGear(s, open[Math.floor(random() * open.length)]!.id, 1 + Math.floor(random() * 4));
  }
}

/** Buys what gains the most for its price, and saves up for it unless something else is nearly free. */
export function buyWisely(
  s: GameState, goal: Goal, lean: Lean, budget = 200,
  pay: (id: GearId) => boolean = (id) => buyGear(s, id) > 0,
): void {
  for (let i = 0; i < budget; i++) {
    const base = score(s, goal, lean);
    let best: { id: GearId; worth: number } | undefined, cheap: { id: GearId; worth: number } | undefined;
    for (const g of GEAR) {
      if (!gearUnlocked(s, g.id) || s.gear[g.id] >= g.max) continue;
      const cost = gearCost(s, g.id);
      s.gear[g.id] += 1;
      let gain = score(s, goal, lean) - base;
      s.gear[g.id] -= 1;
      // Steps that only pay off later (accuracy, milestones) still get bought when they cost next to nothing.
      gain = Math.max(gain, 1e-4);
      const worth = Math.log(gain) - cost.plus(1).ln();
      if (!best || worth > best.worth) best = { id: g.id, worth };
      if (cost.lte(s.coins.times(0.05)) && (!cheap || worth > cheap.worth)) cheap = { id: g.id, worth };
    }
    if (best && pay(best.id)) continue;
    if (cheap && pay(cheap.id)) continue;
    return;
  }
}

// ---- relics ----

const held = (s: GameState): Relic[] => [...s.equipped, ...s.inventory];

/** Puts on these relics and stows the rest. */
function wear(s: GameState, chosen: Relic[]): void {
  const rest = held(s).filter((r) => !chosen.includes(r));
  s.equipped = chosen.map(({ slot: _, ...r }) => r as Relic);
  s.inventory = rest.map((r, slot) => ({ ...r, slot }));
}

/** By rarity and level alone: what looks best. */
export function wearBestLooking(s: GameState): void {
  const sorted = held(s).sort((a, b) => relicScore(b) - relicScore(a));
  wear(s, sorted.slice(0, RELIC_SLOTS));
}

export function wearSometimes(s: GameState, random: () => number): void {
  if (random() > 0.03 || !s.inventory.length) return;
  const worn = [...s.equipped];
  const pick = s.inventory[Math.floor(random() * s.inventory.length)]!;
  if (worn.length < RELIC_SLOTS) worn.push(pick);
  else worn[Math.floor(random() * worn.length)] = pick;
  wear(s, held(s).filter((r) => r === pick || (worn.includes(r) && r !== pick)).slice(0, RELIC_SLOTS));
}

/** Tries every stored relic in every place and keeps what scores best, until nothing improves. */
export function wearWisely(s: GameState, goal: Goal, lean: Lean): void {
  for (let pass = 0; pass < 2; pass++) {
    let changed = false;
    // Only the more promising ones are tried, so a full inventory stays quick to judge.
    const candidates = [...s.inventory].sort((a, b) => relicScore(b) - relicScore(a)).slice(0, 14);
    for (const relic of candidates) {
      const worn = s.equipped;
      let best = score(s, goal, lean), choice: Relic[] | undefined;
      const places = worn.length < RELIC_SLOTS ? [worn.length] : worn.map((_, i) => i);
      for (const i of places) {
        const next = [...worn];
        next[i] = relic;
        s.equipped = next;
        const value = score(s, goal, lean);
        if (value > best + 1e-9) [best, choice] = [value, next];
      }
      s.equipped = worn;
      if (choice) {
        wear(s, choice.map((r) => held(s).find((h) => h.id === r.id)!));
        changed = true;
      }
    }
    if (!changed) return;
  }
}

// ---- the Aether shop ----

export const WISHES: ComfortId[] = ['advance', 'arts', 'autobuy', 'autobuy', 'slots', 'sets', 'slots', 'autosell'];

export function shopInOrder(s: GameState): void {
  const count: Partial<Record<ComfortId, number>> = {};
  for (const id of WISHES) {
    count[id] = (count[id] ?? 0) + 1;
    if (s.shop.owned[id] >= count[id]!) continue;
    if (!buyComfort(s, id)) return;
  }
}

export function shopWild(s: GameState, random: () => number): void {
  if (random() > 0.1) return;
  const open = COMFORTS.filter((c) => (comfortPrice(s.shop, c.id) ?? Infinity) <= aether(s));
  if (open.length) buyComfort(s, open[Math.floor(random() * open.length)]!.id);
}

/** Comforts first, then Aether goes into the relics worn: up to the current floor, up a rarity, better effects. */
export function shopWisely(s: GameState, goal: Goal, lean: Lean): void {
  for (const id of ['advance', 'arts', 'autobuy'] as const) {
    if (!s.shop.owned[id] && !buyComfort(s, id)) return;
  }
  for (let i = 0; i < 40; i++) {
    const worn = [...s.equipped].sort((a, b) => a.level - b.level);
    const old = worn.find((r) => r.level < s.highestFloor * 0.8);
    if (old && aether(s) >= LEVEL_PRICE && raiseLevel(s, old.id)) continue;
    const poor = worn.find((r) => r.rarity < LEGENDARY && aether(s) >= RARITY_PRICES[r.rarity]!);
    if (poor && raiseRarity(s, poor.id)) continue;
    break;
  }
  // Rerolls the effect that does the least, on Legendaries and better.
  for (let i = 0; i < 6 && aether(s) >= 25; i++) {
    const relic = s.equipped.filter((r) => r.rarity >= LEGENDARY && r.rarity <= MYTHIC)[i % RELIC_SLOTS];
    if (!relic) return;
    const base = score(s, goal, lean);
    const without = relic.effects.map((_, index) => {
      const worn = s.equipped;
      s.equipped = worn.map((r) => (r === relic ? { ...r, effects: r.effects.filter((__, j) => j !== index) } : r));
      const lost = base - score(s, goal, lean);
      s.equipped = worn;
      return { index, lost };
    });
    const weakest = without.sort((a, b) => a.lost - b.lost)[0]!;
    if (weakest.lost > 0.02 || !rerollEffect(s, relic.id, weakest.index)) return;
  }
}

export function sellJunk(s: GameState): void {
  const sorted = [...s.inventory].sort((a, b) => relicScore(a) - relicScore(b));
  for (const relic of sorted.slice(0, Math.max(0, sorted.length - 22))) sellRelic(s, relic.id);
}

// ---- souls ----

function offer(s: GameState, tiers: number[]): void {
  for (const tier of offeredSouls(s.dungeon.cleared, s.dungeon.offered)) if (!tiers.includes(tier)) toggleSoul(s, tier);
  for (const tier of tiers) if (!s.dungeon.offered.includes(tier)) toggleSoul(s, tier);
}

const slotsNow = (s: GameState) => soulSlots(ownedSouls(s.dungeon.cleared).length);

/** The newest ones, a direction's favourites first. */
export function soulsByTaste(s: GameState, lean: Lean): void {
  const taste = lean === 'tank' ? [20, 80, 10, 100] : lean === 'balanced' ? [60, 80, 100, 20] : [100, 70, 60, 40];
  const owned = ownedSouls(s.dungeon.cleared).map((soul) => soul.tier);
  const sorted = [...taste.filter((t) => owned.includes(t)), ...owned.filter((t) => !taste.includes(t)).reverse()];
  offer(s, sorted.slice(0, slotsNow(s)));
}

export function soulsWild(s: GameState, random: () => number): void {
  if (random() > 0.02) return;
  const owned = ownedSouls(s.dungeon.cleared).map((soul) => soul.tier).sort(() => random() - 0.5);
  offer(s, owned.slice(0, slotsNow(s)));
}

/** Every combination that fits into the chalice. */
export function soulsWisely(s: GameState, goal: Goal, lean: Lean): void {
  const owned = ownedSouls(s.dungeon.cleared).map((soul) => soul.tier);
  const size = Math.min(slotsNow(s), owned.length);
  if (!size) return;
  let best: number[] = [], value = -Infinity;
  const pick = (from: number, chosen: number[]) => {
    if (chosen.length === size) {
      s.dungeon.offered = chosen;
      const now = score(s, goal, lean);
      if (now > value) [best, value] = [chosen, now];
      return;
    }
    for (let i = from; i < owned.length; i++) pick(i + 1, [...chosen, owned[i]!]);
  };
  const before = s.dungeon.offered;
  pick(0, []);
  s.dungeon.offered = before;
  offer(s, best);
}
