<!-- The shockwaves a summit boss sends over the whole page with every attack, behind all of the interface. -->
<script lang="ts">
  let { waves, done }: { waves: { key: number; x: number; y: number }[]; done: (key: number) => void } = $props();
</script>

<div class="waves" aria-hidden="true">
  {#each waves as wave (wave.key)}
    <span style:left="{wave.x}px" style:top="{wave.y}px" onanimationend={() => done(wave.key)}></span>
  {/each}
</div>

<style>
  /* Above the scenery, which is drawn at the same depth before it, and below every panel. */
  .waves { position: fixed; inset: 0; z-index: -1; pointer-events: none; overflow: hidden; }
  span {
    position: absolute; width: 24rem; height: 24rem; margin: -12rem; border-radius: 50%;
    /* A bright front with a violet wake. */
    background: radial-gradient(closest-side, #0000 62%, #9a5cff30 80%, #c9a6ff80 90%, #fff3c4 95%, #ffb52e90 97%, #0000);
    animation: spread 1.5s cubic-bezier(0.2, 0.6, 0.4, 1) forwards;
  }
  @keyframes spread { from { transform: scale(0.35); opacity: 1; } 60% { opacity: 0.6; } to { transform: scale(7); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .waves { display: none; } }
</style>
