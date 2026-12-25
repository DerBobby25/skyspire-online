<!--
  The portrait with what the equipped relics do to it. The rarest relic sets the aura, and each kind of
  bonus among the relics adds its own effect. The effects are painted in pixels by pixel/auraArt.ts.
-->
<script lang="ts">
  import { GEAR, MILESTONE, type GearId } from '../game/gear';
  import { RARITIES, type Relic, type RelicStat } from '../game/relics';
  import type { Look } from '../game/look';
  import HeroPortrait from './HeroPortrait.svelte';
  import { AURA_FPS, AURA_FRAMES, AURA_PAD, paintBehind, paintFront, type Aura } from './pixel/auraArt';
  import { toUrl } from './pixel/canvasUrl';
  import { paintHero } from './pixel/heroArt';
  import type { Canvas } from './pixel/paint.mjs';

  let { gear, look, relics }: { gear: Record<GearId, number>; look: Look; relics: Relic[] } = $props();

  let best = $derived(relics.reduce((top, r) => Math.max(top, r.rarity), -1));
  let stats = $derived([...new Set<RelicStat>(relics.flatMap((r) => r.effects.map((e) => e.stat)))].sort());
  let runes = $derived(relics.some((r) => r.skill));

  // As strings, so that the loops are only painted anew when something about them changes.
  let magic = $derived(JSON.stringify([best, stats, runes]));
  /** The outline follows the figure, which changes with what it wears. */
  let dress = $derived(
    best >= 3
      ? JSON.stringify([
          Object.fromEntries(GEAR.map((g) => [g.id, gear[g.id] > 0 ? 1 : 0])),
          Object.fromEntries(GEAR.map((g) => [g.id, Math.min(4, Math.floor(gear[g.id] / MILESTONE))])),
          look.hair,
        ])
      : '',
  );

  const read = (text: string): Aura => {
    const [rarity, kinds, skill] = JSON.parse(text);
    return { best: rarity, color: RARITIES[rarity]?.color ?? '#ffffff', stats: new Set(kinds), runes: skill };
  };
  const loop = (paint: (f: number) => Canvas) => toUrl(Array.from({ length: AURA_FRAMES }, (_, f) => paint(f)));

  let behind = $derived.by(() => {
    const aura = read(magic);
    if (aura.best < 1) return '';
    const [has, t, hair] = dress ? JSON.parse(dress) : [];
    const figure = dress ? paintHero(has, t, { skin: 0, face: 0, hair, hairColor: 0 }) : undefined;
    return loop((f) => paintBehind(aura, figure!, f));
  });
  let front = $derived.by(() => {
    const aura = read(magic);
    return aura.runes || aura.stats.size ? loop((f) => paintFront(aura, f)) : '';
  });
  let speed = $derived(stats.includes('speed'));

  const width = 100 + AURA_PAD * 2, height = 140 + AURA_PAD * 2;
</script>

{#snippet layer(href: string)}
  <svg class="layer" viewBox="0 0 100 140" aria-hidden="true">
    <svg x={-AURA_PAD} y={-AURA_PAD} {width} {height} viewBox="0 0 {width} {height}" overflow="hidden">
      <image {href} width={width * AURA_FRAMES} {height} style:--run="{-width * AURA_FRAMES}px" style:animation="frames {AURA_FRAMES / AURA_FPS}s steps({AURA_FRAMES}) infinite" />
    </svg>
  </svg>
{/snippet}

<div class="avatar">
  {#if behind}
    <div class={['aura', { mythic: best >= 5 }]}>{@render layer(behind)}</div>
  {/if}

  <!-- Attack speed: two afterimages trailing to the sides. -->
  {#if speed}
    <div class="ghost left" aria-hidden="true"><HeroPortrait {gear} {look} /></div>
    <div class="ghost right" aria-hidden="true"><HeroPortrait {gear} {look} /></div>
  {/if}

  <div class="body"><HeroPortrait {gear} {look} /></div>

  {#if front}{@render layer(front)}{/if}
</div>

<style>
  .avatar { position: relative; height: 100%; }
  .aura, .layer, .body, .ghost { position: absolute; inset: 0; }
  .layer { width: 100%; height: 100%; overflow: visible; pointer-events: none; }
  image { image-rendering: pixelated; }
  /* A mythic relic turns the aura through all colours. */
  .mythic { animation: mythic 3s linear infinite; }
  .ghost { opacity: 0.3; filter: hue-rotate(160deg) saturate(2); pointer-events: none; animation: trail 0.7s steps(5) infinite alternate; }
  .ghost.left { --shift: -13px; }
  .ghost.right { --shift: 13px; animation-delay: -0.35s; }
  @keyframes mythic { to { filter: hue-rotate(360deg); } }
  @keyframes trail { from { transform: translateX(0); opacity: 0.05; } to { transform: translateX(var(--shift)); opacity: 0.38; } }
  @keyframes -global-frames { to { transform: translateX(var(--run)); } }
  /* Without animations the lasting effects stay as they are. */
  @media (prefers-reduced-motion: reduce) {
    .mythic, .ghost { animation: none; }
    image { animation: none !important; }
  }
</style>
