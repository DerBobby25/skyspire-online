/**
 * The skill tree: three branches that each fork into two paths, joined by bridges between neighbours.
 * A node opens once one of its parents has enough ranks.
 */
export type Branch = 'blade' | 'guard' | 'fortune';
export type ArtId = 'cleave' | 'wind' | 'rush';
export type SkillKind = 'small' | 'notable' | 'art' | 'keystone' | 'bridge' | 'endless';

/** Size of the drawing the node positions refer to. */
export const BOARD = { width: 1600, height: 820, core: { x: 800, y: 400 } };

export const LABELS: { text: string; branch: Branch; x: number; y: number }[] = [
  { text: 'Berserker', branch: 'blade', x: 440, y: 45 },
  { text: 'Duelist', branch: 'blade', x: 1160, y: 45 },
  { text: 'Bastion', branch: 'guard', x: 190, y: 300 },
  { text: 'Wanderer', branch: 'guard', x: 140, y: 640 },
  { text: 'Explorer', branch: 'fortune', x: 1410, y: 300 },
  { text: 'Merchant', branch: 'fortune', x: 1460, y: 640 },
];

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
  art?: ArtId;
}

/** The first keystone costs this much, each further one that much more again. */
export const KEYSTONE_COST = 20;

const skill = (
  branch: Branch, id: string, kind: SkillKind, name: string, effect: string,
  max: number, cost: number, parents: string[], x: number, y: number, art?: ArtId,
): SkillDef => ({ id, branch, kind, name, effect, max, cost, parents, x, y, art });

export const SKILLS: SkillDef[] = [
  skill('blade', 'edge', 'small', 'Honed Edge', '+5% attack', 10, 1, [], 800, 300),
  skill('blade', 'cleave', 'art', 'Art: Crescent Cleave', 'A heavy strike worth 6 attacks', 1, 3, ['edge'], 800, 195, 'cleave'),
  skill('blade', 'brutal', 'small', 'Brutality', '+10% critical damage', 10, 1, ['edge'], 660, 240),
  skill('blade', 'heavy', 'notable', 'Heavy Blows', '+30% attack', 1, 5, ['brutal'], 540, 175),
  skill('blade', 'mastery', 'small', 'Cleave Mastery', '+20% Cleave damage', 10, 1, ['heavy'], 420, 125),
  skill('blade', 'glass', 'keystone', 'Glass Cannon', '+50% attack, but -30% max HP', 1, KEYSTONE_COST, ['mastery'], 260, 90),
  skill('blade', 'eye', 'small', 'Keen Eye', '+2% critical chance', 10, 1, ['edge'], 940, 240),
  skill('blade', 'aim', 'small', 'Precision', '+1 accuracy', 10, 1, ['eye'], 1060, 175),
  skill('blade', 'flurry', 'notable', 'Swift Hand', '+15% attack speed', 1, 5, ['aim'], 1180, 125),
  skill('blade', 'perfect', 'keystone', 'Perfect Form', 'Your attacks never miss and +20% critical chance, but -20% attack', 1, KEYSTONE_COST, ['flurry'], 1340, 90),
  skill('blade', 'endlessEdge', 'endless', 'Limit Break', '+2% total attack', Infinity, 1, ['heavy', 'flurry'], 800, 80),

  skill('guard', 'vigor', 'small', 'Vigor', '+7% max HP', 10, 1, [], 680, 470),
  skill('guard', 'wind', 'art', 'Art: Second Wind', 'Heals 35% HP when hurt', 1, 3, ['vigor'], 680, 590, 'wind'),
  skill('guard', 'bulwark', 'small', 'Bulwark', '+5% block from your shield', 10, 1, ['vigor'], 550, 420),
  skill('guard', 'parry', 'small', 'Parry', '-2% damage taken', 10, 1, ['bulwark'], 430, 390),
  skill('guard', 'wall', 'notable', 'Iron Skin', '+40% block and +15% max HP', 1, 5, ['parry'], 310, 380),
  skill('guard', 'immovable', 'keystone', 'Immovable', 'Double block and -15% damage taken, but -25% attack speed', 1, KEYSTONE_COST, ['wall'], 150, 380),
  skill('guard', 'footwork', 'small', 'Footwork', '+0.5 evasion', 10, 1, ['vigor'], 570, 570),
  skill('guard', 'recovery', 'small', 'Recovery', '+0.15% HP regen per second', 10, 1, ['footwork'], 470, 650),
  skill('guard', 'windstep', 'notable', 'Wind Step', '+25% evasion', 1, 5, ['recovery'], 350, 710),
  skill('guard', 'phoenix', 'keystone', 'Undying', 'Once per fight a killing blow leaves you at 30% HP, but -20% max HP', 1, KEYSTONE_COST, ['windstep'], 190, 730),
  skill('guard', 'endlessGuard', 'endless', 'Unbroken', '+2% total HP', Infinity, 1, ['wall', 'windstep'], 210, 535),

  skill('fortune', 'scavenger', 'small', 'Scavenger', '+5% coins', 10, 1, [], 920, 470),
  skill('fortune', 'rush', 'art', 'Art: Gale Rush', 'Double attack speed for 6s', 1, 5, ['scavenger'], 920, 590, 'rush'),
  skill('fortune', 'student', 'small', 'Quick Study', '+3% XP', 10, 1, ['scavenger'], 1050, 420),
  skill('fortune', 'path', 'small', 'Pathfinder', '1 fewer kill to find the boss', 5, 2, ['student'], 1170, 390),
  skill('fortune', 'momentum', 'notable', 'Momentum', 'Overkill counts up to 20 monsters instead of 10', 1, 5, ['path'], 1290, 380),
  skill('fortune', 'trail', 'keystone', 'Trailblazer', 'Half as many kills to find the boss and +30% XP, but -30% coins', 1, KEYSTONE_COST, ['momentum'], 1450, 380),
  skill('fortune', 'haggle', 'small', 'Haggler', '-1% equipment cost', 10, 1, ['scavenger'], 1030, 570),
  skill('fortune', 'trade', 'notable', 'Trade Routes', '+25% coins', 1, 5, ['haggle'], 1130, 650),
  skill('fortune', 'hoard', 'small', 'Hoarder', '+4% coins', 10, 1, ['trade'], 1250, 710),
  skill('fortune', 'midas', 'keystone', 'Midas', 'Double coins, but -25% attack', 1, KEYSTONE_COST, ['hoard'], 1410, 730),
  skill('fortune', 'endlessGreed', 'endless', 'Golden Touch', '+3% total coins', Infinity, 1, ['momentum', 'hoard'], 1390, 535),

  skill('blade', 'counter', 'bridge', 'Counter', 'Strike back for 10% of your attack when you are hit', 5, 2, ['brutal', 'bulwark'], 470, 285),
  skill('blade', 'bounty', 'bridge', 'Bounty Hunter', '+8% damage against bosses', 5, 2, ['eye', 'student'], 1130, 285),
  skill('guard', 'veteran', 'bridge', 'Veteran', '+3% XP and +3% max HP', 5, 2, ['footwork', 'haggle'], 800, 710),
];

