<!-- The choice of dungeons: the gate of the chosen one, large and alive, what waits behind it, and a row of all gates. -->
<script lang="ts">
  import { canEnter, cooldownLeft, difficultyFloor, DUNGEON, enterDungeon, nextTier, unlockedTiers } from '../game/dungeon';
  import { floorInfo } from '../game/floors';
  import { soulOf, soulText } from '../game/souls';
  import type { GameState } from '../game/state';
  import Backdrop from './Backdrop.svelte';
  import { glide } from './frames';
  import { gatePlace, gateScene } from './gfx/rooms/lobby';
  import { stage } from './gfx/stage';
  import Icon from './Icon.svelte';
  import MonsterSprite from './MonsterSprite.svelte';
  import MonsterStage from './MonsterStage.svelte';
  import { motion } from './motion.svelte';

  let { view, act }: { view: GameState; act: (action: (s: GameState) => unknown) => void } = $props();

  const graves = import.meta.glob<string>('../assets/graves/*.png', { eager: true, query: '?url', import: 'default' });
  const grave = (theme: number) => graves[`../assets/graves/${theme}.png`];

  // `view` is replaced ten times a second, which also moves the countdowns along.
  const timeOf = (_: GameState) => Date.now();
  let now = $derived(timeOf(view));
  let tiers = $derived(unlockedTiers(view.highestFloor));
  let locked = $derived(nextTier(view.highestFloor));
  const beaten = (tier: number) => view.dungeon.cleared.includes(tier);

  /** The one asked for; until then the first still unbeaten, else the deepest. */
  let asked = $state<number>();
  let selected = $derived(asked ?? tiers.find((tier) => !beaten(tier)) ?? tiers.at(-1) ?? locked);
  let info = $derived(floorInfo(selected));
  let soul = $derived(soulOf(selected));
  let shut = $derived(!tiers.includes(selected));
  let cleared = $derived(beaten(selected));
  let left = $derived(cooldownLeft(view, selected, now));
  let recommended = $derived(difficultyFloor(selected) + DUNGEON.recommendedExtra);

  const clock = (ms: number) => {
    const seconds = Math.ceil(ms / 1000);
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  };

  let width = $state(0);
  let height = $state(0);
  let place = $derived(gatePlace(width, height));

  const paint = gateScene();
  const scene = stage((time, w, h) => paint({ tier: selected, theme: info.index, colour: info.color, locked: shut, cleared }, time, w, h));

  const moves = () => motion.level === 'full' && !matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** In full motion a newly chosen gate comes in from the dark, its words sliding after it. */
  const arrive = (frames: Keyframe[], ms: number) => (element: Element) => {
    void selected;
    if (moves()) glide(element.animate(frames, { duration: ms, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)', fill: 'backwards' }));
  };

  let entering = $state(false);
  /** The view rushes into the gate, then the run begins. */
  function enter(tier: number) {
    if (entering) return;
    if (!moves()) return act((s) => enterDungeon(s, tier, Date.now()));
    entering = true;
    setTimeout(() => {
      act((s) => enterDungeon(s, tier, Date.now()));
      // A boss may have been called in the meantime, which keeps the door shut.
      entering = false;
    }, 650);
  }

  /** The wheel moves the row sideways. Not as an attribute, because the page must be kept from scrolling too. */
  function wheel(row: HTMLElement) {
    const roll = (event: WheelEvent) => {
      if (row.scrollWidth <= row.clientWidth) return;
      event.preventDefault();
      // Firefox may count in lines instead of pixels.
      const unit = event.deltaMode === 1 ? 40 : 1;
      row.scrollLeft += (event.deltaY || event.deltaX) * unit;
    };
    row.addEventListener('wheel', roll, { passive: false });
    return () => row.removeEventListener('wheel', roll);
  }

  /** The chosen gate is brought into the row's view. */
  const seen = (tier: number) => (element: HTMLElement) => {
    if (tier === selected) element.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };
</script>

<div class="lobby" style:--theme={info.color}>
  <div class={['show', { entering, lively: motion.level === 'full' }]} bind:clientWidth={width} bind:clientHeight={height}>
    <div class="world">
      <canvas aria-hidden="true" {@attach scene}></canvas>
      <div
        class="boss"
        style:bottom="{height - place.floor - 16 * place.scale}px"
        style:width="{440 * place.scale}px"
        style:height="{290 * place.scale}px"
        {@attach arrive([{ opacity: 0, transform: 'scale(0.85)' }, { opacity: 1, transform: 'none' }], 500)}
      >
        {#if cleared}
          <img src={grave(info.index)} alt="" style:width="{190 * place.scale}px" />
        {:else if shut}
          <svg class="shadow" viewBox="-4 -20 128 116" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
            <MonsterSprite theme={info.index} index={0} rank="ancient" />
          </svg>
          <span class="seal"><Icon name="lock" size="5rem" /></span>
        {:else}
          <MonsterStage theme={info.index} index={0} rank="ancient" view={[-4, -20, 128, 116]} shadow={{ colour: '#ffd166', drop: 0 }} />
        {/if}
      </div>
    </div>

    <section class="card about" {@attach arrive([{ opacity: 0, transform: 'translateX(-2rem)' }, { opacity: 1, transform: 'none' }], 400)}>
      <small>Floor {selected} dungeon</small>
      <h2>{info.theme}</h2>
      {#if shut}
        <p>Unlocks when you reach floor {selected}.</p>
      {:else}
        <div class="row">
          <span class="medal"><Icon name="skull" size="1.8rem" /></span>
          <div><small>{cleared ? 'Defeated' : 'Boss'}</small><b>Ancient {info.boss}</b></div>
        </div>
        <div class="row">
          <span class="medal"><Icon name="sword" size="1.8rem" /></span>
          <div>
            <small>Recommended strength</small><b>Floor {recommended}</b>
            <span class={view.highestFloor >= recommended ? 'good' : 'bad'}>Your best: floor {view.highestFloor}</span>
          </div>
        </div>
      {/if}
      <p class="rules">Entering freezes your gear, skills and relics, and the tower pauses. HP carries over from room to room and only regenerates during fights. Buffs last for one run.</p>
    </section>

    <section class="card spoils" {@attach arrive([{ opacity: 0, transform: 'translateX(2rem)' }, { opacity: 1, transform: 'none' }], 400)}>
      <small>{cleared ? 'Rewards' : 'First clear'}</small>
      {#if soul}
        <div class="row soul" style:--soul={soul.colour}>
          <span class="medal"><Icon name="soul" size="1.8rem" /></span>
          <div>
            <small>{cleared ? 'Soul claimed' : `Soul of ${soul.boss}`}</small><b>{soul.name}</b>
            <span>{soulText(selected, view.dungeon.offered)}</span>
          </div>
        </div>
      {/if}
      {#if !cleared}
        <div class="row aether">
          <span class="medal"><Icon name="aether" size="1.8rem" /></span>
          <div><small>Once</small><b>+{selected} Aether</b></div>
        </div>
      {/if}
      <div class="row loot">
        <span class="medal"><Icon name="chest" size="1.8rem" /></span>
        <div><small>{cleared ? 'Every clear' : 'And'}</small><b>Coins and XP{cleared ? '' : ', much more the first time'}</b></div>
      </div>
      <button class="enter" disabled={shut || entering || !canEnter(view, selected, now)} onclick={() => enter(selected)}>
        {#if shut}<Icon name="lock" /> Locked{:else if left}Ready in {clock(left)}{:else if view.fight.isBoss}<Icon name="lock" /> Boss fight under way{:else}<Icon name="gate" /> Enter{/if}
      </button>
    </section>
  </div>

  <nav class="gates" aria-label="Dungeons" {@attach wheel}>
    {#each [...tiers, locked] as tier (tier)}
      {const floor = $derived(floorInfo(tier))}
      {const wait = $derived(cooldownLeft(view, tier, now))}
      {const sealed = $derived(tier === locked)}
      <button
        class={['gate', { chosen: tier === selected, sealed }]}
        style:--theme={floor.color}
        aria-pressed={tier === selected}
        onclick={() => (asked = tier)}
        {@attach seen(tier)}
      >
        <span class="window">
          <Backdrop theme={floor.index} preview />
          <svg viewBox="-4 -20 128 116" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
            {#if beaten(tier)}
              <image class="grave" href={grave(floor.index)} x="20.3" y="18.2" width="79.4" height="79.4" />
            {:else}
              <g class={{ shadow: sealed }}><MonsterSprite theme={floor.index} index={0} rank="ancient" /></g>
            {/if}
          </svg>
          {#if sealed}<span class="seal"><Icon name="lock" size="2rem" /></span>{/if}
        </span>
        <span class="name">
          <b>Floor {tier}</b>
          {#if sealed}<span>Locked</span>
          {:else if wait}<span class="wait">{clock(wait)}</span>
          {:else if beaten(tier)}<span class="good">✔ Cleared</span>
          {:else}<span class="new">New</span>{/if}
        </span>
      </button>
    {/each}
  </nav>
</div>

<style>
  /* Exactly fills the screen below the header. */
  .lobby { display: flex; flex-direction: column; gap: 0.6rem; height: calc(100vh - 6.6rem); min-height: 34rem; }
  .show {
    position: relative; flex: 1; min-height: 0; overflow: hidden; background: #070b17;
    border: 4px solid color-mix(in srgb, var(--theme) 40%, #1a1430); box-shadow: 0 0 0 4px #08060f;
  }
  .world { position: absolute; inset: 0; transform-origin: 50% 68%; }
  canvas { display: block; width: 100%; height: 100%; }
  .boss { position: absolute; left: 50%; translate: -50% 0; display: flex; justify-content: center; align-items: flex-end; }
  .boss img { image-rendering: pixelated; }
  .boss svg { width: 100%; height: 100%; overflow: visible; }
  .shadow { filter: brightness(0); }
  .seal { position: absolute; inset: 0; display: grid; place-items: center; color: #e8e2d6; }
  /* The way in: everything rushes towards the gate and goes dark. */
  .entering .world { animation: rush 0.65s cubic-bezier(0.6, 0, 0.9, 0.4) forwards; }
  .entering .card { animation: fade 0.3s forwards; }
  @keyframes rush { to { transform: scale(2.6); opacity: 0; } }
  @keyframes fade { to { opacity: 0; } }

  .card {
    position: absolute; top: 1rem; width: min(22rem, 26%); max-height: calc(100% - 2rem); overflow-y: auto; box-sizing: border-box;
    display: flex; flex-direction: column; gap: 0.7rem; padding: 1rem;
    background: #070b17e0; border: 3px solid color-mix(in srgb, var(--theme) 45%, #2a2448);
  }
  .about { left: 1rem; }
  .spoils { right: 1rem; }
  h2 { margin: 0; font-size: clamp(1.7rem, 2.4vw, 2.8rem); line-height: 1.05; font-weight: 400; letter-spacing: 0.08em; text-transform: uppercase; color: var(--theme); text-shadow: 0 4px 0 #0a0616; }
  p { margin: 0; }
  small { color: var(--muted); }
  .row { display: flex; align-items: center; gap: 0.8rem; }
  .row > div { display: flex; flex-direction: column; line-height: 1.25; }
  .row b { font-size: 1.15rem; font-weight: 400; }
  .row span:not(.medal) { font-size: 0.95rem; color: #b8b4d0; }
  .medal { flex: none; display: grid; place-items: center; width: 3rem; height: 3rem; color: #e4d4ff; background: #0c0a1c; border: 3px solid #3c3268; box-shadow: inset 0 0 12px #6a4ac0aa; }
  .soul .medal { color: var(--soul); border-color: color-mix(in srgb, var(--soul) 60%, #000); box-shadow: inset 0 0 14px var(--soul); }
  .soul b { color: var(--soul); }
  .aether .medal, .aether b { color: #7fe7e0; }
  .loot .medal { color: var(--gold); border-color: #8a6a1c; }
  .row span.good, .good { color: #6ee7a0; }
  .row span.bad { color: #ff8080; }
  .rules { margin-top: 0.3rem; padding-top: 0.6rem; border-top: 1px solid var(--line); font-size: 0.85rem; color: var(--muted); }
  .enter { margin-top: 0.3rem; padding-block: 0.7rem; font-size: 1.5rem; letter-spacing: 0.1em; text-transform: uppercase; }
  .enter:not(:disabled) { border-color: var(--gold); }
  .lively .enter:not(:disabled) { animation: beckon 2.4s ease-in-out infinite; }
  @keyframes beckon { 50% { translate: 0 -3px; } }
  @media (prefers-reduced-motion: reduce) { .lively .enter:not(:disabled), .entering .world, .entering .card { animation: none; } }

  .gates { display: flex; gap: 0.6rem; overflow-x: auto; flex: none; padding: 0.3rem; justify-content: safe center; }
  .gate { flex: none; display: flex; flex-direction: column; gap: 0.3rem; width: 11.5rem; padding: 0.35rem; }
  .gate.chosen { outline: 3px solid var(--theme); box-shadow: 0 0 16px var(--theme); }
  .window { position: relative; display: block; overflow: hidden; aspect-ratio: 12 / 5; content-visibility: auto; }
  .window > svg { position: absolute; z-index: 1; left: 22%; bottom: 8%; width: 56%; height: 78%; overflow: visible; }
  /* Small pictures in the row stand still. */
  .window :global(*) { animation: none !important; }
  .window > svg :global(*:not(.shadow)) { filter: none !important; }
  .window > svg .shadow { filter: brightness(0); }
  .sealed .window > :global(.backdrop) { filter: grayscale(1) brightness(0.5); }
  .grave { image-rendering: pixelated; }
  .name { display: flex; justify-content: space-between; align-items: baseline; gap: 0.4rem; }
  .name b { font-weight: 400; }
  .name span { font-size: 0.85rem; color: var(--muted); }
  .name span.good { color: #6ee7a0; }
  .name span.new { color: var(--gold); }

  /* Too narrow for words beside the gate: they go below it. */
  @media (max-width: 1100px) {
    .lobby { height: auto; }
    .show { flex: none; display: grid; gap: 0.6rem; padding-top: 22rem; overflow: hidden; }
    .world { height: 22rem; }
    .card { position: relative; top: 0; left: 0; right: 0; width: auto; max-height: none; margin-inline: 0.6rem; }
    .spoils { margin-bottom: 0.6rem; }
  }
</style>
