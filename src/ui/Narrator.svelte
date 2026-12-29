<!--
  The voice of the game master: lines written along the foot of the screen, step by step, over the place itself or over
  a picture that takes its stead. Nothing goes on until the last step is answered.
-->
<script lang="ts">
  import { motion } from './motion.svelte';
  import RaidScene from './RaidScene.svelte';
  import type { TaleStep } from './raidTales';
  import { blip } from './sound';

  let { title, steps, onclose }: { title: string; steps: TaleStep[]; onclose: () => void } = $props();

  const files = Object.fromEntries(Object.entries(import.meta.glob<string>('../assets/raids/{ossuary,festering,abyss}/{tale-*,shop,deepshop,abyssshop}.png', { eager: true, query: '?url', import: 'default' }))
    .map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -4), url]));
  const art = (name: string) => files[name]!;
  /** Letters written in a second, in full motion. */
  const PACE = 55;

  let at = $state(0);
  let written = $state(0);
  let step = $derived(steps[at]!);
  let done = $derived(written >= step.text.length);
  let timer: ReturnType<typeof setInterval> | undefined;

  /** As a string of its own, so that the writing does not start over when the same steps are handed in anew. */
  let text = $derived(step.text);

  $effect(() => {
    const all = text;
    if (motion.level !== 'full') {
      written = all.length;
      return;
    }
    written = 0;
    const from = performance.now();
    // Whoever speaks in their own words has a deeper voice than the one telling.
    const deep = all.startsWith('"');
    let heard = 0;
    timer = setInterval(() => {
      const now = Math.min(all.length, Math.floor(((performance.now() - from) / 1000) * PACE));
      // Every third letter is voiced; the gaps between words stay silent.
      if (now >= heard + 3 && /\p{L}/u.test(all[now - 1] ?? '')) {
        heard = now;
        blip(deep);
      }
      written = now;
      if (written >= all.length) clearInterval(timer);
    }, 1000 / PACE);
    return () => clearInterval(timer);
  });

  /** A first click writes the rest of the lines at once, the next one goes on. */
  function on() {
    if (!done) {
      clearInterval(timer);
      written = step.text.length;
    } else if (at < steps.length - 1) at++;
    else onclose();
  }
</script>

<!-- The whole screen is the way on. -->
<button class={['tale', motion.level === 'full' ? 'lively' : motion.level === 'reduced' ? 'gentle' : '', { pictured: step.art || step.scene }]} onclick={on} {@attach (node) => node.focus({ preventScroll: true })}>
  <!-- Each picture comes in over the one before, so that the place never shows between them. -->
  {#each steps.slice(0, at + 1) as shown, i (i)}
    {#if shown.art}<img src={art(shown.art)} alt="" />{/if}
  {/each}
  {#if step.scene}<RaidScene scene={step.scene} />{/if}
  <span class="voice">
    <span class="title">{title}</span>
    <!-- The whole text takes its room from the start, so that nothing moves while it is written. -->
    <span class="lines">{step.text.slice(0, written)}<span>{step.text.slice(written)}</span></span>
    <span class="hint">Click anywhere to continue</span>
  </span>
</button>

<style>
  .tale { position: absolute; inset: 0; z-index: 20; display: flex; flex-direction: column; justify-content: flex-end; width: 100%; height: 100%; padding: 0; border: 0; border-radius: 0; background: none; color: inherit; cursor: pointer; }
  .tale, .tale:hover, .tale:focus, .tale:focus-visible { outline: none; }
  .pictured, .pictured:hover, .pictured:focus-visible { background: #000; }
  img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; image-rendering: pixelated; }
  .voice { position: relative; display: flex; flex-direction: column; align-items: center; gap: 0.7rem; padding: 4rem 1rem 1.6rem; background: linear-gradient(#0000, #020604e0 4rem, #020604f5); text-align: center; }
  .title { font-size: 1.7rem; letter-spacing: 0.2em; margin-right: -0.2em; text-transform: uppercase; color: #cfe8c8; text-shadow: 0 3px 0 #05040a; }
  .lines { max-width: 56rem; font-size: 1.45rem; line-height: 1.55; color: #ece4d0; text-shadow: 0 2px 0 #05040a; }
  .lines span { visibility: hidden; }
  .hint { font-size: 0.95rem; letter-spacing: 0.1em; color: #7f8a86; }
  .lively img, .gentle img { animation: appear 0.5s both; }
  .lively .voice, .gentle .voice { animation: appear 0.5s both; }
  @keyframes appear { from { opacity: 0; } }
</style>
