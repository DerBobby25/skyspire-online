<!--
  What surrounds a monster in a fight, behind it or in front of it. Every piece is a picture of its own, so that
  the graphics card moves it and nothing has to be drawn anew. Places are those of the monster's 120×100 drawing.
-->
<script module lang="ts">
  import { motion } from './motion.svelte';

  export type Box = [x: number, y: number, width: number, height: number];

  /** The swords circle on this path, pointing along it. */
  const ORBIT = 'M-60 30 C-60 110 180 110 180 30 C180 -50 -60 -50 -60 30';
  const SWORD: Box = [-10, -18, 20, 35];

  /** The path as evenly spaced steps of a transform, worked out once. */
  let steps: Keyframe[] | undefined;
  export function orbit(): Keyframe[] {
    if (steps) return steps;
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', ORBIT);
    const length = path.getTotalLength(), count = 96;
    let turned = 0, last = 0;
    return (steps = Array.from({ length: count + 1 }, (_, i) => {
      const at = (i / count) * length;
      const p = path.getPointAtLength(at);
      const a = path.getPointAtLength((at - 0.5 + length) % length), b = path.getPointAtLength((at + 0.5) % length);
      const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      // Kept running on, so that no step turns the long way round.
      turned += i ? ((angle - last + 540) % 360) - 180 : angle;
      last = angle;
      return { transform: `translate(${(p.x / SWORD[2]) * 100}%, ${(p.y / SWORD[3]) * 100}%) rotate(${turned}deg)` };
    }));
  }

  const circling = (i: number) => (node: SVGElement) => {
    // Below "full" the swords are not shown, so nothing need move them.
    if (motion.level !== 'full') return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      node.style.transform = String(orbit()[0]!.transform);
      return;
    }
    // The orbit is slow and even: sixteen seconds round, two seconds between swords.
    const run = node.animate(orbit(), { duration: 16000, delay: -i * 2000, iterations: Infinity });
    return () => run.cancel();
  };

  /** The elites' ring of dashes wanders thirty times a second, which is as smooth as it looks and no more work. */
  const marching = (node: SVGElement) => {
    const timer = setInterval(() => {
      const still = document.documentElement.dataset.motion === 'minimal' || matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!still) node.style.strokeDashoffset = String(-((performance.now() / 50) % 32));
    }, 33);
    return () => clearInterval(timer);
  };
</script>

<script lang="ts">
  let { theme, rank, layer, view }: { theme: number; rank: 'monster' | 'elite' | 'boss' | 'ancient' | 'summit'; layer: 'back' | 'front'; view: Box } = $props();

  let summit = $derived(rank === 'summit');
  /** The last area of a cycle: everything there carries starlight. */
  let astral = $derived(theme === 9);
  /** The final boss is far larger than the others. */
  let final = $derived(astral && (rank === 'boss' || rank === 'ancient' || rank === 'summit'));

  const place = ([x, y, width, height]: Box) =>
    `left: ${((x - view[0]) / view[2]) * 100}%; top: ${((y - view[1]) / view[3]) * 100}%; width: ${(width / view[2]) * 100}%; height: ${(height / view[3]) * 100}%`;
</script>

