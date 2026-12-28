/**
 * The skill tree. Three trunks fork into two paths each. A path runs through small skills to a first
 * keystone, on to two expensive skills, a second great skill and the stronger keystone, and ends in
 * an endless skill. Bridges join neighbouring paths. A node opens once one parent has enough ranks.
 */
export type Branch = 'blade' | 'guard' | 'fortune';
export type ArtId = 'cleave' | 'wind' | 'rush';
export type SkillKind = 'small' | 'notable' | 'art' | 'keystone' | 'bridge' | 'endless';

/**
 * Everything skills can change. Shares are fractions (0.05 is 5%), the rest are plain amounts.
 * Skills of one kind add up, so each further one is worth relatively less. Keystones multiply.
 */
export type Mod =
  | 'attack' | 'hp' | 'speed' | 'crit' | 'critDamage' | 'accuracy' | 'sureHit'
  | 'block' | 'armor' | 'evasion' | 'evasionShare' | 'regen' | 'leech' | 'revive' | 'counter'
  | 'boss' | 'execute' | 'opener' | 'lastStand' | 'rhythm' | 'cleave' | 'artHeal' | 'cooldown'
  | 'coins' | 'xp' | 'kills' | 'cost' | 'overkill' | 'drop' | 'bossTime';
export type Mods = Partial<Record<Mod, number>>;
/** Factors that keystones put on top of everything else. */
export type Factor = 'attack' | 'hp' | 'speed' | 'block' | 'damageTaken' | 'evasion' | 'coins' | 'xp' | 'kills' | 'cost';
export type Factors = Partial<Record<Factor, number>>;

/** Size of the drawing the node positions refer to. */
export const BOARD = { width: 3300, height: 1960, core: { x: 1650, y: 980 } };

/** A spot at an angle (degrees, 90 is up) and distance from the core, stretched to a wide screen. */
const at = (angle: number, distance: number) => ({
  x: Math.round(BOARD.core.x + 1.72 * distance * Math.cos((angle * Math.PI) / 180)),
  y: Math.round(BOARD.core.y - 1.06 * distance * Math.sin((angle * Math.PI) / 180)),
});

export interface SkillDef {
  id: string;
  branch: Branch;
  kind: SkillKind;
  name: string;
  /** Per rank, or in full for single nodes. */
  effect: string;
  max: number;
  cost: number;
  /** Any one of these opens the node; none means it is open from the start. */
  parents: string[];
  x: number;
  y: number;
  /** Added per rank. */
  gives: Mods;
  factors?: Factors;
  /** 1 or 2 for keystones. */
  tier?: number;
  art?: ArtId;
}

/** What the first keystone of each tier costs; each further one of that tier costs that much more again. */
export const KEYSTONE_COSTS = [15, 60];

type Extra = { factors?: Factors; tier?: number; art?: ArtId };
const skill = (
  branch: Branch, id: string, kind: SkillKind, name: string, effect: string, max: number, cost: number,
  parents: string[], spot: { x: number; y: number }, gives: Mods, extra: Extra = {},
): SkillDef => ({ id, branch, kind, name, effect, max, cost, parents, ...spot, gives, ...extra });

const keystone = (
  branch: Branch, id: string, tier: number, name: string, effect: string,
  parent: string, spot: { x: number; y: number }, gives: Mods, factors: Factors,
): SkillDef => skill(branch, id, 'keystone', name, effect, 1, KEYSTONE_COSTS[tier - 1]!, [parent], spot, gives, { factors, tier });

type Node = [id: string, name: string, effect: string, gives: Mods];
interface Path {
  name: string;
  branch: Branch;
  angle: number;
  trunk: string;
  /** Where the side skill sits: degrees off the path and distance, clear of the bridges. */
  sideAt: [number, number];
  first: Node;
  second: Node;
  side: Node;
  notable: Node;
  third: Node;
  keystone: [id: string, name: string, effect: string, gives: Mods, factors: Factors];
  forks: [Node, Node];
  great: Node;
  mastery: [id: string, name: string, effect: string, gives: Mods, factors: Factors];
  endless: Node;
}

