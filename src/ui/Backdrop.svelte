<!-- The tower hall behind the whole page: the floor's landscape seen through a great arch under the stage, all of
     it painted in pixels by scripts/pixel/scenery.mjs. -->
<script module lang="ts">
  const files = import.meta.glob<string>('../assets/scenery/*.png', { eager: true, query: '?url', import: 'default' });
  const picture = (name: string) => files[`../assets/scenery/${name}.png`]!;

  /** Units of the gate's drawing per painted pixel, and the parts of that drawing the pictures cover. */
  const UNIT = 1.5;
  type Rect = [left: number, top: number, width: number, height: number];
  const VIEW: Rect = [39, -21, 422, 392];
  const FRAME: Rect = [-35, -36, 570, 411];
  const SUMMIT_FRAME: Rect = [-65, -144, 630, 519];
  const SIGIL: Rect = [-86, -156, 672, 672];
  const DECOR: Rect = [-330, -36, 1160, 440];
  const WALL = 384 * UNIT;
  const CEILING = { width: 384 * UNIT, height: 96 * UNIT };
  const FLOOR = { width: 2000 * UNIT, height: 460 * UNIT };

  /** Every picture the hall of an area can show, for fetching it ahead of time. */
  export function picturesOf(theme: number, summit: boolean): string[] {
    const names = [`wall-${theme}`, `view-${theme}`, `floor-${theme}`, 'flame'];
    if (summit) names.push('summit-sigil', 'summit-door', 'summit-gate', 'summit-danger');
    else {
      names.push(`gate-${theme}`, `danger-${theme}`, `decor-${theme}`);
      if (hasCeiling(theme)) names.push(`ceiling-${theme}`);
    }
    return names.map(picture);
  }

  /** Nothing hangs from the open sky. */
  const hasCeiling = (theme: number) => theme !== 5 && theme !== 9;
</script>

<script lang="ts">
  import { onMount } from 'svelte';
  import { BIOMES, SUMMIT_GATE, type Point } from './biomes';
  import Weather from './Weather.svelte';
  import { filmstrip } from './flipbook';
  import { motion } from './motion.svelte';

  let { theme, color, boss = false, summit = false, preview = false }: {
    theme: number;
    color: string;
    boss?: boolean;
    summit?: boolean;
    /** A small still picture filling its parent, instead of the hall behind the page. */
    preview?: boolean;
  } = $props();

  let biome = $derived(BIOMES[theme]!);
  /** The opening of the gate, as a cut through the picture of the view behind it. */
  const opening = (gate: Point[]) =>
    `polygon(${gate.map(([x, y]) => `${((x - VIEW[0]) / VIEW[2]) * 100}% ${((y - VIEW[1]) / VIEW[3]) * 100}%`).join(',')})`;
  let hole = $derived(opening(summit ? SUMMIT_GATE : biome.gate));

  let box: HTMLDivElement;
  let boxWidth = $state(0);
  let boxHeight = $state(0);
  // Where the middle of the gate and the floor line are, and how large the arch is drawn.
  let cx = $state(0);
  let floor = $state(0);
  let scale = $state(1);

  // The arch is drawn around (250, 370) and then moved under the enemy, wherever the layout puts it.
  let tx = $derived(cx - 250 * scale);
  let ty = $derived(floor - 370 * scale);
  const place = ([x, y, width, height]: Rect) =>
    `left: ${tx + x * scale}px; top: ${ty + y * scale}px; width: ${width * scale}px; height: ${height * scale}px`;

  // A preview has no stage to follow: the gate simply stands in its middle.
  $effect(() => {
    if (!preview || !boxWidth) return;
    cx = boxWidth / 2;
    floor = boxHeight * 0.85;
    scale = Math.min(floor / 385, boxWidth / 465);
  });

  onMount(() => {
    if (preview) return;
    const follow = () => {
      if (!box.checkVisibility()) return;
      const stage = document.querySelector('[data-stage]')?.getBoundingClientRect();
      if (!stage?.width) return;
      const own = box.getBoundingClientRect();
      // The floor line is a fixed mark on the stage, so nothing the stage shows can move the hall.
      const line = document.querySelector('[data-ground]')?.getBoundingClientRect();
      // The screen shake of a death should shake the menus, not the whole tower.
      if (!line || document.querySelector('main.shake')) return;
      cx = stage.left + stage.width / 2 - own.left;
      floor = line.bottom - own.top;
      scale = Math.max(0.5, Math.min((line.top - Math.max(stage.top, 0)) / 395, stage.width / 465));
    };
    // The stage only moves when the player does something or the window changes. Then it is followed frame by
    // frame for a moment; otherwise a glance now and then is enough, instead of a measurement on every frame.
    let frame = 0;
    let until = 0;
    const step = () => {
      follow();
      frame = performance.now() < until ? requestAnimationFrame(step) : 0;
    };
    const wake = () => {
      until = performance.now() + 600;
      frame ||= requestAnimationFrame(step);
    };
    const events = ['scroll', 'resize', 'pointerdown', 'pointerup', 'keydown'] as const;
    for (const name of events) window.addEventListener(name, wake, { capture: true, passive: true });
    const sizes = new ResizeObserver(wake);
    sizes.observe(document.body);
    const glance = setInterval(follow, 250);
    follow();
    wake();
    return () => {
      for (const name of events) window.removeEventListener(name, wake, { capture: true });
      sizes.disconnect();
      clearInterval(glance);
      cancelAnimationFrame(frame);
    };
  });
