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
    <span class={[f.target, f.kind, { crit: f.crit }]} style:left="{f.x}%" style:color={f.kind === 'relic' ? RARITIES[f.amount.toNumber()]!.color : null} onanimationend={() => done(f.key)}>
      {#if f.kind === 'miss'}MISS{:else if f.kind === 'overkill'}OVERKILL ×{f.amount.toNumber()}{:else if f.kind === 'relic'}{RARITIES[f.amount.toNumber()]!.name} relic!{:else}{f.kind === 'heal' ? '+' : f.target === 'hero' ? '−' : ''}{formatRate(f.amount)}{f.crit ? '!' : ''}{/if}
    </span>
  {/each}
</div>

<style>
  .layer { position: absolute; inset: 0; pointer-events: none; }
  span {
    position: absolute; bottom: 20%; translate: -50% 0; white-space: nowrap; font-weight: 700;
    text-shadow: 0 0 3px #000, 0 2px 2px #000; animation: rise 0.9s ease-out forwards;
  }
  .enemy { font-size: 1.2rem; color: #fff; }
  .enemy.crit { font-size: 2rem; font-style: italic; color: var(--gold); animation-name: burst; animation-duration: 1.2s; }
  .hero { font-size: 1rem; bottom: 0; color: #ff6b7d; }
  .hero.heal { color: #6ee7a0; }
  span.miss { color: #9aa6c4; font-size: 0.95rem; font-weight: 600; }
  span.overkill { bottom: 60%; font-size: 1rem; letter-spacing: 0.1em; color: #ff8a5b; }
  span.relic { bottom: 45%; font-size: 1.1rem; animation-duration: 1.8s; }
  @keyframes rise {
    to { transform: translateY(-60px); opacity: 0; }
  }
  @keyframes burst {
    0% { transform: scale(0.5); }
    20% { transform: scale(1.4) translateY(-10px); opacity: 1; }
    40% { transform: scale(1) translateY(-20px); opacity: 1; }
    100% { transform: translateY(-70px); opacity: 0; }
  }
</style>
