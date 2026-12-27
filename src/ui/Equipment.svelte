<script lang="ts">
  import Icon from './Icon.svelte';
  import { buyGear, buyMaxGear, gearCost, gearUnlocked, toggleAutoBuy } from '../game/engine';
  import { format } from '../game/format';
  import { GEAR, MILESTONE, gearName } from '../game/gear';
  import { AUTOBUY_SECONDS } from '../game/shop';
  import type { GameState } from '../game/state';
  import GearIcon from './GearIcon.svelte';

  let { view, act }: { view: GameState; act: (action: (s: GameState) => unknown) => void } = $props();
  const COLUMNS = 2;
</script>

<div class="row">
  <h3><Icon name="anvil" /> Equipment {#if !view.shop.owned.autobuy}<small>Shift-click buys 10</small>{/if}</h3>
  {#if view.shop.owned.autobuy}
    <label class="auto">
      <input type="checkbox" checked={!view.shop.paused} onchange={(e) => act((s) => (s.shop.paused = !e.currentTarget.checked))} />
      Auto-buy every {AUTOBUY_SECONDS[view.shop.owned.autobuy]}s
    </label>
  {/if}
  <button onclick={() => act(buyMaxGear)}>Buy max</button>
</div>

<div class="grid">
  {#each GEAR as item, i (item.id)}
    {const level = $derived(view.gear[item.id])}
    {const unlocked = $derived(gearUnlocked(view, item.id))}
    {const maxed = $derived(level >= item.max)}
    <div class="tile">
      <button
        disabled={!unlocked || maxed || view.coins.lt(gearCost(view, item.id))}
        onclick={(e) => act((s) => buyGear(s, item.id, e.shiftKey ? 10 : 1))}
      >
        <GearIcon id={item.id} />
        <span class="name">
          <b>{item.slot}</b>
          <span class="line">
            <small>{unlocked ? `+${level}` : `Floor ${item.unlockFloor}`}</small>
            {#if unlocked}
              <span class="price">{maxed ? 'Max' : `◈ ${format(gearCost(view, item.id))}`}</span>
            {/if}
          </span>
        </span>
      </button>
      {#if view.shop.owned.autobuy && unlocked}
        <input type="checkbox" aria-label="Auto-buy {item.slot}" title="Auto-buy {item.slot}" checked={!view.shop.skipped.includes(item.id)} onchange={() => act((s) => toggleAutoBuy(s, item.id))} />
      {/if}
      <div class={['tip', { end: i % COLUMNS === COLUMNS - 1 }]} role="tooltip">
        <b>{unlocked ? `${gearName(item.id, level)} +${level}` : item.slot}</b>
        {item.effect} per upgrade
        {#if !unlocked}
          <span>Unlocks on floor {item.unlockFloor}.</span>
        {:else if item.id === 'blade' || item.id === 'coat'}
          <span>Doubles again at +{(Math.floor(level / MILESTONE) + 1) * MILESTONE}.</span>
        {/if}
      </div>
    </div>
  {/each}
</div>

<style>
  .row { display: flex; justify-content: space-between; align-items: center; }
  h3 { margin: 0; font-size: 0.95rem; }
  h3 small { font-weight: normal; margin-left: 0.5rem; }
  small { color: var(--muted); }
  .auto { display: flex; align-items: center; gap: 0.3rem; margin-inline: auto; font-size: 0.85rem; cursor: pointer; }
  .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.4rem; }
  .tile { position: relative; }
  .tile > input { position: absolute; top: 4px; right: 4px; margin: 0; z-index: 2; cursor: pointer; }
  .tile > button { width: 100%; display: flex; align-items: center; gap: 0.5rem; padding: 0.35rem 0.5rem; text-align: left; }
  .name { flex: 1; min-width: 0; line-height: 1.2; }
  .name b { display: block; }
  .line { display: flex; justify-content: space-between; gap: 0.3rem; }
  .price { color: var(--gold); white-space: nowrap; font-size: 0.85rem; }
  .tip {
    display: none; position: absolute; z-index: 15; bottom: calc(100% + 6px); left: 0; width: 14rem; padding: 0.4rem 0.6rem;
    background: #0a0f1ffa; border: 1px solid var(--accent); border-radius: 6px; box-shadow: 0 6px 20px #000a;
    color: var(--muted); font-size: 0.8rem; pointer-events: none;
  }
  .tip.end { left: auto; right: 0; }
  .tip b, .tip span { display: block; }
  .tip b { color: var(--text); font-size: 0.85rem; }
  /* Not after a mouse click, so the tooltip does not stay in the way of what is under it. */
  .tile:hover .tip, .tile:has(:focus-visible) .tip { display: block; }
</style>
