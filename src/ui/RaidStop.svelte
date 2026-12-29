<!--
  A stop on the way of a raid with pictures of its own: no box of buttons, but things standing in the place that are
  clicked. They are laid out in the measures of the place (480 by 270), which covers the screen as the canvas does.
-->
<script lang="ts">
  import { BOON_POWER, POTIONS, RAIDS, WARES, type PotionId } from '../game/raidContent';
  import { buffDef } from '../game/dungeonBuffs';
  import { curseDef } from '../game/dungeonEvents';
  import { RAID, buyPotion, buyWare, raidCleanse, raidShed, raidWash, raidForge, canTake, closeRaid, goDeeper, leavePotion, leaveRaidShop, leaveWithLoot, raidOn, raidRest, takeOption, takePotion, type RaidRun } from '../game/raid';
  import { format } from '../game/format';
  import type { GameState } from '../game/state';
  import { motion } from './motion.svelte';
  import Narrator from './Narrator.svelte';
  import obol from '../assets/raids/obol.png';
  import { APOTHECARY, LOCKSMITH, SHADY, SHADY_ABYSS, SHADY_DEEP, STOPS, TALES, TRADER, WAY } from './raidTales';
  import { sceneOf, type Scene } from './raidScenes';
  import { play } from './sound';

  let { run, act, travel, chosen, told = $bindable(''), held = false }: {
    run: RaidRun;
    act: (action: (s: GameState) => unknown) => void;
    /** Does it behind a darkened screen, with its sound. */
    travel: (kind: 'steps' | 'rest', action: (s: GameState) => unknown) => void;
    /** An event's choice was taken, and there is something to tell of it. */
    chosen: (title: string, text: string, scene: Scene, then?: (s: GameState) => unknown) => void;
    /** What has been told at this stop already, so that it is not told twice. */
    told?: string;
    /** Holds back what stands behind a fallen gatekeeper while the victory is cheered. */
    held?: boolean;
  } = $props();

  // The pictures of both lands, by name: what the deep has no picture of its own for, it takes from the first.
  const files = Object.fromEntries(Object.entries(import.meta.glob<string>('../assets/raids/{ossuary,festering,abyss}/*.png', { eager: true, query: '?url', import: 'default' })).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -4), url]));
  const art = (name: string) => files[name === 'road' && run.raid ? (RAIDS[run.raid]!.festering ? 'deeproad' : 'abyssroad') : name]!;
  /** What stands for each choice of the events. */
  const THINGS: Record<string, string> = {
    'Strike off his irons': 'prisoner', 'Take his bread': 'sack', 'Take a finished key': 'flask-key', 'Open the strongbox': 'bench', 'Let the light out': 'soullamp', 'Warm your hands': 'lantern', 'Count the days': 'tally', 'Scratch out a line': 'blade', 'Lie down a while': 'emptycage', 'Search the straw': 'pack', 'Drink the wine': 'cup', 'Pocket the coins': 'purse', 'Temper your blade': 'blade', 'Rake the embers': 'hearth', 'Lay your hand in the pan': 'scales', 'Take a weight': 'weights', 'Take their hand': 'climber', 'Take the satchel': 'pack', 'Haul it up': 'chainpull', 'Climb down a way': 'road', 'Reach through': 'crack', 'Listen at it': 'echo', 'Take the silver key': 'flask-key', 'Ring them': 'keyring',
    'Open the pack': 'pack', 'Take the purse': 'purse', 'Draw the blade': 'blade', 'Kneel at the stone': 'stone', 'Move on': 'road',
    'Take the left way': 'left', 'Help her': 'crone', 'Break the lock': 'cage', 'Dig it up': 'grave', 'Pay your respects': 'stone', 'Taste it': 'cauldron',
    'Fill a flask': 'flask-regen', 'Tend their wounds': 'knight', 'Take their flask': 'flask-heal', 'Roll the dice': 'dice', 'Ring it': 'bonebell', 'Strip the silver': 'purse',
    'Follow the light': 'lantern', 'Feed it': 'raven', 'Snatch the trinket': 'sack', 'Step inside': 'mushrooms', 'Pick a few': 'cup', 'Search the cart': 'cart',
    'Wake him': 'patient', 'Take his medicine': 'flask-antidote', 'Cut it open': 'cocoon', 'Search below it': 'remains', 'Take the offering': 'bowls',
    'Leave an offering': 'purse', 'Burst it': 'puffball', 'Cut a slice': 'mushrooms', 'Let her tend you': 'nurse', 'Search her basket': 'herbbasket', 'Touch the eye': 'eyewall',
    'Cut it out': 'blade', 'Follow the lamb': 'lamb', 'Take its bell': 'bonebell', 'Search the cabinet': 'cabinet', 'Read the journal': 'journal', 'Fish it out': 'bilepool',
    'Wash off the dust': 'cup', 'Ring it gently': 'stalkbell', 'Cut it down': 'blade', 'Listen to the song': 'hollow', 'Drop a stone': 'stone', 'Raid the nest': 'ratnest',
    'Burn the nest': 'lantern', 'Pick the blue caps': 'herbs', 'Smoke the herbs': 'sage', 'Open the coffin': 'coffin', 'Read the names': 'stone',
    'Look into it': 'mirror', 'Break the glass': 'blade', 'Take the right way': 'right', 'Open it': 'reliquary', Drink: 'cup', 'Search the bottom': 'pool',
  };

  const TRADERS = ['A trader in the dark', 'The Apothecary', 'The Locksmith'];

  /** An event is told before its choices can be seen, and the trader before the wares. Named by where it happens. */
  let here = $derived(`${run.raid}:${run.at}`);
  let tale = $derived(told === here ? undefined : run.phase === 'event' && run.event ? TALES[run.event.title] : run.phase === 'shop' ? [TRADER, APOTHECARY, LOCKSMITH][run.raid] : run.phase === 'shady' ? [SHADY, SHADY_DEEP, SHADY_ABYSS][run.raid] : undefined);
  /** Where the wares hang in the open coat, in the measures of the place, as they are painted. */
  const HOOKS = [144, 190, 290, 336];
  // The coat is thrown open as the wares come to view.
  let thrown = '';
  $effect(() => {
    if (run.phase === 'shady' && !tale && thrown !== here) {
      thrown = here;
      play('coat');
    }
  });

  let raid = $derived(RAIDS[run.raid]!);
  /** What is said on the way: another line with every step, of the forest first and then of the gate. */
  let way = $derived.by(() => {
    if (raid.chains) return WAY.abyss[Math.min(2, Math.floor((3 * (run.at + 1)) / run.steps.length))]![(run.at + 1) % 4]!;
    if (!raid.festering) return (run.at + 1 < run.steps.length / 2 ? WAY.forest : WAY.gate)[(run.at + 1) % 4]!;
    return WAY.deep[Math.min(2, Math.floor((3 * (run.at + 1)) / run.steps.length))]![(run.at + 1) % 4]!;
  });
  function wash() {
    play('slosh');
    travel('rest', (s) => raidWash(s));
  }
  function shed(id: string) {
    play('cleanse');
    act((s) => raidShed(s, id));
  }
  let full = $derived(run.potions.length >= RAID.potionSlots);

  /** The curses that could be smoked out, each once; shown to choose from once the sage is taken up. */
  let curses = $derived([...new Set(run.curses)]);
  let smoking = $state(false);
  $effect.pre(() => {
    if (run.phase !== 'campfire') smoking = false;
  });
  function cleanse(id: string) {
    smoking = false;
    play('cleanse');
    travel('rest', (s) => raidCleanse(s, id));
  }

  /** The chest is opened by hand before what is in it can be seen. */
  let opened = $state(false);
  let swapping = $state(false);
  $effect.pre(() => {
    if (run.phase !== 'loot') opened = swapping = false;
  });

  // A chest drops from the sky and is heard landing.
  let dropped = false;
  $effect(() => {
    if (run.phase !== 'loot') dropped = false;
    else if (!dropped) {
      dropped = true;
      play('thud');
    }
  });

  function open() {
    if (opened) return;
    opened = true;
    play('creak');
  }
  function take(replace?: number) {
    swapping = false;
    play('buy');
    act((s) => takePotion(s, replace));
  }
  function choose(i: number) {
    const { title, options } = run.event!;
    const { label, effects, after } = options[i]!;
    const scene = after ? { ...sceneOf(title, label, effects), deep: !!raid.festering, abyss: !!raid.chains } : undefined;
    // Moving on is walking on: no stop in between where that would have to be said again.
    if (label === 'Move on') {
      const go = (s: GameState) => { takeOption(s, i); raidOn(s); };
      if (scene) chosen(title, after!, scene, go);
      else travel('steps', go);
      return;
    }
    if (scene) chosen(title, after!, scene);
    act((s) => takeOption(s, i));
  }
  const moveOn = (leave: (s: GameState) => void) => travel('steps', (s) => { leave(s); raidOn(s); });
  function deal(i: number) {
    play('buy');
    act((s) => buyWare(s, i));
  }
  function buy(i: number) {
    play('buy');
    act((s) => buyPotion(s, i));
  }
  /** Where a thing stands: the middle of it and its foot, in the measures of the place. */
  const at = (x: number, foot: number, width = 96) => `left:${(x / 480) * 100}%;bottom:${((270 - foot) / 270) * 100}%;width:${(width / 480) * 100}%`;
  const spread = (count: number, i: number) => 240 + (i - (count - 1) / 2) * 124;
