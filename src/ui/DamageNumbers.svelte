<script lang="ts" module>
  import type { HitEvent } from '../game/state';
  export type Float = HitEvent & { key: number; x: number };
</script>

<script lang="ts">
  import { formatRate } from '../game/format';

  // Little stars around a critical hit: left and top in percent of the number, size in em, delay in seconds.
  const STARS = [
    [0, 18, 0.34, 0], [22, -4, 0.24, 0.2], [66, -2, 0.38, 0.35], [99, 14, 0.28, 0.1],
    [100, 74, 0.34, 0.45], [72, 92, 0.24, 0.15], [28, 90, 0.3, 0.3], [0, 68, 0.22, 0.5],
  ];

  let { floats, done }: { floats: Float[]; done: (key: number) => void } = $props();
</script>

<div class="layer" aria-hidden="true">
  {#each floats as f (f.key)}
    <span class={[f.target, f.kind, { crit: f.crit }]} style:left="{f.x}%" onanimationend={(e) => e.target === e.currentTarget && done(f.key)}>
      {#if f.kind === 'miss'}MISS{:else if f.kind === 'overkill'}OVERKILL ×{f.amount.toNumber()}{:else if f.crit && f.target === 'enemy'}{const text = $derived(formatRate(f.amount))}{text}<b>{text}</b>{#each STARS as [x, y, size, delay]}<i style:left="{x}%" style:top="{y}%" style:font-size="{size}em" style:animation-delay="{delay}s">✦</i>{/each}{:else}{f.kind === 'heal' ? '+' : f.target === 'hero' ? '−' : ''}{formatRate(f.amount)}{/if}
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
  .enemy.crit { font-size: 2rem; font-style: italic; color: #0a0612; z-index: 2; animation-name: burst; animation-duration: 1.3s; animation-timing-function: linear; }
  /* A critical hit runs a colour gradient through the number. It lies on top of the outlined copy,
     because text filled with a background cannot carry an outline of its own. */
  .enemy.crit b {
    /* Wider than the number: italic glyphs lean past it, and the gradient only paints inside the box. */
    position: absolute; inset: 0 -0.35em; padding: 0 0.35em; font-weight: inherit; -webkit-text-stroke: 0; text-shadow: none;
    background: linear-gradient(100deg, #fff3a0, #ffd21f, #ff7a1a, #ff2d6f, #ff7a1a, #ffd21f, #fff3a0) 0 0 / 200% 100%;
    background-clip: text; color: transparent; animation: shimmer 0.6s linear infinite;
  }
  .enemy.crit i {
    position: absolute; translate: -50% -50%; line-height: 1; font-style: normal; color: #fff3a0; -webkit-text-stroke: 2px #0a0612;
    text-shadow: 0 0 6px #ffb000, 0 0 12px #ff7a1a; animation: twinkle 0.55s ease-in-out infinite alternate both;
  }
  /* A yellow shine behind the number that swells and dies away with it. */
  .enemy.crit::before {
    content: ''; position: absolute; z-index: -1; inset: -28% -12%; border-radius: 50%; pointer-events: none;
    background: radial-gradient(closest-side, #fff6a8f2, #ffd21fb0 35%, #ff9d0050 65%, transparent);
    animation: shine 1.3s ease-out forwards;
  }
  @keyframes shine { 0% { transform: scale(0.3); opacity: 0; } 12% { transform: scale(1.25); opacity: 1; } 40% { transform: scale(1); opacity: 0.85; } 100% { transform: scale(0.8); opacity: 0; } }
  @keyframes twinkle { from { transform: scale(0.35) rotate(-30deg); opacity: 0.4; } to { transform: scale(1.25) rotate(40deg); } }
  @keyframes shimmer { to { background-position: -200% 0; } }
  @media (prefers-reduced-motion: reduce) { .enemy.crit b, .enemy.crit i, .enemy.crit::before { animation: none; } }
  .hero { font-size: 1rem; bottom: 0; color: #ff4054; }
  .hero.heal { color: #52f08f; }
  span.miss { color: #c4d0ee; font-size: 0.95rem; font-weight: 800; }
  span.overkill { bottom: 60%; font-size: 1rem; letter-spacing: 0.1em; color: #ff8a3d; }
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
  @keyframes burst {
    0% { transform: scale(3); filter: brightness(6); }
    4% { transform: scale(0.85) translate(-11px, 6px) rotate(-7deg); filter: brightness(6); }
    7% { transform: scale(1.4) translate(10px, -5px) rotate(5deg); filter: brightness(1); }
    10% { transform: scale(1.2) translate(-8px, 3px) rotate(-3deg); }
    13% { transform: scale(1.25) translate(5px, -2px) rotate(2deg); }
    17% { transform: scale(1.2); }
    40% { transform: translateY(-16px) scale(1); }
    70% { opacity: 1; }
    100% { transform: translateY(-70px); opacity: 0; }
  }
  @media (prefers-reduced-motion: reduce) { span.damage, .enemy.crit { animation-name: rise; } }
</style>
