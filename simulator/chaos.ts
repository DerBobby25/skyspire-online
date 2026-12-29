/**
 * Presses every button in senseless orders and checks after each press that nothing impossible happened.
 *
 *   npm run sim:chaos [-- --sessions 400 --presses 20000]
 */
import { STEP, advance } from '../src/game/loop';
import {
  abandonRun, buyItem, chooseBuff, chooseOption, closeRun, enterDungeon, enterRoom, inDungeon, leaveShop, reachable, rest,
  unlockedTiers, upgradeBuff, useDungeonArt,
} from '../src/game/dungeon';
import {
  abandonRaid, buyPotion, buyWare, raidBreak, raidStruggle, raidForge, raidCleanse, raidShed, raidWash, toggleRaidAuto, closeRaid, drinkPotion, enterRaid, goDeeper, inRaid, leavePotion, leaveRaidShop, leaveWithLoot, pressBlow,
  raidOn, raidRest, releaseBlow, takeOption, takePotion, useRaidArt,
  dropPotion,
} from '../src/game/raid';
import * as engine from '../src/game/engine';
import { GEAR } from '../src/game/gear';
import { RELIC_SLOTS, rollRelic } from '../src/game/relics';
import { deserialize, serialize } from '../src/game/save';
import { COMFORTS } from '../src/game/shop';
import { SKILLS, pointsSpent } from '../src/game/skills';
import { newGame, type GameState } from '../src/game/state';
import { computeStats } from '../src/game/stats';

const arg = (name: string, fallback: number) => {
  const at = process.argv.indexOf(`--${name}`);
  return at >= 0 ? Number(process.argv[at + 1]) : fallback;
};

let r = 1;
Math.random = () => (r = (r * 48271) % 2147483647) / 2147483647;
const random = () => Math.random();
const whole = (n: number) => Math.floor(random() * n);
const pick = <T>(list: readonly T[]): T => list[whole(list.length)]!;

let now = 0;
const owned = (s: GameState) => [...s.equipped, ...s.inventory];

