<!-- The first sight of a raid's area: its picture over the whole screen, its name and its theme. A click goes on. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { motion } from './motion.svelte';
  import { hushVista, playVista } from './sound';

  let { name, number, motto, onclose }: { name: string; number: number; motto: string; onclose: () => void } = $props();

  const files = Object.fromEntries(Object.entries(import.meta.glob<string>('../assets/raids/{ossuary,festering,abyss}/{splash,deepsplash,abysssplash,ash,ashnear,spores,motes}.png', { eager: true, query: '?url', import: 'default' }))
    .map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -4), url]));
  const art = (file: string) => files[file]!;
  /** Ash falls on the first land; in the deep spores hang about, in the abyss sparks. */
  const LANDS = [['splash', 'ash'], ['deepsplash', 'spores'], ['abysssplash', 'motes']] as const;
  let land = $derived(LANDS[number]!);
  /** How long it stands if nobody moves on, in seconds; its theme is as long. */
  const STAYS = 11;
  const ROMAN = ['I', 'II', 'III'];

  let leaving = $state(false);
  let since = 0;
  function leave() {
    // A second click of the one that entered is no wish to skip.
    if (leaving || performance.now() - since < 700) return;
    leaving = true;
    hushVista();
    setTimeout(onclose, motion.level === 'minimal' ? 0 : 600);
  }

  onMount(() => {
    since = performance.now();
    playVista(number);
    const timer = setTimeout(leave, STAYS * 1000);
    return () => {
      clearTimeout(timer);
      hushVista();
    };
  });
</script>

<button class={['splash', { abyss: number === 2 }, motion.level === 'full' ? 'lively' : motion.level === 'reduced' ? 'gentle' : '', { leaving }]} style:--stays="{STAYS}s" onclick={leave} {@attach (node) => node.focus()}>
  <img src={art(land[0])} alt="" />
  {#if motion.level === 'full'}
    <span class="ash" style:background-image="url({art(land[1])})"></span>
    {#if number === 0}<span class="ash near" style:background-image="url({art('ashnear')})"></span>{/if}
  {/if}
  <span class="words">
    <small>Raid {ROMAN[number]}</small>
    <b>{name}</b>
    <em>{motto}</em>
  </span>
  <span class="hint">Click to continue</span>
</button>

<style>
  .splash { position: fixed; inset: 0; z-index: 40; display: block; width: 100%; height: 100%; padding: 0; border: 0; border-radius: 0; overflow: hidden; background: #000; color: #fff; cursor: pointer; }
  .splash:hover, .splash:focus-visible { background: #000; outline: none; }
  img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; image-rendering: pixelated; }
  .ash { position: absolute; inset: 0; background-size: 1920px 1080px; image-rendering: pixelated; pointer-events: none; }
  .words { position: absolute; left: 0; right: 0; bottom: 9vh; display: flex; flex-direction: column; align-items: center; gap: 0.5rem; }
  small { color: #a8f0c8; font-size: 1.4rem; letter-spacing: 0.6em; margin-right: -0.6em; text-transform: uppercase; text-shadow: 0 2px 8px #000; }
  b { font-size: clamp(3rem, 7vw, 7.5rem); font-weight: 400; line-height: 1; letter-spacing: 0.14em; margin-right: -0.14em; text-transform: uppercase; color: #e4fff0; text-shadow: 0 0 28px #3cff94, -4px 0 0 #03140a, 4px 0 0 #03140a, 0 -4px 0 #03140a, 0 8px 0 #03140a; }
  .abyss small { color: #d8b8ff; }
  .abyss b { color: #ecd8ff; text-shadow: 0 0 28px #a020ff, -4px 0 0 #12001f, 4px 0 0 #12001f, 0 -4px 0 #12001f, 0 8px 0 #12001f; }
  em { color: #ffe29a; font-size: 1.3rem; font-style: normal; letter-spacing: 0.2em; text-shadow: 0 2px 8px #000, 0 0 4px #000; }
  .hint { position: absolute; right: 2rem; bottom: 1.5rem; color: #9ab8a8; letter-spacing: 0.15em; text-shadow: 0 2px 4px #000; }
  /* The eye is drawn slowly toward the gate while the name comes out of the dark. */
  .lively img { transform-origin: 50% 40%; animation: draw var(--stays) ease-out both, rise 1.2s both; }
  /* The screen is black at once, so that nothing shows through; only what is on it comes out of the dark. */
  .gentle img { animation: rise 1.2s both; }
  .lively .ash { animation: drift 16s linear infinite, rise 1.2s both; }
  .lively .near { animation-duration: 9s, 1.2s; }
  .lively .words, .gentle .words { animation: rise 1.6s 1s both; }
  .lively .hint, .gentle .hint { animation: rise 1s 3s both; }
  .lively.leaving, .gentle.leaving { animation: sink 0.6s both; }
  @keyframes draw { from { transform: scale(1.16); } to { transform: scale(1); } }
  @keyframes drift { from { background-position: 0 0; } to { background-position: -240px 1080px; } }
  @keyframes rise { from { opacity: 0; } }
  @keyframes sink { to { opacity: 0; } }
</style>
