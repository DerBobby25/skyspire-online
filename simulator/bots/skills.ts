/** How the different kinds of players spend skill points. */
import { canLearn, learn, respec, skillPoints } from '../../src/game/engine';
import { PATH_IDS, SKILLS, isOpen, nextCost, ranksToPass, skillDef, type Ranks, type SkillDef } from '../../src/game/skills';
import type { GameState } from '../../src/game/state';
import { score, type Goal, type Lean } from '../value';

// ---- the player with a direction: paths in order ----

const PATHS_OF: Record<Lean, string[]> = {
  attack: ['Berserker', 'Duelist', 'Explorer', 'Wanderer', 'Bastion', 'Merchant'],
  balanced: ['Duelist', 'Bastion', 'Berserker', 'Wanderer', 'Explorer', 'Merchant'],
  tank: ['Bastion', 'Wanderer', 'Duelist', 'Berserker', 'Explorer', 'Merchant'],
};
const START: Record<Lean, string[]> = {
  attack: ['edge', 'cleave', 'mastery'],
  balanced: ['edge', 'cleave', 'vigor', 'wind'],
  tank: ['vigor', 'wind', 'breath', 'edge', 'cleave'],
};

/** Every skill once, in the order this direction takes them. */
export function order(lean: Lean): string[] {
  const list = [...START[lean]];
  const paths = PATHS_OF[lean].map((name) => PATH_IDS.find((p) => p.name === name)!);
  // Two paths up to their first great skill come before anything is finished.
  for (const path of paths.slice(0, 2)) list.push(path.trunk, ...path.ids.filter((id) => skillDef(id)!.kind !== 'endless'));
  for (const path of paths.slice(2)) list.push(path.trunk, ...path.ids.filter((id) => skillDef(id)!.kind !== 'endless'));
  list.push(...SKILLS.filter((d) => d.kind !== 'endless').map((d) => d.id));
  list.push(...paths.flatMap((p) => p.ids.filter((id) => skillDef(id)!.kind === 'endless')));
  return [...new Set(list)];
}

export function followOrder(s: GameState, list: readonly string[]): void {
  for (let again = true; again; ) {
    again = false;
    for (const id of list) {
      const def = skillDef(id)!;
      if (def.max === Infinity) continue;
      const got = learn(s, id, def.max);
      if (got) again = true;
      // Saves up for the next thing on the list instead of skipping past it, unless it is not open yet.
      if ((s.skills[id] ?? 0) < def.max && isOpen(s.skills, def)) return;
    }
  }
  const endless = list.filter((id) => skillDef(id)!.max === Infinity);
  for (let i = 0; skillPoints(s) > 0 && i < 4000; i++) {
    const open = endless.filter((id) => canLearn(s, id)).sort((a, b) => (s.skills[a] ?? 0) - (s.skills[b] ?? 0))[0];
    if (!open || !learn(s, open, 5)) return;
  }
}

// ---- the player without a plan ----

export function wild(s: GameState, random: () => number): void {
  for (let i = 0; i < 3000 && skillPoints(s) > 0; i++) {
    const open = SKILLS.filter((d) => canLearn(s, d.id));
    if (!open.length) return;
    const pick = open[Math.floor(random() * open.length)]!;
    learn(s, pick.id, 1 + Math.floor(random() * 3));
  }
}

// ---- the player who works it out ----

/** The nodes still to buy before `def` opens, cheapest way in. */
function way(ranks: Ranks, def: SkillDef, seen = new Set<string>()): [string, number][] | undefined {
  if (isOpen(ranks, def)) return [];
  if (seen.has(def.id)) return undefined;
  seen.add(def.id);
  let best: [string, number][] | undefined, price = Infinity;
  for (const id of def.parents) {
    const parent = skillDef(id)!;
    const before = way(ranks, parent, new Set(seen));
    if (!before) continue;
    const steps: [string, number][] = [...before, [id, ranksToPass(parent) - (ranks[id] ?? 0)]];
    const cost = steps.reduce((sum, [step, n]) => sum + n * skillDef(step)!.cost, 0);
    if (cost < price) [best, price] = [steps, cost];
  }
  return best;
}

export interface Weighing {
  goal: Goal;
  lean: Lean;
}

/**
 * Buys whatever gains the most per point, looking one locked node ahead at a time: a node far down a path is valued
 * together with everything that has to be bought to reach it.
 */
export function reason(s: GameState, { goal, lean }: Weighing): void {
  for (let guard = 0; guard < 400; guard++) {
    const points = skillPoints(s);
    if (points <= 0) return;
    const base = score(s, goal, lean);
    const learned = s.skills;
    let best: { steps: [string, number][]; gain: number; cost: number } | undefined;
    for (const def of SKILLS) {
      const rank = learned[def.id] ?? 0;
      if (rank >= def.max) continue;
      const before = way(learned, def);
      if (!before) continue;
      // Skills with many ranks are judged a few ranks at a time.
      const ranks = def.max === Infinity ? Math.max(1, Math.min(25, Math.floor(points / 4))) : Math.min(3, def.max - rank);
      const steps: [string, number][] = [...before, [def.id, ranks]];
      const next = { ...learned };
      let cost = 0;
      for (const [id, n] of steps) {
        for (let i = 0; i < n; i++) {
          cost += nextCost(next, skillDef(id)!);
          next[id] = (next[id] ?? 0) + 1;
        }
      }
      s.skills = next;
      const gain = (score(s, goal, lean) - base) / cost;
      s.skills = learned;
      if (!best || gain > best.gain) best = { steps, gain, cost };
    }
    if (!best || best.gain <= 0) break;
    let bought = 0;
    for (const [id, n] of best.steps) bought += learn(s, id, n);
    // Saves up when the best thing cannot be paid yet.
    if (!bought) return;
  }
}

/** Frees every point and plans anew, keeping the old build when the new one is no better. */
export function rethink(s: GameState, weighing: Weighing): void {
  const old = s.skills;
  const before = score(s, weighing.goal, weighing.lean);
  respec(s);
  reason(s, weighing);
  if (score(s, weighing.goal, weighing.lean) < before) s.skills = old;
}
