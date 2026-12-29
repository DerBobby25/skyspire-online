<!--
  A raid run, over the whole screen: the way, its stops and its fights. The places and the figures are stand-ins until
  the raids have art of their own.
-->
<script lang="ts">
  import {
    DOUBLE_GAP, RAID, abandonRaid, buyPotion, buyWare, raidCleanse, raidShed, canTake, closeRaid, drinkPotion, goDeeper, leavePotion, leaveRaidShop, leaveWithLoot,
    pressBlow, raidArtReady, raidFighting, raidOn, raidRest, raidStats, raidStep, raidToll, releaseBlow, takeOption, takePotion, useRaidArt,
  } from '../game/raid';
  import { chained, raidBreak, raidForge, raidPhases, slotChain, type ChainId, dropPotion, holdRaid, raidAnswer, raidAuto, raidBeats, raidCooldown, toggleRaidAuto, raidMonster, raidSection } from '../game/raid';
  import { BOON_POWER, POTIONS, RAIDS, WARES } from '../game/raidContent';
  import { buffDef } from '../game/dungeonBuffs';
  import { curseDef } from '../game/dungeonEvents';
  import { ARTS } from '../game/engine';
  import { skillDef } from '../game/skills';
  import { format, formatHp } from '../game/format';
  import type { GameState } from '../game/state';
  import type { Snippet } from 'svelte';
  import Bar from './Bar.svelte';
  import DamageNumbers from './DamageNumbers.svelte';
  import HeroAvatar from './HeroAvatar.svelte';
  import Icon from './Icon.svelte';
  import MonsterStage from './MonsterStage.svelte';
  import Narrator from './Narrator.svelte';
  import { DEEP_KEEPER, DEEP_LURKING, DEEP_MONSTERS, KEEPER, LURKING, MONSTERS } from './raidTales';
  import RaidBag from './RaidBag.svelte';
  import MapFind from './MapFind.svelte';
  import RaidMap from './RaidMap.svelte';
  import RaidStatus from './RaidStatus.svelte';
  import obol from '../assets/raids/obol.png';
  import RaidOver from './RaidOver.svelte';
  import type { Scene } from './raidScenes';
  import RaidSplash from './RaidSplash.svelte';
  import RaidStop from './RaidStop.svelte';
  import SkillIcon from './SkillIcon.svelte';
  import { ossuaryScene, type Look } from './gfx/raid/ossuary';
  import { stage } from './gfx/stage';
  import { SHEPHERD_SONG, play, hushBlow, prepareBossTheme, ringBlow, warnBlow, setAmbience, setBattleTheme, setRaiding, setWildTheme, speak } from './sound';
  import { onMount, untrack } from 'svelte';
  import { motion } from './motion.svelte';

  let { view, act, figure = $bindable(), settings }: {
    /** The page's own settings button: the raid covers the header it sits in. */
    settings: Snippet;
    view: GameState;
    act: (action: (s: GameState) => unknown) => void;
    /** The hero on this screen, for the page to jolt when hit. */
    figure?: HTMLDivElement;
  } = $props();

  let run = $derived(view.raid.run!);
  let raid = $derived(RAIDS[run.raid]!);
  let stats = $derived(raidStats(run));
  let fight = $derived(run.fight);
  let boss = $derived(raidStep(run) === 'boss');
  let monster = $derived(raidMonster(run));
  let name = $derived(boss ? raid.gatekeeper : raid.monsters[monster]!);
  /** The first half of the way leads through the forest. */
  let forest = $derived(raidSection(run) < run.steps.filter((step) => step === 'campfire').length / 2);
  const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
  /**
   * A fight of a painted raid waits until its story is told. A monster is first only heard, then it rises and is
   * described; one already under way is not told again.
   */
  let heard = $state('');
  /** What is told of the choice just taken at an event. */
  let outcome = $state<{ title: string; text: string; scene: Scene; then?: (s: GameState) => unknown } | null>(null);
  /** What has been told at this stop; the trader is not heard before they have been introduced. */
  let told = $state('');
  let faced = $state('');
  let here = $derived(`${run.raid} ${run.at}`);
  let waiting = $derived(run.raid <= 1 && run.phase === 'fight' && !!fight && fight.dying <= 0 && fight.elapsed === 0 && faced !== here);
  let lurking = $derived(waiting && !boss && (heard !== here || !!outcome));
  $effect.pre(() => holdRaid(lurking ? 'lurking' : !waiting ? '' : boss ? 'telling' : 'risen'));
  /** Stand-ins: figures borrowed from the tower. */
  let theme = $derived([5, 2, 7][run.raid] ?? 0);
  let swapping = $state(false);

  /** Whether this raid has pictures of its own; the last still borrows from the tower. */
  let painted = $derived(run.raid <= 1);
  /** The Bellwarden has sounds and a way of striking that are theirs alone. */
  let warden = $derived(run.raid === 0);
  /** A monster's sound: each land's have their own voices. */
  const creature = (kind: 'idle' | 'attack' | 'cry' | 'die') => `${warden ? '' : 'd'}${kind}${monster as 0 | 1 | 2 | 3}` as const;
  const flasks = import.meta.glob<string>('../assets/raids/ossuary/flask-*.png', { eager: true, query: '?url', import: 'default' });
  const flaskOf = (id: string) => flasks[`../assets/raids/ossuary/flask-${id}.png`];

  // Read on every frame by the picture, so it is a plain object.
  const look: Look = { land: 0, stretch: 0, view: 'field', woods: 0, way: 0, monster: 0, phase: 0, since: 0, hit: 0, struck: 0, born: 0, birth: 1, died: 0, death: 1, turned: 0, toll: 0, laugh: null, talk: null, smite: null };
  let enemyHp = Infinity, heroHp = Infinity, met = '';
  /** The theme plays once for each gatekeeper, as its name appears. */
  let heralded = false;
  /** The red grey of a bar that is still chained shut. */
  const LOCKED = '#56393f';
  /** Where the links of a burst chain fly to: across and down in rem, and how far they spin. */
  const SHARDS = [[-5, -3, -300], [-3.5, 2.5, 220], [-2, -4, -180], [-1, 3.5, 340], [-0.5, -3, 250], [0.5, 4, -260], [1.5, -4, 300], [2.5, 3, -200], [3.5, -2.5, 280], [5, 2, -320]] as const;
  /**
   * How a bar breaks, in percent of it: shards with jagged edges that fit together without a gap, the cracks between
   * them, and the dust that comes off.
   */
  const SHATTER = (() => {
    const count = 9;
    const odd = (i: number) => ((i * 37 + 11) % 13) / 13 - 0.5;
    const upright = Array.from({ length: count + 1 }, (_, i) => {
      const x = (i * 100) / count, inner = i > 0 && i < count;
      return [[x + (inner ? odd(i) * 8 : 0), 0], [x + (inner ? odd(i + 4) * 11 : 0), 48 + odd(i + 2) * 38], [x + (inner ? odd(i + 9) * 8 : 0), 100]];
    });
    const middle = Array.from({ length: count }, (_, i) => [((i + 0.5) * 100) / count + odd(i + 6) * 5, 50 + odd(i + 1) * 62]);
    const points = (list: number[][]) => list.map(([x, y]) => `${x!.toFixed(1)}% ${y!.toFixed(1)}%`).join(', ');
    const shards = middle.flatMap((centre, i) => {
      const [lt, lm, lb] = upright[i]!, [rt, rm, rb] = upright[i + 1]!;
      return [[lt!, rt!, rm!, centre, lm!], [lm!, centre, rm!, rb!, lb!]].map((shape, row) => {
        const n = i * 2 + row;
        return {
          shape: points(shape), at: `${(((i + 0.5) * 100) / count).toFixed(1)}% ${row ? 75 : 25}%`,
          x: odd(n + 3) * 2.4, y: 3.5 + odd(n + 7) * 3 + row, turn: odd(n) * 150,
          // It gives way from the right, where the last of its life was spent.
          late: 1.05 + (count - i) * 0.045 + (1 - row) * 0.07 + odd(n + 5) * 0.1,
        };
      });
    });
    const cracks = [
      ...upright.slice(1, count).map((line) => line.map((p) => p.join(',')).join(' ')),
      ...middle.map((centre, i) => [upright[i]![1]!, centre, upright[i + 1]![1]!].map((p) => p.join(',')).join(' ')),
    ];
    const dust = Array.from({ length: 14 }, (_, i) => ({ left: 4 + i * 6.7 + odd(i + 1) * 9, top: 50 + odd(i + 5) * 80, size: 3 + (odd(i + 3) + 0.5) * 3, x: odd(i + 2) * 2, y: 2 + odd(i + 8) * 2.4 + 1, late: 1.1 + (14 - i) * 0.03 + odd(i) * 0.25 }));
    return { shards, cracks, dust };
  })();
  /** Whether the gatekeeper's rising has been taken note of, and whether they still laugh after it. */
  let rising = -1;
  let laughing = $state(false);
  $effect.pre(() => {
    const now = performance.now();
    const kind: Look['view'] =
      run.phase === 'campfire' ? 'camp' : run.phase === 'shop' ? 'shop' : run.phase === 'shady' ? 'shady' : run.phase === 'gate' ? 'opening'
      : run.phase === 'over' ? 'fallen' : run.phase === 'fight' && !lurking ? (boss ? 'keeper' : 'fight') : 'field';
    const key = `${kind} ${run.raid} ${run.at}`;
    if (key !== untrack(() => met)) {
      met = key;
      look.since = now;
      enemyHp = heroHp = Infinity;
      look.born = look.died = look.turned = 0;
      heralded = false;
      look.talk = null;
    }
    const foe = fight ? fight.enemyHp.div(fight.enemyMaxHp).toNumber() : Infinity;
    const own = run.hp.div(stats.maxHp).toNumber();
    if (foe < enemyHp) look.hit = enemyHp === Infinity ? 0 : now;
    if (own < heroHp - 0.001) {
      look.struck = heroHp === Infinity ? 0 : now;
      // Heard with each of its blows.
      if (painted && fight && heroHp !== Infinity) untrack(() => play(boss ? (warden ? 'keeperattack' : 'shepherdattack') : creature('attack')));
    }
    // Both follow the game's time: it may stand still while the page's clock runs on, as behind the loading screen.
    if (fight && fight.intro > 0) {
      look.birth = (boss ? RAID.spawn.boss : RAID.spawn.monster) * 1000;
      // The gatekeeper's intro goes on after it has appeared, while its name stands.
      const from = now - (look.birth + (boss ? RAID.herald * 1000 : 0) - fight.intro * 1000);
      if (!look.born || Math.abs(from - look.born) > 250) look.born = from;
      // Once it stands whole, it laughs (as `bellwarden` is heard to), and only then is there anything to read.
      if (painted && boss && fight.intro > RAID.herald && rising !== run.raid) {
        rising = run.raid;
        const at = now + (fight.intro - RAID.herald) * 1000 + 100;
        // The Shepherd instead sings from there to the end of their lullaby, in time with `shepherd`.
        const sung = now + (fight.intro - RAID.herald - RAID.spawn.boss + SHEPHERD_SONG.arrive) * 1000;
        look.laugh = warden ? { from: at, finale: at + 2250, until: at + 3350 } : { from: sung, finale: sung, until: sung + SHEPHERD_SONG.length, notes: SHEPHERD_SONG.notes };
        laughing = true;
        setTimeout(() => (laughing = false), look.laugh.until - now);
      }
      if (painted && boss && fight.intro <= RAID.herald && !waiting && !heralded) {
        heralded = true;
        // Each gatekeeper has banner music of their own; the Bellwarden's carries their laughter.
        untrack(() => play(warden ? 'theme' : 'deeptheme'));
        // As the banner's music has them laugh, or in time with the four great notes of the Shepherd's.
        look.laugh = warden ? { from: now + 2800, finale: now + 5050, until: now + 6150 } : { from: now + 2200, finale: now + 2200, until: now + 6800, notes: [0, 1100, 2200, 3150] };
      }
    }
    // A new phase begins with its pause: the change of shape runs along with it.
    if (fight && boss && fight.pause > 0 && fight.phase > 0) {
      const from = now - (RAID.phasePause[fight.phase - 1]! - fight.pause) * 1000;
      if (!look.turned || Math.abs(from - look.turned) > 250) {
        look.turned = from;
        // In time with the sound of the change (`phase1`, `phase2`).
        const until = from + [6850, 8100][fight.phase - 1]!;
        const sung = from + SHEPHERD_SONG.change * 1000;
        look.laugh = warden ? { from: from + 2300, finale: until - [1550, 2000][fight.phase - 1]!, until } : { from: sung, finale: sung, until: sung + SHEPHERD_SONG.length, notes: SHEPHERD_SONG.notes };
      }
    }
    if (fight && fight.dying > 0) {
      look.death = (boss ? RAID.dying.boss : RAID.dying.monster) * 1000;
      const from = now - (look.death - fight.dying * 1000);
      const first = !look.died;
      if (first || Math.abs(from - look.died) > 250) look.died = from;
      if (painted && first) untrack(() => play(boss ? (warden ? 'keeperdie' : 'shepherddie') : creature('die')));
    }
    enemyHp = foe;
    heroHp = own;
    Object.assign(look, {
      view: kind,
      land: run.raid === 1 ? 1 : 0,
      stretch: Math.min(2, Math.floor(raidSection(run) / 2)),
      woods: forest ? raidSection(run) : null,
      // The gate draws closer over the second half of the way alone.
      way: clamp01((run.at + 1 - run.steps.length / 2) / (run.steps.length / 2)),
      monster,
      phase: fight?.phase ?? 0,
      // Lit from half the hero's life on, brightest at all of it.
      toll: run.phase === 'fight' && fight && fight.intro <= 0 ? Math.max(0, Math.min(1, (raidToll(run) - RAID.toll.half) / (RAID.toll.full - RAID.toll.half))) : 0,
    });
  });
  const picture = stage((time, width, height) => ossuaryScene(look, time, width, height));

  // The place is heard for as long as one is there, its enemy makes itself heard, and the trader talks.
  onMount(() => {
    // Ready long before the gatekeeper is reached, for one who had no raid yet as the game loaded.
    void prepareBossTheme();
    setRaiding(true);
    let nextNoise = 0, nextTalk = 0;
    const place = setInterval(() => {
      setAmbience(!painted || sighting || run.phase === 'over' ? null : run.phase === 'campfire' ? (warden ? 'camp' : 'deepcamp') : run.phase === 'shop' || run.phase === 'shady' ? 'shop' : !warden ? 'deep' : run.phase === 'gate' || boss ? 'gate' : 'wild');
      // Its theme goes on for as long as the fight does, faster with every phase.
      // The way has its own quiet music, gentlest by a fire; the gatekeeper brings their own.
      const fighting = run.phase === 'fight';
      setWildTheme(!painted || sighting || run.phase === 'over' || slain ? null : fighting && boss ? (waiting ? 'omen' : null) : run.phase === 'campfire' ? 'camp' : fighting && fight && fight.intro <= 0 && fight.dying <= 0 ? 'fight' : 'calm', run.raid === 1 ? 1 : 0);
      // Silent while the gatekeeper changes shape; the new phase's music then sets in from its first bar.
      setBattleTheme(painted && boss && run.phase === 'fight' && fight && fight.intro <= 0 && fight.dying <= 0 && fight.pause <= 0 ? fight.phase : null, run.raid === 1 ? 1 : 0);
      const now = performance.now();
      if (!painted) return;
      if (run.phase === 'fight' && fight && fight.intro <= 0 && fight.dying <= 0 && fight.pause <= 0) {
        if (!nextNoise) nextNoise = now + 1500;
        if (now >= nextNoise) {
          play(boss ? (warden ? 'keeperidle' : 'shepherdidle') : creature('idle'));
          nextNoise = now + (boss ? 4000 : 2500) + Math.random() * 2500;
        }
      } else nextNoise = 0;
      if ((run.phase !== 'shop' && run.phase !== 'shady') || (painted && told !== `${run.raid}:${run.at}`)) nextTalk = 0;
      else if (motion.level !== 'minimal') {
        if (!nextTalk) nextTalk = now + 700;
        if (now >= nextTalk) {
          const syllables: [number, number][] = [];
          let at = 0;
          for (let i = 3 + Math.floor(Math.random() * 6); i > 0; i--) {
            const length = 0.11 + Math.random() * 0.14;
            syllables.push([at, length]);
            at += length + 0.06;
          }
          look.talk = { from: now, syllables };
          speak(syllables, run.raid === 1 && run.phase === 'shop');
          nextTalk = now + at * 1000 + 2500 + Math.random() * 3000;
        }
      }
    }, 100);
    return () => {
      clearInterval(place);
      setRaiding(false);
      setAmbience(null);
      setBattleTheme(null);
      setWildTheme(null);
      holdRaid('');
    };
  });
  /** A painted area is first seen whole, before the first step into it. */
  let seen = $state(-1);
  // The deep begins at a fire.
  let sighting = $derived(painted && seen !== run.raid && run.at === -1 && (run.phase === 'march' || run.phase === 'campfire'));
  /** The land whose map has been found. It lies at the mouth of each, so only a run that stands there looks for it. */
  let mapped = $state(-1);
  /** Whether the map has only just been taken, and unrolls. */
  let unrolling = $state(false);
  let unmapped = $derived(painted && run.at === -1 && mapped !== run.raid && (run.phase === 'march' || run.phase === 'campfire'));
  let finding = $derived(unmapped && !sighting);
  function takeMap() {
    mapped = run.raid;
    unrolling = true;
  }
  /** A victory is cheered once: its banner stands while the song plays, and only then is the choice given. */
  const CHEER = 9;
  let cheered = -1;
  let slain = $state(false);
  $effect.pre(() => {
    if (run.phase !== 'gate' || cheered === run.raid) return;
    cheered = run.raid;
    slain = true;
    setTimeout(() => (slain = false), CHEER * 1000);
    if (painted) untrack(() => play(warden ? 'triumph' : 'deeptriumph'));
  });
  let cried = '';
  $effect(() => {
    if (!painted || run.phase !== 'fight' || boss) return;
    const key = `${run.raid} ${run.at} ${lurking}`;
    if (key === cried) return;
    cried = key;
    // First it is only heard; it cries as its pieces come together.
    if (lurking) return untrack(() => play(creature('idle')));
    const cry = untrack(() => creature('cry'));
    setTimeout(() => play(cry), 900);
  });

  /** The screen goes dark while the hero walks on or rests. */
  let veil = $state<'steps' | 'rest' | ''>('');
  function travel(kind: 'steps' | 'rest', action: (s: GameState) => unknown) {
    if (veil) return;
    play(kind);
    if (motion.level === 'minimal') return act(action);
    veil = kind;
    setTimeout(() => act(action), kind === 'rest' ? 900 : 650);
    setTimeout(() => (veil = ''), kind === 'rest' ? 2200 : 1500);
  }

  let blow = $derived(fight?.blow ?? null);
  /** When the warning of the blow on screen began, on the page's clock: finer than the game's steps. */
  let began = 0;
  let shown = 0;
  /**
   * How far into the blow the game already was as its circles came up: the screen only hears of it between two of the
   * game's steps. Everything drawn and rung sets off that much earlier, so that a ring closes at the very moment a
   * press is measured against.
   */
  let lead = $state(0);
  /** A moment of the blow as a delay from when its circles came up. */
  const at = (seconds: number) => `${seconds - lead}s`;
  let holding = $state(false);
  /** The blow on its way, to know it has landed once it is gone; and the one that just did, for the screen. */
  let coming: { id: number; kind: number; elapsed: number; phase: number; keeper: boolean } | null = null;
  let smitten = $state<{ id: number; kind: number; dodged: boolean } | null>(null);
  $effect.pre(() => {
    const id = blow?.id ?? 0;
    if (blow) coming = { id, kind: blow.kind, elapsed: blow.elapsed, phase: fight!.phase, keeper: boss };
    else if (coming) {
      const { kind, elapsed, phase, keeper } = coming;
      // A new phase or its fall take a blow away without it ever arriving; a perfect answer turns it aside.
      const landed = run.phase === 'over' ? run.hp.lte(0) : !!fight && fight.pause <= 0 && fight.dying <= 0;
      if (fight?.last === 'miss') hushBlow();
      const dodged = run.phase !== 'over' && fight?.last === 'perfect';
      if (landed && painted) untrack(() => {
        smitten = { id: coming!.id, kind, dodged };
        // What comes down on the hero is painted for the Bellwarden's blows alone; the Shepherd only hushes.
        if (keeper) look.smite = { kind, at: performance.now(), dodged };
        if (dodged) {
          play('parry');
          if (keeper && warden) play('balk');
          // The hero leaps out of the way.
          if (motion.level === 'full') figure?.animate([{ translate: '0 0' }, { translate: '7rem -3rem', offset: 0.35 }, { translate: '7rem 0', offset: 0.6 }, { translate: '0 0' }], { duration: 1100, easing: 'ease-out' });
        } else if (!keeper) play('thud');
        else if (!warden) {
          play((['surge0', 'surge1', 'surge2'] as const)[kind]!);
          play('shush');
        }
        else {
          play((['smite0', 'smite1', 'smite2'] as const)[kind]!);
          play((['gloat0', 'gloat1', 'gloat2'] as const)[phase]!);
        }
      });
      coming = null;
    }
    if (id === shown) return;
    shown = id;
    holding = false;
    if (blow) {
      began = performance.now() - blow.elapsed * 1000;
      lead = blow.elapsed;
      // The Bellwarden rings its blow in; a monster's steel is heard.
      if (painted && blow.elapsed < 0.3) {
        const ahead = raidBeats(run, blow.kind).map((beat) => Math.max(0, beat - blow.elapsed));
        if (!boss) warnBlow(ahead);
        else if (raid.rhythms) ringBlow(blow.kind, ahead);
        else play('tolls');
      }
    }
  });
  const since = () => (performance.now() - began) / 1000;

  const wrench = (id: ChainId | null) => act((s) => raidBreak(s, id));
  function keyup(e: KeyboardEvent) {
    if (e.code === 'Space') up();
    else if (fight?.breaking && /^Digit[1-6]$/.test(e.code)) wrench(null);
  }
  /** A portal's keeper is a fight apart: more phases, its own colour, and nothing beside it. */
  let portalFight = $derived(!!raid.portal && run.phase === 'fight' && boss);

  function down() {
    if (!blow) return;
    holding = true;
    act((s) => pressBlow(s, since()));
  }
  function up() {
    if (!blow || !holding) return;
    holding = false;
    act((s) => releaseBlow(s, since()));
  }

  function keydown(e: KeyboardEvent) {
    // An open dialog, such as the settings, has the keys to itself.
    if (document.querySelector('dialog[open]')) return;
    // While the story is told, the keys belong to its button.
    if (run.phase !== 'fight' || waiting) return;
    if (e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat) down();
    }
    // 1 to 3 are the sword arts, 4 to 6 the flasks.
    const slot = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'].indexOf(e.code);
    if (slot < 0) return;
    const art = run.hero.arts[slot];
    // What lies in chains is wrenched at for as long as its key is held.
    const bound = slot >= 3 ? slotChain(slot - 3) : art;
    // A key held since before the fight could be joined takes hold with its repeats.
    if (bound && chained(run, bound)) wrench(bound);
    else if (e.repeat) return;
    else if (slot >= 3) act((s) => drinkPotion(s, slot - 3));
    else if (art) act((s) => useRaidArt(s, art));
  }

  /** The moments of the blow on screen, and how long each ring takes to close onto its circle. */
  let beats = $derived(blow ? raidBeats(run, blow.kind) : []);
  let answer = $derived(raidAnswer(run));
  /** Whether rings close on their beats one by one, as for all monsters and a gatekeeper with rhythms. */
  let rhythmic = $derived(answer === 'timed' && (!boss || !!raid.rhythms));
  // A blow that is held through closes its one ring over its whole way.
  let approach = $derived(rhythmic ? RAID.approach : answer === 'hold' ? beats[0] ?? RAID.windUp : RAID.windUp);
  /** How large a ring still is, next to its circle, this many seconds before it closes (it sets off at 4.2, see `close`). */
  const reach = (seconds: number) => 1 + (3.2 * seconds) / approach;
  /** Beats no further apart than this, in seconds, share one circle: several circles at once could not be told apart. */
  const BURST = 0.3;
  /** The circles of the blow on screen, each with the beats it takes, by their place in the blow. */
  let circles = $derived(beats.reduce<number[][]>((list, beat, i) => {
    if (i && beat - beats[i - 1]! <= BURST) list.at(-1)!.push(i);
    else list.push([i]);
    return list;
  }, []));
  /** The circle that takes a beat. */
  const circleOf = (beat: number) => circles.findIndex((circle) => circle.includes(beat));
  /**
   * Where the circles of a blow stand, in rem from the middle: strewn anew for each blow, and always well apart. The
   * width is shared out among them, neighbours stand one high and one low, and only then are they dealt to the beats.
   */
  function scatter(count: number): [x: number, y: number][] {
    if (count < 2) return [[0, 0]];
    const share = 48 / count, high = Math.random() < 0.5 ? 0 : 1;
    const spots = Array.from({ length: count }, (_, i): [number, number] => [
      (i + 0.5) * share - 24 + (Math.random() - 0.5) * 3,
      ((i + high) % 2 ? 1 : -1) * (3.5 + Math.random() * 3),
    ]);
    for (let i = count - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [spots[i], spots[j]] = [spots[j]!, spots[i]!];
    }
    return spots;
  }
  // Named by the fight as well: each fight counts its blows anew, and the spots of the last one must not stay.
  let blowKey = $derived(`${view.raid.run?.at}:${blow?.id}:${circles.length}`);
  let spots = $derived.by(() => {
    void blowKey;
    return untrack(() => scatter(circles.length));
  });
  const HOW = { timed: 'Press SPACE as the ring closes', double: 'Press SPACE twice, as each ring closes', hold: 'Hold SPACE, let go as the ring closes' };
  const GRADE = { perfect: 'Perfect!', good: 'Good', miss: 'Hit!' };

  function giveUp() {
    if (confirm('Give up the raid? All loot you carry is lost.')) act((s) => abandonRaid(s));
  }
