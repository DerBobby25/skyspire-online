/** Strong effects that last for one dungeon run. A "+" buff is half again as strong. */

export interface Buff {
  id: string;
  name: string;
  legendary: boolean;
  /** Description for a given strength (1, or 1.5 when upgraded). */
  text: (power: number) => string;
}

export interface OwnedBuff {
  id: string;
  plus: boolean;
}

export const PLUS_POWER = 1.5;

const buff = (id: string, name: string, legendary: boolean, text: Buff['text']): Buff => ({ id, name, legendary, text });
const n = (value: number) => String(Math.round(value * 10) / 10);

export const BUFFS: Buff[] = [
  buff('edge', 'Sharpened Edge', false, (p) => `+${n(25 * p)}% attack`),
  buff('heart', 'Stout Heart', false, (p) => `+${n(30 * p)}% max HP`),
  buff('quick', 'Quickening', false, (p) => `+${n(15 * p)}% attack speed`),
  buff('instinct', 'Keen Instinct', false, (p) => `+${n(12 * p)}% critical chance`),
  buff('savage', 'Savage Strikes', false, (p) => `+${n(40 * p)}% critical damage`),
  buff('skin', 'Stone Skin', false, (p) => `Take ${n(12 * p)}% less damage`),
  buff('blur', 'Blur', false, (p) => `${n(12 * p)}% of enemy attacks miss you`),
  buff('mending', 'Mending', false, (p) => `Regenerate ${n(1.5 * p)}% more HP per second in fights`),
  buff('opener', 'Opening Strike', false, (p) => `The first hit of a fight deals ${n(4 * p)}× damage`),
  buff('rations', 'Victory Rations', false, (p) => `Heal ${n(8 * p)}% of your max HP after each fight`),

  buff('vampire', 'Vampiric Blade', true, (p) => `Each hit heals ${n(2 * p)}% of your max HP`),
  buff('executioner', 'Executioner', true, (p) => `+${n(100 * p)}% damage to enemies below 35% HP`),
  buff('titan', 'Titan Blood', true, (p) => `+${n(60 * p)}% max HP and +${n(20 * p)}% attack`),
  buff('berserk', 'Berserker', true, (p) => `+${n(60 * p)}% attack and +${n(20 * p)}% attack speed`),
  buff('phoenix', 'Phoenix Feather', true, (p) => `Once per run, survive death with ${n(40 * p)}% HP`),
  buff('rhythm', 'Triple Rhythm', true, (p) => `Every third hit is critical, +${n(50 * p)}% critical damage`),
];

export const buffDef = (id: string): Buff | undefined => BUFFS.find((b) => b.id === id);

/** Total strength of a buff across all copies; 0 when not owned. */
export const power = (buffs: OwnedBuff[], id: string): number =>
  buffs.reduce((sum, b) => sum + (b.id === id ? (b.plus ? PLUS_POWER : 1) : 0), 0);

/** Distinct random offers. The Phoenix only helps once, so it is not offered twice. */
export function offerBuffs(owned: OwnedBuff[], legendary: boolean, count = 3): string[] {
  const pool = BUFFS.filter((b) => b.legendary === legendary && !(b.id === 'phoenix' && power(owned, 'phoenix')));
  const offers: string[] = [];
  while (offers.length < count && pool.length) offers.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]!.id);
  return offers;
}
