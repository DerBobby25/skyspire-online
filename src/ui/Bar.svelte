<script lang="ts">
  /** `trail` leaves what was just lost standing in orange for a moment, then drains it away to the left. */
  let { value, color, label, trail = false }: { value: number; color: string; label: string; trail?: boolean } = $props();

  let width = $derived(Math.max(0, Math.min(1, value)) * 100);

  // A bar that fills up again (the next enemy) must not drag the old trail along.
  let previous = 0;
  let rising = $state(true);
  $effect.pre(() => {
    rising = width > previous;
    previous = width;
  });
</script>

<div class="bar">
  {#if trail}<div class={['trail', { rising }]} style:width="{width}%"></div>{/if}
  <div class="fill" style:width="{width}%" style:background={color}></div>
  <span>{label}</span>
</div>

<style>
  .bar { position: relative; height: 1.4rem; background: #0a0f1f; border: 1px solid var(--line); border-radius: 4px; overflow: hidden; }
  .fill, .trail { position: absolute; inset: 0 auto 0 0; }
  /* The trail lies under the fill and follows it late, so only the difference shows. */
  .trail { background: linear-gradient(90deg, #f2780c calc(100% - 14px), #ffb02e calc(100% - 4px), #fff1c2); transition: width 0.4s cubic-bezier(0.5, 0, 0.8, 0.4) 0.25s; }
  .trail.rising { transition: none; }
  span { position: relative; display: block; text-align: center; font-size: 0.8rem; line-height: 1.3rem; text-shadow: 0 0 3px #000; }
  @media (prefers-reduced-motion: reduce) { .trail { transition: none; } }
</style>
