/** Curses, shop stock and special events of a dungeon run. Everything here is plain data, so a run can be saved. */
import { buffDef, offerBuffs, type OwnedBuff } from './dungeonBuffs';

export interface Curse {
  id: string;
  name: string;
  text: string;
}

export const CURSES: Curse[] = [
  { id: 'dull', name: 'Dull Blade', text: '−15% attack' },
  { id: 'frail', name: 'Frailty', text: '−15% max HP' },
  { id: 'slow', name: 'Heavy Limbs', text: '−12% attack speed' },
  { id: 'exposed', name: 'Exposed', text: 'Take 12% more damage' },
  { id: 'blunt', name: 'Blunted Edge', text: '−40% critical damage' },
];

export const curseDef = (id: string): Curse | undefined => CURSES.find((c) => c.id === id);

export type Effect =
  | { type: 'buff'; id: string }
  | { type: 'curse'; id: string }
  /** Positive gains Glint, negative spends it. */
  | { type: 'glint'; amount: number }
  /** Share of max HP: positive heals, negative hurts. */
  | { type: 'hp'; share: number };

export interface Option {
  label: string;
  effects: Effect[];
  /** Shown instead of the effects, which stay a surprise. */
  hidden?: string;
}

export interface DungeonEvent {
  title: string;
  story: string;
  options: Option[];
}

export interface ShopItem {
  id: string;
  price: number;
  sold: boolean;
}

export const GLINT = { monster: 30, elite: 70 };
export const PRICE = { normal: 55, legendary: 140 };
const SHOP_BUFFS = 3;
const SHOP_LEGENDARY_CHANCE = 0.4;

export function rollShop(owned: OwnedBuff[]): ShopItem[] {
  const items = offerBuffs(owned, false, SHOP_BUFFS).map((id) => ({ id, price: PRICE.normal, sold: false }));
  if (Math.random() < SHOP_LEGENDARY_CHANCE) {
    items.push({ id: offerBuffs(owned, true, 1)[0]!, price: PRICE.legendary, sold: false });
  }
  return items;
}

/** One sentence per effect. */
export function describe(effect: Effect): string {
  if (effect.type === 'buff') return `${buffDef(effect.id)!.name}: ${buffDef(effect.id)!.text(1)}`;
  if (effect.type === 'curse') return `${curseDef(effect.id)!.name}: ${curseDef(effect.id)!.text}`;
  if (effect.type === 'glint') return effect.amount > 0 ? `Gain ${effect.amount} Glint` : `Pay ${-effect.amount} Glint`;
  return effect.share > 0 ? `Heal ${Math.round(effect.share * 100)}% HP` : `Lose ${Math.round(-effect.share * 100)}% HP`;
}

const leave: Option = { label: 'Walk away', effects: [] };

type Factory = (owned: OwnedBuff[]) => DungeonEvent;

const curses = (count: number) =>
  [...CURSES].sort(() => Math.random() - 0.5).slice(0, count).map((c) => c.id);

export const EVENTS: Factory[] = [
  // Good: pick your reward.
  (owned) => ({
    title: 'Forgotten Shrine',
    story: 'An old shrine still hums with power. You may take one thing from it.',
    options: [
      ...offerBuffs(owned, false, 2).map((id): Option => ({ label: buffDef(id)!.name, effects: [{ type: 'buff', id }] })),
      { label: 'Take the offerings', effects: [{ type: 'glint', amount: 60 }] },
    ],
  }),
  () => ({
    title: 'Clear Spring',
    story: 'Cold, clean water bubbles between the stones. Something glitters at the bottom.',
    options: [
      { label: 'Drink', effects: [{ type: 'hp', share: 0.35 }] },
      { label: 'Fish out the glitter', effects: [{ type: 'glint', amount: 50 }] },
    ],
  }),
  // Bad: pick your misfortune.
  () => {
    const [a, b] = curses(2);
    return {
      title: 'Cursed Crossing',
      story: 'A hex hangs over the only bridge. There is no way around it.',
      options: [
        { label: curseDef(a!)!.name, effects: [{ type: 'curse', id: a! }] },
        { label: curseDef(b!)!.name, effects: [{ type: 'curse', id: b! }] },
        { label: 'Force your way through', effects: [{ type: 'hp', share: -0.25 }] },
      ],
    };
  },
  () => ({
    title: 'Collapsing Floor',
    story: 'The ground gives way. You can save yourself or your pouch.',
    options: [
      { label: 'Take the fall', effects: [{ type: 'hp', share: -0.2 }] },
      { label: 'Drop the pouch', effects: [{ type: 'glint', amount: -40 }] },
    ],
  }),
  // Trade-offs.
  (owned) => {
    const id = offerBuffs(owned, true, 1)[0]!;
    return {
      title: 'Blood Altar',
      story: 'The altar offers great strength and asks for blood.',
      options: [{ label: 'Pay in blood', effects: [{ type: 'hp', share: -0.3 }, { type: 'buff', id }] }, leave],
    };
  },
  (owned) => {
    const id = offerBuffs(owned, true, 1)[0]!;
    return {
      title: 'Hooded Stranger',
      story: '“A gift,” the stranger whispers, “with a small string attached.”',
      options: [{ label: 'Accept', effects: [{ type: 'buff', id }, { type: 'curse', id: curses(1)[0]! }] }, leave],
    };
  },
  (owned) => ({
    title: 'Wandering Smith',
    story: 'A smith offers to work on your gear, for a price.',
    options: [
      ...offerBuffs(owned, false, 2).map(
        (id): Option => ({ label: buffDef(id)!.name, effects: [{ type: 'glint', amount: -35 }, { type: 'buff', id }] }),
      ),
      leave,
    ],
  }),
  // A gamble: the result is rolled now and revealed by opening it.
  () => ({
    title: 'Sealed Chest',
    story: 'A heavy chest. Something shifts inside when you touch it.',
    options: [
      {
        label: 'Open it',
        hidden: 'Riches, or teeth.',
        effects: Math.random() < 0.6 ? [{ type: 'glint', amount: 100 }] : [{ type: 'hp', share: -0.3 }],
      },
      leave,
    ],
  }),
];

export const rollEvent = (owned: OwnedBuff[]): DungeonEvent => EVENTS[Math.floor(Math.random() * EVENTS.length)]!(owned);
