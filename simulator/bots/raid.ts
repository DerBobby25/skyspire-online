/** How the players make their way through a raid: walking on, choosing, drinking and answering the gatekeeper. */
import {
  RAID, raidBeats, raidHolds, buyPotion, buyWare, canTake, raidShed, raidWash, drinkPotion, dropPotion, goDeeper, leavePotion, leaveRaidShop, leaveWithLoot, pressBlow, raidCleanse, raidOn, raidRest,
  raidStats, raidStep, raidStruggle, raidBreak, raidForge, releaseBlow, toggleRaidAuto, useRaidArt, takeOption, takePotion, type RaidRun,
} from '../../src/game/raid';
import { POTIONS, RAIDS, WARES, type PotionId } from '../../src/game/raidContent';
import type { GameState } from '../../src/game/state';
import type { DungeonStyle } from './dungeon';

/** How well a player answers a blow: how far off they usually are in seconds, and how often they are not looking. */
export interface Reflex {
  sigma: number;
  away: number;
  /** Presses a second while struggling against a binding. */
  mash: number;
}

const normal = (random: () => number) => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());

function answer(s: GameState, run: RaidRun, reflex: Reflex, random: () => number): void {
  if (random() < reflex.away) return;
  // Each beat of the rhythm on its own; a held one is taken up well before it is let go.
  const { kind } = run.fight!.blow!, holds = raidHolds(run, kind);
  for (const [i, beat] of raidBeats(run, kind).entries()) {
    const moment = beat + normal(random) * reflex.sigma;
    if (!holds.includes(i)) pressBlow(s, moment);
    else {
      pressBlow(s, beat - 0.8);
      releaseBlow(s, moment);
    }
  }
}

/** What a potion is worth to keep, the more the higher. */
const worth: Record<PotionId, number> = { heal: 5, guard: 4, antidote: 3.5, key: 3.5, regen: 3, strength: 2, dodge: 1 };
/** From how many spores those who reckon wash at a fire instead of resting, if they are well enough for it. */
const WASH_AT = 10;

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
  // A turn comes ten times a second. Whoever is not looking misses some of them.
  if (fight.bound && random() >= reflex.away) {
    for (let i = Math.floor(reflex.mash / 10 + random()); i > 0; i--) raidStruggle(s);
  }
  const slot = (id: PotionId) => run.potions.indexOf(id);
  const drink = (id: PotionId) => slot(id) >= 0 && (drinkPotion(s, slot(id)), true);
  if (style === 'wild') {
    // Drinks whatever is at hand, whenever it comes to mind.
    if (run.potions.length && random() < 0.01) drinkPotion(s, Math.floor(random() * run.potions.length));
    return;
  }
  // Chains: a key opens all of them; otherwise one is wrenched off between blows, what heals first.
  if (run.chains.length) {
    if (run.chains.length >= (style === 'wise' ? 2 : 3)) drink('key');
    const heals = run.chains.find((id) => id === 'wind' || (id.startsWith('slot') && run.potions[Number(id.slice(4))] === 'heal'));
    const next = heals ?? (style === 'normal' ? undefined : run.chains[0]);
    if (next && !fight.blow && !fight.breaking && (style !== 'wise' || hp > 0.4)) raidBreak(s, next);
  }
  // The Bellwarden strikes harder the more life there is (Toll of the Living): those who reckon with it heal later, just above what a single blow takes,
  // against them.
  const tolled = boss && run.raid === 0 && style === 'wise';
  // Second Wind is slow to come back here: those who reckon take it off the automatic and keep it for when it counts.
  if (style === 'wise' && run.hero.arts.includes('wind') && s.shop.owned.arts) {
    if (!s.raid.manual.includes('wind')) toggleRaidAuto(s, 'wind');
    if (hp < 0.45) useRaidArt(s, 'wind');
  }
  // The antidote: against poison on low health, and by those who reckon also against a thick load of spores.
  if ((run.poison > 0 && hp < (style === 'wise' ? 0.6 : 0.5)) || (style === 'wise' && run.spores >= 18)) drink('antidote');
  if (hp < (tolled ? 0.4 : 0.45)) drink('heal') || drink('regen') || drink('guard') || drink('dodge');
  else if (hp < (tolled ? 0.5 : 0.65)) drink('regen');
  if (!boss) return;
  // The careful keep their potions for the last phase.
  if (style === 'normal' || fight.phase === 2) {
    drink('strength');
    if (fresh && (fight.phase === 2 || hp < 0.6)) drink('guard');
  }
}

