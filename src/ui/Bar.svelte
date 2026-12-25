<script lang="ts">
  import { untrack } from 'svelte';
  import { motion } from './motion.svelte';

  /**
   * `trail` is for health: a hit blinks white and jolts the bar, and what it took stays in this colour
   * for a moment before it drains away to the left.
   */
  let { value, color, label, trail }: { value: number; color: string; label: string; trail?: 'orange' | 'green' } = $props();

  let width = $derived(Math.max(0, Math.min(1, value)) * 100);

  // The trail is moved frame by frame: a CSS transition would start over with every new hit.
  const HOLD = 0.25;
  /** In percent of the bar per second, per second. */
  const PULL = 250;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  let behind = $state(0);
  let target = 0;
  let frame = 0;
  let bar: HTMLDivElement;
  /** How long a hit shows as white and as a jolt of the bar. */
  const IMPACT_FRAMES = 4;
  /** What the latest hit took off, for the white blink. */
  let lost = $state.raw<{ from: number; size: number }>();

  function drain() {
    let hold = HOLD;
    let speed = 0;
    let last = performance.now();
    const step = (now: number) => {
      // A frame's time can lie just before the start, and a hidden tab reports long gaps.
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      if (hold > 0) hold -= dt;
      else {
        speed += PULL * dt;
        behind = Math.max(target, behind - speed * dt);
      }
      frame = behind > target ? requestAnimationFrame(step) : 0;
    };
    frame = requestAnimationFrame(step);
  }

  /** Takes the white away again after its frames on screen. A newer hit keeps its own. */
  function blink(mine: typeof lost) {
    let frames = 0;
    const count = () => {
      if (++frames < IMPACT_FRAMES) requestAnimationFrame(count);
      else if (lost === mine) lost = undefined;
    };
    requestAnimationFrame(count);
  }

  $effect(() => {
    const next = width;
    if (!trail) return;
    untrack(() => {
      // Once the bar is back up to the trail (healing, the next enemy) there is nothing left to drain.
      if (next >= behind || still.matches || motion.level === 'minimal') {
        cancelAnimationFrame(frame);
        frame = 0;
        behind = next;
        lost = undefined;
      } else if (next < target) {
        lost = { from: next, size: target - next };
        blink(lost);
        if (motion.level === 'full') bar.animate(
          [{ translate: '0 0' }, { translate: '-6px 2px' }, { translate: '5px -2px' }, { translate: '-3px 1px' }, { translate: '0 0' }],
          { duration: (IMPACT_FRAMES * 1000) / 60 },
        );
      }
      target = next;
      if (behind > target && !frame) drain();
    });
  });

  $effect(() => () => cancelAnimationFrame(frame));
</script>

<div class={['bar', { big: trail }]} bind:this={bar}>
  <!-- The trail lies under the fill, so only the difference shows. -->
  {#if trail}<div class={['trail', trail]} style:width="{behind}%"></div>{/if}
  <div class="fill" style:width="{width}%" style:background={color}></div>
  {#if trail}
    {#if lost}<div class="flash" style:left="{lost.from}%" style:width="{lost.size}%"></div>{/if}
  {/if}
  <span>{label}</span>
</div>

<style>
  .bar { position: relative; height: 1.4rem; background: #0a0f1f; border: 1px solid var(--line); border-radius: 4px; overflow: hidden; }
  /* Health. */
  .big { height: 1.9rem; border-radius: 9px; }
  .big span {
    font-size: 1.15rem; line-height: 1.8rem; font-weight: 800; color: #fff; font-variant-numeric: tabular-nums;
    /* Dark outline behind the letters plus a shadow: readable on red, green, orange and white. */
    -webkit-text-stroke: 3px #0a0612; paint-order: stroke fill; text-shadow: 0 2px 3px #000, 0 0 6px #000a;
  }
  .fill, .trail { position: absolute; inset: 0 auto 0 0; }
  .orange { background: linear-gradient(90deg, #f2780c calc(100% - 14px), #ffb02e calc(100% - 4px), #fff1c2); }
  .green { background: linear-gradient(90deg, #7ee8a2 calc(100% - 14px), #b4f7c8 calc(100% - 4px), #f0fff4); }
  .flash { position: absolute; top: 0; bottom: 0; background: #fff; }
  span { position: relative; display: block; text-align: center; font-size: 0.8rem; line-height: 1.3rem; text-shadow: 0 0 3px #000; }
</style>
