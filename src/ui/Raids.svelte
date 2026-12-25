<!-- The raids to come: nothing to play yet, only the promise of something terrible behind a chained gate. -->
<script lang="ts">
  import Icon from './Icon.svelte';

  let { highestFloor }: { highestFloor: number } = $props();

  /** The floor to clear before raids open. */
  const FLOOR = 100;
  const cleared = $derived(Math.min(FLOOR, highestFloor - 1));
  const unlocked = $derived(cleared >= FLOOR);

  // Fixed spread, so the embers do not jump around on every update.
  const embers = Array.from({ length: 46 }, (_, i) => ({
    left: (i * 37 + 11) % 100,
    size: 2 + ((i * 7) % 5),
    time: 5 + ((i * 13) % 9),
    delay: -((i * 29) % 140) / 10,
    drift: ((i * 17) % 90) - 45,
  }));
</script>

<div class={['raids', { unlocked }]}>
  <svg class="scene" viewBox="0 0 1600 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="raid-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#0a0205" />
        <stop offset="0.55" stop-color="#3a0a0a" />
        <stop offset="1" stop-color="#a5300c" />
      </linearGradient>
      <radialGradient id="raid-sun">
        <stop offset="0" stop-color="#ffd08a" />
        <stop offset="0.45" stop-color="#ff5a1f" />
        <stop offset="1" stop-color="#ff2a00" stop-opacity="0" />
      </radialGradient>
    </defs>
    <rect width="1600" height="800" fill="url(#raid-sky)" />
    <circle class="sun" cx="800" cy="300" r="330" fill="url(#raid-sun)" />
    <g class="runes" fill="none" stroke="#ff8a3d">
      <circle cx="800" cy="300" r="262" stroke-width="3" stroke-dasharray="4 18 40 18" />
      <circle cx="800" cy="300" r="290" stroke-width="10" stroke-dasharray="3 34" />
      <path stroke-width="2" d="M800 38L1027 431H573z M800 562L573 169h454z" />
    </g>

    <!-- The thing waiting behind it all. -->
    <g class="titan">
      <path fill="#0b0204" d="M800 150c-80 0-132 52-140 130l-92-30c-70-24-124-80-136-168-40 110 6 214 110 262l60 26c-108 24-190 100-214 210l-34 160h892l-34-160c-24-110-106-186-214-210l60-26c104-48 150-152 110-262-12 88-66 144-136 168l-92 30c-8-78-60-130-140-130z" />
      <g class="eyes" fill="#ffd45a">
        <path d="M716 296l62 20-10 16-44-10z M884 296l-62 20 10 16 44-10z" />
        <path d="M770 262l12 16-8 6z M830 262l-12 16 8 6z" />
      </g>
    </g>

    <path fill="#160406" d="M0 800V520l90-70 50 40 120-170 70 120 60-50 90 150 40-30 80 140v150z M1600 800V500l-80-60-60 50-110-190-80 130-50-40-100 170-40-30-80 130v140z" />

    <!-- The sealed gate and its chains. -->
    <g>
      <path fill="#12070a" stroke="#ff6a26" stroke-width="5" d="M575 800V560c0-130 100-215 225-215s225 85 225 215v240z" />
      <path fill="none" stroke="#7a2a12" stroke-width="3" d="M800 345v455 M618 800V566c0-104 82-178 182-178s182 74 182 178v234" />
      <path class="seam" fill="none" stroke="#ffb45a" stroke-width="4" d="M800 352v448" />
      <g fill="none" stroke="#6b5550" stroke-width="15" stroke-linecap="round">
        <path stroke-dasharray="26 22" d="M560 460L1040 760 M1040 460L560 760" />
      </g>
      <g fill="none" stroke="#a08a82" stroke-width="6" stroke-linecap="round">
        <path stroke-dasharray="4 44" d="M560 460L1040 760 M1040 460L560 760" />
      </g>
      <circle cx="800" cy="610" r="62" fill="#1d0a0c" stroke="#ff8a3d" stroke-width="7" />
      <path class="seal" fill="#ffb45a" d="M800 570l13 27 27 13-27 13-13 27-13-27-27-13 27-13z" />
    </g>

    {#each [430, 1170] as x}
      <g transform="translate({x} 640)">
        <path fill="#22100c" stroke="#8a3a18" stroke-width="3" d="M-48 0h96l-18 40h-60z M-12 40h24l10 120h-44z" />
        <path class="flame" fill="#ff6a1f" d="M0 4c-44-6-50-46-24-74 0 20 8 28 16 28-8-34 4-66 30-92-4 40 34 56 30 94-2 28-24 44-52 44z" />
        <path class="flame inner" fill="#ffd45a" d="M0 2c-22-4-26-24-12-38 2 10 6 14 10 14-2-16 4-30 16-42 0 20 16 28 14 46-2 14-12 20-28 20z" />
      </g>
    {/each}
  </svg>

  <div class="embers" aria-hidden="true">
    {#each embers as e}
      <span style:left="{e.left}%" style:width="{e.size}px" style:height="{e.size}px" style:animation-duration="{e.time}s" style:animation-delay="{e.delay}s" style:--drift="{e.drift}px"></span>
    {/each}
  </div>

  <div class="words">
    <h2>Raids</h2>
    <p class="motto">Where dungeons end, the slaughter begins.</p>
  </div>

  <div class="plate">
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
    justify-content: space-between; align-items: center; padding: 1.5rem 1rem; text-align: center; border: 2px solid #b3361a; border-radius: 12px;
    box-shadow: 0 0 40px #ff3b1466, inset 0 0 80px #000;
  }
  .scene { position: absolute; z-index: -2; inset: 0; width: 100%; height: 100%; }
  /* Darkens the edges, so the gate draws the eye. */
  .raids::after { content: ''; position: absolute; z-index: -1; inset: 0; background: radial-gradient(ellipse at 50% 55%, #0000 35%, #000c 100%); }
  h2 {
    margin: 0; font-size: clamp(3.5rem, 11vh, 7rem); line-height: 1; letter-spacing: 0.3em; margin-right: -0.3em; text-transform: uppercase; font-weight: 900;
    background: linear-gradient(#fff1c4, #ffa62b 45%, #e0240f); -webkit-background-clip: text; background-clip: text; color: transparent;
    filter: drop-shadow(0 4px 0 #3a0500) drop-shadow(0 0 22px #ff4a14); animation: blaze 2.6s ease-in-out infinite alternate;
  }
  .motto { margin: 0.4rem 0 0; color: #ffc9a3; font-size: 1.05rem; letter-spacing: 0.25em; text-transform: uppercase; text-shadow: 0 2px 6px #000; }
  .plate {
    min-width: min(24rem, 90%); padding: 0.8rem 2.5rem 1rem; background: linear-gradient(90deg, #0000, #140304f2 15% 85%, #0000);
    border-block: 2px solid #ff7a2e; display: flex; flex-direction: column; align-items: center; gap: 0.35rem;
  }
  .plate p { margin: 0; color: #ffe3cf; }
  .plate b { display: flex; align-items: center; gap: 0.5rem; letter-spacing: 0.3em; text-transform: uppercase; }
  .locked { color: #ff6b4a; font-size: 1.4rem; }
  .soon { font-size: 2.2rem; color: #ffd45a; text-shadow: 0 0 18px #ff6a1f, 0 3px 4px #000; animation: blaze 1.8s ease-in-out infinite alternate; }
  .progress { width: 18rem; height: 0.7rem; background: #2a0d0b; border: 1px solid #8a3018; border-radius: 6px; overflow: hidden; }
  .progress span { display: block; height: 100%; background: linear-gradient(90deg, #e0240f, #ffa62b); }
  small { color: #d9a48c; }

  .embers { position: absolute; z-index: -1; inset: 0; pointer-events: none; }
  .embers span { position: absolute; bottom: -10px; border-radius: 50%; background: #ffb04a; box-shadow: 0 0 8px 2px #ff5a1f; animation: rise linear infinite; }
  @keyframes rise { to { translate: var(--drift) -105vh; opacity: 0; } }
  .sun { animation: pulse 4s ease-in-out infinite alternate; transform-origin: 800px 300px; }
  @keyframes pulse { to { transform: scale(1.12); } }
  .runes { opacity: 0.55; transform-origin: 800px 300px; animation: turn 80s linear infinite; }
  @keyframes turn { to { rotate: 360deg; } }
  .titan { animation: breathe 5s ease-in-out infinite alternate; }
  @keyframes breathe { to { translate: 0 -14px; } }
  .eyes { filter: drop-shadow(0 0 10px #ff6a00); animation: glare 3.4s ease-in-out infinite; }
  @keyframes glare { 0%, 70%, 100% { opacity: 1; } 76% { opacity: 0.15; } 82% { opacity: 1; } }
  .seam, .seal { filter: drop-shadow(0 0 8px #ff8a1f); animation: seep 2s ease-in-out infinite alternate; }
  @keyframes seep { from { opacity: 0.35; } }
  .flame { transform-box: fill-box; transform-origin: 50% 100%; animation: flicker 0.5s ease-in-out infinite alternate; }
  .flame.inner { animation-duration: 0.34s; }
  @keyframes flicker { to { transform: scale(0.9, 1.12); } }
  @keyframes blaze { to { filter: drop-shadow(0 4px 0 #3a0500) drop-shadow(0 0 40px #ff6a14) brightness(1.15); } }
  @media (prefers-reduced-motion: reduce) {
    h2, .soon, .sun, .runes, .titan, .eyes, .seam, .seal, .flame { animation: none; }
    .embers { display: none; }
  }
</style>