/** What the shady trader's goods are worth to one who reckons, the more the higher. */
const gear: Record<string, number> = { edge: 6, skin: 5, heart: 4, savage: 3, quick: 2, instinct: 1 };
/** What the reckoning keep back from the flask trader while the shady one is still ahead: a buff outlasts a flask. */
const KEPT_FOR_GEAR = 90;

/** Which curse is worst to carry, the more the higher. */
const burden: Record<string, number> = { exposed: 5, frail: 4, dull: 3, slow: 2, blunt: 1 };
/** How much health a player wants before giving up a night's rest to lose a curse. */
const spare: Record<DungeonStyle, number> = { wise: 0.65, normal: 0.85, wild: 0 };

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
      const kept = style === 'wise' && run.steps.slice(run.at + 1).includes('shady') ? KEPT_FOR_GEAR : 0;
      const offers = run.shop.map((item, i) => ({ item, i })).filter(({ item }) => !item.sold && run.glint - kept >= POTIONS[item.id].price);
      const best = style === 'wild' ? offers[Math.floor(random() * offers.length)] : offers.sort((a, b) => worth[b.item.id] - worth[a.item.id])[0];
      if (best && run.potions.length < RAID.potionSlots) return buyPotion(s, best.i);
      // With full slots the thoughtful throw the least of theirs away for a better one.
      if (best && style !== 'wild') {
        const least = run.potions.reduce((low, p, i) => (worth[p] < worth[run.potions[low]!] ? i : low), 0);
        if (worth[best.item.id] > worth[run.potions[least]!]) return dropPotion(s, least);
      }
      return leaveRaidShop(s);
    }
    case 'shady': {
      const offers = run.wares.map((item, i) => ({ item, i })).filter(({ item }) => !item.sold && run.glint >= WARES[item.id]!.price);
      // The wild take whatever catches the eye, and now and then nothing at all; the rest the best they can pay for.
      const best = style === 'wild' ? (random() < 0.7 ? offers[Math.floor(random() * offers.length)] : undefined) : offers.sort((a, b) => gear[b.item.id]! - gear[a.item.id]!)[0];
      return best ? buyWare(s, best.i) : leaveRaidShop(s);
    }
    case 'event': {
      const open = run.event!.options.map((option, i) => ({ option, i })).filter(({ option }) => canTake(run, option.effects));
      // What an option holds is not told, so it is a guess; the careful walk past when they are badly hurt.
      const walk = open.find(({ option }) => option.label === 'Move on');
      const hurt = run.hp.lt(raidStats(run).maxHp.times(0.4));
      return takeOption(s, (style !== 'wild' && hurt && walk ? walk : open[Math.floor(random() * open.length)]!).i);
    }
    case 'campfire': {
      const worst = [...run.curses].sort((a, b) => burden[b]! - burden[a]!)[0];
      // On the way deeper the worst curse is left behind; the wild take any.
      if (run.free && worst) return raidShed(s, style === 'wild' ? run.curses[Math.floor(random() * run.curses.length)]! : worst);
      const fit = run.hp.div(raidStats(run).maxHp).toNumber() >= spare[style];
      if (RAIDS[run.raid]!.chains) {
        // The anvil, for one who is fit and much bound.
        const forge = style === 'wild' ? random() < 0.3 : fit && run.chains.length >= 2;
        if (forge) return raidForge(s);
      }
      if (RAIDS[run.raid]!.festering) {
        const wash = style === 'wild' ? random() < 0.3 : fit && run.spores >= WASH_AT;
        return wash ? raidWash(s) : raidRest(s);
      }
      // The wild toss the sage in whenever it takes their fancy.
      return worst && fit && (style !== 'wild' || random() < 0.4) ? raidCleanse(s, worst) : raidRest(s);
    }
    case 'gate':
      return deeper && run.raid + 1 < RAIDS.length ? goDeeper(s) : leaveWithLoot(s);
  }
}
