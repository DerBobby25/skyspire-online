<script lang="ts">
  import { glide } from './frames';
  import { untrack } from 'svelte';
  import { motion } from './motion.svelte';

  /**
   * `trail` is for health: a hit blinks white and jolts the bar, and what it took stays in this colour
   * for a moment before it drains away to the left.
   */
  let { value, color, label, trail, slain = false }: { value: number; color: string; label: string; trail?: 'orange' | 'green'; slain?: boolean } = $props();

  let width = $derived(Math.max(0, Math.min(1, value)) * 100);

  // The trail holds for a moment and then drains, faster and faster. It is handed to the graphics card as one
  // animation; a CSS transition would start over with every new hit.
  const HOLD = 0.25;
  /** In percent of the bar per second, per second. */
  const PULL = 250;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  /** Where the trail started to drain from and when, and where it is headed. */
  let from = 0;
  let began = 0;
  let target = 0;
  let run: Animation | undefined;
  let trailing = $state<HTMLDivElement>();
  let bar: HTMLDivElement;

  /** Where the trail is now, in percent. */
  const behind = () => Math.max(target, from - (PULL / 2) * Math.max(0, (performance.now() - began) / 1000 - HOLD) ** 2);
  /** The trail is as wide as the bar and slid out to the left, so that its bright end stays as it is. */
  const slid = (percent: number) => `translateX(${percent - 100}%)`;

  function move() {
    run?.cancel();
    run = undefined;
    if (!trailing) return;
    trailing.style.transform = slid(target);
    if (from <= target) return;
    const drain = trailing.animate([{ transform: slid(from) }, { transform: slid(target) }], {
      delay: HOLD * 1000,
      duration: Math.sqrt((from - target) / (PULL / 2)) * 1000,
      // Exactly a steadily growing speed.
      easing: 'cubic-bezier(0.333, 0, 0.667, 0.333)',
      fill: 'backwards',
    });
    drain.currentTime = performance.now() - began;
    run = glide(drain);
  }

  /** How long a hit shows as white and as a jolt of the bar. */
  const IMPACT_FRAMES = 4;
  /** What the latest hit took off, for the white blink. */
  let lost = $state.raw<{ from: number; size: number }>();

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
    if (!trail || !trailing) return;
    untrack(() => {
      const now = behind();
      // Once the bar is back up to the trail (healing, the next enemy) there is nothing left to drain.
      if (next >= now || still.matches || motion.level === 'minimal' || !bar.checkVisibility()) {
        from = target = next;
        lost = undefined;
        move();
        return;
      }
      if (next < target) {
        lost = { from: next, size: target - next };
        blink(lost);
        if (motion.level === 'full') glide(bar.animate(
          [{ transform: 'none' }, { transform: 'translate(-6px, 2px)' }, { transform: 'translate(5px, -2px)' }, { transform: 'translate(-3px, 1px)' }, { transform: 'none' }],
          { duration: (IMPACT_FRAMES * 1000) / 60 },
        ));
      }
      if (next === target) return;
      // A trail that had come to rest starts afresh; one still on its way goes on as it was.
      if (now <= target) {
        from = now;
        began = performance.now();
      }
      target = next;
      move();
    });
  });
</script>

<div class={['bar', { big: trail, slain }]} bind:this={bar}>
  <!-- The trail lies under the fill, so only the difference shows. -->
  {#if trail}<div class={['trail', trail]} bind:this={trailing}></div>{/if}
  <div class="fill" style:width="{width}%" style:background={color}></div>
  {#if trail}
    {#if lost}<div class="flash" style:left="{lost.from}%" style:width="{lost.size}%"></div>{/if}
  {/if}
  {#if slain}<i class="burst"></i>{/if}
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
  .trail { width: 100%; transform: translateX(-100%); }
  .orange { background: linear-gradient(90deg, #f2780c calc(100% - 14px), #ffb02e calc(100% - 4px), #fff1c2); }
  .green { background: linear-gradient(90deg, #7ee8a2 calc(100% - 14px), #b4f7c8 calc(100% - 4px), #f0fff4); }
  .flash { position: absolute; top: 0; bottom: 0; background: #fff; }
  /* The enemy has fallen: a light opens from the middle of the bar towards both ends, and the bar swells once. */
  .burst { position: absolute; inset: 0; opacity: 0; background: linear-gradient(90deg, #0000, #c8801e99 12%, #ffd98ab3 16%, #ffb02e1f 30% 70%, #ffd98ab3 84%, #c8801e99 88%, #0000); animation: burst 0.35s ease-out; }
  .slain { animation: swell 0.22s ease-out; }
  @keyframes burst { from { opacity: 1; transform: scaleX(0.05); } 60% { opacity: 0.9; } to { opacity: 0; transform: scaleX(1.25); } }
  @keyframes swell { 35% { transform: scale(1.025, 1.18); } }
  :global(:root[data-motion='reduced']) .slain { animation: none; }
  @media (prefers-reduced-motion: reduce) { .slain, .burst { animation: none; } }
  span { position: relative; display: block; text-align: center; font-size: 0.8rem; line-height: 1.3rem; text-shadow: 0 0 3px #000; }
</style>
