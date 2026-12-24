<!--
  The portrait with what the equipped relics do to it. The rarest relic sets the aura, and each kind of
  bonus among the relics adds its own effect.
-->
<script lang="ts">
  import type { GearId } from '../game/gear';
  import { RARITIES, type Relic, type RelicStat } from '../game/relics';
  import type { Look } from '../game/look';
  import HeroPortrait from './HeroPortrait.svelte';

  let { gear, look, relics }: { gear: Record<GearId, number>; look: Look; relics: Relic[] } = $props();

  let best = $derived(relics.reduce((top, r) => Math.max(top, r.rarity), -1));
  let color = $derived(RARITIES[best]?.color);
  let stats = $derived(new Set<RelicStat>(relics.flatMap((r) => r.effects.map((e) => e.stat))));
  let runes = $derived(relics.some((r) => r.skill));
</script>

<div class="avatar" style:--aura={color}>
  {#if best >= 1}
    <svg class={['layer', { mythic: best >= 5 }]} viewBox="0 0 100 140" aria-hidden="true">
      <ellipse class="ring" cx="50" cy="132" rx="38" ry="7" />
      {#if best >= 2}<ellipse class={['glow', { pulse: best >= 3 }]} cx="50" cy="78" rx="44" ry="62" />{/if}
      {#if best >= 4}
        <path class="flames" d="M14 132q-12-26 4-44q-2 16 7 20q-10-34 10-52q-4 18 5 22q-4-36 12-58q14 22 10 56q11-4 8-20q18 20 8 54q9-4 8-18q16 18 2 40z" />
      {/if}
    </svg>
  {/if}

  <!-- Attack speed: two afterimages trailing to the sides. -->
  {#if stats.has('speed')}
    <div class="ghost left" aria-hidden="true"><HeroPortrait {gear} {look} /></div>
    <div class="ghost right" aria-hidden="true"><HeroPortrait {gear} {look} /></div>
  {/if}

  <div class={['body', { lit: best >= 3 }]}><HeroPortrait {gear} {look} /></div>

  <svg class="layer" viewBox="0 0 100 140" aria-hidden="true">
    {#if runes}
      <!-- A relic that grants skill ranks: a rune circle under the hero's feet. -->
      <g class="runes">
        <ellipse cx="50" cy="132" rx="32" ry="6" stroke-dasharray="3 5 9 4" />
        <path d="M22 132l3-4 3 4z M72 132h6m-3-3v6 M47 126l6 4m0-4l-6 4" />
      </g>
    {/if}
    {#if stats.has('block')}
      <path class="dome" d="M50 4L92 30V100L50 134L8 100V30Z M8 30L50 52L92 30 M50 52V134" />
    {/if}
    {#if stats.has('hp')}
      <circle class="beat" cx="50" cy="68" r="14" />
    {/if}
    {#if stats.has('attack')}
      {#each [[20, 96, 0], [14, 70, 0.5], [30, 112, 0.9], [24, 48, 1.3]] as [x, y, delay]}
        <path class="spark" style:animation-delay="{delay}s" d="M{x} {y}l2.5-7 2.5 7-2.5 3z" />
      {/each}
    {/if}
    {#if stats.has('xp')}
      {#each [[72, 110, 0.2], [84, 88, 1], [66, 124, 1.7]] as [x, y, delay]}
        <circle class="mote" style:animation-delay="{delay}s" cx={x} cy={y} r="2.6" />
      {/each}
    {/if}
    {#if stats.has('coins')}
      {#each [0, 1, 2] as i}
        <g class="coin" style:animation-delay="{-i * 1.2}s">
          <circle r="4.5" /><path d="M0 -2v4" />
        </g>
      {/each}
    {/if}
    {#if stats.has('critChance')}
      <path class="bolt" d="M16 20l10 14h-7l9 17" />
      <path class="bolt late" d="M86 52l-9 13h6l-8 16" />
    {/if}
    {#if stats.has('critDamage')}
      <path class="star" d="M18 40l3 8 8 1-6 5 2 9-7-5-7 5 2-9-6-5 8-1z" />
    {/if}
    {#if stats.has('accuracy')}
      <g class="sight"><circle cx="57" cy="37" r="6" /><path d="M57 27v7 M57 40v7 M47 37h7 M60 37h7" /></g>
    {/if}
    {#if stats.has('evasion')}
      <g class="wind">
        <path d="M4 66q22-10 40 0" /><path d="M58 100q22-10 40 2" /><path d="M10 116q16-8 30 0" />
      </g>
    {/if}
  </svg>
</div>

<style>
  /* A mythic relic turns the aura through all colours. */
  .mythic { animation: mythic 3s linear infinite; }
  @keyframes mythic { to { filter: hue-rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) { .mythic { animation: none; } }
  .avatar { position: relative; height: 100%; }
  .layer, .body, .ghost { position: absolute; inset: 0; }
  .layer { width: 100%; height: 100%; overflow: visible; pointer-events: none; }
  .lit { filter: drop-shadow(0 0 5px var(--aura)); }
  .ring { fill: var(--aura); fill-opacity: 0.18; stroke: var(--aura); stroke-width: 1.5; }
  .glow { fill: var(--aura); opacity: 0.16; filter: blur(8px); }
  .glow.pulse { animation: pulse 1.6s ease-in-out infinite alternate; }
  .flames { fill: var(--aura); opacity: 0.35; transform-origin: 50px 132px; animation: flicker 0.7s ease-in-out infinite alternate; }
  .ghost { opacity: 0.3; filter: hue-rotate(160deg) saturate(2); pointer-events: none; animation: trail 0.7s ease-in-out infinite alternate; }
  .ghost.left { --shift: -13px; }
  .ghost.right { --shift: 13px; animation-delay: -0.35s; }
  .runes { fill: none; stroke: #c79bff; stroke-width: 1.6; animation: pulse 1.2s ease-in-out infinite alternate; }
  .dome { fill: #7fc4e814; stroke: #7fc4e8; stroke-width: 1; stroke-opacity: 0.6; animation: pulse 2.2s ease-in-out infinite alternate; }
  .beat { fill: none; stroke: #ff5b6e; stroke-width: 2.5; transform-origin: 50px 68px; animation: beat 1.3s ease-out infinite; }
  .spark { fill: #ff6b4a; animation: rise 1.6s ease-out infinite; opacity: 0; }
  .mote { fill: #6fb8ff; animation: rise 2.4s ease-out infinite; opacity: 0; }
  .coin { fill: #ffd166; stroke: #7a5a10; stroke-width: 1.2; offset-path: ellipse(44% 9% at 50% 68%); animation: orbit 3.6s linear infinite; }
  .bolt { fill: none; stroke: #fff27a; stroke-width: 2.5; stroke-linejoin: round; animation: zap 1.9s linear infinite; opacity: 0; }
  .bolt.late { animation-delay: -0.9s; }
  .star { fill: #ffd166; transform-origin: 18px 52px; animation: burst 1.5s ease-out infinite; opacity: 0; }
  .sight { fill: none; stroke: #ff5b6e; stroke-width: 1.2; transform-origin: 57px 37px; animation: aim 3s ease-in-out infinite; }
  .wind { fill: none; stroke: #cfeaff; stroke-width: 2; stroke-linecap: round; stroke-dasharray: 16 60; animation: gust 1.4s linear infinite; }
  @keyframes pulse { from { opacity: 0.08; } }
  @keyframes flicker { to { transform: scale(0.94, 1.07); } }
  @keyframes trail { from { transform: translateX(0); opacity: 0.05; } to { transform: translateX(var(--shift)); opacity: 0.38; } }
  @keyframes beat { from { transform: scale(0.5); opacity: 0.9; } 60%, to { transform: scale(2.4); opacity: 0; } }
  @keyframes rise { 0% { opacity: 0; transform: translateY(8px); } 30% { opacity: 1; } 100% { opacity: 0; transform: translateY(-30px); } }
  @keyframes orbit { to { offset-distance: 100%; } }
  @keyframes zap { 0%, 82%, 90%, 100% { opacity: 0; } 85%, 94% { opacity: 1; } }
  @keyframes burst { 0%, 55% { opacity: 0; transform: scale(0.3); } 70% { opacity: 1; transform: scale(1.1); } 100% { opacity: 0; transform: scale(1.4) rotate(40deg); } }
  @keyframes aim { 0%, 100% { transform: scale(1) rotate(0); } 50% { transform: scale(0.7) rotate(90deg); } }
  @keyframes gust { to { stroke-dashoffset: -76; } }
  /* Without animations the lasting effects stay, the flashing and flying ones go. */
  @media (prefers-reduced-motion: reduce) {
    .glow, .flames, .ghost, .runes, .dome { animation: none; }
    .beat, .spark, .mote, .coin, .bolt, .star, .wind { display: none; }
    .sight { animation: none; }
  }
</style>