const PATHS: Path[] = [
  {
    name: 'Berserker', branch: 'blade', angle: 120, trunk: 'edge', sideAt: [-16, 300],
    first: ['brutal', 'Brutality', '+8% critical damage and +1% attack', { critDamage: 0.08, attack: 0.01 }],
    second: ['fury', 'Fury', '+4% attack', { attack: 0.04 }],
    side: ['reckless', 'Reckless', '+6% attack below half HP', { lastStand: 0.06 }],
    notable: ['heavy', 'Heavy Blows', '+30% attack', { attack: 0.3 }],
    third: ['cruelty', 'Cruelty', '+4% damage to enemies below 35% HP', { execute: 0.04 }],
    keystone: ['glass', 'Glass Cannon', '40% more attack, but 30% less max HP', {}, { attack: 1.4, hp: 0.7 }],
    forks: [
      ['rage', 'Rage', '+4% attack', { attack: 0.04 }],
      ['butcher', 'Butcher', '+15% critical damage', { critDamage: 0.15 }],
    ],
    great: ['warlord', 'Warlord', '+25% attack and +10% boss damage', { attack: 0.25, boss: 0.1 }],
    mastery: ['shatter', 'Shattering Star', 'A further 10% more attack, and +25% damage to enemies below 35% HP', { execute: 0.25 }, { attack: 1.1 }],
    endless: ['endlessEdge', 'Limit Break', '+0.8% attack', { attack: 0.008 }],
  },
  {
    name: 'Duelist', branch: 'blade', angle: 60, trunk: 'edge', sideAt: [16, 300],
    first: ['eye', 'Keen Eye', '+1.5% critical chance and +1% attack', { crit: 0.015, attack: 0.01 }],
    second: ['aim', 'Precision', '+1 accuracy and +1% attack', { accuracy: 1, attack: 0.01 }],
    side: ['ambush', 'Ambush', '+10% damage to unhurt enemies', { opener: 0.1 }],
    notable: ['flurry', 'Swift Hand', '+12% attack speed', { speed: 0.12 }],
    third: ['rhythm', 'Cadence', 'Every 5th hit deals +12% damage', { rhythm: 0.12 }],
    keystone: ['perfect', 'Perfect Form', 'Attacks never miss and +15% critical chance, but 15% less attack', { sureHit: 1, crit: 0.15 }, { attack: 0.85 }],
    forks: [
      ['tempo', 'Tempo', '+2.5% attack speed', { speed: 0.025 }],
      ['finesse', 'Finesse', '+2% critical chance', { crit: 0.02 }],
    ],
    great: ['deadeye', 'Deadly Aim', '+50% critical damage', { critDamage: 0.5 }],
    mastery: ['saint', 'Sword Saint', 'A further +10% critical chance, +40% critical damage and 5% more attack speed', { crit: 0.1, critDamage: 0.4 }, { speed: 1.05 }],
    endless: ['endlessCrit', 'Razor Edge', '+1.5% critical damage', { critDamage: 0.015 }],
  },
  {
    name: 'Bastion', branch: 'guard', angle: 180, trunk: 'vigor', sideAt: [-16, 380],
    first: ['bulwark', 'Bulwark', '+5% block and +2% attack', { block: 0.05, attack: 0.02 }],
    second: ['parry', 'Parry', '-1.5% damage taken and +2% attack', { armor: 0.015, attack: 0.02 }],
    side: ['thorns', 'Thorns', 'Strike back for 3% of your attack when hit', { counter: 0.03 }],
    notable: ['wall', 'Iron Skin', '+30% block, +15% max HP and +35% attack', { block: 0.3, hp: 0.15, attack: 0.35 }],
    third: ['stalwart', 'Stalwart', '+4% max HP and +2% attack', { hp: 0.04, attack: 0.02 }],
    keystone: ['immovable', 'Immovable', 'Double block, 15% less damage taken and 30% more attack, but 10% slower attacks', {}, { block: 2, damageTaken: 0.85, speed: 0.9, attack: 1.3 }],
    forks: [
      ['rampart', 'Rampart', '+8% block and +3% attack', { block: 0.08, attack: 0.03 }],
      ['colossus', 'Colossus', '+6% max HP and +3% attack', { hp: 0.06, attack: 0.03 }],
    ],
    great: ['juggernaut', 'Juggernaut', '+20% attack and +25% max HP', { attack: 0.2, hp: 0.25 }],
    mastery: ['fortress', 'Living Fortress', '30% more max HP and 15% more attack, and strike back for 30% of your attack', { counter: 0.3 }, { hp: 1.3, attack: 1.15 }],
    endless: ['endlessGuard', 'Unbroken', '+1.5% max HP and +0.5% attack', { hp: 0.015, attack: 0.005 }],
  },
  {
    name: 'Wanderer', branch: 'guard', angle: 240, trunk: 'vigor', sideAt: [13, 340],
    first: ['footwork', 'Footwork', '+0.5 evasion and +2% attack', { evasion: 0.5, attack: 0.02 }],
    second: ['recovery', 'Recovery', '+0.12% HP regen per second and +2% attack', { regen: 0.0012, attack: 0.02 }],
    side: ['survivor', 'Survivor', '+2% attack and +2% max HP', { attack: 0.02, hp: 0.02 }],
    notable: ['windstep', 'Wind Step', '+20% evasion, +10% attack speed and +20% attack', { evasionShare: 0.2, speed: 0.1, attack: 0.2 }],
    third: ['leech', 'Siphon', 'Hits heal 0.15% of your max HP, +2% attack', { leech: 0.0015, attack: 0.02 }],
    keystone: ['phoenix', 'Undying', 'Once per fight a killing blow leaves you at 30% HP, and 20% more attack, but 15% less max HP', { revive: 0.3 }, { hp: 0.85, attack: 1.2 }],
    forks: [
      ['drifter', 'Drifter', '+4% evasion and +3% attack', { evasionShare: 0.04, attack: 0.03 }],
      ['herbalist', 'Herbalist', '+0.15% regen and +3% attack', { regen: 0.0015, attack: 0.03 }],
    ],
    great: ['gale', 'Gale Dancer', '+15% attack speed and +20% attack', { speed: 0.15, attack: 0.2 }],
    mastery: ['eternal', 'Eternal', 'Undying leaves you at 60% HP, and 15% more attack and 25% more evasion', { revive: 0.3 }, { attack: 1.15, evasion: 1.25 }],
    endless: ['endlessWind', 'Far Horizon', '+0.8% attack and +0.5 evasion', { attack: 0.008, evasion: 0.5 }],
  },
  {
    name: 'Explorer', branch: 'fortune', angle: 0, trunk: 'scavenger', sideAt: [16, 380],
    first: ['student', 'Quick Study', '+2% XP and +2% attack', { xp: 0.02, attack: 0.02 }],
    second: ['path', 'Pathfinder', '1 fewer kill to find the boss per 2 ranks, +2% attack', { kills: 0.5, attack: 0.02 }],
    side: ['hunter', 'Trophy Hunter', '+4% boss damage', { boss: 0.04 }],
    notable: ['momentum', 'Momentum', 'Overkill counts up to 5 more monsters, +10% XP and +20% attack', { overkill: 5, xp: 0.1, attack: 0.2 }],
    third: ['pace', 'Forced March', 'Bosses grow stronger 3% more slowly, +1% attack', { bossTime: 1, attack: 0.01 }],
    keystone: ['trail', 'Trailblazer', 'Half as many kills to find the boss, 15% more XP and 25% more attack, but 20% fewer coins', {}, { kills: 0.5, xp: 1.15, coins: 0.8, attack: 1.25 }],
    forks: [
      ['scholar', 'Scholar', '+2% XP and +3% attack', { xp: 0.02, attack: 0.03 }],
      ['scout', 'Scout', '+3% boss damage and +4% attack', { boss: 0.03, attack: 0.04 }],
    ],
    great: ['vanguard', 'Vanguard', '+30% boss damage and +35% attack', { boss: 0.3, attack: 0.35 }],
    mastery: ['walker', 'World Walker', '10% more XP, 15% more attack, bosses grow stronger 15% more slowly and overkill up to 10 more', { bossTime: 5, overkill: 10 }, { xp: 1.1, attack: 1.15 }],
    endless: ['endlessLore', 'Endless Road', '+0.3% XP and +0.8% attack', { xp: 0.003, attack: 0.008 }],
  },
  {
    name: 'Merchant', branch: 'fortune', angle: 300, trunk: 'scavenger', sideAt: [-13, 340],
    first: ['haggle', 'Haggler', '-0.8% equipment cost', { cost: 0.008 }],
    second: ['barter', 'Barter', '+4% coins', { coins: 0.04 }],
    side: ['appraiser', 'Appraiser', '+5% more relics', { drop: 0.05 }],
    notable: ['trade', 'Trade Routes', '+25% coins', { coins: 0.25 }],
    third: ['hoard', 'Hoarder', '+4% coins', { coins: 0.04 }],
    keystone: ['midas', 'Midas', '60% more coins, but 20% less attack', {}, { coins: 1.6, attack: 0.8 }],
    forks: [
      ['tycoon', 'Tycoon', '+8% coins and +2% attack', { coins: 0.08, attack: 0.02 }],
      ['mercenary', 'Mercenary', '+3% attack and +2% max HP', { attack: 0.03, hp: 0.02 }],
    ],
    great: ['guild', 'Guild Master', '+30% coins and +15% attack', { coins: 0.3, attack: 0.15 }],
    mastery: ['dragon', "Dragon's Hoard", '20% more coins, 5% cheaper equipment and 15% more attack', {}, { coins: 1.2, cost: 0.95, attack: 1.15 }],
    endless: ['endlessGreed', 'Golden Touch', '+1.5% coins and +0.5% attack', { coins: 0.015, attack: 0.005 }],
  },
];

