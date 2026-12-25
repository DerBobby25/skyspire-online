<!-- The figure of a monster and what surrounds it, drawn inside a 120×100 svg owned by the parent. -->
<script lang="ts">
  import PixelMonster, { ANCIENTS, PIXELS } from './PixelMonster.svelte';

  let { theme, index, rank: given = 'monster' }: { theme: number; index: number; rank?: 'monster' | 'elite' | 'boss' | 'ancient' | 'summit' } = $props();

  /** The boss of every hundredth floor: its pixels are those of the last boss, with light and blades around them. */
  let summit = $derived(given === 'summit');
  let rank = $derived(given === 'ancient' || given === 'summit' ? 'boss' : given);
  /** The last area of a cycle: everything there carries starlight. */
  let astral = $derived(theme === 9);
  /** The final boss is far larger than the others. */
  let final = $derived(astral && rank === 'boss');
  let figure = $derived(
    given === 'ancient' ? ANCIENTS[theme]!
    : rank === 'boss' ? PIXELS[theme]!.boss
    : PIXELS[theme]!.monsters[index % PIXELS[theme]!.monsters.length]!,
  );
</script>

{#if astral}
  <g aria-hidden="true">
    <g class="astral-ring"><ellipse cx="60" cy="46" rx={final ? 72 : 54} ry={final ? 70 : 44} /></g>
    <g class="astral-ring reverse"><ellipse cx="60" cy="46" rx={final ? 62 : 46} ry={final ? 60 : 37} /></g>
    {#each [[6, 20, 0], [112, 26, 0.4], [16, 72, 0.9], [104, 76, 1.3], [40, 2, 0.6], [86, 4, 1.6], [60, -6, 0.2]] as [x, y, delay]}
      <path class="star" style:animation-delay="{delay}s" d="M{x} {y! - 5}L{x! + 1.4} {y! - 1.4}L{x! + 5} {y}L{x! + 1.4} {y! + 1.4}L{x} {y! + 5}L{x! - 1.4} {y! + 1.4}L{x! - 5} {y}L{x! - 1.4} {y! - 1.4}Z" />
    {/each}
  </g>
{/if}

{#if rank === 'elite'}
  <!-- Elites stand in a ring of rising embers. -->
  <ellipse class="aura" cx="60" cy="90" rx="44" ry="9" />
  {#each [[20, 84, 0], [34, 90, 0.7], [88, 90, 0.3], [102, 82, 1.1], [60, 94, 1.5]] as [x, y, delay]}
    <circle class="ember" style:animation-delay="{delay}s" cx={x} cy={y} r="1.8" />
  {/each}
{/if}

{#if summit}
    <g aria-hidden="true">
      <!-- Pillars of light, a turning sunburst behind the figure. -->
      <g class="beams">
        {#each [-26, 4, 116, 146] as x, i}
          <path style:animation-delay="{-i * 0.6}s" d="M{x - 6} -60H{x + 6}L{x + 12} 94H{x - 12}Z" />
        {/each}
      </g>
      <g class="burst">
        {#each Array.from({ length: 24 }, (_, i) => i * 15) as angle, i}
          <path d="M60 40L{i % 2 ? 56 : 58} {i % 2 ? -62 : -84}L{i % 2 ? 64 : 62} {i % 2 ? -62 : -84}Z" transform="rotate({angle} 60 40)" />
        {/each}
      </g>
    </g>
{/if}

<PixelMonster {figure} />

{#if summit}
  <g aria-hidden="true">
    <!-- A ring of swords, falling stars, rising fire and waves through the floor. -->
    {#each [0, 1, 2, 3, 4, 5, 6, 7] as i}
      <path class="sword" style:animation-delay="{-i * 2}s" d="M0 -16L3.5 6H-3.5Z M-8 6H8V9H-8Z M-1.5 9H1.5V15H-1.5Z" />
    {/each}
    {#each [[-40, 0], [10, 1.1], [132, 0.5], [164, 1.7], [-12, 2.3], [96, 2.8]] as [x, delay]}
      <path class="meteor" style:animation-delay="{delay}s" d="M{x} -56l-10 -18 6 14Z M{x} -56a2.5 2.5 0 1 0 .1 0Z" />
    {/each}
    {#each [-30, -8, 16, 40, 80, 104, 128, 150] as x, i}
      <circle class="cinder" style:animation-delay="{i * 0.37}s" cx={x} cy="94" r={i % 2 ? 2 : 3} />
    {/each}
    {#each [0, 1, 2] as i}
      <ellipse class="quake" style:animation-delay="{i * 0.8}s" cx="60" cy="92" rx="52" ry="9" />
    {/each}
  </g>
{/if}

<style>
  .aura { fill: none; stroke: var(--gold); stroke-width: 1.5; stroke-dasharray: 10 6; animation: march 1.6s linear infinite; }
  .ember { fill: var(--gold); opacity: 0; animation: ember 2s ease-out infinite; }

  /* The summit boss. */
  .beams path { fill: #ffe9a8; opacity: 0.1; animation: beam 2.6s ease-in-out infinite alternate; }
  .burst { fill: #ffcf4d; opacity: 0.28; transform-origin: 60px 40px; animation: spin 40s linear infinite; }
  .sword { fill: #fff3c4; stroke: #b37a12; stroke-width: 0.9; filter: drop-shadow(0 0 4px #ffd35a); offset-path: path('M-60 30 C-60 110 180 110 180 30 C180 -50 -60 -50 -60 30'); animation: orbit 16s linear infinite; }
  .meteor { fill: #fff3c4; opacity: 0; animation: fall 3s ease-in infinite; }
  .cinder { fill: #ffb52e; opacity: 0; animation: rise-high 3s ease-out infinite; }
  .quake { fill: none; stroke: #ffd35a; stroke-width: 1.5; opacity: 0; transform-origin: 60px 92px; animation: quake 2.4s ease-out infinite; }
  @keyframes beam { to { opacity: 0.28; } }
  @keyframes fall { 0% { opacity: 0; transform: translate(0, 0); } 15% { opacity: 1; } 100% { opacity: 0; transform: translate(34px, 140px); } }
  @keyframes rise-high { 0% { opacity: 0; transform: translateY(0); } 20% { opacity: 1; } 100% { opacity: 0; transform: translateY(-110px); } }
  @keyframes quake { 0% { opacity: 0.9; transform: scale(0.5); } 100% { opacity: 0; transform: scale(2.4); } }

  /* The last area. */
  .astral-ring { transform-origin: 60px 46px; animation: spin 24s linear infinite; }
  .astral-ring.reverse { animation-duration: 17s; animation-direction: reverse; }
  .astral-ring ellipse { fill: none; stroke: #ffe3a0; stroke-width: 0.8; stroke-opacity: 0.6; stroke-dasharray: 22 6 3 6; }
  .astral-ring.reverse ellipse { stroke: #c9a6ff; stroke-dasharray: 2 9; stroke-width: 1.6; }
  .star { fill: #fff6d8; transform-box: fill-box; transform-origin: center; animation: glint 2.4s ease-in-out infinite; }

  @keyframes orbit { to { offset-distance: 100%; } }
  @keyframes glint { 0%, 60%, 100% { opacity: 0; transform: scale(0.3); } 80% { opacity: 1; transform: scale(1.2) rotate(45deg); } }
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes march { to { stroke-dashoffset: -32; } }
  @keyframes ember { 0% { opacity: 0; transform: translateY(0); } 25% { opacity: 1; } 100% { opacity: 0; transform: translateY(-48px); } }

  @media (prefers-reduced-motion: reduce) {
    .aura, .ember, .astral-ring, .star, .beams path, .burst, .sword, .meteor, .cinder, .quake { animation: none; }
  }
</style>
