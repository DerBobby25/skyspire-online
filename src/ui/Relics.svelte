<script lang="ts">
  import { equipRelic, inventorySize, moveRelic, sellRelic, sortInventory, unequipRelic } from '../game/engine';
  import { format } from '../game/format';
  import { LEGENDARY, RARITIES, RELIC_SLOTS, sellPrice } from '../game/relics';
  import type { GameState } from '../game/state';
  import RelicCard from './RelicCard.svelte';
  import RelicSlot from './RelicSlot.svelte';

  let { view, act }: { view: GameState; act: (action: (s: GameState) => unknown) => void } = $props();

  const TOOLTIP_WIDTH = 230;
  const TOOLTIP_HEIGHT = 200;

  let dragged = $state<number | null>(null);
  let hovered = $state<{ id: number; x: number; y: number } | null>(null);
  let message = $state('');
  let overShop = $state(false);

  let bySlot = $derived(new Map(view.inventory.map((r) => [r.slot, r])));
  let equippedIds = $derived(new Set(view.equipped.map((r) => r.id)));
  let tip = $derived([...view.equipped, ...view.inventory].find((r) => r.id === hovered?.id));
  let size = $derived(inventorySize(view));
  let sellable = $derived(view.inventory.find((r) => r.id === dragged));

  function hover(id: number | null, element?: HTMLElement) {
    if (id === null || !element) {
      hovered = null;
      return;
    }
    // Beside the slot, and kept on screen.
    const box = element.getBoundingClientRect();
    hovered = {
      id,
      // To the right where there is no room on the left.
      x: box.left > TOOLTIP_WIDTH + 16 ? box.left - TOOLTIP_WIDTH - 8 : box.right + 8,
      y: Math.max(8, Math.min(box.top, window.innerHeight - TOOLTIP_HEIGHT)),
    };
  }

  /** Shift-click moves a relic between inventory and equipment, Ctrl-click sells it. */
  function pick(event: MouseEvent, id: number | undefined) {
    if (id === undefined) return;
    message = '';
    const equipped = equippedIds.has(id);
    if (event.ctrlKey || event.metaKey) {
      if (equipped) message = 'Take it off before selling.';
      else act((s) => sellRelic(s, id));
    } else if (event.shiftKey) {
      if (equipped) {
        if (view.inventory.length >= size) message = 'Your inventory is full.';
        else act((s) => unequipRelic(s, id));
      } else if (view.equipped.length >= RELIC_SLOTS) message = 'All slots are full. Drag onto a relic to swap.';
      else act((s) => equipRelic(s, id));
    } else return;
    hovered = null;
  }

  function dropOnEquipment(targetId: number | undefined) {
    const id = dragged;
    dragged = null;
    message = '';
    if (id !== null && !equippedIds.has(id)) act((s) => equipRelic(s, id, targetId));
  }

  function dropOnInventory(slot: number) {
    const id = dragged;
    dragged = null;
    message = '';
    if (id === null) return;
    if (equippedIds.has(id)) act((s) => unequipRelic(s, id, slot));
    else act((s) => moveRelic(s, id, slot));
  }

  function dropOnShop() {
    const id = dragged;
    dragged = null;
    overShop = false;
    if (id === null) return;
    if (equippedIds.has(id)) message = 'Take it off before selling.';
    else act((s) => sellRelic(s, id));
  }
</script>

