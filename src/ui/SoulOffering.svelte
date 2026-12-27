<!-- The souls of the dungeon bosses: a card for each, and the chalice the chosen ones burn in. -->
<script lang="ts">
  import { saveSoulSet, toggleSoul, useSoulSet } from '../game/engine';
  import { offeredSouls, ownedSouls, SLOT_NEEDS, soulOf, SOULS, soulSlots, soulText } from '../game/souls';
  import type { GameState } from '../game/state';
  import { cardPlace, chalicePlace, soulScene } from './gfx/souls/scene';
  import { stage } from './gfx/stage';
  import { play } from './sound';

  let { view, act }: { view: GameState; act: (change: (s: GameState) => void) => void } = $props();

  let owned = $derived(ownedSouls(view.dungeon.cleared).map((soul) => soul.tier));
  let places = $derived(soulSlots(owned.length));
  let offered = $derived(offeredSouls(view.dungeon.cleared, view.dungeon.offered));
  let next = $derived(SLOT_NEEDS.find((need) => need > owned.length));

  const arrived = new Map<number, number>();
  const scene = stage((time, width, height) => soulScene({ offered, owned, places, arrived }, time, width, height));

  let width = $state(0);
  let height = $state(0);

  function toggle(tier: number) {
    const offering = !offered.includes(tier);
    if (offering && offered.length >= places) return;
    if (offering) arrived.set(tier, performance.now());
    act((s) => toggleSoul(s, tier));
    play('buy');
  }

  function bring(index: number) {
    const now = performance.now();
    for (const tier of view.shop.sets[index]!) if (!offered.includes(tier)) arrived.set(tier, now);
    act((s) => useSoulSet(s, index));
    play('buy');
  }

  const share = (value: number) => `${value * 100}%`;
</script>

<div class="altar" bind:clientWidth={width} bind:clientHeight={height}>
  <canvas aria-hidden="true" {@attach scene}></canvas>

  <div class="title">
    <h2>Soul Offering</h2>
    <p>
      {#if !owned.length}
        Clear a dungeon for the first time to claim its boss's soul.
      {:else}
        {offered.length} of {places} {places === 1 ? 'soul' : 'souls'} offered{#if next}<span> · another place with {next} souls</span>{/if}
      {/if}
    </p>
  </div>

  {#if view.shop.sets.length}
    <div class="sets">
      {#each view.shop.sets as set, i}
        <div>
          <span>Set {i + 1}</span>
          {#each set as tier (tier)}<i style:background={soulOf(tier)!.colour} title={soulOf(tier)!.name}></i>{/each}
          <button disabled={!set.length} onclick={() => bring(i)}>Use</button>
          <button disabled={!offered.length} title="Save the offered souls" onclick={() => act((s) => saveSoulSet(s, i))}>Save</button>
        </div>
      {/each}
    </div>
  {/if}

  {#each SOULS as soul, i (soul.tier)}
    {const at = $derived(cardPlace(i))}
    {const mine = $derived(owned.includes(soul.tier))}
    {const on = $derived(offered.includes(soul.tier))}
    <button
      class={['soul', { mine, on, full: mine && !on && offered.length >= places }]}
      style:--soul={soul.colour}
      style:left={share(at.x)}
      style:top={share(at.y)}
      style:width={share(at.w)}
      style:height={share(at.h)}
      disabled={!mine}
      aria-pressed={on}
      title={!mine ? '' : on ? 'Take it back' : offered.length >= places ? 'The chalice is full: take a soul back first' : 'Offer it'}
      onclick={() => toggle(soul.tier)}
    >
      {#if mine}
        <b>{soul.name}</b>
        <small>{soul.boss}{#if on}<em> · offered</em>{/if}</small>
        <span>{soulText(soul.tier, offered)}</span>
      {:else}
        <b>???</b>
        <small>Sealed</small>
        <span>Clear the dungeon of floor {soul.tier}.</span>
      {/if}
    </button>
  {/each}

  <!-- The flames in the chalice can be clicked too. -->
  {#each offered as tier, place (tier)}
    {const at = $derived(chalicePlace(place, width, height))}
    <button class="burning" style:left="{at.x - at.w / 2}px" style:top="{at.foot - at.h}px" style:width="{at.w}px" style:height="{at.h * 0.85}px" title="{soulOf(tier)!.name}: take it back" aria-label="Take back {soulOf(tier)!.name}" onclick={() => toggle(tier)}></button>
  {/each}
</div>

<style>
  .altar {
    position: relative; isolation: isolate; overflow: hidden; height: calc(100vh - 7rem); min-height: 34rem; container-type: size;
    border: 4px solid #4a3390; box-shadow: 0 0 0 4px #0d0820;
  }
  .sets { position: absolute; top: calc(1.5cqh + 7rem); left: 30%; right: 30%; display: flex; justify-content: center; gap: 1rem; }
  .sets > div { display: flex; align-items: center; gap: 0.4rem; padding: 0.3rem 0.6rem; background: #0d0a1ce6; border: 2px solid #3a3060; }
  .sets i { width: 0.8rem; height: 0.8rem; }
  canvas { position: absolute; z-index: -1; inset: 0; width: 100%; height: 100%; }
  .title { position: absolute; top: 1.5cqh; left: 25%; right: 25%; text-align: center; pointer-events: none; }
  h2 { margin: 0; font-size: clamp(2rem, 7cqh, 4.5rem); line-height: 1; letter-spacing: 0.25em; margin-right: -0.25em; text-transform: uppercase; font-weight: 400; color: #e4d4ff; text-shadow: 0 4px 0 #2a1458, 0 6px 0 #0d0820; }
  .title p { margin: 0.6rem 0 0; color: #c8b4f0; text-shadow: 0 2px 4px #000; }

  /* The flame at the left of each card is painted on the canvas behind it. */
  :global(#app) .altar .soul {
    position: absolute; display: flex; flex-direction: column; justify-content: center; align-items: flex-start; gap: 0.1rem; overflow: hidden;
    padding: 0 0.8rem 0 11.5cqh; text-align: left; background: linear-gradient(90deg, #0d0a1c40 10.5cqh, #0d0a1ce6 11.5cqh); border: 2px solid #3a3060; border-image: none; border-radius: 4px; color: var(--text); line-height: 1.15;
  }
  .soul b { font-size: max(1.15rem, 2.3cqh); font-weight: 400; color: var(--soul); }
  .soul small { font-size: max(0.9rem, 1.45cqh); color: #a79cc8; }
  .soul em { color: var(--gold); font-style: normal; }
  .soul span { font-size: max(0.95rem, 1.65cqh); }
  :global(#app) .altar .soul.mine { cursor: pointer; }
  :global(#app) .altar .soul.mine:hover:not(.full) { border-color: var(--soul); }
  :global(#app) .altar .soul.on { border-color: var(--soul); box-shadow: inset 0 0 0 2px var(--soul), 0 0 1.4rem -0.3rem var(--soul); }
  :global(#app) .altar .soul.full { cursor: default; }
  :global(#app) .altar .soul:disabled { opacity: 0.8; cursor: default; }
  .soul:disabled b, .soul:disabled span { color: #6e678c; }
  :global(#app) .altar .burning { position: absolute; padding: 0; background: none; border: 0; border-image: none; box-shadow: none; cursor: pointer; }
</style>
