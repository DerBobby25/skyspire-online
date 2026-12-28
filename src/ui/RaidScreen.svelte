<!--
  A raid run, over the whole screen: the way, its stops and its fights. The places and the figures are stand-ins until
  the raids have art of their own.
-->
<script lang="ts">
  import {
    DOUBLE_GAP, RAID, abandonRaid, buyPotion, canTake, closeRaid, drinkPotion, goDeeper, leavePotion, leaveRaidShop, leaveWithLoot,
    pressBlow, raidArtReady, raidFighting, raidOn, raidRest, raidStats, raidStep, releaseBlow, takeOption, takePotion, useRaidArt,
  } from '../game/raid';
  import { blowBeats, dropPotion, raidSection } from '../game/raid';
  import { POTIONS, RAIDS } from '../game/raidContent';
  import { buffDef } from '../game/dungeonBuffs';
  import { curseDef } from '../game/dungeonEvents';
  import { ARTS } from '../game/engine';
  import { format, formatHp } from '../game/format';
  import type { GameState } from '../game/state';
  import Bar from './Bar.svelte';
  import DamageNumbers from './DamageNumbers.svelte';
  import HeroAvatar from './HeroAvatar.svelte';
  import MonsterStage from './MonsterStage.svelte';
  import RaidStop from './RaidStop.svelte';
  import SkillIcon from './SkillIcon.svelte';
  import { ossuaryScene, type Look } from './gfx/raid/ossuary';
  import { stage } from './gfx/stage';
  import { play, hushBlow, ringBlow, setAmbience, setBattleTheme, setFire, setWildTheme, speak } from './sound';
  import { onMount, untrack } from 'svelte';
  import { motion } from './motion.svelte';

  let { view, act, figure = $bindable() }: {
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
  let monster = $derived(Math.max(0, run.at) % 4);
  let name = $derived(boss ? raid.gatekeeper : raid.monsters[monster]!);
  /** The first half of the way leads through the forest. */
  let forest = $derived(raidSection(run) < run.steps.filter((step) => step === 'campfire').length / 2);
  const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
  /** Stand-ins: figures borrowed from the tower. */
  let theme = $derived([5, 2, 7][run.raid] ?? 0);
  let swapping = $state(false);

  /** Whether this raid has pictures of its own; the others still borrow from the tower. */
  let painted = $derived(run.raid === 0);
  const flasks = import.meta.glob<string>('../assets/raids/ossuary/flask-*.png', { eager: true, query: '?url', import: 'default' });
  const flaskOf = (id: string) => flasks[`../assets/raids/ossuary/flask-${id}.png`];

  // Read on every frame by the picture, so it is a plain object.
  const look: Look = { view: 'field', woods: 0, way: 0, monster: 0, phase: 0, since: 0, hit: 0, struck: 0, born: 0, birth: 1, died: 0, death: 1, turned: 0, talk: null, smite: null };
  let enemyHp = Infinity, heroHp = Infinity, met = '';
  /** The theme plays once for each gatekeeper, as its name appears. */
  let heralded = false;
  $effect.pre(() => {
    const now = performance.now();
    const kind: Look['view'] =
      run.phase === 'campfire' ? 'camp' : run.phase === 'shop' ? 'shop' : run.phase === 'gate' ? 'opening'
      : run.phase === 'over' ? 'fallen' : run.phase === 'fight' ? (boss ? 'keeper' : 'fight') : 'field';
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
      if (painted && fight && heroHp !== Infinity) untrack(() => play(boss ? 'keeperattack' : (['attack0', 'attack1', 'attack2', 'attack3'] as const)[monster]!));
    }
    // Both follow the game's time: it may stand still while the page's clock runs on, as behind the loading screen.
    if (fight && fight.intro > 0) {
      look.birth = (boss ? RAID.spawn.boss : RAID.spawn.monster) * 1000;
      // The gatekeeper's intro goes on after it has appeared, while its name stands.
      const from = now - (look.birth + (boss ? RAID.herald * 1000 : 0) - fight.intro * 1000);
      if (!look.born || Math.abs(from - look.born) > 250) look.born = from;
      if (painted && boss && fight.intro <= RAID.herald && !heralded) {
        heralded = true;
        untrack(() => play('theme'));
      }
    }
    // A new phase begins with its pause: the change of shape runs along with it.
    if (fight && boss && fight.pause > 0 && fight.phase > 0) {
      const from = now - (RAID.phasePause - fight.pause) * 1000;
      if (!look.turned || Math.abs(from - look.turned) > 250) look.turned = from;
    }
    if (fight && fight.dying > 0) {
      look.death = (boss ? RAID.dying.boss : RAID.dying.monster) * 1000;
      const from = now - (look.death - fight.dying * 1000);
      const first = !look.died;
      if (first || Math.abs(from - look.died) > 250) look.died = from;
      if (painted && first) untrack(() => play(boss ? 'keeperdie' : (['die0', 'die1', 'die2', 'die3'] as const)[monster]!));
    }
    enemyHp = foe;
    heroHp = own;
    Object.assign(look, {
      view: kind,
      woods: forest ? raidSection(run) : null,
      // The gate draws closer over the second half of the way alone.
      way: clamp01((run.at + 1 - run.steps.length / 2) / (run.steps.length / 2)),
      monster,
      phase: fight?.phase ?? 0,
    });
  });
  const picture = stage((time, width, height) => ossuaryScene(look, time, width, height));

  // The place is heard for as long as one is there, its enemy makes itself heard, and the trader talks.
  onMount(() => {
    let nextNoise = 0, nextTalk = 0;
    const place = setInterval(() => {
      setAmbience(!painted || run.phase === 'over' ? null : run.phase === 'campfire' ? 'camp' : run.phase === 'shop' ? 'shop' : run.phase === 'gate' || boss ? 'gate' : 'wild');
      setFire(painted && boss && run.phase === 'fight' && fight && fight.dying <= 0 ? fight.phase : null);
      // Its theme goes on for as long as the fight does, faster with every phase.
      // The way has its own quiet music, gentlest by a fire; the gatekeeper brings their own.
      const fighting = run.phase === 'fight';
      setWildTheme(!painted || run.phase === 'over' || (fighting && boss) || slain ? null : run.phase === 'campfire' ? 'camp' : fighting && fight && fight.dying <= 0 ? 'fight' : 'calm');
      setBattleTheme(painted && boss && run.phase === 'fight' && fight && fight.intro <= 0 && fight.dying <= 0 ? fight.phase : null);
      const now = performance.now();
      if (!painted) return;
      if (run.phase === 'fight' && fight && raidFighting(fight)) {
        if (!nextNoise) nextNoise = now + 1500;
        if (now >= nextNoise) {
          play(boss ? 'keeperidle' : (['idle0', 'idle1', 'idle2', 'idle3'] as const)[monster]!);
          nextNoise = now + (boss ? 4000 : 2500) + Math.random() * 2500;
        }
      } else nextNoise = 0;
      if (run.phase !== 'shop') nextTalk = 0;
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
          speak(syllables);
          nextTalk = now + at * 1000 + 2500 + Math.random() * 3000;
        }
      }
    }, 100);
    return () => {
      clearInterval(place);
      setAmbience(null);
      setFire(null);
      setBattleTheme(null);
      setWildTheme(null);
    };
  });
  /** A victory is cheered once: its banner stands while the song plays, and only then is the choice given. */
  const CHEER = 9;
  let cheered = -1;
  let slain = $state(false);
  $effect.pre(() => {
    if (run.phase !== 'gate' || cheered === run.raid) return;
    cheered = run.raid;
    slain = true;
    setTimeout(() => (slain = false), CHEER * 1000);
    if (painted) untrack(() => play('triumph'));
  });
  let cried = '';
  $effect(() => {
    if (!painted || run.phase !== 'fight' || boss) return;
    const key = `${run.raid} ${run.at}`;
    if (key === cried) return;
    cried = key;
    // It cries as its pieces come together.
    const cry = (['cry0', 'cry1', 'cry2', 'cry3'] as const)[monster]!;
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
  let holding = $state(false);
  /** The blow on its way, to know it has landed once it is gone; and the one that just did, for the screen. */
  let coming: { id: number; kind: number; elapsed: number; phase: number } | null = null;
  let smitten = $state<{ id: number; kind: number; dodged: boolean } | null>(null);
  $effect.pre(() => {
    const id = blow?.id ?? 0;
    if (blow) coming = { id, kind: blow.kind, elapsed: blow.elapsed, phase: fight!.phase };
    else if (coming) {
      const { kind, elapsed, phase } = coming;
      // A new phase or its fall take a blow away without it ever arriving; a perfect answer turns it aside.
      const landed = run.phase === 'over' ? run.hp.lte(0) : !!fight && fight.pause <= 0 && fight.dying <= 0;
      if (fight?.last === 'miss') hushBlow();
      const dodged = run.phase !== 'over' && fight?.last === 'perfect';
      if (landed && painted) untrack(() => {
        smitten = { id: coming!.id, kind, dodged };
        look.smite = { kind, at: performance.now(), dodged };
        if (dodged) {
          play('parry');
          play('balk');
          // The hero leaps out of the way.
          if (motion.level === 'full') figure?.animate([{ translate: '0 0' }, { translate: '7rem -3rem', offset: 0.35 }, { translate: '7rem 0', offset: 0.6 }, { translate: '0 0' }], { duration: 1100, easing: 'ease-out' });
        } else {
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
      // The Bellwarden rings its blow in.
      if (painted && blow.elapsed < 0.3) {
        if (raid.rhythms) ringBlow(blow.kind, blowBeats(run.raid, blow.kind));
        else play('tolls');
      }
    }
  });
  const since = () => (performance.now() - began) / 1000;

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
    if (run.phase !== 'fight') return;
    if (e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat) down();
    }
    const slot = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code);
    if (slot >= 0 && !e.repeat) act((s) => drinkPotion(s, slot));
  }

  /** The moments of the blow on screen, and how long each ring takes to close onto its circle. */
  let beats = $derived(blow ? blowBeats(run.raid, blow.kind) : []);
  let approach = $derived(raid.rhythms ? RAID.approach : RAID.windUp);
  /** Where the circles of a blow stand, in rem from the middle: strewn anew for each blow, never on one another. */
  function scatter(count: number): [x: number, y: number][] {
    if (count < 2) return [[0, 0]];
    for (;;) {
      const spots: [number, number][] = [];
      for (let tries = 0; tries < 100 && spots.length < count; tries++) {
        const x = (Math.random() - 0.5) * 36, y = (Math.random() - 0.5) * 12;
        if (spots.every(([ox, oy]) => Math.hypot(x - ox, y - oy) > 9)) spots.push([x, y]);
      }
      if (spots.length === count) return spots;
    }
  }
  let blowId = $derived(blow?.id ?? 0);
  let spots = $derived.by(() => {
    void blowId;
    return untrack(() => scatter(beats.length));
  });
  const HOW = { timed: 'Press SPACE as the ring closes', double: 'Press SPACE twice, as each ring closes', hold: 'Hold SPACE, let go as the ring closes' };
  const GRADE = { perfect: 'Perfect!', good: 'Good', miss: 'Hit!' };

  function giveUp() {
    if (confirm('Give up the raid? All loot you carry is lost.')) act((s) => abandonRaid(s));
  }
</script>

<svelte:window onkeydown={keydown} onkeyup={(e) => e.code === 'Space' && up()} onpointerup={up} />

<!-- A click anywhere but on a button answers a blow as the space bar does. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class={['raid', `place-${run.raid}`, { painted, boss: run.phase === 'fight' && boss }]} onpointerdown={(e) => !(e.target as Element).closest('button') && down()}>
  {#if painted}<canvas class="place" aria-hidden="true" {@attach picture}></canvas>{/if}
  <header>
    <div>
      <h2>{raid.name}</h2>
      <small>Raid {run.raid + 1} of {RAIDS.length}</small>
    </div>
    <ol class="way" aria-label="The way to the gate">
      {#each run.steps as step, i (i)}
        <li class={[step, { done: i < run.at, here: i === run.at, half: i === run.steps.length / 2 - 0.5 }]} title={step}>{step === 'campfire' ? '🔥' : step === 'boss' ? '☠' : step === 'shop' && i <= run.at ? '$' : i <= run.at && step === 'event' ? '?' : i <= run.at ? '⚔' : '•'}</li>
      {/each}
    </ol>
    <div class="loot">
      <span>Carried: <b>{format(run.coins)}</b> coins · <b>{format(run.xp)}</b> XP</span>
      <span>Glint: <b>{run.glint}</b></span>
      {#if run.phase !== 'over'}<button onclick={giveUp}>Give up</button>{/if}
    </div>
  </header>

  <main>
    {#if run.phase === 'fight' && fight}
      <!-- A gatekeeper's name and life stand on a red glow of their own. -->
      <div class={['crest', { greater: boss, unborn: painted && boss && fight.intro > 0 }]}>
      <h3 class={{ greater: boss, unborn: painted && fight.intro > 0 }}>{name}</h3>
      {#if boss}
        <!-- One bar for each phase; the one on the right empties first. -->
        {const share = $derived(fight.enemyHp.div(fight.enemyMaxHp).toNumber())}
        <div class={['long', { unborn: painted && fight.intro > 0 }]}>
          {#each [0, 1, 2] as part (part)}
            <Bar trail="orange" value={Math.max(0, Math.min(1, share * 3 - part))} color="#c2455a" label="" />
          {/each}
          <b>{formatHp(fight.enemyHp)} / {formatHp(fight.enemyMaxHp)}</b>
        </div>
      {:else}
        <div class={['short', { unborn: painted && fight.intro > 0 }]}><Bar trail="orange" value={fight.enemyHp.div(fight.enemyMaxHp).toNumber()} color="#c2455a" label="{formatHp(fight.enemyHp)} / {formatHp(fight.enemyMaxHp)}" /></div>
      {/if}
      </div>
      {#if boss}
        <small class={['hint', { unborn: painted && fight.intro > 0 }]}>Phase {fight.phase + 1} of 3 · The gatekeeper grows stronger the longer the fight lasts.</small>
      {/if}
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
            <div class={['warn', { pulse: motion.level === 'full' }]} aria-hidden="true"></div>
            <div class="qte">
              <b>{raid.blows[blow.kind]}</b>
              <!-- One circle for each beat, pressed from left to right. -->
              <div class="targets">
                {#each beats as beat, i (i)}
                  <div class={['target', { met: i < blow.hit, lost: blow.grade === 'miss' && i === blow.hit - 1 }]} style:--appear="{beat - approach}s" style:--x="{spots[i]?.[0] ?? 0}rem" style:--y="{spots[i]?.[1] ?? 0}rem">
                    {#if raid.answer === 'double'}<span class="ring" style:animation-delay="0s" style:animation-duration="{RAID.windUp - DOUBLE_GAP}s"></span>{/if}
                    <span class="ring" style:animation-delay="{beat - approach}s" style:animation-duration="{approach}s"></span>
                    <!-- The target lights up for as long as an answer counts. -->
                    {#if raid.answer === 'double'}<span class="now" style:animation-delay="{RAID.windUp - DOUBLE_GAP - RAID.good}s" style:animation-duration="{RAID.good * 2}s"></span>{/if}
                    <span class="now" style:animation-delay="{beat - RAID.good}s" style:animation-duration="{RAID.good * 2}s"></span>
                    {#if holding && raid.answer === 'hold'}<span class="held"></span>{/if}
                    {#if beats.length > 1}<em>{i + 1}</em>{/if}
                  </div>
                {/each}
              </div>
              <small>{blow.grade ? GRADE[blow.grade] : raid.rhythms ? 'Press SPACE in time, as each ring closes' : HOW[raid.answer]}</small>
            </div>
          {/key}
        {:else if fight.last && boss}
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
          <button onclick={() => { swapping = false; act((s) => leavePotion(s)); }}>Leave it</button>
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
              <small>{POTIONS[item.id].text} · {item.sold ? 'Sold' : `${POTIONS[item.id].price} Glint`}</small>
            </button>
          {/each}
          <button class="primary" onclick={() => act((s) => leaveRaidShop(s))}>Leave the trader</button>
        {:else if run.phase === 'campfire'}
          <h3>Camp</h3>
          <p>A moment of quiet. The fire is warm.</p>
          <button class="primary" onclick={() => act((s) => raidRest(s))}>Rest and heal</button>
        {:else if run.phase === 'gate' && !slain}
          <h3>The gate opens</h3>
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

  {#if painted && run.phase !== 'fight'}<RaidStop {run} {act} {travel} held={slain} />{/if}
  {#if slain && run.phase === 'gate'}
    <div class={['arrival', 'after', motion.level === 'full' ? 'lively' : motion.level === 'reduced' ? 'gentle' : '']}>
      <div class="herald" style:--herald="{CHEER}s"><b class="title">Gatekeeper Slain</b><b>{raid.gatekeeper}</b></div>
    </div>
  {/if}
  {#if painted && boss && run.phase === 'fight' && fight && fight.intro > 0 && fight.intro <= RAID.herald}
    <div class={['arrival', motion.level === 'full' ? 'lively' : motion.level === 'reduced' ? 'gentle' : '']}>
      <div class="herald" style:--herald="{RAID.herald}s"><b class="title over">Gatekeeper</b><b class="name">{raid.gatekeeper}</b><small>of the {raid.name}</small></div>
    </div>
  {/if}
  {#if smitten}
    {#key smitten.id}<div class={[smitten.dodged ? 'parried' : 'smitten', { shake: !smitten.dodged && motion.level === 'full' }]} aria-hidden="true" onanimationend={() => (smitten = null)}></div>{/key}
  {/if}
  {#if veil}<div class={['veil', veil]} aria-hidden="true"></div>{/if}

  <footer>
    <div class="hero">
      <div class="portrait">
        <div class="jolt" bind:this={figure}><HeroAvatar gear={view.gear} look={view.look} relics={view.equipped} /></div>
        <DamageNumbers target="hero" />
      </div>
      <div class="life">
        <Bar trail="green" value={run.hp.div(stats.maxHp).toNumber()} color="#2f9e63" label="{formatHp(run.hp)} / {formatHp(stats.maxHp)}" />
        <small>
          {#each run.boons as id, i (i)}<span class="boon">{buffDef(id)?.name}</span>{/each}
          {#each run.curses as id, i (i)}<span class="curse">{curseDef(id)?.name}</span>{/each}
        </small>
      </div>
    </div>
    <div class="arts" role="group" aria-label="Sword arts">
      {#each run.hero.arts as id (id)}
        {const left = $derived(fight?.arts[id].cooldown ?? 0)}
        <button title={ARTS[id].name} disabled={!raidArtReady(run, id)} onclick={() => act((s) => useRaidArt(s, id))}>
          <SkillIcon {id} />
          <small>{left > 0 ? `${Math.ceil(left)}s` : ARTS[id].name}</small>
        </button>
      {/each}
    </div>
    <div class="potions" role="group" aria-label="Potions">
      {#each { length: RAID.potionSlots }, i}
        {const id = $derived(run.potions[i])}
        <div class="slot-of">
        <button aria-label={id ? POTIONS[id].name : 'Empty slot'} disabled={!id || run.phase !== 'fight' || !fight || !raidFighting(fight) || (run.effects[id] ?? 0) > 0} onclick={() => act((s) => drinkPotion(s, i))}>
          <b>{i + 1}</b>
          {#if id}<img src={flaskOf(id)} alt="" />{/if}
          <small>{id ? POTIONS[id].name.replace(' Potion', '') : 'Empty'}</small>
          {#if id}<span class="what">{POTIONS[id].text}</span>{/if}
        </button>
        {#if id && run.phase !== 'over'}<button class="toss" aria-label="Throw away {POTIONS[id].name}" title="Throw away" onclick={() => { play('sell'); act((s) => dropPotion(s, i)); }}>✕</button>{/if}
        </div>
      {/each}
      <p class="active">
        {#each Object.entries(run.effects).filter(([, left]) => left > 0) as [id, left] (id)}
          <span>{POTIONS[id as keyof typeof POTIONS].name.replace(' Potion', '')} {Math.ceil(left)}s</span>
        {/each}
      </p>
    </div>
  </footer>
</div>

<style>
  .raid { position: fixed; inset: 0; z-index: 30; display: flex; flex-direction: column; gap: 0.5rem; padding: 0.8rem 1.2rem; box-sizing: border-box; color: var(--text); user-select: none; overflow: hidden; }
  .place-0 { background: radial-gradient(ellipse at 50% 100%, #2c5a3a 0, #16211c 40%, #07090a 100%); }
  .place-1 { background: radial-gradient(ellipse at 50% 100%, #5a5a14 0, #2a1430 45%, #0a0410 100%); }
  .place-2 { background: radial-gradient(ellipse at 50% 100%, #7a2a10 0, #1a0a2a 40%, #010005 100%); }
  .place { position: absolute; inset: 0; width: 100%; height: 100%; z-index: -1; image-rendering: pixelated; }
  .painted { isolation: isolate; text-shadow: 0 2px 4px #000, 0 0 2px #000; }
  header { display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap; }
  h2, h3, p { margin: 0; }
  /* The way is long: small marks, a gap after each fire and a wider one where the forest ends. */
  .way li.campfire { margin-right: 0.3rem; }
  .way li.half { margin-right: 1.1rem; }
  .way { display: flex; gap: 0.1rem; margin: 0; padding: 0; list-style: none; }
  .way li { display: flex; align-items: center; justify-content: center; width: 1.25rem; height: 1.5rem; font-size: 0.8rem; border: 1px solid #ffffff33; background: #0008; }
  .way li.done { opacity: 0.45; }
  .way li.here { border-color: var(--gold); box-shadow: 0 0 8px var(--gold); }
  .way li.boss { border-color: #c2455a; }
  .loot { display: flex; gap: 1rem; align-items: center; }
  main { flex: 1; min-height: 0; display: flex; flex-direction: column; align-items: center; gap: 0.4rem; }
  h3 { font-size: 1.6rem; }
  /* A bright orange with a black edge all round, so that it stands clear of the red behind it. */
  h3.greater { color: #ffa326; font-size: 2.7rem; letter-spacing: 0.04em; text-shadow: -3px -3px 0 #160200, 0 -3px 0 #160200, 3px -3px 0 #160200, -3px 0 0 #160200, 3px 0 0 #160200, -3px 3px 0 #160200, 0 3px 0 #160200, 3px 3px 0 #160200, 0 7px 0 #000a; }
  .crest { display: contents; }
  .crest.greater { display: flex; flex-direction: column; align-items: center; gap: 0.4rem; width: min(96rem, 100%); padding: 1.2rem 0 2.6rem; margin: -0.8rem 0 -2.2rem; background: radial-gradient(50% 50% at 50% 50%, #e0180cf2 0, #b00c0ad9 35%, #80000870 68%, #5a000000 100%); }
  .long, .short { position: relative; width: min(70rem, 92vw); }
  .short { width: min(28rem, 80vw); }
  .hint { position: relative; z-index: 1; padding: 0.1rem 0.6rem; background: #000c; }
  .long { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
  .long b { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; text-shadow: 0 1px 3px #000, 0 0 3px #000; pointer-events: none; }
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
  /* After the fight it stands higher, so that the opening gate is seen below it. */
  .arrival.after { place-items: start center; padding-top: 16vh; }
  .lively .herald { animation: herald var(--herald) ease-out both; }
  .gentle .herald { animation: fade-in-out var(--herald) both; }
  @keyframes herald { 0% { opacity: 0; transform: scale(1.6); } 6%, 92% { opacity: 1; transform: scale(1); } 100% { opacity: 0; } }
  @keyframes fade-in-out { 0%, 100% { opacity: 0; } 6%, 92% { opacity: 1; } }
  /* Not before the new shape stands. */
  .call.late { animation: show 0.3s 2.2s both; }
  @keyframes show { from { opacity: 0; transform: scale(2); } }
  /* A blow is coming: the edges darken and redden, so that the eye goes to the middle. */
  .warn { position: fixed; inset: 0; z-index: 4; pointer-events: none; background: radial-gradient(circle at 50% 50%, #0000 14rem, #0009 30rem); box-shadow: inset 0 0 9rem 2rem #e01c20; }
  .warn.pulse { animation: warn 0.45s ease-in-out infinite alternate; }
  @keyframes warn { from { opacity: 0.55; } to { opacity: 1; } }
  .qte { z-index: 5; }
  .qte { position: fixed; top: calc(50% - 15rem); left: 0; right: 0; display: flex; flex-direction: column; align-items: center; gap: 0.6rem; text-shadow: 0 2px 6px #000; pointer-events: none; }
  .qte b { font-size: 2.8rem; color: #ffdf8a; text-shadow: 0 0 14px #e01c20, 0 3px 4px #000; }
  .qte small { padding: 0.4rem 1.2rem; background: #000e; border: 2px solid #6ff6ff; font-size: 1.35rem; font-weight: 800; }
  /* The ring closes onto the circle at the moment to answer. */
  .target { position: absolute; left: calc(50% + var(--x) - 3rem); top: calc(50% + var(--y) - 3rem); width: 6rem; height: 6rem; border: 5px solid #fff; border-radius: 50%; background: #000d; box-sizing: border-box; box-shadow: 0 0 0 3px #000, inset 0 0 0 3px #000, 0 0 24px #fff; }
  .targets { position: relative; width: 46rem; height: 19rem; }
  /* A circle of a rhythm shows only when its ring sets off. */
  .targets .target { animation: appear 0.12s var(--appear) both; }
  @keyframes appear { from { opacity: 0; } }
  .target em { position: absolute; z-index: 2; inset: 0; display: grid; place-items: center; font-size: 2rem; font-style: normal; font-weight: 900; }
  .target.met { border-color: var(--gold); background: #5a4400; box-shadow: 0 0 0 5px #000, 0 0 40px var(--gold); }
  .target.met .ring, .target.met .now { display: none; }
  .target.lost { border-color: #ff3030; background: #5a0000; }
  .ring { position: absolute; z-index: 1; inset: -5px; border: 4px solid #38f0ff; border-radius: 50%; box-shadow: 0 0 0 2px #000, inset 0 0 0 2px #000, 0 0 16px #38f0ff; animation: close linear both; }
  .now { position: absolute; inset: 0; border-radius: 50%; background: #3dff8a; box-shadow: 0 0 50px 14px #3dff8a; opacity: 0; animation: now linear; }
  @keyframes now { 0%, 100% { opacity: 0.55; } 50% { opacity: 1; } }
  /* The blow has landed. */
  .smitten { position: fixed; inset: 0; z-index: 6; pointer-events: none; background: radial-gradient(circle, #ff1a1a22 30%, #c00010cc 100%); animation: smitten 0.9s ease-out both; }
  .raid:has(.smitten.shake) .place { animation: quake 0.6s linear; }
  .parried { position: fixed; inset: 0; z-index: 6; pointer-events: none; box-shadow: inset 0 0 10rem 2rem #ffd45a; animation: smitten 0.9s ease-out both; }
  @keyframes smitten { from { opacity: 1; } to { opacity: 0; } }
  @keyframes quake { 0%, 100% { translate: 0 0; } 15% { translate: -18px 10px; } 30% { translate: 16px -12px; } 45% { translate: -12px -8px; } 60% { translate: 10px 7px; } 80% { translate: -5px 3px; } }
  @keyframes close { from { transform: scale(2.4); opacity: 0.7; } 30%, to { opacity: 1; } to { transform: scale(1); } }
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
  .life { flex: 1; max-width: 28rem; }
  .boon { margin-right: 0.5rem; color: #7ee0a0; }
  .curse { margin-right: 0.5rem; color: #ff8a96; }
  .arts, .potions { display: flex; gap: 0.5rem; align-items: stretch; position: relative; }
  .arts button, .potions button { display: flex; flex-direction: column; align-items: center; justify-content: center; width: 5.6rem; min-height: 4.4rem; padding: 0.3rem; }
  .potions button b { font-size: 1.1rem; }
  .potions button { position: relative; }
  .slot-of { position: relative; display: flex; }
  .potions .toss { position: absolute; top: -0.6rem; right: -0.4rem; width: 1.5rem; min-height: 0; height: 1.5rem; padding: 0; border: 2px solid #c2455a; background: #1a060a; color: #ff8a96; line-height: 1; }
  .potions .toss:hover { background: #c2455a; color: #fff; }
  .potions img { width: 2.6rem; image-rendering: pixelated; }
  .potions button b { position: absolute; top: 0.2rem; left: 0.4rem; }
  .what { position: absolute; bottom: 105%; right: 0; z-index: 2; width: max-content; max-width: 16rem; padding: 0.5rem 0.8rem; background: #0a0810f5; border: 2px solid #8a6a2c; visibility: hidden; pointer-events: none; }
  .potions button:hover .what { visibility: visible; }
  footer { position: relative; z-index: 2; }
  h3, .long, .short { transition: opacity 0.6s; }
  .unborn { opacity: 0; }
  .veil { position: absolute; inset: 0; z-index: 5; background: #000; animation: walk 1.5s both; }
  .veil.rest { background: radial-gradient(circle at 50% 80%, #3a1c06, #000 60%); animation: sleep 2.2s both; }
  @keyframes walk { 0% { opacity: 0; } 40%, 55% { opacity: 1; } 100% { opacity: 0; } }
  @keyframes sleep { 0% { opacity: 0; } 35%, 65% { opacity: 1; } 100% { opacity: 0; } }
  .active { position: absolute; bottom: 100%; right: 0; display: flex; gap: 0.6rem; white-space: nowrap; color: var(--gold); margin-bottom: 0.3rem; }
</style>
