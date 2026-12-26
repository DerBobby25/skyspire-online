<!-- The hero as dressed right now: every piece of gear shows, and changes its look at each milestone. Face and hair are
     the player's choice. Painted in pixels by pixel/heroArt.ts. -->
<script lang="ts">
  import { GEAR, gearName, type GearId } from '../game/gear';
  import type { Look } from '../game/look';
  import { flipbook } from './flipbook';
  import { FINE } from './pixel/fine';
  import { HERO_FPS, HERO_FRAMES, HERO_PAD, HERO_VIEW } from './pixel/heroArt';
  import { heroDress, requestHero, type Strips } from './pixel/painter';

  let { gear, look }: { gear: Record<GearId, number>; look: Look } = $props();

  let worn = $derived(
    GEAR.filter((g) => gear[g.id] > 0 || g.id === 'blade' || g.id === 'coat').map((g) => `${g.slot}: ${gearName(g.id, gear[g.id])}`),
  );

  // Painted anew only when something shows.
  let dress = $derived(heroDress(gear, look));
  /** The picture on show stays until the next one is ready. */
  let shown = $state.raw<Strips>();
  $effect(() => requestHero(dress, (strips) => (shown = strips)));

  const width = 100 + HERO_PAD * 2, height = 140 + HERO_PAD * 2;
</script>

<svg class="portrait" viewBox={HERO_VIEW} role="img" aria-label="Your hero. {worn.join(', ')}">
  <title>{worn.join('\n')}</title>
  {#if shown}
    <svg x={-HERO_PAD} y={-HERO_PAD} {width} {height} viewBox="0 0 {width * FINE} {height * FINE}" overflow="hidden">
      <image href={shown.urls[0]} width={width * FINE * shown.frames} height={height * FINE} {@attach flipbook(shown.frames, HERO_FRAMES / HERO_FPS, width * FINE)} />
    </svg>
  {/if}
</svg>

<style>
  .portrait { display: block; width: 100%; height: 100%; overflow: visible; }
  image { image-rendering: pixelated; }
</style>
