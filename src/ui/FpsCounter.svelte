<!--
  The frame rate, in a corner of the screen. Counting asks the browser for a call on every frame, which is work of
  its own, so this is only on the page while it is switched on. Nothing here is animated, so no motion mode touches it.
-->
<script lang="ts">
  import { onMount } from 'svelte';

  let rate = $state<number>();

  onMount(() => {
    let frames = 0, since = performance.now();
    let request = requestAnimationFrame(function count(now) {
      frames++;
      if (now - since >= 500) {
        rate = Math.round((frames * 1000) / (now - since));
        frames = 0;
        since = now;
      }
      request = requestAnimationFrame(count);
    });
    return () => cancelAnimationFrame(request);
  });
</script>

<div class="fps" aria-hidden="true">{rate ?? '–'} FPS</div>

<style>
  .fps { position: fixed; left: 0.4rem; bottom: 0.4rem; z-index: 100; min-width: 4.5rem; padding: 0.15rem 0.5rem; text-align: right; font-variant-numeric: tabular-nums; color: var(--text); background: #0a0f1fd9; border: 1px solid var(--line); border-radius: 6px; pointer-events: none; }
</style>