</script>

<svelte:window onkeydown={keydown} onkeyup={keyup} onpointerup={up} />

<!-- A click anywhere but on a button answers a blow as the space bar does. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class={['raid', `place-${run.raid}`, { painted, boss: run.phase === 'fight' && boss, portal: portalFight }]} onpointerdown={(e) => !(e.target as Element).closest('button, dialog') && down()}>
  {#if painted}<canvas class="place" aria-hidden="true" {@attach picture}></canvas>{/if}
  <header>
    <div class="title-row">
      <span class="gear">{@render settings()}</span>
      <div>
        <h2>{raid.name}</h2>
        <small>Raid {run.raid + 1} of {RAIDS.length}</small>
      </div>
    </div>
    <div class="loot">
      <span class="obols" role="group" aria-label="{run.glint} Obols"><b>{run.glint}</b><img src={obol} alt="" /><small><b>Obols</b><span>Once laid on the tongues of the dead, to pay the ferryman.</span><span>No ferry comes here any more. The few who still trade take the coins back from those who never crossed.</span></small></span>
    </div>
  </header>

  <main>
    {#if run.phase === 'fight' && fight}
      <!-- A gatekeeper's name and life stand on a red glow of their own. -->
      <div class={['crest', { greater: boss, portal: portalFight, unborn: painted && boss && fight.intro > 0 }]}>
      <h3 class={{ greater: boss, unborn: painted && fight.intro > 0 }}>{name}</h3>
      {#if boss}
        <!-- One bar for each phase; the one on the right empties first. -->
        {const share = $derived(fight.enemyHp.div(fight.enemyMaxHp).toNumber())}
        {const phases = $derived(raidPhases(run.raid))}
        {const third = $derived(fight.enemyMaxHp.div(phases))}
        {const locked = $derived(raid.portal ? '#35204c' : LOCKED)}
        <div class={['long', motion.level, { unborn: painted && fight.intro > 0 }]}>
          {#each { length: phases }, part}
            {const left = $derived(Math.max(0, Math.min(1, share * phases - part)))}
            <!-- Those of the phases still to come are dark and keep their numbers to themselves. -->
            {const ahead = $derived(part < phases - 1 - fight.phase)}
            <!-- A phase that is over fades away; the next is unlocked while the gatekeeper changes. -->
            <div class={['stage', { spent: part > phases - 1 - fight.phase, opening: part === phases - 1 - fight.phase && fight.phase > 0 && fight.pause > 0 }]}>
              <Bar trail="orange" value={left} color={ahead ? locked : '#c2455a'} label={part === phases - 1 - fight.phase ? `${formatHp(third.times(left))} / ${formatHp(third)}` : ''} />
              {#if ahead || (part === phases - 1 - fight.phase && fight.phase > 0 && fight.pause > 0)}
                {#if !ahead}<i class="cover" style:background={locked}></i>{/if}
                <!-- Chained shut: two chains crossed over it, a band around each end and the lock in the middle. -->
                <span class="chains" aria-hidden="true">
                  {#each ['falling', 'rising'] as way (way)}<span class={['chain', way]}><i></i><i></i></span>{/each}
                  <i class="band"></i><i class="band"></i>
                  {#if !ahead}
                    {#each SHARDS as [x, y, turn], i (i)}<i class="shard" style="--x:{x}rem;--y:{y}rem;--turn:{turn}deg;left:{8 + i * 9.3}%"></i>{/each}
                    <i class="burst"></i>
                  {/if}
                </span>
                <span class="lock"><Icon name="lock" size="1.4rem" /></span>
              {:else if part > phases - 1 - fight.phase}
                <!-- What stays behind is a broken frame one can see through, with stumps of the shards still in it. -->
                <svg class="husk" aria-hidden="true" viewBox="0 0 300 28" preserveAspectRatio="none">
                  <path class="hollow" d="M3 2 L96 1 L104 5 L112 2 L214 2 L219 1 L297 3 L298 11 L293 15 L298 19 L297 26 L188 27 L181 22 L172 26 L58 26 L49 27 L3 26 L2 17 L7 13 L2 9 Z" />
                  <path class="edge" d="M3 9 L2 2 L42 2 M51 1 L96 1 L104 5 L112 2 L150 2 M163 2 L214 2 L219 1 L262 2 M274 2 L297 3 L298 11 L293 15 L298 19 L297 26 L252 26 M238 27 L188 27 L181 22 L172 26 L128 26 M112 26 L58 26 L49 27 L3 26 L2 17 L7 13" />
                  <path class="stumps" d="M3 2 L26 2 L17 7 L12 5 L8 12 L3 9 Z M297 26 L268 26 L276 21 L283 23 L289 16 L297 19 Z M118 2 L141 2 L131 8 Z M196 27 L212 20 L224 27 Z M3 26 L3 19 L11 22 L19 26 Z M283 3 L297 3 L297 10 Z" />
                  <path class="cracks" d="M42 2 L47 9 L43 13 M150 2 L156 7 L153 12 L160 15 M262 2 L258 10 M112 26 L117 19 L113 16 M238 27 L233 18 L240 13 M70 26 L74 21" />
                </svg>
                <!-- What is over breaks: it sets hard, cracks, and falls out of its frame in shards. -->
                <span class="rubble" aria-hidden="true">
                  {#each SHATTER.shards as shard, i (i)}
                    <i class="shard-of" style="clip-path:polygon({shard.shape});transform-origin:{shard.at};--x:{shard.x}rem;--y:{shard.y}rem;--turn:{shard.turn}deg;--late:{shard.late}s"></i>
                  {/each}
                  <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                    {#each SHATTER.cracks as line, i (i)}<polyline points={line} pathLength="1" style="--late:{0.25 + (i % 5) * 0.09}s" />{/each}
                  </svg>
                  {#each SHATTER.dust as grain, i (i)}<i class="dust" style="left:{grain.left}%;top:{grain.top}%;width:{grain.size}px;height:{grain.size}px;--x:{grain.x}rem;--y:{grain.y}rem;--late:{grain.late}s"></i>{/each}
                </span>
              {/if}
            </div>
          {/each}
          <!-- The name of the blow on its way, right under the life of the one who strikes it. -->
          {#if blow}
            {#key blow.id}<b class={['cast', motion.level]}>{raid.blows[blow.kind]}</b>{/key}
          {/if}
        </div>
      {:else}
        <div class={['short', { unborn: painted && fight.intro > 0 }]}><Bar trail="orange" value={fight.enemyHp.div(fight.enemyMaxHp).toNumber()} color="#c2455a" label="{formatHp(fight.enemyHp)} / {formatHp(fight.enemyMaxHp)}" />
          {#if blow}
            {#key blow.id}<b class={['cast', motion.level]}>{raid.specials[monster]}</b>{/key}
          {/if}
        </div>
      {/if}
      </div>
      <div class="foe">
        {#if !painted}
          {#if boss}<div class="barred" aria-hidden="true"></div>{/if}
          <div class="figure">
            <MonsterStage {theme} index={monster} rank="overlord" view={[0, 0, 120, 100]} shadow={{ colour: '#8a2be2', halo: '#0b0014', drop: 0 }} />
          </div>
        {/if}
        <DamageNumbers target="enemy" />
        {#if fight.pause > 0}
          <p class={['call', { late: painted }]}>Phase {fight.phase + 1}</p>
        {/if}
        {#if blow}
          {#key blow.id}
            <!-- A red flash from the edges as it is announced; nothing is darkened. -->
            <div class={['warn', motion.level]} aria-hidden="true"></div>
            <div class={['qte', motion.level]}>
              <!-- One circle for each beat, pressed from left to right. -->
              <div class="targets" style:--good={reach(RAID.good)} style:--perfect={reach(RAID.perfect)}>
                {#each circles as circle, c (c)}
                  {const first = $derived(circle[0]!)}
                  {const done = $derived(Math.max(0, Math.min(circle.length, blow.hit - first)))}
                  {const lost = $derived(blow.grade === 'miss' && circle.includes(blow.hit - 1))}
                  <div class={['target', { volley: circle.length > 1, met: done === circle.length && !lost, next: circle.includes(blow.hit) && !blow.grade, lost }]} style:--appear={at(beats[first]! - approach)} style:--x="{spots[c]?.[0] ?? 0}rem" style:--y="{spots[c]?.[1] ?? 0}rem">
                    {#if answer === 'double'}<span class="ring" style:animation-delay={at(0)} style:animation-duration="{RAID.windUp - DOUBLE_GAP}s"></span>{/if}
                    <!-- One ring for each beat; a ring goes with the press that answered it. -->
                    {#each circle as i (i)}
                      {#if i >= blow.hit}<span class="ring" style:animation-delay={at(beats[i]! - approach)} style:animation-duration="{approach}s"></span>{/if}
                    {/each}
                    <!-- The target lights up for as long as an answer counts: green for a good one, gold while it would be perfect. -->
                    {#if answer === 'double'}<span class="now" style:animation-delay={at(RAID.windUp - DOUBLE_GAP - RAID.good)} style:animation-duration="{RAID.good * 2}s"></span><span class="now gold" style:animation-delay={at(RAID.windUp - DOUBLE_GAP - RAID.perfect)} style:animation-duration="{RAID.perfect * 2}s"></span>{/if}
                    {#each circle as i (i)}
                      <span class="now" style:animation-delay={at(beats[i]! - RAID.good)} style:animation-duration="{RAID.good * 2}s"></span>
                      <span class="now gold" style:animation-delay={at(beats[i]! - RAID.perfect)} style:animation-duration="{RAID.perfect * 2}s"></span>
                    {/each}
                    <!-- Within a burst, each press is answered with a flash. -->
                    {#if circle.length > 1 && done > 0 && done < circle.length}{#key done}<span class="tick"></span>{/key}{/if}
                    {#if holding && answer === 'hold'}<span class="held"></span>{/if}
                    {#if circle.length > 1}<em>×{circle.length - done}</em>{:else if circles.length > 1}<em>{c + 1}</em>{/if}
                  </div>
                {/each}
                <!-- A spark flies from a circle that is done with to the next, for the eyes to follow. -->
                {#if blow.hit > 0 && !blow.grade && circleOf(blow.hit) !== circleOf(blow.hit - 1)}
                  {#key blow.hit}
                    {const from = $derived(spots[circleOf(blow.hit - 1)] ?? [0, 0])}
                    {const to = $derived(spots[circleOf(blow.hit)] ?? [0, 0])}
                    {#each [0, 1, 2, 3, 4] as tail (tail)}
                      <i class="spark" style="--x0:{from[0]}rem;--y0:{from[1]}rem;--x1:{to[0]}rem;--y1:{to[1]}rem;--size:{1.7 - tail * 0.27}rem;--late:{tail * 0.025}s"></i>
                    {/each}
                  {/key}
                {/if}
              </div>
              <small>{blow.grade ? GRADE[blow.grade] : rhythmic ? 'Press SPACE in time, as each ring closes' : HOW[answer]}</small>
            </div>
          {/key}
        {:else if fight.last}
          {#key fight.blows}<p class={['grade', fight.last, { still: motion.level !== 'full' }]}>{GRADE[fight.last]}</p>{/key}
        {/if}
      </div>
    {:else if !painted}
      <div class={['stop', run.phase]}>
        {#if run.notice && run.phase !== 'over'}<p class="notice">{run.notice}</p>{/if}
        {#if run.phase === 'march'}
          <h3>The way goes on</h3>
          <button class="primary" onclick={() => act((s) => raidOn(s))}>Walk on</button>
        {:else if run.phase === 'loot' && run.found}
          <h3>A chest!</h3>
          <p><b>{POTIONS[run.found].name}</b><br />{POTIONS[run.found].text}</p>
          {#if run.potions.length < RAID.potionSlots}
            <button class="primary" onclick={() => act((s) => takePotion(s))}>Take it</button>
          {:else if swapping}
            {#each run.potions as id, i (i)}
              <button onclick={() => { swapping = false; act((s) => takePotion(s, i)); }}>Drop {POTIONS[id].name}</button>
            {/each}
          {:else}
            <button class="primary" onclick={() => (swapping = true)}>Swap for one you carry</button>
          {/if}
          <button onclick={() => { swapping = false; travel('steps', (s) => { leavePotion(s); raidOn(s); }); }}>Move on</button>
        {:else if run.phase === 'event' && run.event}
          <h3>{run.event.title}</h3>
          <p>{run.event.story}</p>
          {#each run.event.options as option, i (option.label)}
            <button disabled={!canTake(run, option.effects)} onclick={() => act((s) => takeOption(s, i))}>
              <b>{option.label}</b>
                          </button>
          {/each}
        {:else if run.phase === 'shop'}
          <h3>A trader in the dark</h3>
          {#if run.potions.length >= RAID.potionSlots}<p class="notice">Your potion slots are full.</p>{/if}
          {#each run.shop as item, i (item.id)}
            <button disabled={item.sold || run.glint < POTIONS[item.id].price || run.potions.length >= RAID.potionSlots} onclick={() => act((s) => buyPotion(s, i))}>
              <b>{POTIONS[item.id].name}</b>
              <small>{POTIONS[item.id].text} · {#if item.sold}Sold{:else}{POTIONS[item.id].price} <img class="coin" src={obol} alt="Obols" />{/if}</small>
            </button>
          {/each}
          <button class="primary" onclick={() => travel('steps', (s) => { leaveRaidShop(s); raidOn(s); })}>Move on</button>
        {:else if run.phase === 'shady'}
          <h3>The shady trader</h3>
          {#each run.wares as item, i (item.id)}
            <button disabled={item.sold || run.glint < WARES[item.id]!.price} onclick={() => act((s) => buyWare(s, i))}>
              <b>{WARES[item.id]!.name}</b>
              <small>{buffDef(item.id)!.text(BOON_POWER)} · {#if item.sold}Sold{:else}{WARES[item.id]!.price} <img class="coin" src={obol} alt="Obols" />{/if}</small>
            </button>
          {/each}
          <button class="primary" onclick={() => travel('steps', (s) => { leaveRaidShop(s); raidOn(s); })}>Move on</button>
        {:else if run.phase === 'campfire'}
          <h3>Camp</h3>
          <p>A moment of quiet. The fire is warm.</p>
          {#if raid.chains && run.chains.length}
            <button onclick={() => travel('rest', (s) => raidForge(s))}>Break all chains on the anvil, no healing</button>
          {/if}
          {#if run.free}
            {#each [...new Set(run.curses)] as id (id)}
              <button onclick={() => act((s) => raidShed(s, id))}>Leave {curseDef(id)!.name} behind, for nothing</button>
            {/each}
          {/if}
          <button class="primary" onclick={() => act((s) => raidRest(s))}>Rest and heal</button>
          {#each [...new Set(run.curses)] as id (id)}
            <button onclick={() => travel('rest', (s) => raidCleanse(s, id))}>Burn grave sage: lift {curseDef(id)!.name}, no healing</button>
          {/each}
        {:else if run.phase === 'gate' && !slain}
          <h3>{raid.portal ? 'The portal opens' : 'The gate opens'}</h3>
          <p>{raid.gatekeeper} has fallen.</p>
          {#if run.raid + 1 < RAIDS.length}
            <button class="danger" onclick={() => act((s) => goDeeper(s))}>Go deeper: {RAIDS[run.raid + 1]!.name}<small>Die there and all loot is lost</small></button>
          {/if}
          <button class="primary" onclick={() => act((s) => leaveWithLoot(s))}>Leave with your loot</button>
        {:else if run.result}
          <h3>{run.result.outcome === 'left' ? 'You made it out' : 'You have fallen'}</h3>
          <p>
            {#if run.result.outcome === 'left'}
              Gatekeepers beaten: {run.result.cleared}<br />+{format(run.result.coins)} coins · +{format(run.result.xp)} XP
            {:else}
              Everything you carried is lost.
            {/if}
          </p>
          <button class="primary" onclick={() => act((s) => closeRaid(s))}>Back to the tower</button>
        {/if}
      </div>
    {/if}
  </main>

  {#if painted && run.phase === 'over' && run.result?.outcome === 'died'}
    <RaidOver raid={run.raid} name={raid.name} step={run.at + 1} steps={run.steps.length} beaten={run.result.cleared}
      coins={run.coins.gt(0) ? format(run.coins) : ''} xp={run.xp.gt(0) ? format(run.xp) : ''} onclose={() => act((s) => closeRaid(s))} />
  {/if}
  {#if painted && run.phase !== 'fight'}<RaidStop {run} {act} {travel} bind:told chosen={(title, text, scene, then) => (outcome = { title, text, scene, then })} held={slain} />{/if}
  {#if sighting}<RaidSplash name={raid.name} number={run.raid} motto={warden ? 'Where the dead keep their bells' : 'Where no one is left behind'} onclose={() => (seen = run.raid)} />{/if}
  <!-- A monster is told of twice, before and after it rises; the gatekeeper speaks once risen, before its name is shown. -->
  {#if outcome}
    <!-- What has been trusted and turns out a foe needs no other warning: it rises once this is read. -->
    <Narrator title={outcome.title} steps={[{ text: outcome.text, scene: outcome.scene }]} onclose={() => { const next = outcome!.then; if (run.phase === 'fight') heard = here; outcome = null; if (next) travel('steps', next); }} />
  {:else if lurking}
    {#key run.at}
      <Narrator title="Something stirs" steps={[{ text: (warden ? LURKING : DEEP_LURKING)[monster]![Math.floor(run.at / 4) % 2]! }]} onclose={() => (heard = here)} />
    {/key}
  {:else if waiting && fight!.intro <= (boss ? RAID.herald : 0) && !(boss && laughing)}
    {#key run.at}
      <Narrator title={name} steps={boss ? (warden ? KEEPER : DEEP_KEEPER) : [{ text: (warden ? MONSTERS : DEEP_MONSTERS)[monster]![Math.floor(run.at / 4) % 2]! }]} onclose={() => (faced = here)} />
    {/key}
  {/if}
  {#if slain && run.phase === 'gate'}
    <div class={['arrival', 'after', { spores: !warden }, motion.level === 'full' ? 'lively' : motion.level === 'reduced' ? 'gentle' : '']}>
      <div class="herald" style:--herald="{CHEER}s"><b class="title">Gatekeeper Slain</b><b>{raid.gatekeeper}</b></div>
    </div>
  {/if}
  {#if painted && boss && run.phase === 'fight' && !waiting && fight && fight.intro > 0 && fight.intro <= RAID.herald}
    <div class={['arrival', { spores: !warden }, motion.level === 'full' ? 'lively' : motion.level === 'reduced' ? 'gentle' : '']}>
      <div class="herald" style:--herald="{RAID.herald}s"><b class="title over">Gatekeeper</b><b class="name">{raid.gatekeeper}</b><small>of the {raid.name.replace(/^The /, '')}</small></div>
    </div>
  {/if}
  {#if smitten}
    {#key smitten.id}<div class={[smitten.dodged ? 'parried' : 'smitten', { shake: !smitten.dodged && motion.level === 'full' }]} aria-hidden="true" onanimationend={() => (smitten = null)}></div>{/key}
  {/if}
  {#if veil}<div class={['veil', veil]} aria-hidden="true"></div>{/if}

  {#if finding}<MapFind raid={run.raid} ontake={takeMap} />{/if}
  {#if !unmapped && !portalFight}<div class={['way', { unroll: unrolling && motion.level !== 'minimal' }]} onanimationend={() => (unrolling = false)}><RaidMap {run} onflee={run.phase === 'over' ? undefined : giveUp} /></div>{/if}

  <footer>
    <div class="hero">
      <div class="portrait">
        <div class="jolt" bind:this={figure}><HeroAvatar gear={view.gear} look={view.look} relics={view.equipped} /></div>
        <DamageNumbers target="hero" />
        {#if run.coins.gt(0) || run.xp.gt(0)}<div class="satchel"><RaidBag {run} /></div>{/if}
      </div>
      {const toll = $derived(fight && fight.intro <= 0 ? raidToll(run) : 1)}
      {const spored = $derived(run.spores / RAID.spores.max)}
      <div class={['life', { tolled: toll > 1, spored: spored > 0, pulse: motion.level === 'full' }]} style:--toll={Math.max(0, toll - 1) * 2} style:--spore={spored}>
        <RaidStatus {run} tolling={boss && run.raid === 0 && run.phase === 'fight' && !!fight && fight.intro <= 0} />
        <Bar trail="green" value={run.hp.div(stats.maxHp).toNumber()} color="#2f9e63" label="{formatHp(run.hp)} / {formatHp(stats.maxHp)}" />
      </div>
    </div>
    <div class="arts" role="group" aria-label="Sword arts">
      {#each run.hero.arts as id, i (id)}
        {const left = $derived(fight?.arts[id].cooldown ?? 0)}
        {const cooling = $derived(Math.min(1, left / raidCooldown(run, id)))}
        {const auto = $derived(!!view.shop.owned.arts && !view.raid.manual.includes(id))}
        <div class="art-of">
        {#if chained(run, id)}{@render chain(id, ARTS[id].name, i + 1)}{/if}
        <button class={['sigil', { ready: raidArtReady(run, id), cooling: left > 0 }]} aria-label={ARTS[id].name} disabled={!raidArtReady(run, id)} onclick={() => act((s) => useRaidArt(s, id))}>
          <span class="orb" style:--cooling="{cooling * 100}%"><SkillIcon {id} />{#if left > 0}<b>{Math.ceil(left)}</b>{/if}</span>
          <span class="tag"><b>{i + 1}</b> {ARTS[id].name}</span>
          <span class="what">{skillDef(id)!.effect}. Cooldown {Math.round(raidCooldown(run, id))}s.</span>
        </button>
        {#if view.shop.owned.arts}
          <button class={['zap', { on: auto }]} aria-pressed={auto} aria-label="Use {ARTS[id].name} automatically" title="{auto ? 'Fires on its own' : 'Fires only on your command'}. Click to change." onclick={(e) => { act((s) => toggleRaidAuto(s, id)); e.currentTarget.blur(); }}>
            <Icon name="bolt" size="0.95rem" />
          </button>
        {/if}
        </div>
      {/each}
    </div>
    <div class={['potions', motion.level]} role="group" aria-label="Potions">
      {#each { length: RAID.potionSlots }, i}
        {const id = $derived(run.potions[i])}
        <div class="slot-of" role="presentation" onpointerenter={() => id && play('slosh')}>
        {#if id && chained(run, slotChain(i))}{@render chain(slotChain(i), POTIONS[id].name, i + 4)}{/if}
        <button class={['bottle', { drinking: id && (run.effects[id] ?? 0) > 0 }]} aria-label={id ? POTIONS[id].name : 'Empty slot'} disabled={!id || run.phase !== 'fight' || !fight || !raidFighting(fight) || (run.effects[id] ?? 0) > 0} onclick={() => act((s) => drinkPotion(s, i))}>
          {#if id}<img src={flaskOf(id)} alt="" />{:else}<i class="ring-mark" aria-hidden="true"></i>{/if}
          <span class="tag"><b>{i + 4}</b> {id ? POTIONS[id].name.replace(' Potion', '') : ''}</span>
          {#if id}<span class="what">{POTIONS[id].text}</span>{/if}
        </button>
        {#if id && run.phase !== 'over' && !chained(run, slotChain(i))}<button class="toss" aria-label="Throw away {POTIONS[id].name}" title="Throw away" onclick={() => { play('sell'); act((s) => dropPotion(s, i)); }}>✕</button>{/if}
        </div>
      {/each}
    </div>
  </footer>
</div>

<!-- Chains over a sword art or a flask: held down, they give way. -->
{#snippet chain(id: ChainId, name: string, key: number)}
  <button class="shackled" aria-label="Break the chain on {name}" title="Hold the button or key {key} to break the chain" disabled={!fight || !raidFighting(fight)}
    style:--broken="{fight?.breaking?.id === id ? (100 * fight.breaking.time) / RAID.chainSeconds : 0}%"
    onpointerdown={() => wrench(id)} onpointerup={() => wrench(null)} onpointerleave={() => fight?.breaking?.id === id && wrench(null)}>
    <i></i><i></i><Icon name="lock" size="1.3rem" /><small>Hold {key}</small>
  </button>
{/snippet}

<style>
  .art-of, .slot-of { position: relative; }
  .shackled { position: absolute; inset: 0; z-index: 3; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 0; min-height: 0; border: 2px solid #7a6a8a; border-radius: 0.5rem; background: linear-gradient(to top, #ff8a2899 var(--broken), #0a0612cc var(--broken)); color: #ffd8a0; overflow: hidden; touch-action: none; }
  .shackled i { position: absolute; left: -20%; right: -20%; top: 45%; height: 0.55rem; rotate: 35deg; background: repeating-linear-gradient(90deg, #9a92a8 0 0.45rem, #2a2434 0.45rem 0.7rem); box-shadow: 0 2px 3px #000; }
  .shackled i + i { rotate: -35deg; }
  .shackled :global(svg), .shackled small { position: relative; filter: drop-shadow(0 0 3px #000); }
  .place-2.portal { background: radial-gradient(ellipse at 50% 60%, #5a1ea0 0, #1c0838 45%, #020006 100%); }
  .crest.greater.portal { background: radial-gradient(50% 50% at 50% 50%, #3a0a68f2 0, #2a0850d9 35%, #1a053870 68%, #10002800 100%); }
  .crest.portal h3.greater { color: #c56bff; text-shadow: -3px -3px 0 #12001f, 0 -3px 0 #12001f, 3px -3px 0 #12001f, -3px 0 0 #12001f, 3px 0 0 #12001f, -3px 3px 0 #12001f, 0 3px 0 #12001f, 3px 3px 0 #12001f, 0 0 26px #a020ff; }
  .raid { position: fixed; inset: 0; z-index: 30; display: flex; flex-direction: column; gap: 0.5rem; padding: 0.8rem 1.2rem; box-sizing: border-box; color: var(--text); user-select: none; overflow: hidden; }
  .place-0 { background: radial-gradient(ellipse at 50% 100%, #2c5a3a 0, #16211c 40%, #07090a 100%); }
  .place-1 { background: radial-gradient(ellipse at 50% 100%, #5a5a14 0, #2a1430 45%, #0a0410 100%); }
  .place-2 { background: radial-gradient(ellipse at 50% 100%, #7a2a10 0, #1a0a2a 40%, #010005 100%); }
  .place { position: absolute; inset: 0; width: 100%; height: 100%; z-index: -1; image-rendering: pixelated; }
  .painted { isolation: isolate; text-shadow: 0 2px 4px #000, 0 0 2px #000; }
  header { position: relative; z-index: 3; pointer-events: none; display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap; }
  h2, h3, p { margin: 0; }
  /* The map stands at the right edge, between the loot carried and the flasks. */
  .way { position: absolute; top: 5.8rem; bottom: 7.4rem; right: 1.2rem; width: clamp(14rem, 18vw, 19rem); z-index: 2; }
  /* A map just found unrolls from its upper edge. */
  .way.unroll { animation: unroll 0.9s ease-out; }
  @keyframes unroll { from { clip-path: inset(0 0 100% 0); } to { clip-path: inset(0 0 0 0); } }
  .loot { display: flex; gap: 1rem; align-items: center; }
  .coin { width: 1.2rem; height: 1.2rem; vertical-align: -0.3rem; image-rendering: pixelated; }
  .title-row { display: flex; align-items: center; gap: 0.8rem; }
  .gear { pointer-events: auto; }
  .obols { position: relative; pointer-events: auto; cursor: help; display: flex; gap: 0.6rem; align-items: center; color: #f0d48a; text-shadow: 0 2px 4px #000; }
  .obols img { width: 4rem; height: 4rem; image-rendering: pixelated; filter: drop-shadow(0 3px 4px #000b); }
  .obols > b { font-size: 2.4rem; line-height: 1; font-variant-numeric: tabular-nums; }
  /* The coin's name only shows under the pointer. */
  .obols small { width: max-content; max-width: 18rem; text-align: left; line-height: 1.35; white-space: normal; }
  .obols small b { display: block; font-size: 1.05rem; color: var(--gold); }
  .obols small span { display: block; margin-top: 0.35rem; font-size: 0.82rem; color: #d8ccb4; }
  .obols small { position: absolute; top: calc(100% + 0.2rem); right: 0; z-index: 30; padding: 0.3rem 0.7rem; background: #0a0810f5; border: 2px solid #8a6a2c; visibility: hidden; opacity: 0; pointer-events: none; transition: opacity 0.12s, visibility 0.12s; }
  .obols:hover small { visibility: visible; opacity: 1; }
  main { flex: 1; min-height: 0; display: flex; flex-direction: column; align-items: center; gap: 0.4rem; }
  h3 { font-size: 1.6rem; }
  /* A bright orange with a black edge all round, so that it stands clear of the red behind it. */
  h3.greater { color: #ffa326; font-size: 2.7rem; letter-spacing: 0.04em; text-shadow: -3px -3px 0 #160200, 0 -3px 0 #160200, 3px -3px 0 #160200, -3px 0 0 #160200, 3px 0 0 #160200, -3px 3px 0 #160200, 0 3px 0 #160200, 3px 3px 0 #160200, 0 7px 0 #000a; }
  .crest { display: contents; }
  .crest.greater { display: flex; flex-direction: column; align-items: center; gap: 0.4rem; width: min(96rem, 100%); padding: 0.4rem 0 1.6rem; margin: -3.4rem 0 -1.4rem; background: radial-gradient(50% 50% at 50% 50%, #e0180cf2 0, #b00c0ad9 35%, #80000870 68%, #5a000000 100%); }
  /* As wide as leaves the map free on the right, and the same on the left to stay in the middle. */
  .long, .short { position: relative; width: min(70rem, 100vw - 2 * (clamp(14rem, 18vw, 19rem) + 2rem)); }
  .short { width: min(28rem, 80vw); }
  .long { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 10px; }
  .stage { position: relative; }
  .lock { position: absolute; z-index: 3; inset: 0; display: flex; align-items: center; justify-content: center; color: #e8d0d4; filter: drop-shadow(0 0 2px #000) drop-shadow(0 0 2px #000); pointer-events: none; }
  .chains, .rubble { position: absolute; inset: 0; z-index: 2; pointer-events: none; }
  .chains i, .rubble i { position: absolute; display: block; }
  .chain { position: absolute; left: -4px; right: -4px; top: calc(50% - 6px); height: 12px; }
  .chain.falling { rotate: 3.4deg; }
  .chain.rising { rotate: -3.4deg; }
  .chain i { top: 0; bottom: 0; width: 50%; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='12'%3E%3Cellipse cx='6' cy='6' rx='5' ry='3.8' fill='none' stroke='%23140e12' stroke-width='4'/%3E%3Cellipse cx='6' cy='6' rx='5' ry='3.8' fill='none' stroke='%23b4a6aa' stroke-width='1.9'/%3E%3Crect x='9.5' y='4.4' width='9' height='3.2' rx='1.6' fill='%238c7e84' stroke='%23140e12' stroke-width='1'/%3E%3C/svg%3E") repeat-x; }
  .chain i:first-child { left: 0; transform-origin: left; }
  .chain i:last-child { right: 0; transform-origin: right; }
  /* A band is a short piece of chain stood on end. */
  .band { left: calc(17% - 20px); top: calc(50% - 6px); width: 40px; height: 12px; rotate: 96deg; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='12'%3E%3Cellipse cx='6' cy='6' rx='5' ry='3.8' fill='none' stroke='%23140e12' stroke-width='4'/%3E%3Cellipse cx='6' cy='6' rx='5' ry='3.8' fill='none' stroke='%23b4a6aa' stroke-width='1.9'/%3E%3Crect x='9.5' y='4.4' width='9' height='3.2' rx='1.6' fill='%238c7e84' stroke='%23140e12' stroke-width='1'/%3E%3C/svg%3E") repeat-x; }
  .band + .band { left: calc(83% - 20px); rotate: 84deg; }
  .shard { top: calc(50% - 4px); width: 11px; height: 8px; border: 2px solid #b4a6aa; border-radius: 50%; box-shadow: 0 0 0 1px #140e12; opacity: 0; }
  .burst { inset: -60% 10%; border-radius: 50%; background: radial-gradient(closest-side, #fff8e0, #ffb060a0 40%, #ff402000); opacity: 0; }
  /* The bar's own frame gives way to the broken one as the shards let go. */
  .spent > :global(.bar) { animation: faded 0.15s 1.1s forwards; }
  .husk { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; opacity: 0; animation: set 0.3s 1.1s forwards; }
  .husk path { vector-effect: non-scaling-stroke; }
  .husk .hollow { fill: #1a040a59; }
  .husk .edge { fill: none; stroke: #b98088b3; stroke-width: 2; }
  .husk .stumps { fill: #7c323ecc; stroke: #2a0a12; stroke-width: 1; }
  .husk .cracks { fill: none; stroke: #b9808880; stroke-width: 1.2; }
  .rubble { z-index: 2; }
  /* The frame stays. In it the spent phase sets hard, cracks, shudders and falls out in shards. */
  .rubble { animation: shudder 0.5s 0.55s linear; }
  .shard-of { inset: 1px; background: linear-gradient(#b86a72, #7c323e 45%, #4c1c28); opacity: 0; animation: set 0.2s 0.05s forwards, drop 0.9s var(--late) cubic-bezier(0.55, 0, 0.9, 0.55) forwards; }
  .rubble svg { position: absolute; inset: 1px; width: calc(100% - 2px); height: calc(100% - 2px); animation: faded 0.1s 1.1s forwards; }
  .rubble polyline { fill: none; stroke: #16060a; stroke-width: 1.6; vector-effect: non-scaling-stroke; stroke-dasharray: 1; stroke-dashoffset: 1; animation: split 0.3s var(--late) ease-out forwards; }
  .rubble .dust { background: #c89098; opacity: 0; animation: dust 0.8s var(--late) ease-in forwards; }
  /* The new phase's bar stays chained until the gatekeeper's new shape has landed: the lock shakes and springs, the
     chains are blown apart and the colour comes back. */
  .opening .cover { position: absolute; z-index: 1; inset: 1px; border-radius: 8px; animation: faded 0.5s 2.4s ease-out forwards; }
  .opening .lock { animation: unlock 0.9s 1.7s ease-in forwards; }
  .opening .chain i:first-child { animation: fly-left 0.8s 2.4s cubic-bezier(0.1, 0.7, 0.5, 1) forwards; }
  .opening .chain i:last-child { animation: fly-right 0.8s 2.4s cubic-bezier(0.1, 0.7, 0.5, 1) forwards; }
  .opening .chain.rising i { --up: -1; }
  .opening .band { animation: fling 0.7s 2.4s ease-out forwards; }
  .opening .shard { animation: shard 0.9s 2.4s cubic-bezier(0.1, 0.7, 0.5, 1) forwards; }
  .opening .burst { animation: burst 0.6s 2.4s ease-out forwards; }
  .opening { animation: swell 0.5s 2.45s ease-out; }
  @keyframes set { to { opacity: 1; } }
  @keyframes drop { from { opacity: 1; transform: none; } 65% { opacity: 1; } to { opacity: 0; transform: translate(var(--x), var(--y)) rotate(var(--turn)); } }
  @keyframes split { to { stroke-dashoffset: 0; } }
  @keyframes shudder { 20% { transform: translate(-3px, 1px); } 40% { transform: translate(3px, -1px); } 60% { transform: translate(-2px, -1px); } 80% { transform: translate(2px, 1px); } }
  @keyframes dust { from { opacity: 0.9; transform: none; } to { opacity: 0; transform: translate(var(--x), var(--y)); } }
  @keyframes unlock {
    10% { transform: rotate(-14deg) scale(1.15); }
    24% { transform: rotate(14deg) scale(1.25); }
    38% { transform: rotate(-16deg) scale(1.35); }
    52% { transform: rotate(16deg) scale(1.45); }
    70% { transform: scale(1.7); color: #fff; opacity: 1; }
    100% { transform: translateY(-2rem) scale(2.6) rotate(40deg); opacity: 0; color: #ffd98a; }
  }
  @keyframes fly-left { to { transform: translate(-5rem, calc(var(--up, 1) * -2.5rem)) rotate(calc(var(--up, 1) * -38deg)); opacity: 0; } }
  @keyframes fly-right { to { transform: translate(5rem, calc(var(--up, 1) * 2.5rem)) rotate(calc(var(--up, 1) * 38deg)); opacity: 0; } }
  @keyframes fling { to { transform: translate(-2.5rem, 0) scale(1.6); opacity: 0; } }
  @keyframes shard { from { opacity: 1; transform: none; } 60% { opacity: 1; } to { opacity: 0; transform: translate(var(--x), var(--y)) rotate(var(--turn)); } }
  @keyframes burst { 15% { opacity: 1; } from { transform: scale(0.3); } to { opacity: 0; transform: scale(1.3); } }
  @keyframes swell { 35% { transform: scale(1.04, 1.3); filter: brightness(1.6); } }
  /* Reduced motion only fades; without motion it is simply so. */
  .reduced .rubble { animation: none; }
  .reduced .spent > :global(.bar) { animation-delay: 0.9s; }
  .reduced .husk { animation-delay: 0.9s; }
  .minimal .spent > :global(.bar) { visibility: hidden; animation: none; }
  .minimal .husk { opacity: 1; animation: none; }
  .reduced .shard-of { animation: set 0.2s 0.05s forwards, faded 0.6s 0.9s forwards; }
  .reduced .rubble svg, .reduced .dust, .reduced .shard, .reduced .burst { display: none; }
  .reduced .opening { animation: none; }
  .reduced .opening .chain i, .reduced .opening .band, .reduced .opening .lock { animation: faded 0.5s 2.4s forwards; }
  .minimal .rubble, .minimal .opening .cover, .minimal .opening .chains, .minimal .opening .lock { display: none; }
  .minimal .opening { animation: none; }
  @keyframes faded { to { opacity: 0; } }
  @media (prefers-reduced-motion: reduce) {
    .rubble { display: none; }
    .stage.spent > :global(.bar) { visibility: hidden; animation: none; }
    .stage .husk { opacity: 1; animation: none; }
    .stage.opening { animation: none; }
    .opening .cover, .opening .chains, .opening .lock { display: none; }
  }
  .foe { position: relative; flex: 1; min-height: 0; width: min(70rem, 100%); }
  .figure { position: absolute; inset: 14% 15% 0; }
  /* The closed gate behind a gatekeeper: a stand-in. */
  .barred { position: absolute; inset: 0 8% 0; border: 14px solid #3a2a22; border-bottom: 0; border-radius: 45% 45% 0 0; background: repeating-linear-gradient(90deg, #1c1310 0 38px, #0d0806 38px 44px); box-shadow: 0 0 60px #000 inset, 0 0 40px #ff7a1a44; }
  .call { position: absolute; top: 35%; left: 0; right: 0; text-align: center; font-size: 3rem; font-weight: 900; color: #ff7a5a; text-shadow: 0 3px 10px #000; }
  .call.good { color: var(--gold); }
  /* The name of the gatekeeper, as a Summit Lord's in the tower. */
  .arrival { position: fixed; inset: 0; z-index: 30; pointer-events: none; display: grid; place-items: center; }
  .herald { width: 100%; text-align: center; padding: 1rem 4rem; background: linear-gradient(90deg, #0000, #061410f2 20% 80%, #0000); border-block: 2px solid #5affa0; }
  /* A green glow rising from the banner and sinking below it, fading to the sides as the banner does. */
  .herald { position: relative; }
  .herald::before, .herald::after { content: ''; position: absolute; left: 0; right: 0; height: 10rem; mask-image: linear-gradient(90deg, #0000, #000 25% 75%, #0000); }
  .herald::before { bottom: calc(100% + 2px); background: linear-gradient(0deg, #3cff9499, #14a0582e 45%, #0000); }
  .herald::after { top: calc(100% + 2px); background: linear-gradient(180deg, #3cff9499, #14a0582e 45%, #0000); }
  .herald small { display: block; color: #a8f0c8; letter-spacing: 0.35em; text-transform: uppercase; }
  .herald b { display: block; font-size: 3rem; color: #ffe29a; letter-spacing: 0.08em; text-shadow: 0 0 18px #ffb52e, 0 3px 4px #000; }
  .herald b.title { font-size: 4.6rem; color: #d8ffe8; letter-spacing: 0.22em; text-transform: uppercase; text-shadow: 0 0 22px #3cff94, 0 4px 0 #04140c, 0 0 4px #000; }
  /* As it arrives its name is the larger, and what it is stands small above. */
  .herald b.title.over { font-size: 3rem; }
  .herald b.name { font-size: 4.6rem; }
  /* The Shepherd's banner is the colour of their spores, as round the hero's life. */
  .spores .herald { background: linear-gradient(90deg, #0000, #111603f2 20% 80%, #0000); border-color: #c8f02a; }
  .spores .herald::before { background: linear-gradient(0deg, #c8f02a99, #6a86102e 45%, #0000); }
  .spores .herald::after { background: linear-gradient(180deg, #c8f02a99, #6a86102e 45%, #0000); }
  .spores .herald small { color: #e2f598; }
  .spores .herald b { color: #f4ffc4; text-shadow: 0 0 18px #c8f02a, 0 3px 4px #000; }
  .spores .herald b.title { color: #f4ffc4; text-shadow: 0 0 22px #c8f02a, 0 4px 0 #101602, 0 0 4px #000; }
  /* After the fight it stands higher, so that the opening gate is seen below it. */
  .arrival.after { place-items: start center; padding-top: 16vh; }
  .lively .herald { animation: herald var(--herald) ease-out both; }
  .gentle .herald { animation: fade-in-out var(--herald) both; }
  @keyframes herald { 0% { opacity: 0; transform: scale(1.6); } 6%, 92% { opacity: 1; transform: scale(1); } 100% { opacity: 0; } }
  @keyframes fade-in-out { 0%, 100% { opacity: 0; } 6%, 92% { opacity: 1; } }
  /* Not before the new shape stands. */
  /* (Below the gatekeeper's face, which is laughing just then.) */
  .call.late { top: 66%; animation: show 0.3s 2.2s both; }
  @keyframes show { from { opacity: 0; transform: scale(2); } }
  /* A blow is coming: the edges flash red, once. */
  .warn { position: fixed; inset: 0; z-index: 4; pointer-events: none; opacity: 0; box-shadow: inset 0 0 9rem 2rem #ff2418; animation: warn 0.7s ease-out; }
  .warn.minimal { animation: none; opacity: 0.6; }
  @keyframes warn { 15% { opacity: 1; } from { opacity: 0.3; } to { opacity: 0; } }
  .qte { z-index: 5; position: fixed; top: calc(50% - 15rem); left: 0; right: 0; display: flex; flex-direction: column; align-items: center; gap: 0.6rem; text-shadow: 0 2px 6px #000; pointer-events: none; }
  /* The blow's name slams in on a red streak. */
  .cast { position: absolute; z-index: 8; top: calc(100% + 0.3rem); left: 50%; translate: -50% 0; white-space: nowrap; padding: 0 7rem; font-size: 2.8rem; line-height: 1.3; color: #fff2c0; -webkit-text-stroke: 6px #2a0404; paint-order: stroke fill; text-shadow: 0 0 18px #ff3018, 0 4px 4px #000; background: linear-gradient(90deg, #0000, #d01408e0 30% 70%, #0000); pointer-events: none; animation: slam 0.3s cubic-bezier(0.2, 0.9, 0.3, 1.3) both; }
  .portal .cast { -webkit-text-stroke-color: #16022a; text-shadow: 0 0 18px #a020ff, 0 4px 4px #000; background: linear-gradient(90deg, #0000, #5a12a0e0 30% 70%, #0000); }
  .cast.reduced { animation: appear-soft 0.2s both; }
  .cast.minimal { animation: none; }
  @keyframes slam { from { opacity: 0; transform: scale(2.6); } }
  .qte small { padding: 0.4rem 1.2rem; background: #000e; border: 2px solid #6ff6ff; font-size: 1.35rem; font-weight: 800; }
  /* The ring closes onto the circle at the moment to answer. */
  .target { position: absolute; left: calc(50% + var(--x) - 3.4rem); top: calc(50% + var(--y) - 3.4rem); width: 6.8rem; height: 6.8rem; border: 6px solid #fff2c0; border-radius: 50%; background: radial-gradient(circle, #8a1410, #2a0406 72%); box-sizing: border-box; box-shadow: 0 0 0 2px #000, inset 0 0 0 2px #000; }
  .targets { position: relative; width: 46rem; height: 19rem; }
  /* Around each circle, where the ring is while an answer counts: gold for a perfect one, green for a good one. */
  .target::before { content: ''; position: absolute; inset: calc((var(--good) - 1) * -3.4rem - 6px); border-radius: 50%; opacity: 0.6; background: radial-gradient(closest-side, #0000 calc(100% / var(--good)), #ffd23ad9 calc(100% / var(--good) + 1%), #ffd23a80 calc(100% * var(--perfect) / var(--good)), #5dff9aa6 calc(100% * var(--perfect) / var(--good) + 1%), #5dff9a66 94%, #0000); }
  .target.next::before { opacity: 1; }
  .spark { position: absolute; z-index: 3; left: calc(50% - var(--size) / 2); top: calc(50% - var(--size) / 2); width: var(--size); height: var(--size); border-radius: 50%; background: #fff; box-shadow: 0 0 0 2px #7ff6ff, 0 0 18px 6px #38f0ff; opacity: 0; animation: fly 0.26s var(--late) cubic-bezier(0.35, 0, 0.25, 1) both; }
  .reduced .spark:not(:first-of-type), .minimal .spark { display: none; }
  @keyframes fly { from { opacity: 1; transform: translate(var(--x0), var(--y0)); } 80% { opacity: 1; } to { opacity: 0; transform: translate(var(--x1), var(--y1)); } }
  /* It flashes bright as it appears. Nothing of it grows or shrinks: that would be taken for the ring, and the timing is
     read from that. */
  .target::after { content: ''; position: absolute; z-index: 1; inset: -11px; border-radius: 50%; background: #fff6b0; box-shadow: 0 0 30px 12px #ffd23a; opacity: 0; }
  .full .target::after { animation: flash 0.4s var(--appear) ease-out; }
  @keyframes flash { from, 25% { opacity: 1; } to { opacity: 0; } }
  /* A circle of a rhythm shows only when its ring sets off. */
  .targets .target { animation: appear-soft 0.08s var(--appear) both; }
  .reduced .targets .target { animation-duration: 0.2s; }
  .minimal .targets .target { animation-duration: 0.01s; }
  @keyframes appear-soft { from { opacity: 0; } }
  .target em { position: absolute; z-index: 2; inset: 0; display: grid; place-items: center; font-size: 2.4rem; font-style: normal; font-weight: 900; color: #fff; -webkit-text-stroke: 5px #000; paint-order: stroke fill; }
  /* One that has been answered flashes once and is gone. */
  .targets .target.met { border-color: #fff; background: #fff6c0; box-shadow: 0 0 46px 20px #ffe27a; animation: gone 0.16s ease-out forwards; }
  .targets .target.met em { display: none; }
  .minimal .targets .target.met { animation-duration: 0.01s; }
  @keyframes gone { from, 35% { opacity: 1; } to { opacity: 0; } }
  .target.met .ring, .target.met .now, .target.met::before, .target.lost::before { display: none; }
  .target.lost { border-color: #ff3030; background: #5a0000; }
  /* The one whose turn it is stands a little brighter, for who missed it flashing up. */
  .target.next { border-color: #fff; background: radial-gradient(circle, #b8241c, #420a0c 72%); }
  .target.next .ring:first-of-type { border-color: #c4fcff; box-shadow: 0 0 0 1.5px #000, inset 0 0 0 1.5px #000, 0 0 18px 3px #7ff6ff; }
  .ring { position: absolute; z-index: 1; inset: -4px; border: 3px solid #22c2dc; border-radius: 50%; box-shadow: 0 0 0 1.5px #000, inset 0 0 0 1.5px #000, 0 0 10px #22c2dc; opacity: 0; animation: close linear forwards; }
  /* The circle of a burst has a double rim, and counts down what it still takes. */
  .target.volley { border-style: double; border-width: 12px; }
  .target.volley em { font-size: 2.1rem; }
  .tick { position: absolute; inset: -6px; border-radius: 50%; background: #fff6b0; box-shadow: 0 0 30px 12px #ffd23a; opacity: 0; animation: gone 0.16s ease-out; }
  .now { position: absolute; inset: 0; border-radius: 50%; background: #3dff8a; box-shadow: 0 0 50px 14px #3dff8a; opacity: 0; animation: now linear; }
  .now.gold { background: #ffd23a; box-shadow: 0 0 50px 14px #ffd23a; animation-name: flash-gold; }
  @keyframes flash-gold { from, to { opacity: 1; } }
  @keyframes now { 0%, 100% { opacity: 0.55; } 50% { opacity: 1; } }
  /* The blow has landed. */
  .smitten { position: fixed; inset: 0; z-index: 6; pointer-events: none; background: radial-gradient(circle, #ff1a1a22 30%, #c00010cc 100%); animation: smitten 0.9s ease-out both; }
  .raid:has(.smitten.shake) .place { animation: quake 0.6s linear; }
  .parried { position: fixed; inset: 0; z-index: 6; pointer-events: none; box-shadow: inset 0 0 10rem 2rem #ffd45a; animation: smitten 0.9s ease-out both; }
  @keyframes smitten { from { opacity: 1; } to { opacity: 0; } }
  @keyframes quake { 0%, 100% { translate: 0 0; } 15% { translate: -18px 10px; } 30% { translate: 16px -12px; } 45% { translate: -12px -8px; } 60% { translate: 10px 7px; } 80% { translate: -5px 3px; } }
  @keyframes close { from { transform: scale(4.2); opacity: 0.8; } 20%, to { opacity: 1; } to { transform: scale(1); } }
  .held { position: absolute; inset: 0.4rem; border-radius: 50%; background: var(--gold); opacity: 0.7; }
  .grade { position: absolute; top: 45%; left: 0; right: 0; text-align: center; font-size: 2.2rem; font-weight: 900; text-shadow: 0 3px 8px #000; animation: fade 1.2s both; pointer-events: none; }
  .grade.perfect { color: var(--gold); }
  .grade.miss { color: #ff5a6a; }
  .grade.still { animation-name: blink; }
  @keyframes fade { 0% { transform: scale(1.5); } 20% { transform: none; } 70% { opacity: 1; } 100% { opacity: 0; transform: translateY(-20px); } }
  @keyframes blink { 70% { opacity: 1; } 100% { opacity: 0; } }
  .stop { margin: auto; display: flex; flex-direction: column; gap: 0.6rem; width: min(30rem, 92vw); max-height: 100%; overflow: auto; text-align: center; padding: 1.2rem; background: #000a; border: 1px solid #ffffff2a; }
  .stop button { display: flex; flex-direction: column; align-items: center; gap: 0.2rem; padding: 0.6rem; }
  .primary { background: var(--accent); color: var(--bg); font-weight: 600; }
  .danger { border-color: #c2455a; color: #ff8a96; }
  .notice { color: var(--gold); }
  footer { display: flex; justify-content: space-between; align-items: flex-end; gap: 1rem; flex-wrap: wrap; }
  .hero { display: flex; align-items: flex-end; gap: 0.8rem; flex: 1; min-width: 16rem; }
  .portrait { position: relative; width: 6rem; height: 7rem; }
  .jolt { height: 100%; }
  .satchel { position: absolute; bottom: 100%; left: 0.4rem; margin-bottom: 0.4rem; }
  .life { position: relative; flex: 1; max-width: 28rem; }
  /* The Bellwarden's toll: the hero's life glows red the more of it there is. */
  .life.tolled > :global(.bar) { box-shadow: 0 0 calc(var(--toll) * 1.6rem) calc(var(--toll) * 0.3rem) #e0180c; }
  .life.tolled.pulse > :global(.bar) { animation: toll 0.9s ease-in-out infinite alternate; }
  @keyframes toll { to { filter: brightness(1.35) saturate(1.3); } }
  /* Spores: a sickly glow round the hero's life, wider and brighter with every one; a single one already shows. */
  .life.spored > :global(.bar) { box-shadow: 0 0 calc(0.4rem + var(--spore) * 2.2rem) calc(0.1rem + var(--spore) * 0.55rem) color-mix(in srgb, #c8f02a calc(45% + var(--spore) * 55%), transparent); }
  .life.spored.pulse > :global(.bar) { animation: toll 1.3s ease-in-out infinite alternate; }
  .arts, .potions { display: flex; gap: 0.5rem; align-items: stretch; position: relative; }
  /* Sword arts are no things but skills: rings of light that fill again as each comes back. */
  .arts { gap: 0.4rem; margin-right: 1rem; align-items: flex-end; }
  .sigil { position: relative; display: flex; flex-direction: column; align-items: center; gap: 0.45rem; width: 6.2rem; padding: 0; background: none; border: 0; cursor: pointer; color: #dff8ff; }
  .sigil:disabled { cursor: default; opacity: 1; }
  .orb { position: relative; isolation: isolate; display: grid; place-items: center; width: 4.4rem; height: 4.4rem; border-radius: 50%; }
  /* The ring: as much of it lit as has come back. */
  .orb::before { content: ''; position: absolute; inset: 0; z-index: -2; border-radius: 50%; background: conic-gradient(var(--light, #5fd8ff) calc(100% - var(--cooling)), #1c2634 0); }
  .orb::after { content: ''; position: absolute; inset: 4px; z-index: -1; border-radius: 50%; background: radial-gradient(circle at 50% 35%, #173a52, #070d18 75%); box-shadow: inset 0 0 10px #000; }
  .orb :global(svg) { width: 2.3rem; height: 2.3rem; stroke-width: 1.8; filter: drop-shadow(0 0 5px #5fd8ff); }
  .cooling .orb { color: #6a7c90; }
  .cooling .orb :global(svg) { filter: none; }
  .cooling .orb::before { --light: #3a7894; }
  .orb b { position: absolute; font-size: 1.5rem; color: #fff; text-shadow: 0 2px 3px #000, 0 0 6px #000; }
  .sigil.ready .orb { box-shadow: 0 0 14px #5fd8ffaa; }
  .sigil.ready:hover .orb { filter: brightness(1.4); }
  .sigil:disabled:not(.cooling) .orb { filter: grayscale(0.7) brightness(0.7); }
  .sigil .tag { font-size: 0.75rem; white-space: nowrap; text-shadow: 0 1px 3px #000, 0 0 6px #000; }
  .sigil .what { left: 0; right: auto; }
  .sigil:hover .what { visibility: visible; }
  /* Its own small switch on each ring: green while the art fires on its own. */
  .art-of { position: relative; display: flex; }
  .zap { position: absolute; z-index: 2; top: -0.3rem; right: 0.4rem; display: grid; place-items: center; width: 1.7rem; height: 1.7rem; padding: 0; border-radius: 50%; color: #6a7c90; background: #070d18; border: 2px dashed #3a4658; cursor: pointer; }
  .zap.on { color: #b8ffd0; border: 2px solid #4fd07a; background: #0b2418; box-shadow: 0 0 8px #4fd07a99; }
  .sigil .tag b { color: var(--gold); }
  .slot-of { position: relative; display: flex; }
  .potions .toss { position: absolute; z-index: 2; top: 0.3rem; right: -0.1rem; width: 1.5rem; min-height: 0; height: 1.5rem; padding: 0; border: 2px solid #c2455a; background: #1a060a; color: #ff8a96; line-height: 1; }
  .potions .toss:hover { background: #c2455a; color: #fff; }
  /* A wooden shelf on two brackets, with the bottles standing on it and their names on its front. */
  .potions { gap: 0.3rem; margin-left: 0.8rem; padding: 0 0.7rem 0.5rem; align-items: flex-end; }
  .potions::before { content: ''; position: absolute; left: 0; right: 0; bottom: 0.5rem; height: 1.7rem; background: linear-gradient(#c08a4e 0 3px, #8a5a2e 3px 7px, #2a1608 7px 9px, #6a4020 9px calc(100% - 3px), #3a200e 0); border: 2px solid #1a0c04; box-shadow: 0 6px 10px #000a; }
  .potions::after { content: ''; position: absolute; left: 0.9rem; right: 0.9rem; bottom: -0.2rem; height: 0.8rem; background: linear-gradient(to bottom right, #4a2a12 50%, #0000 50%) left / 0.9rem 100% no-repeat, linear-gradient(to bottom left, #4a2a12 50%, #0000 50%) right / 0.9rem 100% no-repeat; }
  .bottle { position: relative; z-index: 1; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; width: 5.6rem; height: 6.2rem; padding: 0; background: none; border: 0; cursor: pointer; }
  .bottle:disabled { cursor: default; opacity: 1; }
  .bottle img { flex: none; height: 4.6rem; width: auto; margin-bottom: 0; image-rendering: pixelated; filter: drop-shadow(0 3px 2px #000a); transform-origin: 50% 90%; }
  .bottle:hover:not(:disabled) img { filter: drop-shadow(0 0 8px #ffe6a0) drop-shadow(0 3px 2px #000a); }
  /* Under the pointer a bottle is tipped to one side; it rocks once or twice and stays leaning. */
  .full .slot-of:hover img { rotate: 9deg; animation: tip 0.6s ease-out; }
  .reduced .slot-of:hover img { rotate: 9deg; }
  @keyframes tip { 0% { rotate: 0deg; } 30% { rotate: 15deg; } 55% { rotate: 4deg; } 78% { rotate: 11deg; } }
  .bottle.drinking img { filter: drop-shadow(0 0 10px #7ee8a2); }
  /* Where a bottle could stand, a ring left in the wood. */
  .ring-mark { width: 2.6rem; height: 0.5rem; margin-bottom: 0.1rem; border: 2px solid #1a0c0499; border-radius: 50%; }
  .tag { display: block; width: 100%; height: 1.45rem; line-height: 1.55rem; white-space: nowrap; overflow: hidden; font-size: 0.72rem; color: #f4dfc0; text-shadow: 0 1px 2px #000; }
  .tag b { font-size: 0.95rem; color: var(--gold); }
  .what { position: absolute; bottom: 105%; right: 0; z-index: 2; width: max-content; max-width: 16rem; padding: 0.5rem 0.8rem; background: #0a0810f5; border: 2px solid #8a6a2c; visibility: hidden; pointer-events: none; }
  .bottle:hover .what { visibility: visible; }
  footer { position: relative; z-index: 2; }
  h3, .long, .short { transition: opacity 0.6s; }
  .unborn { opacity: 0; }
  .veil { position: absolute; inset: 0; z-index: 5; background: #000; animation: walk 1.5s both; }
  .veil.rest { background: radial-gradient(circle at 50% 80%, #3a1c06, #000 60%); animation: sleep 2.2s both; }
  @keyframes walk { 0% { opacity: 0; } 40%, 55% { opacity: 1; } 100% { opacity: 0; } }
  @keyframes sleep { 0% { opacity: 0; } 35%, 65% { opacity: 1; } 100% { opacity: 0; } }
</style>
