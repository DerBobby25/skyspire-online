<!-- The shockwaves a summit boss sends over the whole page with every attack, behind all of the interface. -->
<script lang="ts">
  import { motion } from './motion.svelte';
  let { waves, done }: { waves: { key: number; x: number; y: number }[]; done: (key: number) => void } = $props();

  /** Far enough to roll past the corner of the screen furthest from where the wave starts. */
  const reach = (x: number, y: number) => Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)) * 1.15;
</script>

<div class="waves" aria-hidden="true">
  <!-- Each covers the whole page, so only the full setting draws them. -->
  {#each motion.level === 'full' ? waves : [] as wave (wave.key)}
    {const size = $derived(2 * reach(wave.x, wave.y))}
    <span style:left="{wave.x - size / 2}px" style:top="{wave.y - size / 2}px" style:width="{size}px" style:height="{size}px" onanimationend={() => done(wave.key)}></span>
  {/each}
</div>

<style>
  /* Above the scenery, which is drawn at the same depth before it, and below every panel. */
  .waves { position: fixed; inset: 0; z-index: -1; pointer-events: none; overflow: hidden; }
  span {
    position: absolute; border-radius: 50%;
    /* A bright front with a violet wake. */
    background: radial-gradient(closest-side, #0000 66%, #9a5cff38 80%, #c9a6ff99 90%, #fff3c4 94%, #ffb52ea0 97%, #0000);
    animation: spread 1.8s cubic-bezier(0.3, 0.5, 0.6, 1) forwards;
  }
  /* Stays strong until it has crossed the screen. */
  @keyframes spread { from { transform: scale(0.08); opacity: 1; } 75% { opacity: 0.85; } to { transform: scale(1); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .waves { display: none; } }
</style>
