<!-- The Aether shop: improve relics on the left, buy comforts on the right, the keeper in between. -->
<script lang="ts">
  import { aether, buyComfort, inventorySize, raiseLevel, raiseRarity, rerollEffect } from '../game/engine';
  import { formatStat } from '../game/format';
  import { effectValue, LEGENDARY, RARITIES, RELIC_STATS } from '../game/relics';
  import { COMFORTS, comfortPrice, LEVEL_PRICE, RARITY_PRICES, REROLL_PRICE } from '../game/shop';
  import type { GameState } from '../game/state';
  import { shopScene } from './gfx/shop/scene';
  import { stage } from './gfx/stage';
  import Icon from './Icon.svelte';
  import RelicCard from './RelicCard.svelte';
  import RelicSlot from './RelicSlot.svelte';
  import { play } from './sound';

  let { view, act }: { view: GameState; act: (change: (s: GameState) => unknown) => void } = $props();

  let bought = -Infinity;
  const scene = stage((time, width, height) => shopScene(bought, time, width, height));

  let have = $derived(aether(view));
  let relics = $derived([...view.equipped, ...view.inventory]);
  let groups = $derived([{ name: 'Equipped', relics: view.equipped }, { name: 'Inventory', relics: view.inventory }]);
  let chosen = $state<number | null>(null);
  let relic = $derived(relics.find((r) => r.id === chosen) ?? relics[0]);

  function buy(change: (s: GameState) => boolean) {
    act((s) => {
      if (!change(s)) return;
      bought = performance.now();
      play('buy');
    });
  }
</script>

