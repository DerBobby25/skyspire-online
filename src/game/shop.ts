// The Aether shop. Aether comes only from the first clear of each dungeon, as much as the floor it lies on, so it
// follows from the cleared dungeons and only what has been spent is stored.
import { GEAR, type GearId } from './gear';

export type ComfortId = 'advance' | 'arts' | 'autosell' | 'autobuy' | 'slots' | 'sets';

export interface Comfort {
  id: ComfortId;
  name: string;
  /** One price for every time it can be bought. */
  prices: readonly number[];
  /** What the next purchase brings, by how often it was bought. */
  text: (owned: number) => string;
}

export const SLOTS_PER_PURCHASE = 5;
/** Seconds between two rounds of buying, by how often Auto-buy was bought. */
export const AUTOBUY_SECONDS = [Infinity, 10, 5] as const;

export const COMFORTS: readonly Comfort[] = [
  { id: 'advance', name: 'Auto-advance', prices: [5], text: () => 'The hero challenges floor bosses on their own.' },
  { id: 'arts', name: 'Automatic sword arts', prices: [20], text: () => 'Ready sword arts fire by themselves, in the tower and in dungeons.' },
  { id: 'autosell', name: 'Auto-sell', prices: [30], text: () => 'New relics up to a rarity you pick are sold at once.' },
  { id: 'autobuy', name: 'Auto-buy', prices: [100, 200], text: (n) => (n ? 'Buys equipment every 5 seconds instead of 10.' : 'Buys max equipment every 10 seconds. You tick what it may buy.') },
  { id: 'slots', name: 'Bigger inventory', prices: [60, 120, 240], text: () => `${SLOTS_PER_PURCHASE} more places for relics.` },
  { id: 'sets', name: 'Soul set', prices: [80, 150], text: () => 'Save the offered souls and bring them back with one click.' },
];

export interface ShopState {
  spent: number;
  owned: Record<ComfortId, number>;
  /** Auto-buy switched off for the time being. */
  paused: boolean;
  /** Equipment Auto-buy leaves alone. */
  skipped: GearId[];
  /** Saved soul sets, by their dungeons' floors. */
  sets: number[][];
  /** Seconds since Auto-buy last went shopping. */
  timer: number;
}

export const newShop = (): ShopState => ({ spent: 0, paused: false, owned: { advance: 0, arts: 0, autosell: 0, autobuy: 0, slots: 0, sets: 0 }, skipped: [], sets: [], timer: 0 });

export const aetherEarned = (cleared: readonly number[]): number => cleared.reduce((sum, tier) => sum + tier, 0);

/** The price of the next purchase; none when there is nothing more to buy. */
export const comfortPrice = (shop: ShopState, id: ComfortId): number | undefined =>
  COMFORTS.find((c) => c.id === id)!.prices[shop.owned[id]];

export const REROLL_PRICE = 25;
export const LEVEL_PRICE = 40;
/** To the next rarity, by the rarity a relic has now. Nothing becomes Mythic. */
export const RARITY_PRICES = [30, 60, 120, 250] as const;

const whole = (value: unknown, max: number): number =>
  typeof value === 'number' && Number.isInteger(value) && value > 0 ? Math.min(max, value) : 0;

/** Reads a stored shop; anything odd in it falls back to nothing bought. */
export function reviveShop(value: unknown): ShopState {
  const shop = newShop();
  if (typeof value !== 'object' || value === null) return shop;
  const data = value as Record<string, any>;
  shop.spent = whole(data.spent, Number.MAX_SAFE_INTEGER);
  for (const comfort of COMFORTS) shop.owned[comfort.id] = whole(data.owned?.[comfort.id], comfort.prices.length);
  shop.paused = data.paused === true;
  if (Array.isArray(data.skipped)) shop.skipped = GEAR.map((g) => g.id).filter((id) => data.skipped.includes(id));
  if (Array.isArray(data.sets)) {
    shop.sets = data.sets.slice(0, shop.owned.sets).map((set: unknown) => (Array.isArray(set) ? set.filter(Number.isInteger).slice(0, 3) : []));
  }
  return shop;
}
