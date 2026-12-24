<script lang="ts" module>
  import type { HitEvent } from '../game/state';
  export type Float = HitEvent & { key: number; x: number };
</script>

<script lang="ts">
  import { formatRate } from '../game/format';
  import { RARITIES } from '../game/relics';

  let { floats, done }: { floats: Float[]; done: (key: number) => void } = $props();
</script>

<div class="layer" aria-hidden="true">
  {#each floats as f (f.key)}
    <span class={[f.target, f.kind, { crit: f.crit }]} style:left="{f.x}%" style:color={f.kind === 'relic' ? RARITIES[f.amount.toNumber()]!.color : null} onanimationend={(e) => e.target === e.currentTarget && done(f.key)}>
      {#if f.kind === 'miss'}MISS{:else if f.kind === 'overkill'}OVERKILL ×{f.amount.toNumber()}{:else if f.kind === 'relic'}{RARITIES[f.amount.toNumber()]!.name} relic!{:else if f.crit && f.target === 'enemy'}{const text = $derived(formatRate(f.amount))}{text}<b>{text}</b>{:else}{f.kind === 'heal' ? '+' : f.target === 'hero' ? '−' : ''}{formatRate(f.amount)}{/if}
    </span>
  {/each}
</div>

<style>
  .layer { position: absolute; inset: 0; pointer-events: none; }
  span {
    position: absolute; bottom: 20%; translate: -50% 0; white-space: nowrap; font-weight: 900; font-variant-numeric: tabular-nums;
    /* A thick dark outline drawn behind the letters keeps them readable on any monster or scenery. */
    -webkit-text-stroke: 0.2em #0a0612; paint-order: stroke fill;
    text-shadow: 0 3px 6px #000c; animation: rise 1.1s ease-out forwards;
  }
  .enemy { font-size: 1.2rem; color: #fff; z-index: 1; }
  .enemy.crit { font-size: 2rem; font-style: italic; color: #0a0612; z-index: 2; animation-name: burst; animation-duration: 1.3s; }
  /* A critical hit runs a colour gradient through the number. It lies on top of the outlined copy,
     because text filled with a background cannot carry an outline of its own. */
  .enemy.crit b {
    position: absolute; inset: 0; font-weight: inherit; -webkit-text-stroke: 0; text-shadow: none;
    background: linear-gradient(100deg, #fff3a0, #ffd21f, #ff7a1a, #ff2d6f, #ff7a1a, #ffd21f, #fff3a0) 0 0 / 200% 100%;
    background-clip: text; color: transparent; animation: shimmer 0.6s linear infinite;
  }
  @keyframes shimmer { to { background-position: -200% 0; } }
  @media (prefers-reduced-motion: reduce) { .enemy.crit b { animation: none; } }
  .hero { font-size: 1rem; bottom: 0; color: #ff4054; }
  .hero.heal { color: #52f08f; }
  span.miss { color: #c4d0ee; font-size: 0.95rem; font-weight: 800; }
  span.overkill { bottom: 60%; font-size: 1rem; letter-spacing: 0.1em; color: #ff8a3d; }
  span.relic { bottom: 45%; font-size: 1.1rem; animation-duration: 1.8s; }
  @keyframes rise {
    0% { transform: scale(1.35); }
    15% { transform: translateY(-8px) scale(1); }
    65% { opacity: 1; }
    100% { transform: translateY(-64px); opacity: 0; }
  }
  @keyframes burst {
    0% { transform: scale(0.5); }
    20% { transform: scale(1.4) translateY(-10px); opacity: 1; }
    40% { transform: scale(1) translateY(-20px); opacity: 1; }
    70% { opacity: 1; }
    100% { transform: translateY(-70px); opacity: 0; }
  }
</style>
