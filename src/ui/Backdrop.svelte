<!-- The tower hall behind the whole page, or a small still picture of it (see gfx/hall). -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { hallScene } from './gfx/hall/scene';
  import { weather } from './gfx/hall/weather';
  import { stage } from './gfx/stage';

  let { theme, boss = false, summit = false, greater = false, preview = false }: {
    theme: number;
    boss?: boolean;
    summit?: boolean;
    greater?: boolean;
    /** A small still picture filling its parent, instead of the hall behind the page. */
    preview?: boolean;
  } = $props();

  let box: HTMLDivElement;
  // Where the middle of the gate and the floor line are, and how large the arch is drawn.
  let cx = 0, floor = 0, scale = 1;

  const hall = hallScene();
  function scene(time: number, width: number, height: number) {
    // A preview has no stage to follow: the gate simply stands in its middle.
    if (preview) {
      cx = width / 2;
      floor = height * 0.85;
      scale = Math.min(floor / 385, width / 465);
    }
    const out = hall({ theme, boss, summit, greater, cx, floor, scale, preview }, time, width, height);
    return preview ? out : out.concat(weather(theme, time, width, height));
  }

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

<div class={['backdrop', { preview }]} bind:this={box} aria-hidden="true">
  <canvas {@attach stage(scene, preview ? 'picture' : undefined, true)}></canvas>
</div>

<style>
  .backdrop { position: fixed; inset: 0; z-index: -1; pointer-events: none; overflow: hidden; }
  .preview { position: absolute; z-index: 0; }
  canvas { display: block; width: 100%; height: 100%; }
</style>