/** Each press says whether it may bring coins or XP. */
const presses: { name: string; earns?: boolean; do: (s: GameState) => GameState | void }[] = [
  { name: 'wait', earns: true, do: (s) => { for (let i = whole(200); i > 0; i--) { advance(s, STEP, (now += STEP * 1000)); s.hits = []; } } },
  { name: 'idle an hour', earns: true, do: () => { now += 3_600_000; } },
  { name: 'buy', do: (s) => void engine.buyGear(s, pick(GEAR).id, 1 + whole(20)) },
  { name: 'buy max', do: (s) => engine.buyMaxGear(s) },
  { name: 'learn', do: (s) => void engine.learn(s, pick(SKILLS).id, 1 + whole(10)) },
  { name: 'respec', do: (s) => engine.respec(s) },
  { name: 'build', do: (s) => engine.selectBuild(s, whole(3)) },
  { name: 'boss', do: (s) => engine.challengeBoss(s) },
  { name: 'walk', do: (s) => engine.goToFloor(s, 1 + whole(s.highestFloor + 3)) },
  { name: 'art', earns: true, do: (s) => engine.useArt(s, pick(['cleave', 'wind', 'rush'] as const)) },
  { name: 'equip', do: (s) => { const x = pick(s.inventory); if (x) engine.equipRelic(s, x.id, pick(s.equipped)?.id); } },
  { name: 'unequip', do: (s) => { const x = pick(s.equipped); if (x) engine.unequipRelic(s, x.id, random() < 0.5 ? whole(50) : undefined); } },
  { name: 'move', do: (s) => { const x = pick(s.inventory); if (x) engine.moveRelic(s, x.id, whole(50)); } },
  { name: 'sort', do: (s) => engine.sortInventory(s) },
  { name: 'sell', earns: true, do: (s) => { const x = pick(s.inventory); if (x) engine.sellRelic(s, x.id); } },
  { name: 'comfort', do: (s) => void engine.buyComfort(s, pick(COMFORTS).id) },
  { name: 'auto-buy', do: (s) => engine.toggleAutoBuy(s, pick(GEAR).id) },
  { name: 'reroll', do: (s) => { const x = pick(owned(s)); if (x) engine.rerollEffect(s, x.id, whole(4)); } },
  { name: 'raise level', do: (s) => { const x = pick(owned(s)); if (x) engine.raiseLevel(s, x.id); } },
  { name: 'raise rarity', do: (s) => { const x = pick(owned(s)); if (x) engine.raiseRarity(s, x.id); } },
  { name: 'soul', do: (s) => engine.toggleSoul(s, 10 * (1 + whole(10))) },
  { name: 'save soul set', do: (s) => engine.saveSoulSet(s, whole(2)) },
  { name: 'use soul set', do: (s) => engine.useSoulSet(s, whole(2)) },
  { name: 'enter dungeon', do: (s) => { const t = unlockedTiers(s.highestFloor); if (t.length) enterDungeon(s, pick(t), now); } },
  { name: 'room', earns: true, do: (s) => { const run = s.dungeon.run; if (run) { const o = reachable(run); if (o.length) enterRoom(s, pick(o)); } } },
  { name: 'choose', earns: true, do: (s) => { const run = s.dungeon.run; if (!run) return; chooseBuff(s, pick(run.choices) ?? ''); buyItem(s, whole(4)); chooseOption(s, whole(3)); if (random() < 0.5) rest(s); else upgradeBuff(s, whole(8)); if (random() < 0.3) leaveShop(s); } },
  { name: 'enter raid', do: (s) => { if (random() < 0.5) s.highestFloor = Math.max(s.highestFloor, 101 + whole(20)); enterRaid(s, whole(3)); } },
  { name: 'raid walk', earns: true, do: (s) => { raidOn(s); if (random() < 0.5) raidCleanse(s, pick(['dull', 'frail', 'slow', 'exposed', 'blunt'])!); if (random() < 0.5) raidShed(s, pick(['dull', 'frail', 'slow', 'exposed', 'blunt'])!); if (random() < 0.3) raidWash(s); if (random() < 0.3) raidForge(s); raidRest(s); if (random() < 0.3) goDeeper(s); if (random() < 0.3) leaveWithLoot(s); } },
  { name: 'raid choose', earns: true, do: (s) => { if (random() < 0.3) dropPotion(s, whole(4)); takeOption(s, whole(3)); buyPotion(s, whole(4)); buyWare(s, whole(5)); if (random() < 0.3) leaveRaidShop(s); takePotion(s, random() < 0.5 ? undefined : whole(4)); if (random() < 0.3) leavePotion(s); } },
  { name: 'raid fight', earns: true, do: (s) => { raidBreak(s, random() < 0.2 ? null : pick(['cleave', 'wind', 'rush', 'slot0', 'slot1', 'slot2'] as const)!); drinkPotion(s, whole(4)); useRaidArt(s, pick(['cleave', 'wind', 'rush'] as const)); if (random() < 0.05) toggleRaidAuto(s, pick(['cleave', 'wind', 'rush'] as const)!); pressBlow(s, random() * 5); releaseBlow(s, random() * 5); raidStruggle(s); } },
  { name: 'raid leave', do: (s) => { if (random() < 0.2) abandonRaid(s); closeRaid(s); } },
  { name: 'dungeon art', earns: true, do: (s) => useDungeonArt(s, pick(['cleave', 'wind', 'rush'] as const), now) },
  { name: 'abandon', do: (s) => { if (random() < 0.05) abandonRun(s, now); closeRun(s); } },
  { name: 'reload', do: (s) => deserialize(serialize(s)) },
];

/** Starts somewhere along the way, so late features are reached too. */
function start(): GameState {
  const s = newGame();
  s.name = 'Chaos';
  if (random() < 0.3) return s;
  const floor = 1 + whole(130);
  s.highestFloor = s.floor = floor;
  s.level = 1 + floor * 2;
  s.coins = s.coins.plus(1.15 ** floor * 500);
  for (const gear of GEAR) s.gear[gear.id] = Math.min(gear.max, whole(floor));
  s.dungeon.cleared = unlockedTiers(floor).filter(() => random() < 0.6);
  s.shop.owned.arts = 1;
  for (let i = 0; i < 60; i++) engine.learn(s, random() < 0.2 ? pick(['edge', 'cleave', 'vigor', 'wind']) : pick(SKILLS).id, 1 + whole(5));
  for (let i = whole(20); i > 0; i--) engine.collectRelic(s, rollRelic(s.nextRelicId++, floor, true));
  return s;
}

const findings = new Map<string, { count: number; example: string }>();
const found = (what: string, example: string) => {
  const entry = findings.get(what) ?? { count: 0, example };
  entry.count++;
  findings.set(what, entry);
};

