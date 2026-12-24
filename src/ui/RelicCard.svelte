<script lang="ts">
  import { format, formatStat } from '../game/format';
  import { RARITIES, RELIC_STATS, effectValue, sellPrice, type Relic } from '../game/relics';
  import { skillDef } from '../game/skills';
  import RelicMark from './RelicMark.svelte';

  let { relic, hint }: { relic: Relic; hint: string } = $props();
  let rarity = $derived(RARITIES[relic.rarity]!);
</script>

<div class={['card', `tier-${relic.rarity}`]} style:--rarity={rarity.color}>
  <b class="rarity-{relic.rarity}">{relic.name}</b>
  <small class="tier">{rarity.name} · Lv {relic.level}</small>
  {#each relic.effects as effect (effect.stat)}
    <span class="line"><RelicMark stat={effect.stat} />+{formatStat(effectValue(relic, effect))}{RELIC_STATS[effect.stat].percent ? '%' : ''} {RELIC_STATS[effect.stat].label}</span>
  {/each}
  {#if relic.skill}
    <span class="line skill"><RelicMark skill={relic.skill} />+{rarity.skillRanks} {skillDef(relic.skill)?.name}</span>
  {/if}
  <small class="price">Sells for ◈ {format(sellPrice(relic))}</small>
  <small>{hint}</small>
</div>

<style>
  .card { border: 2px solid var(--rarity); border-radius: 6px; padding: 0.5rem 0.7rem; background: #0a0f1ff5; box-shadow: 0 6px 20px #000a; }
  b { display: block; color: var(--rarity); }
  /* The two rarest have their name in a gradient, only as wide as the text so both colours show. */
  b.rarity-3, b.rarity-4 { width: fit-content; background: linear-gradient(100deg, var(--from), var(--to)); background-clip: text; color: transparent; }
  .rarity-3 { --from: #e6ccff; --to: #9a62f0; }
  /* Legendary: the colours keep running through the name, like on a critical hit but calmer. */
  b.rarity-4 {
    background: linear-gradient(100deg, #ffd35a, #ff8a1f, #ff3b30, #ff8a1f, #ffd35a) 0 0 / 200% 100%;
    background-clip: text; animation: shimmer 2.4s linear infinite;
  }
  /* Mythic: a running rainbow through the name, the rarity and the frame. */
  .tier-5 {
    --rainbow: linear-gradient(100deg, #ff3b5c, #ffb52e, #fff15a, #5fff7a, #35c8ff, #b56bff, #ff3b5c);
    border-color: transparent;
    background: linear-gradient(#0a0f1ff5, #0a0f1ff5) padding-box, var(--rainbow) 0 0 / 200% 100% border-box;
    animation: shimmer 2s linear infinite; box-shadow: 0 0 16px #ff4fa380, 0 0 28px #35c8ff50, 0 6px 20px #000a;
  }
  .tier-5 b, .tier-5 .tier {
    width: fit-content; background: var(--rainbow) 0 0 / 200% 100%; background-clip: text; color: transparent;
    animation: shimmer 1.6s linear infinite;
  }
  .tier-5 b { font-size: 1.1rem; }
  .tier-5 .tier { font-weight: 800; letter-spacing: 0.06em; }
  @media (prefers-reduced-motion: reduce) { .tier-5, .tier-5 b, .tier-5 .tier { animation: none; } }
  @keyframes shimmer { to { background-position: -200% 0; } }
  @media (prefers-reduced-motion: reduce) { b.rarity-4 { animation: none; } }
  .line { display: flex; align-items: center; gap: 0.4rem; font-size: 0.85rem; line-height: 1.6; }
  small { display: block; color: var(--muted); }
  .skill { color: #6ee7a0; }
  .price { color: var(--gold); margin-top: 0.3rem; }
</style>
