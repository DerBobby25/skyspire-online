<!-- The outcome of a choice as a small moving picture: the thing it was about, and what came of it. -->
<script lang="ts">
  import { motion } from './motion.svelte';
  import type { Scene } from './raidScenes';
  import { playFate } from './sound';
  import { onMount } from 'svelte';

  let { scene }: { scene: Scene } = $props();

  const files = Object.fromEntries(Object.entries(import.meta.glob<string>('../assets/raids/{ossuary,festering,abyss}/*.png', { eager: true, query: '?url', import: 'default' })).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -4), url]));
  const art = (name: string) => files[name === 'road' && scene.deep ? 'deeproad' : name === 'road' && scene.abyss ? 'abyssroad' : name]!;
  /** What flies about: how many pieces. */
  const MANY = { glint: 26, potion: 14, boon: 22, heal: 18, curse: 14, hurt: 12, fight: 8, nothing: 0 };
  const chance = (i: number) => {
    const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return v - Math.floor(v);
  };

  onMount(() => playFate(scene.deed, scene.fate));
</script>

<span class={['scene', scene.fate, motion.level === 'full' ? 'lively' : motion.level === 'reduced' ? 'gentle' : '']} aria-hidden="true">
  <img class="back" src={art(scene.deep ? 'tale-deepafter' : scene.abyss ? 'tale-abyssafter' : 'tale-after')} alt="" />
  <span class="glow"></span>
  <!-- What swings hangs from something that does not: the branch is a second copy, cut off below the knot. -->
  {#if scene.act === 'swing'}<img class="thing hung" src={art(scene.thing)} alt="" />{/if}
  <img class={['thing', scene.act]} src={art(scene.thing)} alt="" />
  {#if scene.flask}<img class="flask" src={art(scene.flask)} alt="" />{/if}
  {#if scene.fate === 'fight'}
    <span class="eyes"></span><span class="eyes second"></span>
  {/if}
  {#each { length: MANY[scene.fate] }, i}
    <span class="bit" style:left="{30 + chance(i) * 40}%" style:top="{28 + chance(i + 1) * 44}%" style:--delay="{chance(i + 2) * 1.6}s" style:--size="{0.5 + chance(i + 3)}"></span>
  {/each}
</span>

<style>
  .scene, .back, .glow { position: absolute; inset: 0; width: 100%; height: 100%; }
  .scene { overflow: hidden; }
  .back { object-fit: cover; image-rendering: pixelated; }
  .thing { position: absolute; left: 50%; bottom: 24%; height: 58%; translate: -50% 0; image-rendering: pixelated; filter: drop-shadow(0 8px 8px #000c); }
  .flask { position: absolute; left: 66%; bottom: 30%; height: 24%; image-rendering: pixelated; filter: drop-shadow(0 0 1.5rem #fff2a0); }
  /* The branch, and the knot of the rope below it. */
  .hung { clip-path: polygon(0 0, 100% 0, 100% 17.5%, 54% 17.5%, 54% 21%, 46% 21%, 46% 17.5%, 0 17.5%); }
  .thing.swing { clip-path: inset(21% 0 0 0); }
  /* The light of what came of it. */
  .glow { background: radial-gradient(ellipse 34% 40% at 50% 50%, var(--light, #0000), #0000 70%); }
  .glint { --light: #ffd04055; --bit: #ffd858; }
  .potion { --light: #a8d8ff44; --bit: #d8f0ff; }
  .boon { --light: #ffe08a66; --bit: #fff2a8; }
  .heal { --light: #4ae89255; --bit: #8affc0; }
  .curse { --light: #8a2be266; --bit: #6a1c9a; }
  .hurt { --light: #c0101866; --bit: #e02830; }
  .fight { --light: #c0101877; --bit: #ff6048; }
  .nothing { --light: #8090a022; }
  .bit { position: absolute; width: calc(var(--size) * 0.8rem); height: calc(var(--size) * 0.8rem); background: var(--bit); box-shadow: 0 0 0.6rem var(--bit); opacity: 0.85; }
  .glint .bit { border-radius: 50%; }
  .curse .bit { width: calc(var(--size) * 3rem); height: calc(var(--size) * 3rem); border-radius: 50%; filter: blur(10px); }
  .eyes { position: absolute; left: 22%; top: 30%; width: 4rem; height: 0.9rem; background: radial-gradient(circle 0.45rem at 0.6rem 50%, #ffd0c0, #ff2a20 60%, #0000), radial-gradient(circle 0.45rem at 3.4rem 50%, #ffd0c0, #ff2a20 60%, #0000); }
  .eyes.second { left: 72%; top: 24%; scale: 0.7; }

  .gentle .thing, .gentle .flask { animation: appear 0.8s both; }
  .lively .thing { transform-origin: 50% 100%; }
  .lively .breathe { animation: breathe 2.6s ease-in-out infinite; }
  .lively .thing.swing { transform-origin: 50% 21%; animation: swing 1.1s ease-in-out infinite; }
  .lively .shake { animation: shake 0.5s linear 4; }
  .lively .hop { animation: hop 0.7s ease-out 3; }
  .lively .drift { animation: drift 4s ease-in-out infinite; }
  .lively .rise { animation: rise 1.4s cubic-bezier(0.2, 1.3, 0.4, 1) both; }
  .lively .loom { animation: loom 3s ease-in forwards; }
  .lively .recede { animation: recede 4s ease-out forwards; }
  .lively .shudder { animation: shake 0.25s linear infinite, loom 2.5s ease-in forwards; }
  .lively .flask { animation: leap 0.9s cubic-bezier(0.2, 1.5, 0.4, 1) 0.4s both; }
  .lively .glow { animation: pulse 1.8s ease-in-out infinite; }
  .lively .eyes { animation: appear 0.4s 0.5s both; }
  .lively.glint .bit { animation: fall 1.6s var(--delay) ease-in infinite both; }
  .lively.potion .bit, .lively.boon .bit, .lively.heal .bit { animation: float 2.2s var(--delay) ease-out infinite both; }
  .lively.curse .bit { animation: smoke 3s var(--delay) ease-out infinite both; }
  .lively.hurt .bit, .lively.fight .bit { animation: splash 1.1s var(--delay) ease-out infinite both; }
  @keyframes appear { from { opacity: 0; } }
  @keyframes breathe { 50% { scale: 1.03 1.05; } }
  @keyframes swing { 0%, 100% { rotate: 24deg; } 50% { rotate: -24deg; } }
  @keyframes shake { 25% { rotate: -4deg; margin-left: -0.6rem; } 75% { rotate: 4deg; margin-left: 0.6rem; } }
  @keyframes hop { 40% { margin-bottom: 3rem; rotate: -6deg; } }
  @keyframes drift { 50% { margin-left: 7rem; margin-bottom: 1.5rem; } }
  @keyframes rise { from { margin-bottom: -6rem; opacity: 0; } }
  @keyframes loom { to { scale: 1.3; } }
  @keyframes recede { to { scale: 0.45; opacity: 0.25; } }
  @keyframes leap { from { margin-bottom: -5rem; opacity: 0; scale: 0.3; } }
  @keyframes pulse { 50% { opacity: 0.45; } }
  @keyframes fall { 0% { translate: 0 -30vh; opacity: 0; } 20% { opacity: 1; } 100% { translate: 0 22vh; opacity: 0.6; rotate: 300deg; } }
  @keyframes float { 0% { translate: 0 8vh; opacity: 0; } 30% { opacity: 1; } 100% { translate: 0 -18vh; opacity: 0; } }
  @keyframes smoke { 0% { translate: 0 6vh; opacity: 0; scale: 0.4; } 40% { opacity: 0.7; } 100% { translate: 0 -20vh; opacity: 0; scale: 1.6; } }
  @keyframes splash { 0% { translate: 0 0; opacity: 1; } 100% { translate: calc((var(--size) - 1) * 24vw) 16vh; opacity: 0; } }
</style>