function inspect(s: GameState, press: string, wasOver: boolean): void {
  if (pointsSpent(s.skills) > s.level - 1) found('more skill points spent than earned', press);
  const max = computeStats(s).maxHp;
  if (s.heroHp.lt(0)) found('negative HP', press);
  // The next step of the game trims HP down again, so only the press that causes it counts.
  if (inRaid(s) && inDungeon(s)) found(`in a raid and a dungeon at once after "${press}"`, press);
  const run = s.raid.run;
  if (run && run.potions.length > 3) found(`too many potions after "${press}"`, `${run.potions.length}`);
  if (run && run.glint < 0) found(`negative Glint after "${press}"`, `${run.glint}`);
  if (!inDungeon(s) && !wasOver && over(s)) found(`HP above the maximum after "${press}"`, `${s.heroHp} of ${max}`);
  if (s.coins.lt(0) || !Number.isFinite(s.coins.mantissa)) found('coins broken', press);
  if (engine.aether(s) < 0) found('negative Aether', press);
  if (s.equipped.length > RELIC_SLOTS) found('too many relics worn', press);
  const ids = owned(s).map((x) => x.id);
  if (new Set(ids).size !== ids.length) found(`a relic exists twice after "${press}"`, press);
  if (s.inventory.length > engine.inventorySize(s)) found(`inventory overfull after "${press}"`, `${s.inventory.length}`);
  if (GEAR.some((g) => s.gear[g.id] > g.max)) found('equipment above its limit', press);
  if (s.floor > s.highestFloor || s.floor < 1) found('standing on a floor not reached', press);
}

const over = (s: GameState) => s.heroHp.gt(computeStats(s).maxHp.times(1.000001));
const more = (a: GameState['coins'], b: GameState['coins']) => a.gt(b.times(1.000001).plus(0.001));

const sessions = arg('sessions', 400), length = arg('presses', 5000);
let total = 0;
for (let n = 0; n < sessions; n++) {
  r = 1000 + n * 7919;
  let s = start();
  for (let i = 0; i < length; i++) {
    const press = pick(presses);
    const coins = s.coins, xp = s.xp, level = s.level, floor = s.highestFloor, inside = inDungeon(s);
    const before = press.name === 'reload' ? { ...s, arts: structuredClone(s.arts) } : undefined;
    const share = before ? s.heroHp.div(computeStats(s).maxHp).toNumber() : 0;
    const fighting = s.fight.isBoss, wasOver = over(s);
    try {
      s = press.do(s) ?? s;
      total++;
      inspect(s, press.name, wasOver);
    } catch (error) {
      found(`crash on "${press.name}": ${(error as Error).message}`, (error as Error).stack ?? '');
      break;
    }
    if (!press.earns && (more(s.coins, coins) || s.level > level || (s.level === level && more(s.xp, xp)))) found(`"${press.name}" creates coins or XP`, `${coins} -> ${s.coins}`);
    if (s.highestFloor > floor + 200) found(`floors skipped by "${press.name}"`, `${floor} -> ${s.highestFloor}`);
    if (press.name === 'enter dungeon' && !inside && inDungeon(s) && fighting) found('a dungeon can be entered during a boss fight, which then waits', '');
    if (before) {
      if (Object.entries(before.arts).some(([id, a]) => s.arts[id as 'cleave'].cooldown < a.cooldown - 1e-6)) found('reloading resets sword art cooldowns', '');
      if (s.bossCooldown < before.bossCooldown - 1e-6) found('reloading skips the wait after a lost boss fight', '');
      if (fighting && !s.fight.isBoss && before.respawn <= 0) found('reloading ends a boss fight', '');
      if (!inside && before.respawn <= 0 && share < 0.99 && s.heroHp.div(computeStats(s).maxHp).toNumber() > share + 0.01) found('reloading heals', '');
      if (before.dungeon.cleared.length !== s.dungeon.cleared.length || more(before.coins, s.coins) || more(s.coins, before.coins) || before.level !== s.level) found('reloading changes progress', '');
      if (JSON.stringify(before.dungeon.readyAt) !== JSON.stringify(s.dungeon.readyAt)) found('reloading changes dungeon cooldowns', '');
      if (before.equipped.length !== s.equipped.length || before.inventory.length !== s.inventory.length) found('reloading loses relics', `${before.inventory.length} -> ${s.inventory.length}`);
    }
  }
}

console.log(`${sessions} sessions, ${total} presses, ${findings.size} kinds of finding:`);
for (const [what, { count, example }] of [...findings].sort((a, b) => b[1].count - a[1].count)) {
  console.log(`- ${what} (${count}x)${example && example.length < 80 ? ` e.g. ${example}` : example ? `\n${example.split('\n').slice(0, 4).join('\n')}` : ''}`);
}
