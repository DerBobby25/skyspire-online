/** What the raids are made of: their places, potions and events. Everything here is plain data, so a run can be saved. */
import { CURSES, curseDef } from './dungeonEvents';
import { buffDef } from './dungeonBuffs';

/** How a gatekeeper's blows are answered: one press, two presses, or holding and letting go. */
export type Answer = 'timed' | 'double' | 'hold';

export interface RaidDef {
  name: string;
  /** The tower floor its enemies are measured by. */
  floor: number;
  gatekeeper: string;
  answer: Answer;
  /** The gatekeeper's three blows, one more for every phase. */
  blows: [string, string, string];
  /**
   * For each blow the moments to press, in seconds after it is announced. Without, there is one moment, RAID.windUp,
   * answered as `answer` says.
   */
  rhythms?: [number[], number[], number[]];
  monsters: [string, string, string, string];
}

export const RAIDS: RaidDef[] = [
  { name: 'Ashen Ossuary', floor: 104, gatekeeper: 'The Bellwarden', answer: 'timed', blows: ['Third Toll', 'Grave Quake', 'Death Knell'],
    // Three even strokes; two double knocks; one stroke, a long breath and then three at once.
    rhythms: [[1.2, 1.75, 2.3], [1, 1.25, 1.9, 2.15], [1.1, 2.1, 2.35, 2.6]], monsters: ['Bone Reaver', 'Cinder Wraith', 'Ossuary Hound', 'Pale Executioner'] },
  { name: 'The Festering Deep', floor: 126, gatekeeper: 'The Plague Shepherd', answer: 'double', blows: ['Swarm', 'Bile Flood', 'Black Harvest'], monsters: ['Spore Brute', 'Maw Crawler', 'Rot Priest', 'Hive Mother'] },
  { name: 'The Chained Abyss', floor: 150, gatekeeper: 'The Jailer', answer: 'hold', blows: ['Shackle', 'Falling Chains', 'Final Sentence'], monsters: ['Chain Ghoul', 'Void Warder', 'Rift Stalker', 'Iron Penitent'] },
];

export type PotionId = 'heal' | 'regen' | 'strength' | 'dodge' | 'guard';

export const POTIONS: Record<PotionId, { name: string; text: string; seconds: number; price: number }> = {
  heal: { name: 'Healing Potion', text: 'Heals 40% of max HP at once', seconds: 0, price: 50 },
  regen: { name: 'Regeneration Potion', text: 'Heals 5% of max HP per second for 10s', seconds: 10, price: 50 },
  strength: { name: 'Strength Potion', text: '+60% attack for 12s', seconds: 12, price: 55 },
  dodge: { name: 'Dodge Potion', text: '+40% chance to evade attacks for 12s', seconds: 12, price: 45 },
  guard: { name: 'Warding Potion', text: 'Take half damage for 10s, heavy blows too', seconds: 10, price: 60 },
};
export const POTION_IDS = Object.keys(POTIONS) as PotionId[];
export const potionDef = (id: string) => POTIONS[id as PotionId] as (typeof POTIONS)[PotionId] | undefined;

/** The dungeon buffs a raid event can give, at half their strength. */
export const BOONS = ['edge', 'heart', 'quick', 'instinct', 'savage', 'skin'];
export const BOON_POWER = 0.5;

export type RaidEffect =
  | { type: 'boon'; id: string }
  | { type: 'curse'; id: string }
  | { type: 'potion'; id: PotionId }
  | { type: 'glint'; amount: number }
  | { type: 'hp'; share: number };

/** What an option leads to is rolled when the event appears, and is not told before it is taken. */
export interface RaidOption {
  label: string;
  effects: RaidEffect[];
}

export interface RaidEvent {
  title: string;
  story: string;
  options: RaidOption[];
}

export function describeRaid(effect: RaidEffect): string {
  if (effect.type === 'boon') return `${buffDef(effect.id)!.name}: ${buffDef(effect.id)!.text(BOON_POWER)}`;
  if (effect.type === 'curse') return `${curseDef(effect.id)!.name}: ${curseDef(effect.id)!.text}`;
  if (effect.type === 'potion') return `${POTIONS[effect.id].name}: ${POTIONS[effect.id].text}`;
  if (effect.type === 'glint') return effect.amount > 0 ? `Gain ${effect.amount} Glint` : `Pay ${-effect.amount} Glint`;
  return effect.share > 0 ? `Heal ${Math.round(effect.share * 100)}% HP` : `Lose ${Math.round(-effect.share * 100)}% HP`;
}

const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!;
const walk: RaidOption = { label: 'Walk away', effects: [] };
/** One of two fates: the first with this chance. */
const chance = (label: string, odds: number, good: RaidEffect[], bad: RaidEffect[]): RaidOption => ({ label, effects: Math.random() < odds ? good : bad });
const curse = (): RaidEffect => ({ type: 'curse', id: pick(CURSES).id });
const hp = (share: number): RaidEffect => ({ type: 'hp', share });
const boon = (...ids: string[]): RaidEffect => ({ type: 'boon', id: pick(ids) });
const potion = (): RaidEffect => ({ type: 'potion', id: pick(POTION_IDS) });
const glint = (amount: number): RaidEffect => ({ type: 'glint', amount });

const EVENTS: (() => RaidEvent)[] = [
  () => ({
    title: 'Fallen Raider',
    story: 'Someone came this far before you. Their pack is still here.',
    options: [chance('Open the pack', 0.7, [potion()], [curse()]), chance('Take the purse', 0.75, [glint(60)], [hp(-0.2)]), walk],
  }),
  () => ({
    title: 'Old War Shrine',
    story: 'A rusted blade and a worn stone. Something still listens here.',
    options: [
      chance('Draw the blade', 0.7, [boon('edge', 'savage', 'instinct')], [curse()]),
      chance('Kneel at the stone', 0.7, [boon('heart', 'skin', 'quick')], [hp(-0.2)]),
      walk,
    ],
  }),
  () => ({
    title: 'Hexed Path',
    story: 'Two ways lead on, and both smell of old magic. There is no way back.',
    options: ['Take the left way', 'Take the right way'].map((label) => chance(label, 0.3, [], Math.random() < 0.6 ? [curse()] : [hp(-0.25)])),
  }),
  () => ({
    title: 'Sealed Reliquary',
    story: 'Something shifts inside when you touch it.',
    options: [chance('Open it', 0.65, [potion()], [hp(-0.3)]), walk],
  }),
  () => ({
    title: 'Still Water',
    story: 'A pool without a ripple. It smells of iron.',
    options: [chance('Drink', 0.7, [hp(0.35)], [hp(-0.2)]), chance('Search the bottom', 0.6, [glint(70)], [hp(-0.15)]), walk],
  }),
];

export const rollRaidEvent = (): RaidEvent => pick(EVENTS)();
