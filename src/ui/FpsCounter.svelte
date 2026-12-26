<!--
  The frame rate, in a corner of the screen. Counting asks the browser for a call on every frame, which is work of
  its own, so it only does so for a moment at a time. Nothing here is animated, so no motion mode touches it.
-->
<script lang="ts">
  import { onMount } from 'svelte';

  /** Counted in short samples: asking all the time would itself have the page worked through on every frame. */
  const SAMPLE = 250;
  const EVERY = 1000;

  let rate = $state<number>();

  onMount(() => {
    let request = 0;
    let wait: ReturnType<typeof setTimeout>;
    const sample = () => {
      let frames = -1, since = 0;
      request = requestAnimationFrame(function count(now) {
        // The first call only marks the start.
        if (++frames === 0) since = now;
        if (now - since < SAMPLE) request = requestAnimationFrame(count);
        else {
          rate = Math.round((frames * 1000) / (now - since));
          wait = setTimeout(sample, EVERY - SAMPLE);
        }
      });
    };
    sample();
    return () => {
      cancelAnimationFrame(request);
      clearTimeout(wait);
    };
  });
</script>

<div class="fps" aria-hidden="true">{rate ?? '–'} FPS</div>

<style>
  .fps { position: fixed; left: 0.4rem; bottom: 0.4rem; z-index: 100; min-width: 4.5rem; padding: 0.15rem 0.5rem; text-align: right; font-variant-numeric: tabular-nums; color: var(--text); background: #0a0f1fd9; border: 1px solid var(--line); border-radius: 6px; pointer-events: none; }
</style>