function pathSkills(p: Path): SkillDef[] {
  const { branch, angle: a } = p;
  const small = (n: Node, max: number, cost: number, parents: string[], spot: { x: number; y: number }, kind: SkillKind = 'small') =>
    skill(branch, n[0], kind, n[1], n[2], max, cost, parents, spot, n[3]);
  const [kId, kName, kEffect, kGives, kFactors] = p.keystone;
  const [mId, mName, mEffect, mGives, mFactors] = p.mastery;
  return [
    small(p.first, 10, 1, [p.trunk], at(a, 230)),
    small(p.second, 10, 1, [p.first[0]], at(a, 320)),
    small(p.side, 5, 2, [p.first[0]], at(a + p.sideAt[0], p.sideAt[1])),
    small(p.notable, 1, 5, [p.second[0]], at(a, 405), 'notable'),
    small(p.third, 10, 1, [p.notable[0]], at(a, 485)),
    keystone(branch, kId, 1, kName, kEffect, p.third[0], at(a, 575), kGives, kFactors),
    small(p.forks[0], 10, 3, [kId], at(a + 8, 655)),
    small(p.forks[1], 10, 3, [kId], at(a - 8, 655)),
    small(p.great, 1, 15, [p.forks[0][0], p.forks[1][0]], at(a, 725), 'notable'),
    keystone(branch, mId, 2, mName, mEffect, p.great[0], at(a + 4, 825), mGives, mFactors),
    skill(branch, p.endless[0], 'endless', p.endless[1], p.endless[2], Infinity, 1, [p.great[0]], at(a - 7, 815), p.endless[3]),
  ];
}

