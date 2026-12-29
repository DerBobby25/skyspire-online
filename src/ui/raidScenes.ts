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
  /** Whether it happens down in the deep. */
  deep?: boolean;
  /** Whether it happens in the abyss. */
  abyss?: boolean;
  /** The flask won, if one was. */
  flask?: string;
}

/** What an event is about; where its choices are about different things, by the choice. */
const SUBJECTS: Record<string, string> = {
  "The Last Prisoner": 'prisoner', "The Locksmith's Bench": 'bench', "The Hanging Lantern": 'soullamp', "The Tally Wall": 'tally', "The Open Cage": 'emptycage', "The Warder's Table": 'wardtable', "The Forge of Irons": 'hearth', "The Counting Scales": 'scales', "The Fallen Climber": 'climber', "The Chain into the Dark": 'chainpull', "The Crack in the World": 'crack', "The Singing Keys": 'keyring',
  'Sleeping Patient': 'patient', 'The Cocoon': 'cocoon', 'Little Shrine': 'bowls', 'Giant Puffball': 'puffball', 'The Last Nurse': 'nurse',
  'Watching Wall': 'eyewall', 'Lost Lamb': 'lamb', 'Medicine Cabinet': 'cabinet', 'Bile Pool': 'bilepool', 'Bell on a Stalk': 'stalkbell',
  'Singing Hollow': 'hollow', 'Rat Nest': 'ratnest', 'Herb Garden': 'herbs', 'First Grave': 'coffin',
  'Sealed Reliquary': 'reliquary', 'Old Woman': 'crone', 'Gallows Cage': 'cage', 'Whispering Grave': 'grave', 'Bubbling Cauldron': 'cauldron',
  'Wounded Knight': 'knight', 'Dead Gambler': 'dice', 'Silent Bell': 'bonebell', 'Lost Lantern': 'lantern', 'One-eyed Raven': 'raven',
  'Fairy Ring': 'mushrooms', 'Overturned Cart': 'cart', 'Black Mirror': 'mirror',
  'Open the pack': 'pack', 'Take the purse': 'purse', 'Draw the blade': 'blade', 'Kneel at the stone': 'stone',
  'Take the left way': 'left', 'Take the right way': 'right', Drink: 'cup', 'Search the bottom': 'pool',
};
const ACTS: Record<string, Act> = {
  'Strike off his irons': 'shake', 'Open the strongbox': 'shake', 'Let the light out': 'swing', 'Warm your hands': 'swing', 'Search the straw': 'swing', 'Lie down a while': 'swing',
  'Rake the embers': 'shake', 'Lay your hand in the pan': 'shake', 'Haul it up': 'shake', 'Climb down a way': 'loom', 'Reach through': 'loom', 'Listen at it': 'loom', 'Ring them': 'shake', 'Take the silver key': 'shake',
  'Cut it open': 'shake', 'Search below it': 'swing', 'Burst it': 'shake', 'Cut a slice': 'shake', 'Follow the lamb': 'hop', 'Take its bell': 'hop',
  'Search the cabinet': 'shake', 'Listen to the song': 'loom', 'Drop a stone': 'loom', 'Raid the nest': 'shake', 'Burn the nest': 'shake',
  'Ring it gently': 'shake', 'Cut it down': 'shake', 'Open the coffin': 'shake',
  'Ring it': 'swing', 'Strip the silver': 'swing', 'Break the lock': 'shake', 'Dig it up': 'shake', 'Open it': 'shake', 'Open the pack': 'shake',
  'Search the cart': 'shake', 'Break the glass': 'shake', 'Roll the dice': 'hop', 'Feed it': 'hop', 'Snatch the trinket': 'hop',
  'Follow the light': 'drift', 'Draw the blade': 'rise', 'Look into it': 'loom', 'Take the left way': 'loom', 'Take the right way': 'loom',
};

export function sceneOf(title: string, label: string, effects: RaidEffect[]): Scene {
  const walked = label === 'Move on';
  const has = (type: RaidEffect['type']) => effects.find((e) => e.type === type);
  const hp = effects.find((e) => e.type === 'hp');
  const potion = effects.find((e) => e.type === 'potion');
  const spores = effects.find((e) => e.type === 'spores');
  // The worst of it first, then the best.
  const fate: Fate = has('fight') ? 'fight' : has('curse') || has('poison') || (spores?.type === 'spores' && spores.amount > 2) ? 'curse' : has('boon') ? 'boon' : hp && hp.share < 0 ? 'hurt'
    : potion ? 'potion' : effects.some((e) => e.type === 'glint' && e.amount > 0) ? 'glint' : hp || spores ? 'heal' : 'nothing';
  return {
    thing: SUBJECTS[label] ?? SUBJECTS[title] ?? 'road',
    act: fate === 'fight' ? 'shudder' : walked ? 'recede' : ACTS[label] ?? 'breathe',
    fate,
    deed: walked ? '' : label,
    flask: potion && `flask-${potion.id}`,
  };
}
