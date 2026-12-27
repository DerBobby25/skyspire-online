<!-- A room of a dungeon besides its fights: its scene, a heading above it and the choices below. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { roomScene, type Deed, type RoomKind } from './gfx/rooms/scene';
  import { stage } from './gfx/stage';
  import { motion } from './motion.svelte';

  let { kind, title, tone = '#e4d4ff', deed = null, delay = 0, head, children }: {
    kind: RoomKind;
    title: string;
    /** The colour of the heading. */
    tone?: string;
    /** The choice just made. */
    deed?: Deed | null;
    /** How long the choices take to show, in milliseconds. */
    delay?: number;
    head?: Snippet;
    children: Snippet;
  } = $props();

  const entered = performance.now();
  const scene = stage((time, width, height) => roomScene(kind, entered, deed, time, width, height));
  let lively = $derived(motion.level === 'full');
</script>

<div class={['room', { lively, chosen: deed && !deed.stay }]} style:--tone={tone} style:--delay="{delay}ms">
  <canvas aria-hidden="true" {@attach scene}></canvas>
  <header>
    <h2>{title}</h2>
    {@render head?.()}
  </header>
  <div class="choices">
    {@render children()}
  </div>
</div>

<style>
  .room {
    position: relative; isolation: isolate; overflow: hidden; width: 100%; height: calc(100vh - 8.5rem); min-height: 31rem;
    display: flex; flex-direction: column; justify-content: space-between; box-sizing: border-box;
    border: 4px solid color-mix(in srgb, var(--tone) 35%, #1a1430); box-shadow: 0 0 0 4px #08060f;
  }
  canvas { position: absolute; z-index: -1; inset: 0; width: 100%; height: 100%; }
  header { display: flex; flex-direction: column; align-items: center; gap: 0.5rem; padding: 0.9rem 1rem 2.5rem; background: linear-gradient(#05030cd9, #05030c80 60%, #0000); }
  h2 { margin: 0; font-size: clamp(2rem, 3vw, 3.4rem); line-height: 1; font-weight: 400; letter-spacing: 0.16em; margin-right: -0.16em; text-transform: uppercase; color: var(--tone); text-shadow: 0 4px 0 #0a0616, 0 0 18px #000; }
  .choices { display: flex; flex-direction: column; align-items: center; gap: 0.7rem; max-height: 55%; overflow-y: auto; padding: 2rem 0.8rem 1rem; background: linear-gradient(#0000, #05030cd0 30%, #05030cf2); }

  /* In full motion the heading drops in and the choices rise one after the other. */
  .lively header { animation: drop 0.45s ease-out backwards; }
  .lively .choices :global(button), .lively .choices :global(.note) { animation: rise 0.42s cubic-bezier(0.2, 1.4, 0.4, 1) backwards; animation-delay: var(--delay); }
  .lively .choices :global(button:nth-of-type(2)) { animation-delay: calc(var(--delay) + 90ms); }
  .lively .choices :global(button:nth-of-type(3)) { animation-delay: calc(var(--delay) + 180ms); }
  .lively .choices :global(button:nth-of-type(n + 4)) { animation-delay: calc(var(--delay) + 270ms); }
  .chosen .choices { pointer-events: none; }
  @keyframes drop { from { opacity: 0; transform: translateY(-1.5rem); } }
  @keyframes rise { from { opacity: 0; transform: translateY(2.5rem) scale(0.9); } }
  @media (prefers-reduced-motion: reduce) { .lively header, .lively .choices :global(button), .lively .choices :global(.note) { animation: none; } }
</style>