/** Path names, drawn beyond the end of each path. */
export const LABELS = PATHS.map((p) => ({ text: p.name, branch: p.branch, ...at(p.angle, 930) }));

export const PATH_IDS = PATHS.map((p) => ({ name: p.name, trunk: p.trunk, ids: pathSkills(p).map((s) => s.id) }));

const bridge = (
  branch: Branch, id: string, name: string, effect: string, max: number, cost: number,
  parents: string[], spot: { x: number; y: number }, gives: Mods,
) => skill(branch, id, 'bridge', name, effect, max, cost, parents, spot, gives);

export const SKILLS: SkillDef[] = [
  skill('blade', 'edge', 'small', 'Honed Edge', '+5% attack', 10, 1, [], at(90, 120), { attack: 0.05 }),
  skill('blade', 'cleave', 'art', 'Art: Crescent Cleave', 'A heavy strike worth 6 attacks, far less against bosses', 1, 3, ['edge'], at(90, 225), {}, { art: 'cleave' }),
  skill('blade', 'mastery', 'small', 'Cleave Mastery', '+20% Cleave damage', 10, 1, ['cleave'], at(90, 320), { cleave: 0.2 }),
  skill('guard', 'vigor', 'small', 'Vigor', '+5% max HP and +2% attack', 10, 1, [], at(210, 120), { hp: 0.05, attack: 0.02 }),
  skill('guard', 'wind', 'art', 'Art: Second Wind', 'Heals 35% HP when hurt', 1, 3, ['vigor'], at(210, 225), {}, { art: 'wind' }),
  skill('guard', 'breath', 'small', 'Deep Breath', 'Second Wind heals 4% more HP', 5, 2, ['wind'], at(210, 320), { artHeal: 0.04 }),
  skill('fortune', 'scavenger', 'small', 'Scavenger', '+4% coins and +2% attack', 10, 1, [], at(330, 120), { coins: 0.04, attack: 0.02 }),
  skill('fortune', 'rush', 'art', 'Art: Gale Rush', 'Double attack speed for 6s', 1, 5, ['scavenger'], at(330, 225), {}, { art: 'rush' }),
  skill('fortune', 'tailwind', 'small', 'Tailwind', 'Sword arts recharge 4% faster', 5, 2, ['rush'], at(330, 320), { cooldown: 0.04 }),

  ...PATHS.flatMap(pathSkills),

  // Inner bridges: cheap mixes of neighbouring paths.
  bridge('blade', 'counter', 'Counter', 'Strike back for 5% of your attack when hit', 5, 2, ['fury', 'bulwark'], at(150, 370), { counter: 0.05 }),
  bridge('blade', 'bounty', 'Bounty Hunter', '+5% boss damage and +3% coins', 5, 2, ['aim', 'student'], at(30, 370), { boss: 0.05, coins: 0.03 }),
  bridge('guard', 'veteran', 'Veteran', '+3% XP and +3% max HP', 5, 2, ['footwork', 'haggle'], at(270, 370), { xp: 0.03, hp: 0.03 }),
  bridge('blade', 'duel', 'Executioner', '+5% damage to enemies below 35% HP', 5, 2, ['fury', 'aim'], at(90, 420), { execute: 0.05 }),
  bridge('guard', 'hide', 'Second Skin', '-2% damage taken', 5, 2, ['parry', 'footwork'], at(210, 420), { armor: 0.02 }),
  bridge('fortune', 'treasure', 'Treasure Sense', '+8% more relics', 5, 2, ['path', 'haggle'], at(330, 420), { drop: 0.08 }),

  // Outer bridges: dear hybrids between two paths past their first keystones.
  bridge('blade', 'ravager', 'Ravager', '+3% attack and +5% critical damage', 10, 4, ['butcher', 'tempo'], at(90, 660), { attack: 0.03, critDamage: 0.05 }),
  bridge('blade', 'warden', 'Bloodied Warden', '+2.5% attack and +4% max HP', 10, 4, ['rage', 'colossus'], at(150, 655), { attack: 0.025, hp: 0.04 }),
  bridge('blade', 'champion', 'Champion', '+4% boss damage and +3% attack', 10, 4, ['finesse', 'scholar'], at(30, 655), { boss: 0.04, attack: 0.03 }),
  bridge('guard', 'nomad', 'Nomad', '+4% max HP and +3% evasion', 10, 4, ['rampart', 'herbalist'], at(210, 655), { hp: 0.04, evasionShare: 0.03 }),
  bridge('guard', 'caravan', 'Caravan', '+5% coins, +2% attack and +2% max HP', 10, 4, ['drifter', 'mercenary'], at(270, 655), { coins: 0.05, attack: 0.02, hp: 0.02 }),
  bridge('fortune', 'broker', 'Broker', '+4% coins and +2% XP', 10, 4, ['tycoon', 'scout'], at(330, 655), { coins: 0.04, xp: 0.02 }),
];

