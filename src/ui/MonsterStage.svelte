<!-- A monster in a fight: its figure with what surrounds it, as large as fits and standing on the lower edge of
     the space given. The parent decides on that space. -->
<script lang="ts">
  import MonsterEffects, { type Box } from './MonsterEffects.svelte';
  import MonsterSprite from './MonsterSprite.svelte';
  import { summitStrip } from './PixelMonster.svelte';

  let { theme, index, rank = 'monster', view }: {
    theme: number;
    index: number;
    rank?: 'monster' | 'elite' | 'boss' | 'ancient' | 'summit';
    /** The part of the 120×100 drawing that has to fit. */
    view: Box;
  } = $props();

  // The summit's lord is so large that drawing it anew for every frame of its animation is too much. Its strip is a
  // plain picture instead, which the graphics card only shifts along.
  let strip = $derived(rank === 'summit' ? summitStrip(theme, view) : null);
</script>

<div class="room">
  <div class="fit" style:--ratio={view[2] / view[3]}>
    <MonsterEffects {theme} {rank} {view} layer="back" />
    {#if strip}
      <div class="figure" aria-hidden="true"><div class="cell" style={strip.style}><img src={strip.href} alt="" /></div></div>
    {:else}
      <svg class="figure" viewBox={view.join(' ')} aria-hidden="true"><MonsterSprite {theme} {index} {rank} /></svg>
    {/if}
    <MonsterEffects {theme} {rank} {view} layer="front" />
  </div>
</div>

<style>
  .room { position: relative; width: 100%; height: 100%; container-type: size; }
  .fit { position: absolute; bottom: 0; left: 0; right: 0; margin-inline: auto; width: min(100cqw, 100cqh * var(--ratio)); aspect-ratio: var(--ratio); }
  .figure { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
  .cell { position: absolute; overflow: hidden; }
  /* Eight frames side by side. */
  img { display: block; width: 800%; height: 100%; max-width: none; image-rendering: pixelated; will-change: transform; animation: idle 0.9s steps(8) infinite; }
  @keyframes idle { to { transform: translateX(-100%); } }
  @media (prefers-reduced-motion: reduce) { img { animation: none; } }
</style>
