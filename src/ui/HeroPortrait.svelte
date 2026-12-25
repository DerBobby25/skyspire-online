<!-- The hero as dressed right now: every piece of gear shows, and changes its look at each milestone. Face and hair are
     the player's choice. Painted in pixels by pixel/heroArt.ts. -->
<script lang="ts">
  import { GEAR, MILESTONE, gearName, type GearId } from '../game/gear';
  import type { Look } from '../game/look';
  import { FINE } from './pixel/fine';
  import { HERO_FPS, HERO_FRAMES, HERO_PAD, HERO_VIEW } from './pixel/heroArt';
  import { requestHero, type Strips } from './pixel/painter';

  let { gear, look }: { gear: Record<GearId, number>; look: Look } = $props();

  // One look per milestone, matching the five names of each piece.
  const tier = (level: number) => Math.min(4, Math.floor(level / MILESTONE));
  let worn = $derived(
    GEAR.filter((g) => gear[g.id] > 0 || g.id === 'blade' || g.id === 'coat').map((g) => `${g.slot}: ${gearName(g.id, gear[g.id])}`),
  );

  // Everything the picture depends on, so that it is only painted anew when something shows.
  let dress = $derived(
    JSON.stringify([
      Object.fromEntries(GEAR.map((g) => [g.id, gear[g.id] > 0 ? 1 : 0])),
      Object.fromEntries(GEAR.map((g) => [g.id, tier(gear[g.id])])),
      [look.skin, look.face, look.hair, look.hairColor],
    ]),
  );
  /** The picture on show stays until the next one is ready. */
  let shown = $state.raw<Strips>();
  $effect(() => requestHero(dress, (strips) => (shown = strips)));

  const width = 100 + HERO_PAD * 2, height = 140 + HERO_PAD * 2;
</script>

<svg class="portrait" viewBox={HERO_VIEW} role="img" aria-label="Your hero. {worn.join(', ')}">
  <title>{worn.join('\n')}</title>
  {#if shown}
    <svg x={-HERO_PAD} y={-HERO_PAD} {width} {height} viewBox="0 0 {width * FINE} {height * FINE}" overflow="hidden">
      <image href={shown.urls[0]} width={width * FINE * shown.frames} height={height * FINE} style:--run="{-width * FINE * shown.frames}px" style:animation={shown.frames > 1 ? `hero-idle ${HERO_FRAMES / HERO_FPS}s steps(${HERO_FRAMES}) infinite` : 'none'} />
    </svg>
  {/if}
</svg>

<style>
  .portrait { display: block; width: 100%; height: 100%; overflow: visible; }
  image { image-rendering: pixelated; }
  @keyframes -global-hero-idle { to { transform: translateX(var(--run)); } }
  @media (prefers-reduced-motion: reduce) { image { animation: none !important; } }
</style>
