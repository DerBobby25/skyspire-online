/** How the players make their way through a raid: walking on, choosing, drinking and answering the gatekeeper. */
import {
  DOUBLE_GAP, RAID, blowBeats, buyPotion, canTake, drinkPotion, dropPotion, goDeeper, leavePotion, leaveRaidShop, leaveWithLoot, pressBlow, raidOn, raidRest,
  raidStats, raidStep, releaseBlow, takeOption, takePotion, type RaidRun,
} from '../../src/game/raid';
import { POTIONS, RAIDS, type PotionId } from '../../src/game/raidContent';
import type { GameState } from '../../src/game/state';
import type { DungeonStyle } from './dungeon';

/** How well a player answers a blow: how far off they usually are in seconds, and how often they are not looking. */
export interface Reflex {
  sigma: number;
  away: number;
}

const normal = (random: () => number) => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());

function answer(s: GameState, run: RaidRun, reflex: Reflex, random: () => number): void {
  if (random() < reflex.away) return;
  const at = () => RAID.windUp + normal(random) * reflex.sigma;
  const way = RAIDS[run.raid]!.answer;
  if (way === 'timed') {
    // Each beat of the rhythm on its own.
    for (const beat of blowBeats(run.raid, run.fight!.blow!.kind)) pressBlow(s, beat + normal(random) * reflex.sigma);
    return;
  }
  if (way === 'double') {
    pressBlow(s, at() - DOUBLE_GAP);
    return pressBlow(s, at());
  }
  pressBlow(s, RAID.windUp - 1);
  releaseBlow(s, at());
}

/** What a potion is worth to keep, the more the higher. */
const worth: Record<PotionId, number> = { heal: 5, guard: 4, regen: 3, strength: 2, dodge: 1 };

function fight(s: GameState, run: RaidRun, style: DungeonStyle, seen: { blow: number }, reflex: Reflex, random: () => number): void {
  const fight = run.fight!;
  const boss = raidStep(run) === 'boss';
  const hp = run.hp.div(raidStats(run).maxHp).toNumber();
  const fresh = fight.blow && fight.blow.id !== seen.blow;
  if (fresh) {
    seen.blow = fight.blow!.id;
    answer(s, run, reflex, random);
  }
  if (!fight.blow) seen.blow = 0;
  const slot = (id: PotionId) => run.potions.indexOf(id);
  const drink = (id: PotionId) => slot(id) >= 0 && (drinkPotion(s, slot(id)), true);
  if (style === 'wild') {
    // Drinks whatever is at hand, whenever it comes to mind.
    if (run.potions.length && random() < 0.01) drinkPotion(s, Math.floor(random() * run.potions.length));
    return;
  }
  // The Bellwarden strikes harder the more life there is (Toll of the Living): those who reckon with it heal later, just above what a single blow takes,
  // against them.
  const tolled = boss && run.raid === 0 && style === 'wise';
  if (hp < (tolled ? 0.4 : 0.45)) drink('heal') || drink('regen') || drink('guard') || drink('dodge');
  else if (hp < (tolled ? 0.5 : 0.65)) drink('regen');
  if (!boss) return;
  // The careful keep their potions for the last phase.
  if (style === 'normal' || fight.phase === 2) {
    drink('strength');
    if (fresh && (fight.phase === 2 || hp < 0.6)) drink('guard');
  }
}

/** One choice between the fights, or what is done during one. `seen` remembers the blow already answered. */
export function raidTurn(s: GameState, style: DungeonStyle, deeper: boolean, seen: { blow: number }, reflex: Reflex, random: () => number): void {
  const run = s.raid.run!;
  switch (run.phase) {
    case 'march':
      return raidOn(s);
    case 'fight':
      return fight(s, run, style, seen, reflex, random);
    case 'loot': {
      if (run.potions.length < RAID.potionSlots) return takePotion(s);
      const least = run.potions.reduce((best, p, i) => (worth[p] < worth[run.potions[best]!] ? i : best), 0);
      return worth[run.found!] > worth[run.potions[least]!] ? takePotion(s, least) : leavePotion(s);
    }
    case 'shop': {
      const offers = run.shop.map((item, i) => ({ item, i })).filter(({ item }) => !item.sold && run.glint >= POTIONS[item.id].price);
      const best = style === 'wild' ? offers[Math.floor(random() * offers.length)] : offers.sort((a, b) => worth[b.item.id] - worth[a.item.id])[0];
      if (best && run.potions.length < RAID.potionSlots) return buyPotion(s, best.i);
      // With full slots the thoughtful throw the least of theirs away for a better one.
      if (best && style !== 'wild') {
        const least = run.potions.reduce((low, p, i) => (worth[p] < worth[run.potions[low]!] ? i : low), 0);
        if (worth[best.item.id] > worth[run.potions[least]!]) return dropPotion(s, least);
      }
      return leaveRaidShop(s);
    }
    case 'event': {
      const open = run.event!.options.map((option, i) => ({ option, i })).filter(({ option }) => canTake(run, option.effects));
      // What an option holds is not told, so it is a guess; the careful walk past when they are badly hurt.
      const walk = open.find(({ option }) => option.label === 'Move on');
      const hurt = run.hp.lt(raidStats(run).maxHp.times(0.4));
      return takeOption(s, (style !== 'wild' && hurt && walk ? walk : open[Math.floor(random() * open.length)]!).i);
    }
    case 'campfire':
      return raidRest(s);
    case 'gate':
      return deeper && run.raid + 1 < RAIDS.length ? goDeeper(s) : leaveWithLoot(s);
  }
}
