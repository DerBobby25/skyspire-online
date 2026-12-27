import {
  buyItem, canChoose, chooseBuff, chooseOption, dungeonTick, enterDungeon, enterRoom, leaveShop, reachable, rest, runStats, upgradeBuff,
} from './dungeon';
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

/** A simple dungeon player: rests when hurt, takes elites when healthy, picks buffs at random. */
export function playRun(s: GameState, tier: number): { won: boolean; seconds: number } {
  enterDungeon(s, tier, 0);
  const run = s.dungeon.run!;
  let seconds = 0;
  while (run.phase !== 'over') {
    const hp = run.hp.div(runStats(run).maxHp).toNumber();
    if (run.phase === 'map') {
      const options = reachable(run).map((id) => run.rooms.find((r) => r.id === id)!);
      const wanted = hp < 0.6 ? 'campfire' : hp > 0.7 ? 'elite' : 'monster';
      const pick = options.find((r) => r.kind === wanted) ?? options[Math.floor(Math.random() * options.length)]!;
      enterRoom(s, pick.id);
    } else if (run.phase === 'shop') {
      // The legendary first, then whatever else is affordable.
      for (let i = run.shop.length - 1; i >= 0; i--) buyItem(s, i);
      leaveShop(s);
    } else if (run.phase === 'event') {
      const open = run.event!.options.flatMap((o, i) => (canChoose(run, o.effects) ? [i] : []));
      chooseOption(s, open[Math.floor(Math.random() * open.length)]!);
    } else if (run.phase === 'reward') chooseBuff(s, run.choices[Math.floor(Math.random() * run.choices.length)]!);
    else if (run.phase === 'campfire') {
      const open = run.buffs.findIndex((b) => !b.plus);
      if (hp < 0.65 || open < 0) rest(s);
      else upgradeBuff(s, open);
    } else {
      dungeonTick(s, 0.1, 0);
      seconds += 0.1;
    }
    s.hits = [];
  }
  return { won: run.result!.won, seconds };
}