{#snippet piece(box: Box, name: string, delay: number, shape: import('svelte').Snippet)}
  <svg class="fx {name}" viewBox={box.join(' ')} style="{place(box)}; animation-delay: {delay}s" aria-hidden="true">{@render shape()}</svg>
{/snippet}

{#if layer === 'back'}
  {#if astral}
    {#each [[final ? 72 : 54, final ? 70 : 44, ''], [final ? 62 : 46, final ? 60 : 37, 'reverse']] as const as [rx, ry, turn]}
      {#snippet ring()}<ellipse cx="60" cy="46" {rx} {ry} />{/snippet}
      {@render piece([60 - rx - 2, 46 - ry - 2, rx * 2 + 4, ry * 2 + 4], `astral-ring ${turn}`, 0, ring)}
    {/each}
    {#each [[6, 20, 0], [112, 26, 0.4], [16, 72, 0.9], [104, 76, 1.3], [40, 2, 0.6], [86, 4, 1.6], [60, -6, 0.2]] as [x, y, delay]}
      {#snippet star()}<path d="M{x} {y! - 5}L{x! + 1.4} {y! - 1.4}L{x! + 5} {y}L{x! + 1.4} {y! + 1.4}L{x} {y! + 5}L{x! - 1.4} {y! + 1.4}L{x! - 5} {y}L{x! - 1.4} {y! - 1.4}Z" />{/snippet}
      {@render piece([x! - 5, y! - 5, 10, 10], 'star', delay!, star)}
    {/each}
  {/if}

  {#if rank === 'elite'}
    <!-- Elites stand in a ring of rising embers. -->
    {#snippet aura()}<ellipse cx="60" cy="90" rx="44" ry="9" {@attach marching} />{/snippet}
    {@render piece([14, 79, 92, 22], 'ring', 0, aura)}
    {#each [[20, 84, 0], [34, 90, 0.7], [88, 90, 0.3], [102, 82, 1.1], [60, 94, 1.5]] as [x, y, delay]}
      {#snippet ember()}<circle cx={x} cy={y} r="1.8" />{/snippet}
      {@render piece([x! - 2, y! - 2, 4, 4], 'ember', delay!, ember)}
    {/each}
  {/if}

  {#if summit}
    <!-- Pillars of light and a sunburst behind the figure. They are large, so they stand still. -->
    {#each [-26, 4, 116, 146] as x}
      {#snippet beam()}<path d="M{x - 6} -60H{x + 6}L{x + 12} 94H{x - 12}Z" />{/snippet}
      {@render piece([x - 12, -60, 24, 154], 'beam', 0, beam)}
    {/each}
    {#snippet rays()}
      {#each Array.from({ length: 24 }, (_, i) => i * 15) as angle, i}
        <path d="M60 40L{i % 2 ? 56 : 58} {i % 2 ? -62 : -84}L{i % 2 ? 64 : 62} {i % 2 ? -62 : -84}Z" transform="rotate({angle} 60 40)" />
      {/each}
    {/snippet}
    {@render piece([-66, -86, 252, 252], 'burst', 0, rays)}
  {/if}
{:else if summit}
  <!-- A ring of swords and waves through the floor. -->
  {#each [0, 1, 2, 3, 4, 5, 6, 7] as i}
    <svg class="fx sword" viewBox={SWORD.join(' ')} style={place(SWORD)} aria-hidden="true" {@attach circling(i)}>
      <path d="M0 -16L3.5 6H-3.5Z M-8 6H8V9H-8Z M-1.5 9H1.5V15H-1.5Z" />
    </svg>
  {/each}
  {#each [0, 1] as i}
    {#snippet quake()}<ellipse cx="60" cy="92" rx="52" ry="9" />{/snippet}
    {@render piece([6, 82, 108, 20], 'quake', i * 1.2, quake)}
  {/each}
{/if}

<style>
  /* Kept on a layer of its own also while faded out, so that it is painted once. */
  .fx { position: absolute; display: block; overflow: visible; pointer-events: none; will-change: transform, opacity; }

  .ring { fill: none; stroke: var(--gold); stroke-width: 1.5; stroke-dasharray: 10 6; }
  .ember { fill: var(--gold); opacity: 0; animation: ember 2s ease-out infinite; }

  /* The summit boss. */
  .beam { fill: #ffe9a8; opacity: 0.18; will-change: auto; }
  .burst { fill: #ffcf4d; opacity: 0.28; will-change: auto; }
  /* The sword turns about the point that runs along the path: 0, 0 of its drawing. */
  .sword { fill: #fff3c4; stroke: #b37a12; stroke-width: 0.9; transform-origin: 50% 51.43%; }
  .quake { fill: none; stroke: #ffd35a; stroke-width: 1.5; opacity: 0; animation: quake 2.4s ease-out infinite; }
  /* How far each travels, as a share of its own picture. */
  @keyframes quake { 0% { opacity: 0.9; transform: scale(0.5); } 100% { opacity: 0; transform: scale(2.4); } }

  /* The last area. */
  .astral-ring { fill: none; stroke: #ffe3a0; stroke-width: 0.8; stroke-opacity: 0.6; stroke-dasharray: 22 6 3 6; animation: spin 24s linear infinite; }
  .astral-ring.reverse { stroke: #c9a6ff; stroke-dasharray: 2 9; stroke-width: 1.6; animation-duration: 17s; animation-direction: reverse; }
  .star { fill: #fff6d8; animation: glint 2.4s ease-in-out infinite; }

  @keyframes glint { 0%, 60%, 100% { opacity: 0; transform: scale(0.3); } 80% { opacity: 1; transform: scale(1.2) rotate(45deg); } }
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes ember { 0% { opacity: 0; transform: translateY(0); } 25% { opacity: 1; } 100% { opacity: 0; transform: translateY(-1200%); } }

  @media (prefers-reduced-motion: reduce) {
    .fx { animation: none; }
    .sword { display: none; }
  }
</style>