<div class="layout">
<div class="column">
<h3>Relics · equipped {view.equipped.length} / {RELIC_SLOTS}</h3>
<div class="grid equipment">
  {#each { length: RELIC_SLOTS }, i}
    {@render slot(view.equipped[i], `Equipment slot ${i + 1}`, () => dropOnEquipment(view.equipped[i]?.id))}
  {/each}
</div>

</div>

<div class="column">
<div class="row">
  <h3>Inventory {view.inventory.length} / {size}</h3>
  <button onclick={() => act(sortInventory)}>Sort</button>
</div>
<div class="grid inventory">
  {#each { length: size }, i}
    {@render slot(bySlot.get(i), `Inventory slot ${i + 1}`, () => dropOnInventory(i))}
  {/each}
</div>

<div
  class={['shop', { active: overShop }]}
  role="region"
  aria-label="Sell: drop a relic here to sell it"
  ondragover={(e) => {
    e.preventDefault();
    overShop = true;
  }}
  ondragleave={() => (overShop = false)}
  ondrop={(e) => {
    e.preventDefault();
    dropOnShop();
  }}
>
  <b>Sell</b>
  <span>{sellable ? `Drop to sell for ◈ ${format(sellPrice(sellable))}` : 'Drag a relic here to sell it'}</span>
</div>

<small class="message">{message}</small>
<small>Shift-click: equip or take off · Ctrl-click: sell</small>

{#if view.shop.owned.autosell}
<label>
  Sell new drops automatically:
  <select value={view.autoSell} onchange={(e) => act((s) => (s.autoSell = Number(e.currentTarget.value)))}>
    <option value={-1}>never</option>
    {#each RARITIES.slice(0, LEGENDARY) as rarity, i (rarity.name)}
      <option value={i}>{rarity.name}{i ? ' and below' : ''}</option>
    {/each}
  </select>
</label>
{:else}
<small>Auto-sell is sold in the Shop.</small>
{/if}
</div>
</div>

{#if tip && hovered}
  <div class="tooltip" style:left="{hovered.x}px" style:top="{hovered.y}px" style:width="{TOOLTIP_WIDTH}px">
    <RelicCard relic={tip} hint={equippedIds.has(tip.id) ? 'Shift-click to take off' : 'Shift-click to equip, Ctrl-click to sell'} />
  </div>
{/if}

{#snippet slot(relic: GameState['inventory'][number] | undefined, label: string, ondropped: () => void)}
  <RelicSlot {relic} {label} {ondropped} onpick={(e) => pick(e, relic?.id)} ondrag={(id) => (dragged = id)} onhover={hover} />
{/snippet}

<style>
  h3 { margin: 0; font-size: 0.95rem; }
  /* As tall as the panel: what does not fit is scrolled within the inventory, so the rest stays in reach. */
  .layout { display: flex; flex-direction: column; gap: 0.8rem; height: 100%; }
  .column { display: flex; flex-direction: column; gap: 0.6rem; }
  .column:last-child { flex: 1; min-height: 0; }
  .column > :not(.inventory) { flex: none; }
  small { color: var(--muted); }
  label { font-size: 0.85rem; }
  select { font: inherit; background: #1d2a4d; color: var(--text); border: 1px solid var(--line); border-radius: 4px; }
  .row { display: flex; justify-content: space-between; align-items: center; }
  .grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 4px; padding: 6px; background: #1b2442; border: 1px solid var(--line); border-radius: 6px; user-select: none; }
  .shop { display: flex; flex-direction: column; align-items: center; padding: 0.7rem; border: 2px dashed var(--gold); border-radius: 6px; color: var(--gold); }
  .shop span { font-size: 0.85rem; }
  .shop.active { background: #ffd16622; }
  .message { min-height: 1.2em; color: var(--gold); }
  .tooltip { position: fixed; z-index: 20; pointer-events: none; text-align: left; }
  /* In its own narrow column the inventory goes below the equipped relics. */
  /* The inventory goes below the equipped relics, five wide, so both have slots of the same size. */
  /* Five wide, or fewer where the tiles would get too small for their signs. */
  .grid { grid-template-columns: repeat(auto-fill, minmax(max(4.3rem, (100% - 16px) / 5), 1fr)); }
  .inventory { flex: 0 1 auto; min-height: 11rem; overflow-y: auto; align-content: start; }
  /* Where the panel is as tall as its content, the inventory has a height of its own to scroll in. */
  @media (max-width: 1150px) { .inventory { max-height: 30rem; } }
  /* Capped, so the whole column fits the height of the panels beside it. */
  .grid { width: 100%; max-width: calc(26rem + var(--grow) * 0.65); align-self: center; }
</style>
