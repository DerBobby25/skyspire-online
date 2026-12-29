<!-- Where the map of a land comes from: found at its mouth. The find is picked up, its margin read, the map taken. -->
<script lang="ts">
  import { motion } from './motion.svelte';
  import { play } from './sound';

  let { raid, ontake }: { raid: number; ontake: () => void } = $props();

  const finds = import.meta.glob<string>('../assets/raids/*/mapfind.png', { eager: true, import: 'default' });
  const FINDS = [
    {
      land: 'ossuary', title: 'Someone came before you', thing: 'Take the roll from the hand',
      text: 'By the first trees somebody sits who never came back. Their bony hand still holds a roll of parchment.',
      margin: 'Every camp I marked, I reached. The gate I only drew from hearsay.',
    },
    {
      land: 'festering', title: 'A shepherd\'s bag', thing: 'Open the bag',
      text: 'By the spring a bag lies forgotten, as if its owner meant to come straight back.',
      margin: 'Show them the way gently. The warm pasture, then where they sleep. None of them must be lost.',
    },
    {
      land: 'abyss', title: 'One who sat down', thing: 'Take the map from their lap',
      text: 'A warder leans against the first rock, long since still. A chain lies across their feet, and a map across their knees.',
      margin: 'Cells filled: all but one. When the last is filled the ring may stay shut for good.',
    },
  ];
  let find = $derived(FINDS[raid]!);
  let read = $state(false);
  function pick() {
    play(raid === 1 ? 'coat' : 'creak');
    read = true;
  }
</script>

<div class={['find', motion.level]} role="dialog" aria-label={find.title}>
  <h3>{find.title}</h3>
  <p>{find.text}</p>
  <button class="thing" disabled={read} onclick={pick} aria-label={find.thing}>
    <img src={finds[`../assets/raids/${find.land}/mapfind.png`]} alt="" />
    {#if !read}<span>{find.thing}</span>{/if}
  </button>
  {#if read}
    <p class="margin">“{find.margin}”</p>
    <button class="primary" onclick={ontake}>Take the map</button>
  {/if}
</div>

<style>
  .find { position: fixed; inset: 0; z-index: 25; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1rem; padding: 2rem; background: radial-gradient(ellipse at center, #07060bd9 30%, #07060bf5); text-align: center; }
  h3 { margin: 0; font-size: 2rem; letter-spacing: 0.15em; text-transform: uppercase; color: #e8d8a8; }
  p { margin: 0; max-width: 34rem; line-height: 1.45; }
  .thing { display: flex; flex-direction: column; align-items: center; gap: 0.4rem; padding: 0; border: 0; background: none; color: inherit; font: inherit; cursor: pointer; }
  .thing:disabled { cursor: default; opacity: 1; }
  img { width: min(30rem, 70vw); image-rendering: pixelated; filter: drop-shadow(0 0 14px #ffdc8055); transition: filter 0.2s, translate 0.2s; }
  .thing:not(:disabled):is(:hover, :focus-visible) img { filter: drop-shadow(0 0 22px #ffdc80aa) brightness(1.15); translate: 0 -4px; }
  .margin { font-style: italic; color: #e8c87a; }
  .full img { animation: bob 3s ease-in-out infinite; }
  .full .margin, .reduced .margin, .reduced { animation: appear 0.6s ease both; }
  .full { animation: appear 0.6s ease both; }
  @keyframes bob { 50% { transform: translateY(-6px); } }
  @keyframes appear { from { opacity: 0; } }
</style>
