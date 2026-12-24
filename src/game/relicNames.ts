import type { RelicStat } from './relics';

/** What a relic is. The kind picks the icon and the nouns used in its name. */
export const RELIC_KINDS = {
  ring: ['Ring', 'Band', 'Signet'],
  necklace: ['Necklace', 'Chain', 'Pendant'],
  bracelet: ['Bracelet', 'Bangle', 'Wristlet'],
  earring: ['Earring', 'Ear Drop', 'Stud'],
  brooch: ['Brooch', 'Clasp', 'Pin'],
  belt: ['Belt', 'Sash', 'Girdle'],
  circlet: ['Circlet', 'Diadem', 'Headband'],
  talisman: ['Talisman', 'Charm', 'Totem'],
};

export type RelicKind = keyof typeof RELIC_KINDS;

/** One list per rarity, so the name already hints at the quality. */
export const PREFIXES = [
  ['Plain', 'Worn', 'Tarnished', 'Simple'],
  ['Polished', 'Sturdy', 'Engraved', 'Fine'],
  ['Gleaming', 'Runed', 'Silvered', 'Vivid'],
  ['Arcane', 'Ancient', 'Radiant', 'Sovereign'],
  ['Exalted', 'Celestial', 'Eternal', 'Transcendent'],
  ['Primordial', 'Genesis', 'Empyrean', 'Worldheart'],
];

/** How often a relic of each rarity follows a theme. */
export const THEME_CHANCE = [0.15, 0.3, 0.55, 0.8, 0.95, 0.95];

export interface Theme {
  name: string;
  /** The first two define the theme; the third only joins relics with three effects. */
  stats: [RelicStat, RelicStat, RelicStat];
  skills: string[];
}

export const THEMES: Theme[] = [
  { name: 'Speed', stats: ['speed', 'evasion', 'accuracy'], skills: ['footwork'] },
  { name: 'Might', stats: ['attack', 'critDamage', 'hp'], skills: ['edge', 'brutal', 'endlessEdge'] },
  { name: 'Precision', stats: ['accuracy', 'critChance', 'critDamage'], skills: ['aim', 'eye'] },
  { name: 'the Bulwark', stats: ['block', 'hp', 'evasion'], skills: ['bulwark', 'parry', 'endlessGuard'] },
  { name: 'Vitality', stats: ['hp', 'block', 'evasion'], skills: ['vigor', 'recovery'] },
  { name: 'Fortune', stats: ['coins', 'xp', 'critChance'], skills: ['scavenger', 'haggle', 'endlessGreed'] },
  { name: 'Insight', stats: ['xp', 'accuracy', 'coins'], skills: ['student', 'aim'] },
  { name: 'Shadows', stats: ['evasion', 'critChance', 'speed'], skills: ['footwork', 'eye'] },
];
