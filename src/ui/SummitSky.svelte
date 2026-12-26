<!-- While a summit boss is being fought, the area gives way to open starry sky: it tears open from the boss and closes
     again. The boss sends shockwaves over the whole page with every attack. All of it is behind the interface, painted
     by gfx/sky. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import { CLOSE_MS, prepareSky, radius, skyScene, WAVE_MS, type Sky, type Wave } from './gfx/sky/scene';
  import { stage } from './gfx/stage';

  let { on, origin, waves, done }: { on: boolean; origin: { x: number; y: number }; waves: Wave[]; done: (key: number) => void } = $props();

  // Not state: the scene reads them on every frame. A page loaded during the fight finds the sky open already.
  const sky: Sky = { origin: { x: 0, y: 0 }, on: false, since: -1e9, from: 0, waves: [] };
  untrack(() => Object.assign(sky, { on, from: on ? 1.5 * Math.max(innerWidth, innerHeight) : 0 }));
  /** Whether there is anything to see; otherwise nothing is worked out. */
  let shown = $state(untrack(() => on));

  $effect(() => {
    sky.origin = origin;
  });
  $effect(() => {
    if (on !== sky.on) {
      const now = performance.now();
      // From however far it is open at this moment.
      sky.from = radius(sky, now, innerWidth, innerHeight);
      sky.since = now;
      sky.on = on;
    }
  });
  $effect(() => {
    if (on || waves.length) {
      shown = true;
      return;
    }
    const hide = setTimeout(() => (shown = false), CLOSE_MS);
    return () => clearTimeout(hide);
  });
  $effect(() => {
    const now = performance.now();
    const under = untrack(() => sky.waves);
    sky.waves = waves.map((wave) => {
      const known = under.find((w) => w.key === wave.key);
      if (known) return known;
      setTimeout(() => done(wave.key), WAVE_MS);
      return { ...wave, start: now };
    });
  });

  const attach = stage((time, width, height) => skyScene(sky, time, width, height));
  function canvas(node: HTMLCanvasElement) {
    // Painted behind the loading screen, not when the first summit boss appears.
    prepareSky(innerWidth, innerHeight);
    return untrack(() => attach(node));
  }
</script>

<canvas class={{ shown }} aria-hidden="true" {@attach canvas}></canvas>

<style>
  /* Covers the scenery at the same depth, so every panel stays in front. */
  canvas { position: fixed; inset: 0; width: 100%; height: 100%; z-index: -1; pointer-events: none; visibility: hidden; }
  .shown { visibility: visible; }
</style>
