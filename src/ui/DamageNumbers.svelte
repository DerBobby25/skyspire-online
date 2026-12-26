<script lang="ts" module>
  import type { HitEvent } from '../game/state';
  /** `x` is in percent of the width; `y` is where between the lowest and the highest place it starts, 0 to 1. */
  export type Float = HitEvent & { key: number; x: number; y: number };
</script>

<script lang="ts">
  import '@fontsource/jersey-10/latin-400.css';
  import { formatRate } from '../game/format';

  let { floats, done }: { floats: Float[]; done: (key: number) => void } = $props();
</script>

<div class="layer" aria-hidden="true">
  {#each floats as f (f.key)}
    <span data-timer class={[f.target, f.kind, { crit: f.crit }]} style:left="{f.x}%" style:--y={f.y} onanimationend={(e) => e.target === e.currentTarget && done(f.key)}>
      {#if f.kind === 'miss'}MISS{:else if f.kind === 'overkill'}OVERKILL ×{f.amount.toNumber()}{:else}{f.kind === 'heal' ? '+' : f.target === 'hero' ? '−' : ''}{formatRate(f.amount)}{/if}
    </span>
  {/each}
</div>

<style>
  .layer { position: absolute; inset: 0; pointer-events: none; }
  span {
    position: absolute; translate: -50% 0; white-space: nowrap; line-height: 1;
    /* A pixel font, to go with the art. It has one weight only, so none is made up for it. */
    font-family: 'Jersey 10', system-ui, sans-serif; font-weight: 400;
    /* A hard dark outline, a step to every side, keeps the numbers readable on any monster or scenery. */
    --edge: #0a0612;
    text-shadow:
      -0.07em -0.07em 0 var(--edge), 0 -0.07em 0 var(--edge), 0.07em -0.07em 0 var(--edge), -0.07em 0 0 var(--edge),
      0.07em 0 0 var(--edge), -0.07em 0.07em 0 var(--edge), 0 0.07em 0 var(--edge), 0.07em 0.07em 0 var(--edge), 0 0.16em 0 #0008;
    animation: rise 1.1s ease-out forwards;
  }
  .enemy { bottom: calc(2% + var(--y) * 42%); font-size: 1.25rem; color: #fff; z-index: 1; }
  /* A critical hit stands out by colour and size alone: with fast attacks many are on screen at once. */
  .enemy.crit { font-size: 1.55rem; color: #ffc933; z-index: 2; }
  .hero { font-size: 1.1rem; bottom: calc(var(--y) * 18%); color: #ff4054; }
  .hero.heal { color: #52f08f; }
  span.miss { color: #c4d0ee; font-size: 1.05rem; }
  span.overkill { bottom: 60%; font-size: 1.2rem; letter-spacing: 0.1em; color: #ff8a3d; }
  /* Misses, healing and notices just float up. */
  @keyframes rise {
    0% { transform: scale(1.35); }
    15% { transform: translateY(-8px) scale(1); }
    65% { opacity: 1; }
    100% { transform: translateY(-64px); opacity: 0; }
  }
  /* Damage slams in, in step with the health bar: white and oversized for four frames, then a
     short rattle where it landed before it drifts away. */
  span.damage { animation-name: slam; animation-timing-function: linear; }
  @keyframes slam {
    0% { transform: scale(2.1); filter: brightness(6); }
    4% { transform: scale(0.85) translate(-6px, 3px); filter: brightness(6); }
    6% { transform: scale(1.1) translate(6px, -3px); filter: brightness(6); }
    7% { filter: brightness(1); }
    10% { transform: translate(-4px, 2px); }
    13% { transform: translate(2px, -1px); }
    16% { transform: none; }
    40% { transform: translateY(-10px); }
    65% { opacity: 1; }
    100% { transform: translateY(-58px); opacity: 0; }
  }
  @media (prefers-reduced-motion: reduce) { span.damage { animation-name: rise; } }
  :global(:root[data-motion='reduced']) span.damage { animation-name: rise; animation-timing-function: ease-out; }
  /* Minimal: it still rises, or numbers would pile up and hide each other, but without swelling or slamming. */
  :global(:root[data-motion='minimal']) span { animation: drift 1.1s linear forwards; }
  @keyframes drift {
    65% { opacity: 1; }
    100% { transform: translateY(-64px); opacity: 0; }
  }
</style>
