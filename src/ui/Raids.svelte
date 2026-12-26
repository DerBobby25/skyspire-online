<!-- The raids to come: nothing to play yet, only the promise of something terrible behind a chained gate. -->
<script lang="ts">
  import { motion } from './motion.svelte';
  import Icon from './Icon.svelte';
  // Painted by scripts/pixel/raids.mjs; the places below are those of its 800×400 scene.
  import eyes from '../assets/raids/eyes.png';
  import flames from '../assets/raids/flames.png';
  import gate from '../assets/raids/gate.png';
  import glow from '../assets/raids/glow.png';
  import runes from '../assets/raids/runes.png';
  import sky from '../assets/raids/sky.png';
  import titan from '../assets/raids/titan.png';

  let { highestFloor }: { highestFloor: number } = $props();

  /** The floor to clear before raids open. */
  const FLOOR = 100;
  const cleared = $derived(Math.min(FLOOR, highestFloor - 1));
  const unlocked = $derived(cleared >= FLOOR);

  // Fixed spread, so the embers do not jump around on every update.
  const embers = Array.from({ length: 46 }, (_, i) => ({
    left: (i * 37 + 11) % 100,
    size: 3 * (1 + ((i * 7) % 2)),
    time: 5 + ((i * 13) % 9),
    delay: -((i * 29) % 140) / 10,
    drift: ((i * 17) % 90) - 45,
  }));

  /** A style cannot hand each ember its own drift without every frame being worked out anew; a script can. */
  const rising = (e: (typeof embers)[number]) => (node: HTMLElement) => {
    if (motion.level !== 'full' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const run = node.animate(
      [{ translate: '0 0', opacity: 1 }, { translate: `${e.drift}px -105vh`, opacity: 0 }],
      { duration: e.time * 1000, delay: e.delay * 1000, iterations: Infinity },
    );
    return () => run.cancel();
  };
</script>

<div class={['raids', { unlocked }]}>
  <div class="scene" aria-hidden="true">
    <img src={sky} alt="" />
    <img class="runes" src={runes} alt="" />
    <!-- The thing waiting behind it all. -->
    <div class="titan">
      <img src={titan} alt="" />
      <img class="eyes" src={eyes} alt="" />
    </div>
    <img src={gate} alt="" />
    <img class="seam" src={glow} alt="" />
    {#each [180, 620] as x}
      <div class="fire" style:left="{(x - 28) / 8}%"><img src={flames} alt="" /></div>
    {/each}
  </div>

  <div class="embers" aria-hidden="true">
    {#each embers as e}
      <span style:left="{e.left}%" style:width="{e.size}px" style:height="{e.size}px" {@attach rising(e)}></span>
    {/each}
  </div>

  <div class="words">
    <h2>Raids</h2>
    <p class="motto">Where dungeons end, the slaughter begins.</p>
  </div>

  <div class="notice">
    {#if unlocked}
      <b class="soon">Coming Soon</b>
      <p>You have proven yourself. The chains will break.</p>
    {:else}
      <b class="locked"><Icon name="lock" size="1.3em" /> Sealed</b>
      <p>Unlocks after clearing Floor {FLOOR}</p>
      <div class="progress" role="progressbar" aria-valuenow={cleared} aria-valuemin="0" aria-valuemax={FLOOR} aria-label="Floors cleared">
        <span style:width="{(100 * cleared) / FLOOR}%"></span>
      </div>
      <small>{cleared} / {FLOOR} floors cleared</small>
    {/if}
  </div>
</div>

<style>
  .raids {
    position: relative; isolation: isolate; overflow: hidden; height: calc(100vh - 7rem); min-height: 32rem; display: flex; flex-direction: column;
    justify-content: space-between; align-items: center; padding: 1.5rem 1rem; text-align: center; container-type: size;
    border: 4px solid #b3361a; box-shadow: 0 0 0 4px #1c0605;
  }
  /* Twice as wide as tall, filling the frame and cut off where it reaches beyond it. */
  .scene { position: absolute; z-index: -2; left: 50%; top: 50%; width: max(100%, 200cqh + 6rem); aspect-ratio: 2; translate: -50% -50%; }
  .scene img { position: absolute; left: 0; top: 0; width: 100%; height: 100%; max-width: none; image-rendering: pixelated; }
  .scene img.runes { left: 31.5%; top: 0.5%; width: 37%; height: 74%; opacity: 0.8; will-change: transform; animation: turn 80s linear infinite; }
  .titan { position: absolute; inset: 0; will-change: transform; animation: breathe 5s ease-in-out infinite alternate; }
  .scene img.eyes { animation: glare 3.4s ease-in-out infinite; }
  .scene img.seam { will-change: opacity; animation: seep 2s ease-in-out infinite alternate; }
  /* Four frames side by side, standing in the bowls of the braziers. */
  .fire { position: absolute; top: 64%; width: 7%; height: 16%; overflow: hidden; }
  .scene .fire img { width: 400%; animation: frames 0.6s steps(4) infinite; }
  /* Darkens the edges, so the gate draws the eye. */
  .raids::after { content: ''; position: absolute; z-index: -1; inset: 0; background: radial-gradient(ellipse at 50% 55%, #0000 35%, #000c 100%); }
  h2 {
    margin: 0; font-size: clamp(3.5rem, 11vh, 7rem); line-height: 1; letter-spacing: 0.3em; margin-right: -0.3em; text-transform: uppercase; font-weight: 900;
    background: linear-gradient(#fff1c4 0 30%, #ffd45a 30% 46%, #ffa62b 46% 62%, #f0601a 62% 78%, #e0240f 78%); -webkit-background-clip: text; background-clip: text; color: transparent;
    font-weight: 400; filter: drop-shadow(0 4px 0 #3a0500) drop-shadow(0 4px 0 #1c0200);
  }
  .motto { margin: 0.4rem 0 0; color: #ffc9a3; font-size: 1.05rem; letter-spacing: 0.25em; text-transform: uppercase; text-shadow: 0 2px 6px #000; }
  .notice {
    min-width: min(24rem, 90%); padding: 0.8rem 2.5rem 1rem; background: #140304f2;
    border: 4px solid #8a3018; box-shadow: 0 0 0 4px #0a0202, inset 0 0 0 4px #3a0d08; display: flex; flex-direction: column; align-items: center; gap: 0.35rem;
  }
  .notice p { margin: 0; color: #ffe3cf; }
  .notice b { display: flex; align-items: center; gap: 0.5rem; letter-spacing: 0.3em; text-transform: uppercase; }
  .locked { color: #ff6b4a; font-size: 1.4rem; }
  .soon { font-size: 2.2rem; color: #ffd45a; text-shadow: 0 3px 0 #7a1c08; }
  .progress { width: 18rem; height: 0.7rem; background: #2a0d0b; border: 2px solid #8a3018; }
  .progress span { display: block; height: 100%; background: linear-gradient(90deg, #e0240f, #ffa62b); }
  small { color: #d9a48c; }

  .embers { position: absolute; z-index: -1; inset: 0; pointer-events: none; }
  .embers span { position: absolute; bottom: -10px; background: #ffb04a; box-shadow: 0 0 0 2px #c8380e66; }
  @keyframes turn { to { transform: rotate(360deg); } }
  @keyframes breathe { to { transform: translateY(-1.5%); } }
  @keyframes glare { 0%, 70%, 100% { opacity: 1; } 76% { opacity: 0.15; } 82% { opacity: 1; } }
  @keyframes seep { from { opacity: 0.35; } }
  @keyframes frames { to { transform: translateX(-100%); } }
  @media (prefers-reduced-motion: reduce) {
    .scene img, .titan, .scene .fire img { animation: none !important; }
    .embers { display: none; }
  }
</style>
