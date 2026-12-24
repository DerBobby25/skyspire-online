<script lang="ts">
  import { format, formatStat } from '../game/format';
  import { RARITIES, RELIC_STATS, effectValue, sellPrice, type Relic } from '../game/relics';
  import { skillDef } from '../game/skills';

  let { relic, hint }: { relic: Relic; hint: string } = $props();
  let rarity = $derived(RARITIES[relic.rarity]!);
</script>

<div class="card" style:--rarity={rarity.color}>
  <b>{relic.name}</b>
  <small>{rarity.name} · Lv {relic.level}</small>
  {#each relic.effects as effect (effect.stat)}
    <span>+{formatStat(effectValue(relic, effect))}{RELIC_STATS[effect.stat].percent ? '%' : ''} {RELIC_STATS[effect.stat].label}</span>
  {/each}
  {#if relic.skill}
    <span class="skill">+{rarity.skillRanks} {skillDef(relic.skill)?.name}</span>
  {/if}
  <small class="price">Sells for ◈ {format(sellPrice(relic))}</small>
  <small>{hint}</small>
</div>

<style>
  .card { border: 2px solid var(--rarity); border-radius: 6px; padding: 0.5rem 0.7rem; background: #0a0f1ff5; box-shadow: 0 6px 20px #000a; }
  b { display: block; color: var(--rarity); }
  span { display: block; font-size: 0.85rem; }
  small { display: block; color: var(--muted); }
  .skill { color: #6ee7a0; }
  .price { color: var(--gold); margin-top: 0.3rem; }
</style>
