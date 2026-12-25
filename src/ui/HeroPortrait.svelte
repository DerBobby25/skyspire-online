<!-- The hero as dressed right now: every piece of gear shows, and changes its look at each milestone. Face and hair are
     the player's choice. Painted in pixels by pixel/heroArt.ts. -->
<script lang="ts">
  import { GEAR, MILESTONE, gearName, type GearId } from '../game/gear';
  import type { Look } from '../game/look';
  import { toUrl } from './pixel/canvasUrl';
  import { HERO_PAD, paintHero } from './pixel/heroArt';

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
  let href = $derived.by(() => {
    const [has, t, [skin, face, hair, hairColor]] = JSON.parse(dress);
    return toUrl([paintHero(has, t, { skin, face, hair, hairColor })]);
  });
</script>

<svg class="portrait" viewBox="0 0 100 140" role="img" aria-label="Your hero. {worn.join(', ')}">
  <title>{worn.join('\n')}</title>
  <image {href} x={-HERO_PAD} y={-HERO_PAD} width={100 + HERO_PAD * 2} height={140 + HERO_PAD * 2} />
</svg>

<style>
  .portrait { display: block; width: 100%; height: 100%; overflow: visible; }
  image { image-rendering: pixelated; }
</style>
