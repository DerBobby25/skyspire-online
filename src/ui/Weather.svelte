<!--
  What drifts through the air of each theme: fireflies, dust, snow, embers, bubbles or rain.
  Plain elements moved by transform only, so it costs next to nothing.
-->
<script lang="ts">
  import { noise } from './biomes';
  import { motion } from './motion.svelte';

  let { theme }: { theme: number } = $props();

  const KINDS = [
    { name: 'firefly', count: 28, seconds: 9 },
    { name: 'dust', count: 30, seconds: 22 },
    { name: 'snow', count: 70, seconds: 12 },
    { name: 'ember', count: 46, seconds: 8 },
    { name: 'bubble', count: 30, seconds: 13 },
    { name: 'rain', count: 90, seconds: 0.9 },
    { name: 'sand', count: 60, seconds: 6 },
    { name: 'petal', count: 30, seconds: 14 },
    { name: 'steam', count: 24, seconds: 11 },
    { name: 'stardust', count: 60, seconds: 16 },
  ];
  let kind = $derived(KINDS[theme]!);
  let count = $derived(motion.level === 'full' ? kind.count : Math.ceil(kind.count / 2));
</script>

{#if motion.level !== 'minimal'}
<div class="weather" aria-hidden="true">
  {#if theme === 5}
    <div class="flash"></div>
  {/if}
  {#if theme === 9}
    <!-- Shooting stars cross the throne. -->
    <i class="meteor"></i>
    <i class="meteor late"></i>
  {/if}
  {#each { length: count }, i}
    {const seconds = $derived(kind.seconds * (0.7 + noise(i, 1) * 0.6))}
    <span
      class={kind.name}
      style:left="{noise(i, 2) * 100}%"
      style:top="{noise(i, 3) * 100}%"
      style:--size="{Math.round((0.5 + noise(i, 4)) * 2) / 2}"
      style:animation-duration="{seconds}s"
      style:animation-delay="{-seconds * noise(i, 5)}s"
    ></span>
  {/each}
</div>
{/if}

<style>
  .weather { position: fixed; inset: 0; z-index: -1; pointer-events: none; overflow: hidden; }
  span { position: absolute; width: calc(var(--size) * 6px); height: calc(var(--size) * 6px); animation: linear infinite; }
  .firefly { background: #e6ff8a; box-shadow: 0 0 10px 3px #b8f04a99; animation-name: wander; animation-timing-function: ease-in-out; }
  .dust { background: #c9ab8a; opacity: 0.35; animation-name: fall; }
  .snow { background: #eaf8ff; opacity: 0.75; animation-name: fall; }
  .ember { background: #ffb347; box-shadow: 0 0 8px 2px #ff5a1f; animation-name: rise; }
  .bubble { width: calc(var(--size) * 11px); height: calc(var(--size) * 11px); border: 1px solid #a8f0e4; opacity: 0.45; animation-name: rise; }
  .rain { width: 1.5px; height: calc(var(--size) * 34px); border-radius: 0; background: linear-gradient(#0000, #cfc4ff99); animation-name: pour; }
  .sand { width: calc(var(--size) * 14px); height: 1.5px; border-radius: 0; background: linear-gradient(90deg, #0000, #ffdc9a); opacity: 0.6; animation-name: blow; }
  .petal { width: calc(var(--size) * 9px); height: calc(var(--size) * 6px); clip-path: polygon(0 0, 66% 0, 66% 34%, 100% 34%, 100% 100%, 34% 100%, 34% 66%, 0 66%); background: #c92a4a; opacity: 0.8; animation-name: fall; }
  .steam { width: calc(var(--size) * 60px); height: calc(var(--size) * 60px); background: radial-gradient(closest-side, #cfd8e630, #0000); animation-name: rise; }
  .stardust { background: #fff3c4; box-shadow: 0 0 9px 2px #c9a6ff; animation-name: rise; }
  .meteor { position: absolute; top: -5%; left: 70%; width: 2px; height: 140px; background: linear-gradient(#0000, #fff6d8); transform: rotate(45deg); opacity: 0; animation: meteor 7s linear infinite; }
  .meteor.late { left: 110%; top: 10%; animation-delay: -3.4s; }
  @keyframes blow { from { transform: translate(-110vw, 0); } 50% { transform: translate(0, 14px); } to { transform: translate(110vw, 0); } }
  @keyframes meteor { 0% { translate: 0 0; opacity: 0; } 3% { opacity: 1; } 16% { translate: -70vh 70vh; opacity: 0; } 100% { translate: -70vh 70vh; opacity: 0; } }
  .flash { position: absolute; inset: 0; background: #d8d0ff; opacity: 0; animation: flash 9s linear infinite; }
  @keyframes fall {
    from { transform: translate(0, -110vh); }
    50% { transform: translate(30px, 0); }
    to { transform: translate(0, 110vh); }
  }
  @keyframes rise {
    from { transform: translate(0, 110vh); }
    50% { transform: translate(-26px, 0); }
    to { transform: translate(0, -110vh); }
  }
  @keyframes pour {
    from { transform: translate(20vh, -110vh) rotate(10deg); }
    to { transform: translate(-20vh, 110vh) rotate(10deg); }
  }
  @keyframes wander {
    0%, 100% { transform: translate(0, 0); opacity: 0.15; }
    30% { transform: translate(34px, -22px); opacity: 0.95; }
    65% { transform: translate(-20px, -40px); opacity: 0.4; }
  }
  @keyframes flash {
    0%, 91%, 94%, 100% { opacity: 0; }
    92% { opacity: 0.16; }
    93% { opacity: 0.02; }
    93.5% { opacity: 0.1; }
  }
  @media (prefers-reduced-motion: reduce) {
    .weather { display: none; }
  }
</style>
