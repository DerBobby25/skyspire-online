import { buyMaxGear, learn, tick } from './engine';
import { RELIC_SLOTS, relicScore } from './relics';
import { SKILLS } from './skills';
import type { GameState } from './state';

/** Keystones have drawbacks a player would weigh, so this simple one leaves them alone. */
function spread(s: GameState): void {
  let learned = true;
  while (learned) {
    learned = false;
    for (const { id, kind } of SKILLS) if (kind !== 'keystone' && learn(s, id)) learned = true;
  }
}

/** A simple idle player for tests and balancing: shops and spreads points every 10s. */
export function playIdle(s: GameState, seconds: number, spend: (s: GameState) => void = spread): void {
  for (let i = 1; i <= seconds * 10; i++) {
    tick(s, 0.1);
    if (i % 100 !== 0) continue;
    // A defeat switches auto-advance off; this player soon turns it back on.
    s.autoBoss = true;
    buyMaxGear(s);
    const relics = [...s.equipped, ...s.inventory].sort((a, b) => relicScore(b) - relicScore(a));
    s.equipped = relics.slice(0, RELIC_SLOTS);
    s.inventory = relics.slice(RELIC_SLOTS);
    spend(s);
  }
}
