<!-- What happens when a relic drops: the rarer it is, the bigger the moment. -->
<script lang="ts" module>
  import { RARITIES } from '../game/relics';
  import { paintGem, paintRing } from './pixel/relicArt';
  import { toUrl } from './pixel/url';

  // Painted once per rarity, not anew for every drop.
  const kept: { gem: string; ring: string }[] = [];
  export const dropArtOf = (rarity: number) =>
    (kept[rarity] ??= { gem: toUrl([paintGem(RARITIES[rarity]!.color)]), ring: toUrl([paintRing(RARITIES[rarity]!.color)]) });
</script>

<script lang="ts">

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
  // Painted in one colour; for a mythic drop a filter turns these two through the rainbow.
  let art = $derived(dropArtOf(rarity));
</script>

<div
  data-timer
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
  {#each Array(show.rings) as _, i}<img class="ring" src={art.ring} alt="" style:animation-delay="{0.15 + i * 0.25}s" />{/each}
  {#each Array(show.sparks) as _, i}
    <i class="spark" style:--angle="{(360 / show.sparks) * i}deg" style:--far="{70 + ((i * 37) % 60) + rarity * 14}px" style:animation-delay="{0.15 + (i % 3) * 0.12}s"></i>
  {/each}
  <img class="gem" src={art.gem} alt="" />
  <b class="label">{RARITIES[rarity]!.name} relic!</b>
</div>

<style>
  /* A point in the middle of the arena; everything is placed around it. */
  .drop { position: absolute; left: calc(50% + var(--shift)); top: 42%; width: 0; height: 0; z-index: 4; pointer-events: none; animation: life var(--time) linear forwards; }
  i, img, .label { position: absolute; display: block; }
  img { image-rendering: pixelated; max-width: none; }

  .gem { width: 48px; height: 56px; left: -24px; top: -28px; animation: pop var(--time) ease-out forwards; }
  .label {
    left: 0; top: 40px; translate: -50% 0; white-space: nowrap; font-size: 1.6rem; color: var(--c);
    text-shadow: -2px 0 0 #0a0612, 2px 0 0 #0a0612, 0 -2px 0 #0a0612, 0 2px 0 #0a0612, 2px 2px 0 #0a0612, -2px -2px 0 #0a0612, 2px -2px 0 #0a0612, -2px 2px 0 #0a0612; animation: name var(--time) ease-out forwards;
  }
  .ring { width: 180px; height: 48px; left: -90px; top: 6px; opacity: 0; animation: ring 0.9s steps(9) forwards; }
  .spark { width: 8px; height: 8px; left: -4px; top: -4px; background: var(--c); box-shadow: inset 0 0 0 2px #fff9; opacity: 0; animation: spark 0.9s steps(9) forwards; }
  /* A column of hard-edged bands. */
  .beam { width: 70px; height: 700px; left: -35px; bottom: -30px; background: linear-gradient(90deg, #0000 0 10%, color-mix(in srgb, var(--c) 45%, #0000) 10% 25%, var(--c) 25% 40%, #fff 40% 60%, var(--c) 60% 75%, color-mix(in srgb, var(--c) 45%, #0000) 75% 90%, #0000 90%); mask-image: linear-gradient(transparent 0 15%, #0005 15% 30%, #000a 30% 45%, #000 45% 90%, #000a 90% 95%, #0000 95%); transform-origin: center; animation: beam var(--time) steps(8) forwards; }
  .rays { width: 340px; height: 340px; left: -170px; top: -170px; border-radius: 50%; background: repeating-conic-gradient(var(--c) 0 9deg, transparent 9deg 30deg); mask-image: radial-gradient(closest-side, #000 0 35%, #000a 35% 55%, #0006 55% 75%, #0003 75% 92%, #0000 92%); animation: rays var(--time) steps(24) forwards; }

  /* Epic and up: the gem leaps higher as it arrives. It does not turn, which would thin its pixels to a flickering line. */
  .r3 .gem, .r4 .gem, .r5 .gem { animation-name: spin-in; }
  .r4 .gem, .r5 .gem { width: 96px; height: 112px; left: -48px; top: -56px; }
  .r4 .label, .r5 .label { top: 60px; font-size: 2.6rem; letter-spacing: 0.08em; text-transform: uppercase; }
  .r4 .beam, .r5 .beam { width: 150px; left: -75px; }
  .r4 .rays, .r5 .rays { width: 620px; height: 620px; left: -310px; top: -310px; }
  .r4 .ring, .r5 .ring { width: 360px; height: 96px; left: -180px; top: -12px; }
  /* The whole screen lights up for a moment, evenly: a shape would show its edges and where its middle is. */
  .flash { position: fixed; inset: 0; background: color-mix(in srgb, var(--c) 65%, #fff); opacity: 0; animation: flash 0.6s steps(3) forwards; }

  /* Mythic: the whole show keeps turning through the rainbow. */
  /* The colour itself runs, not a filter on the whole drop: that would pin the page-wide flash inside the page and make it scroll. */
  .drop.r5 { animation: life var(--time) linear forwards, hues 1.2s linear infinite; }
  .r5 .label { color: transparent; text-shadow: none; filter: drop-shadow(0 0 6px #000) drop-shadow(0 2px 2px #000); background: linear-gradient(90deg, #ff3b5c, #ffb52e, #fff15a, #5fff7a, #35c8ff, #b56bff); background-clip: text; }
  @keyframes hues { 0%, 100% { --c: #ff3b5c; } 17% { --c: #ffb52e; } 34% { --c: #fff15a; } 50% { --c: #5fff7a; } 67% { --c: #35c8ff; } 84% { --c: #b56bff; } }
  .r5 .gem { animation: spin-in var(--time) ease-out forwards, turn-hue 1.2s linear infinite; }
  .r5 .ring { animation: ring 0.9s steps(9) forwards, turn-hue 1.2s linear infinite; }
  @keyframes turn-hue { to { filter: hue-rotate(360deg); } }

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
    0% { transform: translateY(60px) scale(0); }
    16% { transform: translateY(-24px) scale(1.35); }
    26% { transform: translateY(4px) scale(0.9); }
    36% { transform: translateY(-10px) scale(1.08); }
    45%, 82% { transform: translateY(0) scale(1); opacity: 1; }
    100% { transform: translateY(-50px) scale(0.6); opacity: 0; }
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
  @keyframes flash { 0% { opacity: 0; } 20% { opacity: 0.4; } 100% { opacity: 0; } }

  /* Reduced leaves the rainbow standing; minimal keeps only the time the drop stays. */
  :global(:root[data-motion='reduced']) .drop.r5 { animation: life var(--time) linear forwards; }
  :global(:root[data-motion='reduced']) .r5 .gem { animation: spin-in var(--time) ease-out forwards; }
  :global(:root[data-motion='reduced']) .r5 .ring { animation: ring 0.9s steps(9) forwards; }
  :global(:root[data-motion='minimal']) .drop.r5 { animation: life var(--time) linear forwards; }
  /* Without animations: the gem and its name, standing still until it goes. */
  @media (prefers-reduced-motion: reduce) {
    .flash, .rays, .beam, .ring, .spark { display: none; }
    .drop.r5 { animation: life var(--time) linear forwards; }
    .gem, .label, .r3 .gem, .r4 .gem, .r5 .gem { animation: none; }
  }
</style>
