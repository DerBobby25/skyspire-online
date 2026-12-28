/** How the outcome of a choice is shown and heard: what stands in the picture, how it moves and what flies about. */
import type { RaidEffect } from '../game/raidContent';

/** The movement of what stands there. */
export type Act = 'breathe' | 'swing' | 'shake' | 'hop' | 'drift' | 'rise' | 'loom' | 'recede' | 'shudder';
/** What the choice brought, for what flies about and how it sounds. */
export type Fate = 'glint' | 'potion' | 'boon' | 'heal' | 'curse' | 'hurt' | 'fight' | 'nothing';

export interface Scene {
  /** The picture of a thing, out of assets/raids/ossuary. */
  thing: string;
  act: Act;
  fate: Fate;
  /** The choice, for the sound of the deed; empty when one walked on. */
  deed: string;
  /** The flask won, if one was. */
  flask?: string;
}

/** What an event is about; where its choices are about different things, by the choice. */
const SUBJECTS: Record<string, string> = {
  'Sealed Reliquary': 'reliquary', 'Old Woman': 'crone', 'Gallows Cage': 'cage', 'Whispering Grave': 'grave', 'Bubbling Cauldron': 'cauldron',
  'Wounded Knight': 'knight', 'Dead Gambler': 'dice', 'Silent Bell': 'bonebell', 'Lost Lantern': 'lantern', 'One-eyed Raven': 'raven',
  'Fairy Ring': 'mushrooms', 'Overturned Cart': 'cart', 'Black Mirror': 'mirror',
  'Open the pack': 'pack', 'Take the purse': 'purse', 'Draw the blade': 'blade', 'Kneel at the stone': 'stone',
  'Take the left way': 'left', 'Take the right way': 'right', Drink: 'cup', 'Search the bottom': 'pool',
};
const ACTS: Record<string, Act> = {
  'Ring it': 'swing', 'Strip the silver': 'swing', 'Break the lock': 'shake', 'Dig it up': 'shake', 'Open it': 'shake', 'Open the pack': 'shake',
  'Search the cart': 'shake', 'Break the glass': 'shake', 'Roll the dice': 'hop', 'Feed it': 'hop', 'Snatch the trinket': 'hop',
  'Follow the light': 'drift', 'Draw the blade': 'rise', 'Look into it': 'loom', 'Take the left way': 'loom', 'Take the right way': 'loom',
};

export function sceneOf(title: string, label: string, effects: RaidEffect[]): Scene {
  const walked = label === 'Move on';
  const has = (type: RaidEffect['type']) => effects.find((e) => e.type === type);
  const hp = effects.find((e) => e.type === 'hp');
  const potion = effects.find((e) => e.type === 'potion');
  // The worst of it first, then the best.
  const fate: Fate = has('fight') ? 'fight' : has('curse') ? 'curse' : has('boon') ? 'boon' : hp && hp.share < 0 ? 'hurt'
    : potion ? 'potion' : has('glint') ? 'glint' : hp ? 'heal' : 'nothing';
  return {
    thing: SUBJECTS[label] ?? SUBJECTS[title] ?? 'road',
    act: fate === 'fight' ? 'shudder' : walked ? 'recede' : ACTS[label] ?? 'breathe',
    fate,
    deed: walked ? '' : label,
    flask: potion && `flask-${potion.id}`,
  };
}