<div class="shopfront">
  <canvas aria-hidden="true" {@attach scene}></canvas>

  <div class="title">
    <h2>Aether Shop</h2>
    <p><Icon name="aether" /> <b>{have}</b> Aether</p>
    <small>The first clear of a dungeon gives as much Aether as its floor.</small>
  </div>

  <section class="panel relics">
    <h3>Refine relics</h3>
    {#if !relic}
      <p class="none">You have no relics yet.</p>
    {:else}
      {#each groups as group (group.name)}
        <h4>{group.name}</h4>
        <div class={['pick', group.name.toLowerCase()]}>
          {#each group.relics as item (item.id)}
            <div class={{ chosen: item.id === relic.id }}>
              <RelicSlot relic={item} label="{group.name} relic" onpick={() => (chosen = item.id)} ondrag={() => {}} ondropped={() => {}} onhover={() => {}} />
            </div>
          {:else}
            <span class="none">None.</span>
          {/each}
        </div>
      {/each}
      <RelicCard {relic} hint={view.equipped.includes(relic) ? 'Equipped' : `In the inventory (${view.inventory.length} / ${inventorySize(view)})`} />
      <div class="services">
        {#each relic.effects as effect, i (effect.stat)}
          <button disabled={have < REROLL_PRICE} onclick={() => buy((s) => rerollEffect(s, relic!.id, i))}>
            <span>Reroll +{formatStat(effectValue(relic, effect))}{RELIC_STATS[effect.stat].percent ? '%' : ''} {RELIC_STATS[effect.stat].label}</span>
            <b><Icon name="aether" /> {REROLL_PRICE}</b>
          </button>
        {/each}
        {#if relic.level < view.highestFloor}
          <button disabled={have < LEVEL_PRICE} onclick={() => buy((s) => raiseLevel(s, relic!.id))}>
            <span>Raise to level {view.highestFloor}</span><b><Icon name="aether" /> {LEVEL_PRICE}</b>
          </button>
        {/if}
        {#if relic.rarity < LEGENDARY}
          <button disabled={have < RARITY_PRICES[relic.rarity]!} onclick={() => buy((s) => raiseRarity(s, relic!.id))}>
            <span>Make it <em style:color={RARITIES[relic.rarity + 1]!.color}>{RARITIES[relic.rarity + 1]!.name}</em></span><b><Icon name="aether" /> {RARITY_PRICES[relic.rarity]}</b>
          </button>
        {/if}
      </div>
    {/if}
  </section>

  <section class="panel comforts">
    <h3>Comforts</h3>
    {#each COMFORTS as comfort (comfort.id)}
      {const owned = $derived(view.shop.owned[comfort.id])}
      {const price = $derived(comfortPrice(view.shop, comfort.id))}
      <div class={['comfort', { done: price === undefined }]}>
        <div>
          <b>{comfort.name}{#if comfort.prices.length > 1}<small> {owned} / {comfort.prices.length}</small>{/if}</b>
          <span>{comfort.text(Math.min(owned, comfort.prices.length - 1))}</span>
        </div>
        {#if price === undefined}
          <i>Owned</i>
        {:else}
          <button disabled={have < price} onclick={() => buy((s) => buyComfort(s, comfort.id))} aria-label="Buy {comfort.name} for {price} Aether"><Icon name="aether" /> {price}</button>
        {/if}
      </div>
    {/each}
  </section>
</div>

<style>
  .shopfront {
    position: relative; isolation: isolate; overflow: hidden; height: calc(100vh - 7rem); min-height: 34rem; container-type: size;
    border: 4px solid #1d6a70; box-shadow: 0 0 0 4px #06181c;
  }
  canvas { position: absolute; z-index: -1; inset: 0; width: 100%; height: 100%; }
  .title { position: absolute; top: 11cqh; left: 33%; right: 33%; text-align: center; pointer-events: none; text-shadow: 0 2px 4px #000; }
  h2 { margin: 0; font-size: clamp(1.8rem, 6cqh, 4rem); line-height: 1; letter-spacing: 0.2em; margin-right: -0.2em; text-transform: uppercase; font-weight: 400; color: #d8fff6; text-shadow: 0 4px 0 #0b5566, 0 6px 0 #04202a; }
  .title p { margin: 0.6rem 0 0.1rem; font-size: max(1.2rem, 2.6cqh); color: #8affe8; }
  .title small { color: #b8dcd8; }
  .panel {
    position: absolute; top: 2cqh; bottom: 2cqh; width: 31%; box-sizing: border-box; overflow: auto; display: flex; flex-direction: column; gap: 0.6rem;
    padding: 0.8rem; background: #071418ee; border: 2px solid #2a6e72; border-radius: 4px;
  }
  .relics { left: 1%; }
  .comforts { right: 1%; }
  .panel > :global(*) { flex: none; }
  h3 { margin: 0; font-size: 1.4rem; font-weight: 400; color: #8affe8; }
  .none { color: var(--muted); }
  .pick { display: grid; grid-template-columns: repeat(auto-fill, minmax(4.3rem, 1fr)); gap: 4px; max-height: 30cqh; align-content: start; overflow: auto; padding: 4px; }
  .pick > div { border: 2px solid transparent; }
  h4 { margin: 0 0 -0.3rem; font-size: 1rem; font-weight: 400; color: #b8dcd8; }
  .pick.equipped { padding-bottom: 0.6rem; border-bottom: 2px solid #2a6e72; }
  .pick > .chosen { border-color: #8affe8; box-shadow: 0 0 10px #3fd0d8; }
  .services { display: flex; flex-direction: column; gap: 0.35rem; }
  .services button { display: flex; justify-content: space-between; gap: 0.6rem; text-align: left; }
  .services em { font-style: normal; }
  .services b, .comfort button { color: #8affe8; white-space: nowrap; }
  .comfort { display: flex; align-items: center; justify-content: space-between; gap: 0.8rem; padding: 0.6rem 0.7rem; border: 2px solid #1f484e; background: #0c2026; }
  .comfort b { display: block; font-size: 1.15rem; font-weight: 400; }
  .comfort small { color: var(--muted); margin-left: 0.3rem; }
  .comfort span { font-size: 0.95rem; color: #b8dcd8; }
  .comfort button { flex: none; min-width: 4.5rem; }
  .comfort i { color: var(--gold); font-style: normal; }
  .comfort.done { border-color: #6a5418; }
</style>
