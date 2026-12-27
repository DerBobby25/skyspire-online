/** How the players make their way through a dungeon: one choice at a time, fights run by the game itself. */
import {
  buyItem, canChoose, chooseBuff, chooseOption, leaveShop, reachable, rest, runStats, upgradeBuff, type Run,
} from '../../src/game/dungeon';
import { buffDef } from '../../src/game/dungeonBuffs';
import type { Room, RoomKind } from '../../src/game/dungeonMap';
import type { GameState } from '../../src/game/state';

export type DungeonStyle = 'wise' | 'normal' | 'wild';

/** How strong the hero in the run is: damage times how much it takes to bring them down. */
export function strength(run: Run): number {
  const s = runStats(run);
  const power = (id: string) => run.buffs.reduce((n, b) => n + (b.id === id ? (b.plus ? 1.5 : 1) : 0), 0);
  const crit = 1 + Math.min(1, s.critChance + (power('rhythm') ? 0.33 : 0)) * (s.critMultiplier - 1);
  const damage = s.attack.ln() + Math.log((crit / s.attackInterval) * (1 + 0.15 * power('opener') + 0.3 * power('executioner')));
  const life = s.maxHp.ln() - Math.log(s.damageTaken * (1 - s.dodge) * (1 - 0.3 * Math.min(1, power('phoenix'))));
  const healing = Math.log(1 + 12 * (s.regen - run.hero.regen) + 2 * power('rations') * 0.08 * 4 + 25 * 0.02 * power('vampire'));
  return 1.1 * damage + life + healing;
}

function bestBuff(run: Run, offers: string[]): string {
  const owned = run.buffs, hp = run.hp;
  let best = offers[0]!, value = -Infinity;
  for (const id of offers) {
    run.buffs = [...owned, { id, plus: false }];
    const now = strength(run);
    if (now > value) [best, value] = [id, now];
  }
  run.buffs = owned;
  run.hp = hp;
  return best;
}

function route(run: Run, style: DungeonStyle, random: () => number): number {
  const options = reachable(run).map((id) => run.rooms.find((r) => r.id === id)!);
  const any = () => options[Math.floor(random() * options.length)]!.id;
  if (style === 'wild') return any();
  const hp = run.hp.div(runStats(run).maxHp).toNumber();
  if (style === 'normal') {
    const wanted: RoomKind = hp < 0.6 ? 'campfire' : hp > 0.7 ? 'elite' : 'monster';
    return options.find((r) => r.kind === wanted)?.id ?? any();
  }
  // Looks ahead along the whole map for the best way, weighing what each kind of room is worth right now.
  const worth: Record<RoomKind, number> = {
    elite: hp > 0.75 ? 3 : hp > 0.5 ? 1 : -3,
    campfire: hp < 0.5 ? 4 : hp < 0.8 ? 2 : 1,
    shop: run.glint > 100 ? 2.5 : 1,
    event: 1.2,
    monster: hp > 0.4 ? 0.8 : -1,
    boss: 0,
  };
  const memo = new Map<number, number>();
  const ahead = (room: Room): number => {
    let value = memo.get(room.id);
    if (value === undefined) {
      value = worth[room.kind] + Math.max(0, ...room.next.map((id) => ahead(run.rooms.find((r) => r.id === id)!)));
      memo.set(room.id, value);
    }
    return value;
  };
  return options.sort((a, b) => ahead(b) - ahead(a))[0]!.id;
}

/** Makes the choice the run is waiting for. Returns the room to enter from the map, to be entered by the caller. */
export function decide(s: GameState, style: DungeonStyle, random: () => number): number | undefined {
  const run = s.dungeon.run!;
  const any = <T>(list: T[]) => list[Math.floor(random() * list.length)]!;
  if (run.phase === 'map') return route(run, style, random);
  if (run.phase === 'reward') chooseBuff(s, style === 'wild' ? any(run.choices) : bestBuff(run, run.choices));
  else if (run.phase === 'shop') {
    const items = run.shop.map((item, i) => ({ item, i }));
    if (style === 'wise') items.sort((a, b) => Number(buffDef(b.item.id)!.legendary) - Number(buffDef(a.item.id)!.legendary));
    else items.reverse();
    for (const { i } of items) if (style !== 'wild' || random() < 0.5) buyItem(s, i);
    leaveShop(s);
  } else if (run.phase === 'event') {
    const open = run.event!.options.flatMap((o, i) => (canChoose(run, o.effects) ? [i] : []));
    let pick = any(open);
    if (style !== 'wild') {
      const hp = run.hp.div(runStats(run).maxHp).toNumber();
      // Takes gifts, pays little: curses and lost health count against an option.
      const value = (i: number) =>
        run.event!.options[i]!.effects.reduce(
          (sum, e) =>
            sum +
            (e.type === 'buff' ? (buffDef(e.id)!.legendary ? 5 : 2) : e.type === 'curse' ? -2.5 : e.type === 'glint' ? e.amount / 60 : (e.share * 6) / Math.max(0.2, hp)),
          0,
        );
      pick = [...open].sort((a, b) => value(b) - value(a))[0]!;
    }
    chooseOption(s, pick);
  } else if (run.phase === 'campfire') {
    const hp = run.hp.div(runStats(run).maxHp).toNumber();
    const open = run.buffs.flatMap((b, i) => (b.plus ? [] : [i]));
    if (!open.length || (style === 'wild' ? random() < 0.5 : hp < (style === 'wise' ? 0.55 : 0.65))) rest(s);
    else upgradeBuff(s, style === 'wild' ? any(open) : open.find((i) => buffDef(run.buffs[i]!.id)!.legendary) ?? open[0]!);
  }
  return undefined;
}
