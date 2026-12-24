<!-- What happens when a relic drops: the rarer it is, the bigger the moment. -->
<script lang="ts">
  import { RARITIES } from '../game/relics';

  let { rarity, shift = 0, done }: { rarity: number; shift?: number; done: () => void } = $props();

  // Per rarity: seconds on screen, rings on the floor and sparks flying.
  const SHOWS = [
    { time: 1.1, rings: 0, sparks: 0 },
    { time: 1.4, rings: 1, sparks: 6 },
    { time: 1.8, rings: 2, sparks: 10 },
    { time: 2.3, rings: 2, sparks: 16 },
    { time: 3.2, rings: 3, sparks: 30 },
    { time: 4.5, rings: 4, sparks: 44 },
  ];
  let show = $derived(SHOWS[rarity]!);
</script>

<div
  class="drop r{rarity}"
  style:--c={RARITIES[rarity]!.color}
  style:--time="{show.time}s"
  style:--shift="{shift}px"
  aria-hidden="true"
  onanimationend={(e) => e.target === e.currentTarget && done()}
>
  {#if rarity >= 4}<i class="flash"></i>{/if}
  {#if rarity >= 3}
    <i class="rays"></i>
    <i class="beam"></i>
  {/if}
  {#each Array(show.rings) as _, i}<i class="ring" style:animation-delay="{0.15 + i * 0.25}s"></i>{/each}
  {#each Array(show.sparks) as _, i}
    <i class="spark" style:--angle="{(360 / show.sparks) * i}deg" style:--far="{70 + ((i * 37) % 60) + rarity * 14}px" style:animation-delay="{0.15 + (i % 3) * 0.12}s"></i>
  {/each}
  <svg class="gem" viewBox="0 0 40 48">
    <path d="M20 2L36 16L20 46L4 16Z" />
    <path class="facet" d="M4 16H36 M20 2L13 16L20 46L27 16Z" />
  </svg>
  <b class="label">{RARITIES[rarity]!.name} relic!</b>
</div>

<style>
  /* A point in the middle of the arena; everything is placed around it. */
  .drop { position: absolute; left: calc(50% + var(--shift)); top: 42%; width: 0; height: 0; z-index: 4; pointer-events: none; animation: life var(--time) linear forwards; }
  i, .gem, .label { position: absolute; display: block; }

  .gem { width: 44px; height: 53px; left: -22px; top: -26px; fill: var(--c); stroke: #0a0612; stroke-width: 2.5; stroke-linejoin: round; filter: drop-shadow(0 0 8px var(--c)); animation: pop var(--time) ease-out forwards; }
  .facet { fill: #fff5; stroke-width: 1.2; }
  .label {
    left: 0; top: 40px; translate: -50% 0; white-space: nowrap; font-size: 1.4rem; font-weight: 900; color: var(--c);
    -webkit-text-stroke: 0.2em #0a0612; paint-order: stroke fill; text-shadow: 0 3px 6px #000c; animation: name var(--time) ease-out forwards;
  }
  .ring { width: 180px; height: 44px; left: -90px; top: 8px; border: 3px solid var(--c); border-radius: 50%; box-shadow: 0 0 14px var(--c); opacity: 0; animation: ring 0.9s ease-out forwards; }
  .spark { width: 7px; height: 7px; left: -3px; top: -3px; background: var(--c); border: 1px solid #fff; rotate: 45deg; box-shadow: 0 0 8px var(--c); opacity: 0; animation: spark 0.9s ease-out forwards; }
  .beam { width: 70px; height: 700px; left: -35px; bottom: -30px; background: linear-gradient(90deg, transparent, var(--c), #fff, var(--c), transparent); mask-image: linear-gradient(transparent, #000 60%, #000 92%, transparent); transform-origin: center; animation: beam var(--time) ease-out forwards; }
  .rays { width: 340px; height: 340px; left: -170px; top: -170px; border-radius: 50%; background: repeating-conic-gradient(var(--c) 0 9deg, transparent 9deg 30deg); mask-image: radial-gradient(closest-side, #000 20%, transparent); animation: rays var(--time) linear forwards; }

  /* Epic and up: the gem turns as it arrives. */
  .r3 .gem, .r4 .gem, .r5 .gem { animation-name: spin-in; }
  .r4 .gem, .r5 .gem { width: 76px; height: 91px; left: -38px; top: -46px; }
  .r4 .label, .r5 .label { top: 60px; font-size: 2.6rem; letter-spacing: 0.08em; text-transform: uppercase; }
  .r4 .beam, .r5 .beam { width: 150px; left: -75px; }
  .r4 .rays, .r5 .rays { width: 620px; height: 620px; left: -310px; top: -310px; }
  .r4 .ring, .r5 .ring { width: 340px; height: 80px; left: -170px; top: -4px; }
  .flash { position: fixed; inset: -100vmax; background: radial-gradient(circle, #fff6d0 0, var(--c) 12%, transparent 40%); opacity: 0; animation: flash 0.7s ease-out forwards; }

  /* Mythic: the whole show keeps turning through the rainbow. */
  /* The colour itself runs, not a filter on the whole drop: that would pin the page-wide flash inside the page and make it scroll. */
  .drop.r5 { animation: life var(--time) linear forwards, hues 1.2s linear infinite; }
  .r5 .label { -webkit-text-stroke: 0; color: transparent; text-shadow: none; filter: drop-shadow(0 0 6px #000) drop-shadow(0 2px 2px #000); background: linear-gradient(90deg, #ff3b5c, #ffb52e, #fff15a, #5fff7a, #35c8ff, #b56bff); background-clip: text; }
  @keyframes hues { 0%, 100% { --c: #ff3b5c; } 17% { --c: #ffb52e; } 34% { --c: #fff15a; } 50% { --c: #5fff7a; } 67% { --c: #35c8ff; } 84% { --c: #b56bff; } }

  @keyframes life { to { opacity: 1; } }
  @keyframes pop {
    0% { transform: translateY(30px) scale(0); }
    18% { transform: translateY(-26px) scale(1.3); }
    30% { transform: translateY(0) scale(0.92); }
    40% { transform: translateY(-8px) scale(1); }
    50%, 80% { transform: none; opacity: 1; }
    100% { transform: translateY(-40px) scale(0.6); opacity: 0; }
  }
  @keyframes spin-in {
    0% { transform: translateY(60px) scale(0) rotateY(0); }
    30% { transform: translateY(-20px) scale(1.5) rotateY(720deg); }
    45%, 82% { transform: translateY(0) scale(1) rotateY(1080deg); opacity: 1; }
    100% { transform: translateY(-50px) scale(0.6) rotateY(1080deg); opacity: 0; }
  }
  @keyframes name {
    0%, 12% { transform: scale(0); opacity: 0; }
    24% { transform: scale(1.3); opacity: 1; }
    32%, 80% { transform: none; opacity: 1; }
    100% { transform: translateY(-20px); opacity: 0; }
  }
  @keyframes ring { from { transform: scale(0.2); opacity: 1; } to { transform: scale(1.8); opacity: 0; } }
  @keyframes spark {
    from { transform: rotate(-45deg) rotate(var(--angle)) translateX(10px) rotate(45deg); opacity: 1; }
    to { transform: rotate(-45deg) rotate(var(--angle)) translateX(var(--far)) rotate(45deg) scale(0.4); opacity: 0; }
  }
  @keyframes beam { 0% { transform: scaleX(0); opacity: 0; } 15% { transform: scaleX(1.5); opacity: 0.9; } 30%, 70% { transform: scaleX(1); opacity: 0.6; } 100% { transform: scaleX(0); opacity: 0; } }
  @keyframes rays { 0% { transform: rotate(0) scale(0.3); opacity: 0; } 20% { opacity: 0.55; } 75% { opacity: 0.45; } 100% { transform: rotate(120deg) scale(1.1); opacity: 0; } }
  @keyframes flash { 0% { opacity: 0; } 15% { opacity: 0.85; } 100% { opacity: 0; } }

  /* Without animations: the gem and its name, standing still until it goes. */
  @media (prefers-reduced-motion: reduce) {
    .flash, .rays, .beam, .ring, .spark { display: none; }
    .drop.r5 { animation: life var(--time) linear forwards; }
    .gem, .label, .r3 .gem, .r4 .gem { animation: none; }
  }
</style>
