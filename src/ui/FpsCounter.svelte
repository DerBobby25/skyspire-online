<!--
  The frame rate, in a corner of the screen: the frames in which things may move, so it never exceeds the frame limit.
  Counting asks the browser for a call on every frame, which is work of its own, so it only does so for a moment at a
  time. Nothing here is animated, so no motion mode touches it.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import { eachFrame } from './frames';

  /** Counted in short samples: asking all the time would itself have the page worked through on every frame. */
  const SAMPLE = 250;
  const EVERY = 1000;

  let rate = $state<number>();

  onMount(() => {
    let stop: (() => void) | undefined;
    let wait: ReturnType<typeof setTimeout>;
    const sample = () => {
      let frames = -1, since = 0;
      stop = eachFrame((now) => {
        // The first call only marks the start.
        if (++frames === 0) since = now;
        if (now - since >= SAMPLE) {
          stop!();
          rate = Math.round((frames * 1000) / (now - since));
          wait = setTimeout(sample, EVERY - SAMPLE);
        }
      }, true);
    };
    sample();
    return () => {
      stop?.();
      clearTimeout(wait);
    };
  });
</script>

<div class="fps" aria-hidden="true">{rate ?? '–'} FPS</div>

<style>
  .fps { position: fixed; left: 0.4rem; bottom: 0.4rem; z-index: 100; min-width: 5.5rem; padding: 0.2rem 0.6rem; font-size: 1.3rem; text-align: right; font-variant-numeric: tabular-nums; color: var(--text); background: #0a0f1fd9; border: 1px solid var(--line); border-radius: 6px; pointer-events: none; }
</style>