</script>

<div class={['backdrop', { boss, preview }]} bind:this={box} bind:clientWidth={boxWidth} bind:clientHeight={boxHeight} style:--theme={color} aria-hidden="true">
  <div class="wall" style:background-image="url({picture(`wall-${theme}`)})" style:background-size="{WALL * scale}px" style:background-position="{tx}px {ty}px"></div>

  {#if summit}
    <!-- A vast seal turns in the wall behind the gate. -->
    <img class="sigil" src={picture('summit-sigil')} style={place(SIGIL)} alt="" />
  {/if}

  <div class="cut" style={place(VIEW)} style:clip-path={hole}>
    <img class="view" src={picture(`view-${theme}`)} alt="" {@attach !preview && motion.level === 'full' && filmstrip(4, 1.2)} />
    {#if summit}
      <!-- Two great doors that part when the boss is called. -->
      <div class={['door', { open: boss }]}><img src={picture('summit-door')} alt="" /></div>
      <div class={['door', 'right', { open: boss }]}><img src={picture('summit-door')} alt="" /></div>
    {/if}
  </div>

  {#if summit}
    <img src={picture('summit-gate')} style={place(SUMMIT_FRAME)} alt="" />
  {:else}
    <img src={picture(`gate-${theme}`)} style={place(FRAME)} alt="" />
  {/if}

  {#if boss}
    <!-- A boss is waiting: the sky burns, the arch grows teeth and fires light up. -->
    <div class="danger">
      <img src={picture(summit ? 'summit-danger' : `danger-${theme}`)} style={place(summit ? SUMMIT_FRAME : FRAME)} alt="" />
      {#each [39, 461] as x}
        <div class="cut" style={place([x - 18, 165, 36, 84])}><img class="fire" src={picture('flame')} alt="" {@attach !preview && motion.level !== 'minimal' && filmstrip(4, 0.6)} /></div>
      {/each}
    </div>
  {/if}

  <div class="floor" style:top="{floor}px" style:background={biome.gap}>
    <img src={picture(`floor-${theme}`)} style:left="{cx - (FLOOR.width / 2) * scale}px" style:width="{FLOOR.width * scale}px" style:height="{FLOOR.height * scale}px" style:min-height="100%" alt="" />
  </div>

  <!-- A summit's gate stands alone. -->
  {#if !summit}
    <img src={picture(`decor-${theme}`)} style={place(DECOR)} alt="" />
  {/if}

  {#if hasCeiling(theme)}
    <div class="ceiling" style:background-image="url({picture(`ceiling-${theme}`)})" style:background-size="{CEILING.width * scale}px {CEILING.height * scale}px" style:height="{CEILING.height * scale}px"></div>
  {/if}
  {#if !preview}<div class="shade"></div>{/if}
</div>
{#if !preview}<Weather {theme} />{/if}

<style>
  .backdrop { position: fixed; inset: 0; z-index: -1; pointer-events: none; overflow: hidden; }
  /* The page's own background, laid thinly over the hall. */
  .shade { position: absolute; inset: 0; background: radial-gradient(circle at 50% 0, #1b2850, var(--bg) 60%); opacity: 0.15; }
  .boss .shade { opacity: 0.05; }
  .preview { position: absolute; z-index: 0; }
  img { position: absolute; max-width: none; image-rendering: pixelated; }
  /* The previews shrink the pictures to less than their own size, where hard pixels would only flicker. */
  .preview img, .preview .wall, .preview .ceiling { image-rendering: auto; }
  .wall, .danger { position: absolute; inset: 0; }
  .wall { image-rendering: pixelated; }
  .cut { position: absolute; overflow: hidden; }
  /* Four frames side by side, shown one after the other. */
  .view, .fire { left: 0; top: 0; width: 400%; height: 100%; }
  .door { position: absolute; inset: 0; transition: transform 1.4s cubic-bezier(0.6, 0, 0.3, 1); }
  .door img { left: 0; top: 0; width: 100%; height: 100%; }
  .door.right { transform: scaleX(-1); }
  .door.open { transform: translateX(-45%); }
  .door.right.open { transform: translateX(45%) scaleX(-1); }
  .sigil { opacity: 0.35; animation: turn 80s linear infinite; }
  .floor { position: absolute; left: 0; right: 0; bottom: 0; }
  .floor img { top: 0; }
  .ceiling { position: absolute; left: 0; right: 0; top: 0; background-repeat: repeat-x; image-rendering: pixelated; }
  .danger { animation: appear 0.5s ease-out; }
  @keyframes turn { to { transform: rotate(360deg); } }
  @keyframes appear { from { opacity: 0; } }
  .preview .sigil { animation: none; }
  @media (prefers-reduced-motion: reduce) {
    .sigil, .danger { animation: none; }
    .door { transition: none; }
  }
</style>
