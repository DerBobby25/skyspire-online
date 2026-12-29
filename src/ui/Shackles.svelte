<!-- The Jailer's chains, thrown across the whole screen; every few presses one of them bursts. -->
<script lang="ts">
  import bindChain from '../assets/raids/abyss/bind-chain.png';
  import bindLock from '../assets/raids/abyss/bind-lock.png';
  import { untrack } from 'svelte';
  import { motion } from './motion.svelte';
  import { play } from './sound';

  /** Presses still to go, 0 while the hero is free. */
  let { left, presses }: { left: number; presses: number } = $props();

  /** Where each chain lies, in the order they burst: how far down the screen, and how steeply. */
  const CHAINS = [[47, 19], [72, -13], [68, 17], [53, -21]] as const;
  /** Whether the chains are on the screen: for a moment longer than they hold, to be seen bursting. */
  let there = $state(untrack(() => left > 0));
  let burst = $derived(left > 0 ? Math.floor((CHAINS.length * (presses - left)) / presses) : CHAINS.length);
  let web = $state<HTMLDivElement>();
  let before = untrack(() => left), gone: ReturnType<typeof setTimeout> | undefined;

  $effect(() => {
    const now = left;
    untrack(() => {
      if (now > 0 && !before) {
        clearTimeout(gone);
        there = true;
        play('bindon');
      } else if (now === 0 && before) {
        play('bindbreak');
        gone = setTimeout(() => (there = false), motion.level === 'minimal' ? 0 : 700);
      } else if (now < before) {
        // A chain that gives way is heard over the rattling.
        const link = (count: number) => Math.floor((CHAINS.length * (presses - count)) / presses);
        play(link(now) > link(before) ? 'chainbreak' : 'struggle');
        if (motion.level === 'full') web?.animate([{ translate: '0 0' }, { translate: `${now % 2 ? 10 : -10}px ${now % 3 ? -6 : 6}px` }, { translate: '0 0' }], { duration: 110 });
      }
      before = now;
    });
  });
</script>

{#if there}
  <div class={['bonds', motion.level, { free: !left }]} aria-live="assertive">
    <div class="web" bind:this={web} aria-hidden="true">
      {#each CHAINS as [top, turn], i (i)}
        <div class={['chain', { burst: i < burst }]} style:top="{top}%" style:rotate="{turn}deg" style:--from={i % 2 ? 1 : -1}>
          <i style:background-image="url({bindChain})"></i><i style:background-image="url({bindChain})"></i>
        </div>
      {/each}
    </div>
    {#if left}
      <div class="plea">
        <img src={bindLock} alt="" />
        <b>Shackled!</b>
        <span>Mash <kbd>Space</kbd> or <kbd>left click</kbd></span>
        <span class="meter"><i style:width="{(100 * (presses - left)) / presses}%"></i></span>
      </div>
    {/if}
  </div>
{/if}

<style>
  .bonds { position: absolute; inset: 0; z-index: 8; pointer-events: none; overflow: hidden; }
  .bonds::before { content: ''; position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 55%, #0000 30%, #24043ecc 100%); }
  .web { position: absolute; inset: 0; }
  .chain { position: absolute; left: -15%; width: 130%; height: 3.4rem; margin-top: -1.7rem; display: flex; }
  .chain i { flex: 1; background-repeat: repeat-x; background-size: auto 100%; image-rendering: pixelated; }
  /* The halves of a burst chain are thrown apart. */
  .chain.burst i { opacity: 0; transform: translate(-30%, 9rem) rotate(-14deg); }
  .chain.burst i + i { transform: translate(30%, 9rem) rotate(14deg); }
  .plea { position: absolute; left: 50%; top: 58%; translate: -50% -50%; display: flex; flex-direction: column; align-items: center; gap: 0.4rem; min-width: 18rem; padding: 0.9rem 2rem 1.1rem; border: 3px solid #b070ff; border-radius: 0.8rem; background: #12041ff2; color: #e8d8ff; }
  .plea img { width: 3rem; image-rendering: pixelated; }
  .plea b { font-size: 2.2rem; font-weight: 900; color: #c56bff; text-transform: uppercase; letter-spacing: 0.08em; }
  kbd { font: inherit; font-weight: 800; padding: 0 0.4rem; border: 1px solid #8a6ab0; border-bottom-width: 3px; border-radius: 0.3rem; }
  .meter { width: 100%; height: 0.8rem; margin-top: 0.3rem; border: 1px solid #7a5aa0; border-radius: 0.4rem; background: #000; overflow: hidden; }
  .meter i { display: block; height: 100%; background: linear-gradient(90deg, #8a30e0, #ffb060); }

  /* In full they fly in from the sides, clamp tight and the plea throbs. */
  .full .chain i { animation: clamp-in 0.32s cubic-bezier(0.2, 1.3, 0.4, 1) backwards; transition: transform 0.55s ease-in, opacity 0.55s ease-in; }
  .full .chain i:first-child { --off: -90%; }
  .full .chain i + i { --off: 90%; }
  .full .plea img { animation: throb 0.5s ease-in-out infinite alternate; }
  .full.free::before { animation: fade-out 0.5s forwards; }
  .reduced { animation: fade-in 0.3s ease-out backwards; }
  .reduced .chain i { transition: opacity 0.4s; }
  .reduced .chain.burst i { transform: none; }
  .reduced.free { animation: fade-out 0.6s forwards; }
  @keyframes clamp-in { from { transform: translateX(var(--off)); opacity: 0; } }
  @keyframes throb { to { transform: scale(1.18); } }
  @keyframes fade-in { from { opacity: 0; } }
  @keyframes fade-out { to { opacity: 0; } }
</style>
