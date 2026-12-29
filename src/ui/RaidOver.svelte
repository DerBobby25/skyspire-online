<!-- Game over: a raid not made it out of, over the whole screen, with what was lost. -->
<script lang="ts">
  import { motion } from './motion.svelte';

  let { raid, name, step, steps, beaten, coins, xp, onclose }: {
    raid: number; name: string; step: number; steps: number; beaten: number;
    /** What was carried, already written out; empty if there was nothing. */
    coins: string; xp: string; onclose: () => void;
  } = $props();

  const files = Object.fromEntries(Object.entries(import.meta.glob<string>('../assets/raids/{ossuary,festering,abyss}/{gameover,deepgameover,abyssgameover,ash,spores,motes}.png', { eager: true, query: '?url', import: 'default' }))
    .map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -4), url]));
  const LANDS = [
    { picture: 'gameover', fall: 'ash', word: 'The dead keep what they take.' },
    { picture: 'deepgameover', fall: 'spores', word: 'No one is left behind.' },
    { picture: 'abyssgameover', fall: 'motes', word: 'Now you need never climb again.' },
  ];
  let land = $derived(LANDS[raid]!);
</script>

<div class={['over', { deep: raid === 1, abyss: raid === 2 }, motion.level === 'full' ? 'lively' : motion.level === 'reduced' ? 'gentle' : '']} role="dialog" aria-label="Game over">
  <img src={files[land.picture]} alt="" />
  {#if motion.level === 'full'}<span class="fall" style:background-image="url({files[land.fall]})"></span>{/if}
  <div class="head">
    <b>Game Over</b>
    <em>{land.word}</em>
  </div>
  <div class="tally">
    <p>You fell at step {step} of {steps} in {name}.{beaten ? ` Gatekeepers beaten: ${beaten}.` : ''}</p>
    {#if coins || xp}<p class="lost">Lost: {[coins && `${coins} coins`, xp && `${xp} XP`].filter(Boolean).join(' · ')}</p>{/if}
    <button onclick={onclose} {@attach (node) => node.focus({ preventScroll: true })}>Back to the tower</button>
  </div>
</div>

<style>
  .over { --tint: #ff5030; --pale: #ffd8cc; position: fixed; inset: 0; z-index: 41; overflow: hidden; background: #000; }
  .over.deep { --tint: #c8f02a; --pale: #f4ffc4; }
  .over.abyss { --tint: #a850ff; --pale: #ecd8ff; }
  img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 60%; image-rendering: pixelated; }
  .fall { position: absolute; inset: 0; background-size: 1920px 1080px; image-rendering: pixelated; pointer-events: none; }
  .head, .tally { position: absolute; left: 0; right: 0; display: flex; flex-direction: column; align-items: center; gap: 0.6rem; text-align: center; text-shadow: 0 2px 8px #000, 0 0 4px #000; }
  .head { top: 4vh; }
  .tally { bottom: 4vh; }
  b { font-size: clamp(3.5rem, 8vw, 8.5rem); font-weight: 400; line-height: 1; letter-spacing: 0.2em; margin-right: -0.2em; text-transform: uppercase; color: var(--pale); text-shadow: 0 0 32px var(--tint), -4px 0 0 #000, 4px 0 0 #000, 0 -4px 0 #000, 0 8px 0 #000; }
  em { color: var(--pale); font-size: 1.4rem; font-style: normal; letter-spacing: 0.2em; }
  p { margin: 0; color: #e8e8ee; font-size: 1.15rem; }
  .lost { color: var(--tint); }
  button { margin-top: 0.6rem; padding: 0.8rem 2.6rem; font-size: 1.2rem; letter-spacing: 0.15em; text-transform: uppercase; color: var(--pale); background: #000b; border: 2px solid var(--tint); cursor: pointer; }
  button:hover, button:focus-visible { background: color-mix(in srgb, var(--tint) 25%, #000); outline: none; }
  /* It comes up out of the dark once the blow has been seen; the button last, so that no hurried click takes it. */
  .lively, .gentle { animation: rise 1.2s 0.5s both; }
  .lively img { transform-origin: 50% 70%; animation: draw 14s ease-out both; }
  .lively .fall { animation: drift 18s linear infinite; }
  .lively .head { animation: rise 1.4s 1.2s both; }
  .lively .tally, .gentle .tally { animation: rise 0.8s 2s both; }
  @keyframes rise { from { opacity: 0; visibility: hidden; } }
  @keyframes draw { from { transform: scale(1.14); } to { transform: scale(1); } }
  @keyframes drift { from { background-position: 0 0; } to { background-position: -240px 1080px; } }
</style>
