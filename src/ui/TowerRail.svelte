<!-- A cut-out of the endless tower: the storeys around the hero, to see and to jump between them. -->
<script lang="ts">
  import { goToFloor } from '../game/engine';
  import { floorInfo } from '../game/floors';
  import { unlockedTiers, nextTier } from '../game/dungeon';
  import type { GameState } from '../game/state';
  import Icon from './Icon.svelte';

  let { view, act }: { view: GameState; act: (action: (s: GameState) => unknown) => void } = $props();

  const SHOWN = 16;

  // The hero stays in view, with a few locked storeys above the highest one.
  let top = $derived(Math.max(SHOWN, Math.min(view.highestFloor + 3, view.floor + SHOWN / 2)));
  let floors = $derived(Array.from({ length: SHOWN }, (_, i) => top - i));
  let gates = $derived(new Set([...unlockedTiers(view.highestFloor), nextTier(view.highestFloor)]));
</script>

<div class="sky" title="The tower never ends">∞</div>
<div class="tower">
  {#each floors as floor (floor)}
    {const locked = $derived(floor > view.highestFloor)}
    <button
      class={{ here: floor === view.floor, locked, frontier: floor === view.highestFloor }}
      style:--storey={floorInfo(floor).color}
      disabled={locked}
      title="Floor {floor} · {floorInfo(floor).theme}{gates.has(floor) ? ' · opens a dungeon' : ''}"
      onclick={() => act((s) => goToFloor(s, floor))}
    >
      <span class="mark">
        {#if floor === view.floor}<Icon name="hero" />{:else if floor === view.highestFloor}<Icon name="crown" />{:else if locked}<Icon name="lock" size="0.9em" />{/if}
      </span>
      <b>{floor}</b>
      <span class="mark gate">{#if gates.has(floor)}<Icon name="gate" />{/if}</span>
    </button>
  {/each}
</div>
<div class="ground">{floors.at(-1)! > 1 ? '⋮' : 'Entrance'}</div>

<style>
  .sky { text-align: center; color: var(--muted); font-size: 1.6rem; line-height: 1; text-shadow: 0 0 12px var(--accent); }
  .tower { flex: 1; min-height: 0; display: flex; flex-direction: column; border-inline: 4px solid #2b3658; }
  button {
    flex: 1; min-height: 0; display: flex; align-items: center; justify-content: space-between; gap: 0.1rem; padding: 0 0.25rem;
    border: 0; border-radius: 0; border-bottom: 2px solid #0b1020; font-size: 0.8rem; overflow: hidden;
    background: color-mix(in srgb, var(--storey) 24%, #141b30);
  }
  button:hover:not(:disabled) { background: color-mix(in srgb, var(--storey) 45%, #141b30); }
  button.locked { background: #111626; color: var(--muted); opacity: 0.6; }
  button.frontier { color: var(--gold); }
  button.here { background: color-mix(in srgb, var(--storey) 70%, #141b30); box-shadow: inset 0 0 0 2px #fff; color: #fff; }
  .mark { display: flex; width: 1.1em; justify-content: center; }
  .gate { color: #c79bff; }
  .ground { text-align: center; color: var(--muted); font-size: 0.7rem; border-top: 4px solid #2b3658; padding-top: 0.2rem; }
</style>
