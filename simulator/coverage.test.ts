/**
 * Fails when the game gains something the bots do not know about. Fix the bot it points at, not this list.
 */
import fs from 'node:fs';
import Decimal from 'break_infinity.js';
import { expect, it } from 'vitest';
import { enterDungeon, runStats } from '../src/game/dungeon';
import { BUFFS } from '../src/game/dungeonBuffs';
import { GEAR } from '../src/game/gear';
import { RELIC_STATS, type RelicStat } from '../src/game/relics';
import { COMFORTS } from '../src/game/shop';
import { SKILLS } from '../src/game/skills';
import { soulPower } from '../src/game/souls';
import { newGame } from '../src/game/state';
import { computeStats } from '../src/game/stats';
import { strength } from './bots/dungeon';
import { WISHES } from './bots/items';
import { order } from './bots/skills';
import { apply, read } from './knobs';
import { jobsFor } from './pool';
import { play, type Persona } from './run';

const valueSource = fs.readFileSync('simulator/value.ts', 'utf8');
const plain = (value: unknown) => JSON.stringify(value);

/** Stats the judgement deliberately leaves out, and why. */
const IGNORED_STATS = [
  'attackInterval', 'soul', // read through other names
  'block', 'damageTaken', 'evasion', 'accuracy', 'regen', 'maxHp', 'critChance', 'critMultiplier',
];
/** Devour heals by kills, which a boss fight has none of. */
const IGNORED_SOULS = ['devour', 'thorns', 'glassAttack', 'glassHp', 'undertow', 'overclock'];

it('weighs every stat', () => {
  const missing = Object.keys(computeStats(newGame())).filter((key) => !IGNORED_STATS.includes(key) && !valueSource.includes(`stats.${key}`));
  expect(missing).toEqual([]);
});

it('weighs every soul power', () => {
  const missing = Object.keys(soulPower([])).filter((key) => !IGNORED_SOULS.includes(key) && !valueSource.includes(`soul.${key}`));
  expect(missing).toEqual([]);
});

it('takes every skill in every direction', () => {
  for (const lean of ['attack', 'balanced', 'tank'] as const) expect(SKILLS.filter((d) => !order(lean).includes(d.id))).toEqual([]);
});

it('knows every comfort of the shop', () => {
  expect(COMFORTS.map((c) => c.id).filter((id) => !WISHES.includes(id))).toEqual([]);
});

it('sees every piece of equipment and relic effect change the hero', () => {
  // Shares of nothing show nothing, so the hero has some of everything.
  const hero = () => {
    const s = newGame();
    for (const gear of GEAR) s.gear[gear.id] = 10;
    return s;
  };
  const base = plain(computeStats(hero()));
  for (const gear of GEAR) {
    const s = hero();
    s.gear[gear.id] = 30;
    expect(plain(computeStats(s)), gear.id).not.toBe(base);
  }
  for (const stat of Object.keys(RELIC_STATS) as RelicStat[]) {
    const s = hero();
    s.equipped = [{ id: 1, rarity: 4, level: 100, kind: 'ring', name: 'x', effects: [{ stat, roll: 1 }] }];
    expect(plain(computeStats(s)), stat).not.toBe(base);
  }
});

it('values every dungeon buff', () => {
  const s = newGame();
  s.highestFloor = 20;
  enterDungeon(s, 10, 0);
  const run = s.dungeon.run!;
  run.hero.maxHp = new Decimal(1000);
  const base = strength(run);
  for (const buff of BUFFS) {
    run.buffs = [{ id: buff.id, plus: false }];
    expect(strength(run), buff.id).toBeGreaterThan(base);
  }
  expect(runStats(run)).toBeDefined();
});

it('turns knobs back', () => {
  const before = read('balance.enemyHpGrowth');
  apply({ 'balance.enemyHpGrowth': 2, 'gear.blade.growth': 3 });
  expect(read('balance.enemyHpGrowth')).toBe(2);
  apply({});
  expect(read('balance.enemyHpGrowth')).toBe(before);
  expect(() => apply({ 'balance.nothing': 1 })).toThrow();
});

it('lets every kind of player through the first floors', () => {
  const keep = Math.random;
  for (const persona of ['abuser', 'minmax', 'thinker', 'normal', 'wild'] as Persona[]) {
    const run = play({ persona, behaviour: 'active', lean: 'balanced' }, 1, { floors: 12, hours: 3 });
    expect(run.end, persona).toBe('reached');
  }
  Math.random = keep;
});

const doc = (name: string) => fs.readFileSync(`simulator/${name}`, 'utf8');

it('describes every target in the requirements', () => {
  const text = doc('anforderungen.md');
  const targets = JSON.parse(doc('targets.json')) as { label: string }[];
  expect(targets.map((t) => t.label).filter((label) => !text.includes(`### ${label}\n`) && !text.includes(`### ${label}\r`))).toEqual([]);
});

it('describes every kind of player, build and habit', () => {
  const text = doc('bots.md');
  const names = jobsFor(1, {}).flatMap(({ profile: p }) => [p.persona, p.behaviour, p.lean, ...(p.habits ?? [])]);
  expect([...new Set(names)].filter((name) => !text.includes(`\`${name}\``))).toEqual([]);
});

/**
 * A whole new mechanic (a raid, prestige) shows up as a new module or a new part of the state. It fails here until the
 * bots can play it and abdeckung.json says how.
 */
it('has been taught every part of the game', () => {
  const known = JSON.parse(doc('abdeckung.json')) as Record<'modules' | 'state' | 'dungeonProgress' | 'shop', Record<string, string>>;
  const s = newGame();
  s.dungeon.run = null;
  const parts = {
    modules: (fs.readdirSync('src/game', { recursive: true }) as string[])
      .filter((file) => file.endsWith('.ts') && !file.endsWith('.test.ts'))
      .map((file) => file.slice(0, -3).replaceAll('\\', '/')),
    state: Object.keys(s),
    dungeonProgress: Object.keys(s.dungeon),
    shop: Object.keys(s.shop),
  };
  for (const [kind, names] of Object.entries(parts)) {
    expect(names.filter((name) => !known[kind as keyof typeof known][name]), `new in ${kind}`).toEqual([]);
  }
});
