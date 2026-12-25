<!-- A cut-out of the endless tower: every storey the hero has reached, to scroll through and to jump between. -->
<script lang="ts">
  import { preloadFloor } from './preload';
  import { goToFloor } from '../game/engine';
  import { floorInfo } from '../game/floors';
  import { unlockedTiers } from '../game/dungeon';
  import type { GameState } from '../game/state';
  import Icon from './Icon.svelte';

  let { view, act }: { view: GameState; act: (action: (s: GameState) => unknown) => void } = $props();

  /** Height of a storey in pixels. */
  const ROW = 40;
  const SPARE = 4;

  let floor = $derived(view.floor);
  let highest = $derived(view.highestFloor);
  let gates = $derived(new Set(unlockedTiers(highest)));

  let scroller: HTMLDivElement;
  let height = $state(0);
  let scrolled = $state(0);

  // The tower is endless, so only the storeys in sight exist on the page. The highest one is on top.
  let first = $derived(Math.max(0, Math.min(highest - 1, Math.floor(scrolled / ROW) - SPARE)));
  let count = $derived(Math.min(highest - first, Math.ceil(height / ROW) + 2 * SPARE));
  let floors = $derived(Array.from({ length: count }, (_, i) => highest - first - i));

  // Bring the hero back into view when they change floors; scrolling around in between is left alone.
  $effect(() => {
    if (!height) return;
    scroller.scrollTop = (highest - floor) * ROW - (height - ROW) / 2;
    scrolled = scroller.scrollTop;
  });
</script>

<div class="sky" title="The tower never ends">∞</div>
<div class="tower" bind:this={scroller} bind:clientHeight={height} onscroll={() => (scrolled = scroller.scrollTop)}>
  <div class="storeys" style:height="{highest * ROW}px">
    {#each floors as n (n)}
      <button
        class={{ here: n === floor, frontier: n === highest }}
        style:top="{(highest - n) * ROW}px"
        style:height="{ROW}px"
        style:--storey={floorInfo(n).color}
        title="Floor {n} · {floorInfo(n).theme}{gates.has(n) ? ' · opens a dungeon' : ''}"
        onpointerenter={() => preloadFloor(n)}
        onclick={() => act((s) => goToFloor(s, n))}
      >
        <span class="mark">
          {#if n === floor}<Icon name="hero" />{:else if n === highest}<Icon name="crown" />{/if}
        </span>
        <b>{n}</b>
        <span class="mark gate">{#if gates.has(n)}<Icon name="gate" />{/if}</span>
      </button>
    {/each}
  </div>
</div>
<div class="ground">Entrance</div>

<style>
  .sky { text-align: center; color: var(--muted); font-size: 1.6rem; line-height: 1; text-shadow: 0 0 12px var(--accent); }
  .tower { flex: 1; min-height: 0; display: flex; flex-direction: column; overflow-y: auto; scrollbar-width: thin; scrollbar-color: #3b4a78 transparent; border-inline: 4px solid #2b3658; }
  /* A short tower stands on the ground. */
  .storeys { position: relative; flex-shrink: 0; margin-top: auto; }
  button {
    position: absolute; left: 0; right: 0; display: flex; align-items: center; justify-content: space-between; gap: 0.1rem; padding: 0 0.15rem;
    border: 0; border-radius: 0; border-bottom: 2px solid #0b1020; font-size: 0.8rem; overflow: hidden;
    background: color-mix(in srgb, var(--storey) 24%, #141b30);
  }
  button:hover:not(:disabled) { background: color-mix(in srgb, var(--storey) 45%, #141b30); }
  button.frontier { color: var(--gold); }
  button.here { background: color-mix(in srgb, var(--storey) 70%, #141b30); box-shadow: inset 0 0 0 2px #fff; color: #fff; }
  .mark { display: flex; width: 1.1em; justify-content: center; }
  .gate { color: #c79bff; }
  .ground { text-align: center; color: var(--muted); font-size: 0.7rem; border-top: 4px solid #2b3658; padding-top: 0.2rem; }
</style>