export const skillDef = (id: string): SkillDef | undefined => SKILLS.find((s) => s.id === id);

export type Ranks = Record<string, number>;

/** Ranks a node needs before its children open. */
export const ranksToPass = (def: SkillDef): number => Math.min(3, def.max);

export const isOpen = (ranks: Ranks, def: SkillDef): boolean =>
  !def.parents.length || def.parents.some((id) => (ranks[id] ?? 0) >= ranksToPass(skillDef(id)!));

export const keystones = (ranks: Ranks): number => SKILLS.filter((d) => d.kind === 'keystone' && ranks[d.id]).length;

/** Unlimited skills get dearer every 10 ranks. */
export const rankCost = (def: SkillDef, rank: number): number =>
  def.max === Infinity ? 1 + Math.floor(rank / 10) : def.cost;

/** What the next rank of a node costs with these ranks already learned. */
export const nextCost = (ranks: Ranks, def: SkillDef): number =>
  def.kind === 'keystone' ? KEYSTONE_COST * (keystones(ranks) + 1) : rankCost(def, ranks[def.id] ?? 0);

export function spentOn(def: SkillDef, ranks: number): number {
  if (def.max !== Infinity) return ranks * def.cost;
  const tens = Math.floor(ranks / 10);
  return 5 * tens * (tens + 1) + (ranks % 10) * (tens + 1);
}

/** All points in use, including what mixing keystones costs on top. */
export const pointsSpent = (ranks: Ranks): number => {
  const n = keystones(ranks);
  return SKILLS.reduce((sum, d) => sum + spentOn(d, ranks[d.id] ?? 0), (KEYSTONE_COST * n * (n - 1)) / 2);
};