</script>

{#snippet thing(picture: string, label: string, place: string, onclick: () => void, disabled = false, note = '')}
  <button class="thing" style={place} {disabled} {onclick}>
    <img src={art(picture)} alt="" />
    <span class="label">{label}{#if note}<small>{note}</small>{/if}</span>
  </button>
{/snippet}

{#if tale}
  <Narrator title={run.phase === 'shop' ? TRADERS[run.raid] : run.phase === 'shady' ? 'A figure in a long coat' : run.event!.title} steps={tale} onclose={() => (told = here)} />
{:else}
<div class={['set', run.phase, { lively: motion.level === 'full', gentle: motion.level === 'reduced', held }]}>
  {#if run.phase !== 'over'}
    <div class="heading">
      {#if run.phase === 'march'}
        <h3>The way goes on</h3>
        <p>{way}</p>
      {:else if run.phase === 'loot'}
        <h3>A chest!</h3>
        {#if !opened}<p>{STOPS.chest}</p>{/if}
        <p>{opened ? (swapping ? 'Choose what you leave behind.' : full ? 'Your flasks are full.' : 'Click the flask to take it.') : 'Click to open it.'}</p>
      {:else if run.phase === 'event' && run.event}
        <h3>{run.event.title}</h3>
        <p>{run.event.story}</p>
      {:else if run.phase === 'shop'}
        <h3>{TRADERS[run.raid]}</h3>
        <p>{[STOPS.shop, STOPS.deepshop, STOPS.abyssshop][run.raid]}</p>
        {#if full}<p>Your flasks are full. Throw one away below (✕) to make room.</p>{/if}
      {:else if run.phase === 'shady'}
        <h3>The shady trader</h3>
        <p>{[STOPS.shady, STOPS.deepshady, STOPS.abyssshady][run.raid]}</p>
      {:else if run.phase === 'campfire'}
        <h3>Camp</h3>
        {#if run.free}
          <p>Before you go deeper, one curse falls away from you. Which one do you leave behind?</p>
        {:else if raid.festering}
          <p>{STOPS.deepcamp}</p>
          {#if run.spores}<p>{STOPS.spring}</p>{/if}
        {:else}
          <p>{smoking ? 'What shall the smoke take?' : raid.chains ? STOPS.abysscamp : STOPS.campfire}</p>
          {#if raid.chains && run.chains.length && !smoking}<p>{STOPS.anvil}</p>{/if}
          {#if curses.length && !smoking}<p>{STOPS.sage}</p>{/if}
        {/if}
      {:else if run.phase === 'gate'}
        <h3>{raid.portal ? 'The portal opens' : 'The gate opens'}</h3>
        <p>{raid.portal ? STOPS.abyssgate : raid.festering ? STOPS.deepgate : STOPS.gate}</p>
      {/if}
      {#if run.notice}<p class="notice">{run.notice}</p>{/if}
    </div>
  {/if}

  {#if run.phase === 'march'}
    {@render thing('road', 'Walk on', at(240, 232), () => travel('steps', (s) => raidOn(s)))}
  {:else if run.phase === 'event' && run.event}
    {#each run.event.options as option, i (option.label)}
      {@render thing(THINGS[option.label] ?? 'road', option.label, at(spread(run.event.options.length, i), 228), () => choose(i), !canTake(run, option.effects))}
    {/each}
  {:else if run.phase === 'loot' && run.found}
    {const found = $derived(POTIONS[run.found])}
    <button class={['thing', 'chest', { opened }]} style={at(240, 232, 128)} onclick={open}>
      <img src={art(opened ? 'chestopen' : 'chest')} alt={opened ? 'The open chest' : 'A closed chest'} />
      {#if !opened}<span class="label">Open the chest</span>{/if}
    </button>
    {#if opened}
      <button class="thing flask found" style={at(240, 124, 32)} disabled={swapping} onclick={() => (full ? (swapping = true) : take())}>
        <img src={art(`flask-${run.found}`)} alt="" />
        <span class="tag name">{found.name}</span>
        <span class="tip">{found.text}</span>
      </button>
      {#if swapping}
        {#each run.potions as id, i (i)}
          <button class="thing flask drop" style={at(150 + i * 90, 238, 26)} onclick={() => take(i)}>
            <img src={art(`flask-${id}`)} alt="" />
            <span class="tag">Drop {POTIONS[id].name.replace(' Potion', '')}</span>
            <span class="tip">{POTIONS[id].text}</span>
          </button>
        {/each}
      {/if}
      <button class="thing small" style={at(88, 238)} onclick={() => { swapping = false; moveOn(leavePotion); }}>
        <img src={art('road')} alt="" />
        <span class="label">Move on</span>
      </button>
    {/if}
  {:else if run.phase === 'shop'}
    {#each run.shop as item, i (item.id)}
      {const potion = $derived(POTIONS[item.id as PotionId])}
      {#if item.sold}
        <span class="sold" style={at(168 + i * 72, 172, 40)}>Sold</span>
      {:else}
        <button class={['thing', 'flask', 'ware', { poor: run.glint < potion.price }]} style={at(168 + i * 72, 173, 30)} disabled={run.glint < potion.price || full} onclick={() => buy(i)}>
          <img src={art(`flask-${item.id}`)} alt="" />
          <span class="tip">{potion.text}</span>
        </button>
      {/if}
      <span class={['tag', 'price', { poor: run.glint < potion.price, gone: item.sold }]} style={at(168 + i * 72, 204, 66)}>
        <b>{potion.name.replace(' Potion', '')}</b>
        <small class="cost" aria-label="{potion.price} Obols">{potion.price}<img src={obol} alt="" /></small>
      </span>
    {/each}
    <!-- On the left: the map lies over the right edge. -->
    {@render thing('road', 'Move on', at(58, 240), () => moveOn(leaveRaidShop))}
  {:else if run.phase === 'shady'}
    {#each run.wares as item, i (item.id)}
      {const ware = $derived(WARES[item.id]!)}
      {const effect = $derived(buffDef(item.id)!.text(BOON_POWER))}
      {#if item.sold}
        <span class="sold" style={at(HOOKS[i]!, 156, 40)}>Sold</span>
      {:else}
        <button class={['thing', 'flask', 'goods', { poor: run.glint < ware.price }]} style={at(HOOKS[i]!, 172, 32)} disabled={run.glint < ware.price} aria-label="{ware.name}: {effect}" onclick={() => deal(i)}>
          <img src={art(`ware-${item.id}`)} alt="" />
          <span class="tip">{effect}</span>
        </button>
      {/if}
      <span class={['tag', 'price', { poor: run.glint < ware.price, gone: item.sold }]} style={at(HOOKS[i]!, 207, 44)}>
        <b>{ware.name}</b>
        <small class="cost" aria-label="{ware.price} Obols">{ware.price}<img src={obol} alt="" /></small>
      </span>
    {/each}
    {@render thing('road', 'Move on', at(58, 240), () => moveOn(leaveRaidShop))}
  {:else if run.phase === 'campfire' && run.free}
    <div class="smoke">
      {#each curses as id (id)}
        <button onclick={() => shed(id)}><b>{curseDef(id)!.name}</b><small>{curseDef(id)!.text}</small></button>
      {/each}
    </div>
  {:else if run.phase === 'campfire'}
    <button class="thing fire" style={at(200, 240, 80)} onclick={() => travel('rest', (s) => raidRest(s))}>
      <span class="label">Rest by the fire</span>
    </button>
    {#if raid.festering && run.spores}
      <button class="thing spring" style={at(286, 236, 56)} onclick={wash}>
        <img src={art('spring')} alt="" />
        <span class="label">Wash at the spring<small>Clears all spores, no healing</small></span>
      </button>
    {/if}
    {#if raid.chains && run.chains.length}
      <button class="thing anvil" style={at(292, 234, 56)} onclick={() => { play('forge'); travel('rest', (s) => raidForge(s)); }}>
        <img src={art('anvil')} alt="" />
        <span class="label">Break the chains<small>Clears all chains, no healing</small></span>
      </button>
    {/if}
    {#if curses.length && !raid.festering}
      <button class="thing sage" style={at(raid.chains ? 368 : 272, 232, 40)} onclick={() => (curses.length === 1 ? cleanse(curses[0]!) : (smoking = !smoking))}>
        <img src={art('sage')} alt="" />
        <span class="label">Burn grave sage<small>{curses.length === 1 ? `Lifts ${curseDef(curses[0]!)!.name}` : 'Lifts one curse'}, no healing</small></span>
      </button>
      {#if smoking}
        <div class="smoke">
          {#each curses as id (id)}
            <button onclick={() => cleanse(id)}><b>{curseDef(id)!.name}</b><small>{curseDef(id)!.text}</small></button>
          {/each}
        </div>
      {/if}
    {/if}
  {:else if run.phase === 'gate' && !held}
    <div class="late">
      {#if run.raid + 1 < RAIDS.length}
        <button class="thing deeper" style={at(240, 214, 150)} onclick={() => act((s) => goDeeper(s))}>
          <span class="label">Go deeper: {RAIDS[run.raid + 1]!.name}<small>Die there and all loot is lost</small></span>
        </button>
      {/if}
      <!-- Behind the last keeper there is only the way home. -->
      {#if raid.portal}
        {@render thing('keyring', 'Unlock portal and return home', at(240, 236), () => act((s) => leaveWithLoot(s)))}
      {:else}
        {@render thing('sack', 'Leave with your loot', at(84, 236), () => act((s) => leaveWithLoot(s)))}
      {/if}
    </div>
  {:else if run.phase === 'over' && run.result?.outcome === 'left'}
    <div class="end">
      <h3>{raid.portal ? 'Home at last' : 'You made it out'}</h3>
        <p>Gatekeepers beaten: {run.result.cleared}</p>
        <img src={art('sack')} alt="" />
        <p class="spoils"><b>+{format(run.result.coins)}</b> coins <b>+{format(run.result.xp)}</b> XP</p>
      <button class="primary" onclick={() => act((s) => closeRaid(s))}>Back to the tower</button>
    </div>
  {/if}
</div>
{/if}

<style>
  /* The same place on the screen as the painting: as wide as it takes to cover, standing on the lower edge. */
  .set { position: absolute; left: 50%; bottom: 0; width: max(100%, 177.78vh); aspect-ratio: 16 / 9; transform: translateX(-50%); pointer-events: none; }
  .heading { position: absolute; top: max(13%, 0px); left: 0; right: 0; display: flex; flex-direction: column; align-items: center; gap: 0.5rem; text-align: center; }
  h3, p { margin: 0; }
  h3 { font-size: clamp(2rem, 3vw, 3.4rem); font-weight: 400; letter-spacing: 0.16em; margin-right: -0.16em; text-transform: uppercase; color: #cfe8c8; text-shadow: 0 4px 0 #050806, 0 0 18px #000; }
  .heading p { max-width: 52rem; padding: 0 1rem; font-size: 1.25rem; line-height: 1.5; text-shadow: 0 2px 0 #050806, 0 0 10px #000, 0 0 4px #000; }
  .shop .heading, .shady .heading { top: 7%; }
  /* What hangs in the coat swings from its hook. */
  .goods > img { transform-origin: 50% 0; }
  .lively .goods > img { animation: swing 2.8s ease-in-out infinite alternate; }
  .lively .goods:nth-of-type(even) > img { animation-delay: -1.4s; }
  @keyframes swing { from { rotate: -3.5deg; } to { rotate: 3.5deg; } }
  .notice { margin-top: 0.4rem; padding: 0.3rem 1.2rem; color: var(--gold); background: linear-gradient(90deg, #0000, #000c 15% 85%, #0000); }

  .thing { position: absolute; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; gap: 0; padding: 0; background: none; border: 0; pointer-events: auto; cursor: pointer; }
  .thing:disabled { opacity: 1; cursor: default; }
  img { width: 100%; image-rendering: pixelated; }
  .thing > img { filter: drop-shadow(0 6px 4px #000b); transition: filter 0.15s; }
  .thing:hover:not(:disabled) > img, .thing:focus-visible > img { filter: drop-shadow(0 0 3px #fff6c0) drop-shadow(0 0 14px #ffd76a); }
  .thing:disabled > img { filter: grayscale(0.7) brightness(0.7); }
  /* The name of the thing under it: bare words, edged in black so that they read on any ground. */
  .label { position: relative; z-index: 1; margin-top: 0.3rem; white-space: nowrap; font-size: 1.6rem; letter-spacing: 0.04em; display: flex; flex-direction: column; align-items: center; text-shadow: -2px -2px 0 #05040a, 0 -2px 0 #05040a, 2px -2px 0 #05040a, -2px 0 0 #05040a, 2px 0 0 #05040a, -2px 2px 0 #05040a, 0 2px 0 #05040a, 2px 2px 0 #05040a, 0 0 14px #000; }
  .thing:hover:not(:disabled) .label, .thing:focus-visible .label { color: #ffd76a; }
  .thing:disabled .label { opacity: 0.5; }
  .label small { color: #ff8a96; font-size: 1.05rem; }
  .small { zoom: 1; }
  .small > img { width: 70%; }

  /* The fire and the open gate are painted already: here is only the place to click, and its board. */
  .fire { height: 30%; justify-content: flex-end; border-radius: 50%; }
  .fire:hover, .fire:focus-visible { background: radial-gradient(closest-side, #ffb04a30, #0000); }
  .deeper { height: 56%; justify-content: center; border-radius: 45% 45% 0 0; }
  .deeper:hover, .deeper:focus-visible { background: radial-gradient(closest-side, #ff8a6a38, #0000); }
  .late { position: absolute; inset: 0; }
  .gate .late { animation: appear 0.6s both; }
  .gate .heading { animation: appear 0.6s 3s both; }
  .held .heading { display: none; }
  @keyframes appear { from { opacity: 0; visibility: hidden; } }

  .tag { display: flex; flex-direction: column; align-items: center; padding: 0.2rem 0.5rem; background: #d8c69a; color: #241408; border: 2px solid #5a3c18; box-shadow: 0 3px 8px #000; text-shadow: none; white-space: nowrap; }
  .tag small { color: #6a3c08; font-weight: 700; }
  .tag.name { font-size: 1.1rem; margin-top: 0.3rem; }
  .price { position: absolute; transform: translateX(-50%); box-sizing: border-box; }
  .price.poor small { color: #a01020; }
  .price.gone { opacity: 0.4; }
  .cost { display: flex; align-items: center; gap: 0.25rem; font-size: 1.05rem; }
  .cost img { width: 1.6rem; height: 1.6rem; image-rendering: pixelated; }
  .sold { position: absolute; transform: translateX(-50%); text-align: center; color: #c4ba98; letter-spacing: 0.2em; text-transform: uppercase; }
  .flask.poor > img { filter: brightness(0.6); }
  /* What a flask does, told on pointing at it. */
  .tip { position: absolute; bottom: 104%; left: 50%; z-index: 2; width: max-content; max-width: 16rem; transform: translateX(-50%); padding: 0.5rem 0.8rem; background: #0a0810f5; border: 2px solid #8a6a2c; color: var(--text); white-space: normal; visibility: hidden; pointer-events: none; }
  .thing:hover .tip, .thing:focus-visible .tip { visibility: visible; }

  /* The curses, to choose which one goes up in smoke. */
  .smoke { position: absolute; top: 46%; left: 0; right: 0; display: flex; justify-content: center; gap: 0.8rem; }
  .smoke button { display: flex; flex-direction: column; align-items: center; min-width: 11rem; pointer-events: auto; }
  .smoke b { color: #ff8a96; }

  .chest .label { margin-top: 0.3rem; }
  /* It falls, hits the ground in a puff of ash, and settles. */
  .lively .chest:not(.opened) > img { animation: plunge 0.85s backwards; transform-origin: bottom; }
  .lively .chest:not(.opened)::after { content: ''; position: absolute; left: -20%; right: -20%; bottom: 8%; height: 18%; border-radius: 50%; background: radial-gradient(closest-side, #c8c4b8aa, #0000); animation: dust 0.7s 0.55s both; pointer-events: none; }
  .lively .chest:not(.opened) .label { animation: appear 0.2s 0.9s both; }
  .gentle .chest:not(.opened) { animation: fade 0.5s backwards; }
  @keyframes plunge { 0% { translate: 0 -100vh; animation-timing-function: cubic-bezier(0.5, 0, 1, 0.6); } 65% { translate: 0 0; scale: 1.18 0.78; } 78% { translate: 0 -7%; scale: 0.95 1.06; } 90% { translate: 0 0; scale: 1.05 0.95; } 100% { translate: 0 0; scale: 1; } }
  @keyframes dust { from { opacity: 1; scale: 0.4; } to { opacity: 0; scale: 1.5; } }
  .chest.opened { cursor: default; }
  .chest.opened:hover > img { filter: drop-shadow(0 0 18px #ffd76a); }

  .end { position: absolute; top: 18%; left: 0; right: 0; display: flex; flex-direction: column; align-items: center; gap: 1rem; pointer-events: auto; font-size: 1.2rem; }
  .end img { width: 16%; }
  .spoils b { margin-left: 0.8rem; font-size: 2rem; color: var(--gold); }
  .end button { padding: 0.7rem 2rem; }

  /* In full motion the heading drops in, things rise one after another and the flask leaps from the chest. */
  .lively .heading { animation: drop 0.45s ease-out backwards; }
  .lively .thing > img { animation: rise 0.45s cubic-bezier(0.2, 1.4, 0.4, 1) backwards; }
  .lively .thing:nth-of-type(2) > img { animation-delay: 90ms; }
  .lively .thing:nth-of-type(3) > img { animation-delay: 180ms; }
  .lively .chest.opened > img { animation: burst 0.4s ease-out; }
  .lively .found > img { animation: leap 0.8s cubic-bezier(0.2, 1.5, 0.4, 1) backwards, bob 2s 0.8s ease-in-out infinite; }
  .lively .ware > img { animation: bob 2.4s ease-in-out infinite; }
  .gentle .found { animation: fade 0.4s backwards; }
  @keyframes drop { from { opacity: 0; translate: 0 -1.5rem; } }
  @keyframes rise { from { opacity: 0; translate: 0 2rem; } }
  @keyframes burst { 30% { scale: 1.12 0.9; } 60% { scale: 0.96 1.05; } }
  @keyframes leap { from { opacity: 0; translate: 0 130%; scale: 0.3; rotate: -200deg; } }
  @keyframes bob { 50% { translate: 0 -5%; } }
  @keyframes fade { from { opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .lively * { animation: none !important; } }
</style>
