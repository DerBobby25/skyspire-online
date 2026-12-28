// The souls of the dungeon bosses. The first clear of a dungeon up to floor 100 claims its boss's soul for good; a few
// of them at a time can be offered to the chalice, and only those lend the hero their power.

export interface Soul {
  /** The dungeon it comes from, by its floor. */
  tier: number;
  boss: string;
  name: string;
  colour: string;
}

export const SOULS: readonly Soul[] = [
  { tier: 10, boss: 'Briar Warden', name: 'Thorns', colour: '#5fd06a' },
  { tier: 20, boss: 'Deepmaw', name: 'Devour', colour: '#c9925a' },
  { tier: 30, boss: 'Glacier Matron', name: 'Frostbite', colour: '#74d8ff' },
  { tier: 40, boss: 'Pyre Colossus', name: 'Wildfire', colour: '#ff7a2a' },
  { tier: 50, boss: 'Abyss Regent', name: 'Undertow', colour: '#2fc4a8' },
  { tier: 60, boss: 'Tempest Sovereign', name: 'Chain Lightning', colour: '#a48cf2' },
  { tier: 70, boss: 'Pharaoh of Glass', name: 'Glass Pact', colour: '#ffd34a' },
  { tier: 80, boss: 'The Red Countess', name: 'Blood Court', colour: '#ff3d63' },
  { tier: 90, boss: 'The Grand Engine', name: 'Overclock', colour: '#9fb8d8' },
  { tier: 100, boss: 'Aethon', name: 'Heart of the Spire', colour: '#fff2c0' },
];

export const soulOf = (tier: number): Soul | undefined => SOULS.find((soul) => soul.tier === tier);

/** How many souls it takes to have the first, second and third place in the chalice. */
export const SLOT_NEEDS = [1, 4, 8] as const;
export const soulSlots = (owned: number): number => SLOT_NEEDS.filter((need) => owned >= need).length;

export const ownedSouls = (cleared: readonly number[]): Soul[] => SOULS.filter((soul) => cleared.includes(soul.tier));

/** The offered souls that count: owned, each once, no more than there are places. */
const lately = new Map<string, number[]>();

export function offeredSouls(cleared: readonly number[], offered: readonly number[]): number[] {
  const key = `${cleared.join()};${offered.join()}`;
  let known = lately.get(key);
  if (!known) {
    if (lately.size > 500) lately.clear();
    lately.set(key, (known = workOut(cleared, offered)));
  }
  return [...known];
}

function workOut(cleared: readonly number[], offered: readonly number[]): number[] {
  const owned = ownedSouls(cleared).map((soul) => soul.tier);
  return [...new Set(offered)].filter((tier) => owned.includes(tier)).slice(0, soulSlots(owned.length));
}

/** How much the Heart of the Spire adds to the other souls. */
const HEART = 0.25;

/** What the offered souls do, all zero without any. */
export function soulPower(offered: readonly number[]) {
  const has = (tier: number) => offered.includes(tier);
  const k = has(100) ? 1 + HEART : 1;
  const of = (tier: number, value: number) => (has(tier) ? value * k : 0);
  return {
    /** Share of the attack struck back when hit. */
    thorns: of(10, 0.25),
    /** Share of max HP healed by every kill. */
    devour: of(20, 0.08),
    /** Every so many landed hits the enemy misses a turn. */
    freezeEvery: has(30) ? (has(100) ? 5 : 6) : 0,
    /** A critical hit burns the enemy for this share of the attack a second. */
    burn: of(40, 0.5),
    /** Share added to the number of enemies one hit can take down. */
    undertow: of(50, 1),
    /** What every fifth landed hit is multiplied by. */
    chain: has(60) ? 1 + 2 * k : 1,
    glassAttack: of(70, 0.6),
    glassHp: has(70) ? 0.3 : 0,
    /** Share of max HP healed by a critical hit. */
    blood: of(80, 0.04),
    /** Share taken off the cooldown of sword arts. */
    overclock: of(90, 0.3),
  };
}
export type SoulPower = ReturnType<typeof soulPower>;

export const BURN_SECONDS = 3;
/** Seconds between two bursts of a fire, and how many there are. */
export const BURN_TICK = 0.5;
export const BURN_TICKS = BURN_SECONDS / BURN_TICK;

const percent = (value: number) => `${Math.round(value * 1000) / 10}%`;

/** What a soul does, in words; with the Heart of the Spire among the offered ones, the stronger numbers. */
export function soulText(tier: number, offered: readonly number[]): string {
  const p = soulPower([tier, ...(offered.includes(100) ? [100] : [])]);
  switch (tier) {
    case 10: return `When you are hit, you strike back with ${percent(p.thorns)} of your attack.`;
    case 20: return `Every kill heals ${percent(p.devour)} of your HP.`;
    case 30: return `Every ${p.freezeEvery}th hit freezes the enemy: it misses its next attack.`;
    case 40: return `Critical hits set the enemy ablaze for ${percent(p.burn)} of your attack a second, ${BURN_SECONDS} seconds long.`;
    case 50: return `One hit can take down ${percent(p.undertow)} more enemies with overkill.`;
    case 60: return `Every 5th hit deals ${Math.round(p.chain * 10) / 10}x damage.`;
    case 70: return `+${percent(p.glassAttack)} attack, but -${percent(p.glassHp)} HP.`;
    case 80: return `Critical hits heal ${percent(p.blood)} of your HP.`;
    case 90: return `Sword arts recharge ${percent(p.overclock)} faster.`;
    default: return `Your other offered souls are ${percent(HEART)} stronger.`;
  }
}
