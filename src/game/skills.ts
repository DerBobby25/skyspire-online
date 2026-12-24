export type Branch = 'blade' | 'guard' | 'fortune';
export type ArtId = 'cleave' | 'wind' | 'rush';

export const BRANCHES: { id: Branch; name: string }[] = [
  { id: 'blade', name: 'Blade' },
  { id: 'guard', name: 'Guard' },
  { id: 'fortune', name: 'Fortune' },
];

export interface SkillDef {
  id: string;
  branch: Branch;
  name: string;
  effect: string;
  max: number;
  /** Points that must already be spent in this branch. */
  requires: number;
  cost: number;
  art?: ArtId;
}

const skill = (
  branch: Branch, id: string, name: string, effect: string,
  max: number, requires: number, cost = 1, art?: ArtId,
): SkillDef => ({ id, branch, name, effect, max, requires, cost, art });

export const SKILLS: SkillDef[] = [
  skill('blade', 'edge', 'Honed Edge', '+5% attack', 20, 0),
  skill('blade', 'cleave', 'Art: Crescent Cleave', 'A heavy strike worth 6 attacks', 1, 3, 3, 'cleave'),
  skill('blade', 'eye', 'Keen Eye', '+2% critical chance', 20, 5),
  skill('blade', 'aim', 'Precision', '+1 accuracy', 20, 10),
  skill('blade', 'brutal', 'Brutality', '+10% critical damage', 20, 15),
  skill('blade', 'mastery', 'Cleave Mastery', '+20% Cleave damage', 15, 30),
  skill('blade', 'endlessEdge', 'Limit Break', '+2% total attack', Infinity, 60),

  skill('guard', 'vigor', 'Vigor', '+6% max HP', 20, 0),
  skill('guard', 'wind', 'Art: Second Wind', 'Heals 35% HP when hurt', 1, 3, 3, 'wind'),
  skill('guard', 'bulwark', 'Bulwark', '+5% block from your shield', 20, 5),
  skill('guard', 'parry', 'Parry', '-2% damage taken', 20, 10),
  skill('guard', 'footwork', 'Footwork', '+0.5 evasion', 20, 15),
  skill('guard', 'recovery', 'Recovery', '+0.2% of max HP regen per second', 15, 20),
  skill('guard', 'endlessGuard', 'Unbroken', '+2% total HP', Infinity, 50),

  skill('fortune', 'scavenger', 'Scavenger', '+5% coins', 20, 0),
  skill('fortune', 'student', 'Quick Study', '+3% XP', 20, 5),
  skill('fortune', 'path', 'Pathfinder', '1 fewer kill to find the boss', 5, 10, 2),
  skill('fortune', 'rush', 'Art: Gale Rush', 'Double attack speed for 6s', 1, 15, 5, 'rush'),
  skill('fortune', 'haggle', 'Haggler', '-1% equipment cost', 25, 20),
  skill('fortune', 'endlessGreed', 'Golden Touch', '+3% total coins', Infinity, 50),
];

export const skillDef = (id: string): SkillDef | undefined => SKILLS.find((s) => s.id === id);

export type Ranks = Record<string, number>;

/** Unlimited skills get dearer every 10 ranks. */
export const rankCost = (def: SkillDef, rank: number): number =>
  def.max === Infinity ? 1 + Math.floor(rank / 10) : def.cost;

export function spentOn(def: SkillDef, ranks: number): number {
  if (def.max !== Infinity) return ranks * def.cost;
  const tens = Math.floor(ranks / 10);
  return 5 * tens * (tens + 1) + (ranks % 10) * (tens + 1);
}

export const pointsSpent = (ranks: Ranks, branch?: Branch): number =>
  SKILLS.reduce((sum, d) => (branch && d.branch !== branch ? sum : sum + spentOn(d, ranks[d.id] ?? 0)), 0);