const BY_ID = new Map(SKILLS.map((s) => [s.id, s]));
export const skillDef = (id: string): SkillDef | undefined => BY_ID.get(id);

export type Ranks = Record<string, number>;

/** Ranks a node needs before its children open. */
export const ranksToPass = (def: SkillDef): number => Math.min(3, def.max);

export const isOpen = (ranks: Ranks, def: SkillDef): boolean =>
  !def.parents.length || def.parents.some((id) => (ranks[id] ?? 0) >= ranksToPass(BY_ID.get(id)!));

const KEYSTONES = SKILLS.filter((d) => d.tier);
/** Keystones held of one tier. */
export const keystones = (ranks: Ranks, tier: number): number =>
  KEYSTONES.reduce((n, d) => n + (d.tier === tier && ranks[d.id] ? 1 : 0), 0);

/** Unlimited skills get dearer every 5 ranks. */
export const rankCost = (def: SkillDef, rank: number): number =>
  def.max === Infinity ? 1 + Math.floor(rank / 5) : def.cost;

/** What the next rank of a node costs with these ranks already learned. */
export const nextCost = (ranks: Ranks, def: SkillDef): number =>
  def.tier ? def.cost * (keystones(ranks, def.tier) + 1) : rankCost(def, ranks[def.id] ?? 0);

export function spentOn(def: SkillDef, ranks: number): number {
  if (def.max !== Infinity) return ranks * def.cost;
  const fives = Math.floor(ranks / 5);
  return (5 * fives * (fives + 1)) / 2 + (ranks % 5) * (fives + 1);
}

/** All points in use, including what mixing keystones costs on top. */
export function pointsSpent(ranks: Ranks): number {
  let sum = 0;
  for (const id in ranks) {
    const def = BY_ID.get(id);
    if (def) sum += spentOn(def, ranks[id]!);
  }
  KEYSTONE_COSTS.forEach((cost, i) => {
    const n = keystones(ranks, i + 1);
    sum += (cost * n * (n - 1)) / 2;
  });
  return sum;
}
