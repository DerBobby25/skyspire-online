<!--
  The portrait with what the equipped relics do to it. The rarest relic sets the aura, and each kind of
  bonus among the relics adds its own effect. The effects are painted in pixels by pixel/auraArt.ts.
-->
<script lang="ts">
  import type { GearId } from '../game/gear';
  import type { Relic } from '../game/relics';
  import type { Look } from '../game/look';
  import { flipbook } from './flipbook';
  import HeroPortrait from './HeroPortrait.svelte';
  import { AURA_FPS, AURA_FRAMES, AURA_PAD } from './pixel/auraArt';
  import { FINE } from './pixel/fine';
  import { HERO_VIEW } from './pixel/heroArt';
  import { auraParts, requestAura, type Strips } from './pixel/painter';

  let { gear, look, relics }: { gear: Record<GearId, number>; look: Look; relics: Relic[] } = $props();

  let best = $derived(relics.reduce((top, r) => Math.max(top, r.rarity), -1));
  let speed = $derived(relics.some((r) => r.effects.some((e) => e.stat === 'speed')));

  // The loops are only painted anew when these strings change. The outline follows the figure and what it wears.
  let parts = $derived(auraParts(gear, look, relics));
  let magic = $derived(parts.magic);
  let dress = $derived(parts.dress);

  let shown = $state.raw<Strips>();
  $effect(() => requestAura(magic, dress, (strips) => (shown = strips)));
  let behind = $derived(shown?.urls[0]);
  let front = $derived(shown?.urls[1]);

  const width = 100 + AURA_PAD * 2, height = 140 + AURA_PAD * 2;
</script>

{#snippet layer(href: string)}
  <svg class="layer" viewBox={HERO_VIEW} aria-hidden="true">
    <svg x={-AURA_PAD} y={-AURA_PAD} {width} {height} viewBox="0 0 {width * FINE} {height * FINE}" overflow="hidden">
      <image {href} width={width * FINE * AURA_FRAMES} height={height * FINE} {@attach flipbook(AURA_FRAMES, AURA_FRAMES / AURA_FPS, width * FINE)} />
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
  /* Without animations the lasting effects stay as they are. */
  @media (prefers-reduced-motion: reduce) {
    .mythic, .ghost { animation: none; }
  }
</style>
