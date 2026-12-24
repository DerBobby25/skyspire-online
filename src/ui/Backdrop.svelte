<!-- The floor's landscape behind the stage, seen through a great arch and fading out to the left. -->
<script lang="ts">
  import { onMount } from 'svelte';

  let { theme, color }: { theme: number; color: string } = $props();

  let box: HTMLDivElement;
  let width = $state(0);
  let height = $state(0);
  // Where the middle of the gate and the floor line are, and how large the arch is drawn.
  let cx = $state(0);
  let floor = $state(0);
  let scale = $state(1);

  // The arch is drawn around (250, 370) and then moved under the enemy, wherever the layout puts it.
  let tx = $derived(cx - 250 * scale);
  let ty = $derived(floor - 370 * scale);

  onMount(() => {
    let frame = 0;
    const follow = () => {
      frame = requestAnimationFrame(follow);
      const stage = document.querySelector('[data-stage]')?.getBoundingClientRect();
      if (!stage?.width) return;
      const own = box.getBoundingClientRect();
      // Without an enemy on the stage (map, shop, ...) the floor sits near the bottom.
      const ground = document.querySelector('[data-ground]')?.getBoundingClientRect().bottom ?? stage.top + stage.height * 0.85;
      width = own.width;
      height = own.height;
      cx = stage.left + stage.width / 2 - own.left;
      floor = ground - own.top;
      scale = Math.max(0.5, Math.min((ground - Math.max(stage.top, 0)) / 340, stage.width / 465));
    };
    follow();
    return () => cancelAnimationFrame(frame);
  });
</script>

<div class="backdrop" bind:this={box} style:--theme={color} style:--fade="{Math.max(80, tx)}px" aria-hidden="true">
  <svg>
    <defs>
      <pattern id="stones" width="50" height="26" patternUnits="userSpaceOnUse" patternTransform="translate({tx} {ty}) scale({scale})">
        <path d="M0 0H50 M0 13H50 M12 0V13 M37 13V26" fill="none" stroke="#8fa3d6" stroke-opacity="0.16" />
      </pattern>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="var(--theme)" stop-opacity="0.08" />
        <stop offset="1" stop-color="var(--theme)" stop-opacity="0.45" />
      </linearGradient>
      <clipPath id="arch"><path d="M70 370V220a180 180 0 0 1 360 0v150z" /></clipPath>
    </defs>

    <rect {width} {height} fill="#141b33" />
    <rect {width} {height} fill="url(#stones)" />

    <g transform="translate({tx} {ty}) scale({scale})">
    <g clip-path="url(#arch)">
      <rect x="70" y="40" width="360" height="330" fill="#0d1328" />
      <rect x="70" y="40" width="360" height="330" fill="url(#sky)" />
      <circle cx="340" cy="120" r="26" fill="var(--theme)" opacity="0.45" />
      <g fill="var(--theme)">
        {#if theme === 0}
          <path opacity="0.25" d="M70 370V270q40-60 90-20q30-70 95-30q45-55 95 5q40-30 80 10v135z" />
          <path opacity="0.45" d="M70 370v-55l25-55 22 45 26-75 30 80 20-35 25 55 40-20 28 25 30-80 30 75 22-40 32 60v20z" />
        {:else if theme === 1}
          <path opacity="0.3" d="M70 40h360v60l-24 55-18-60-26 95-22-80-30 45-24-70-34 90-26-65-28 55-24-80-34 60-30-40-20 45z" />
          <path opacity="0.45" d="M70 370V300l45-30 40 30 35-55 35 60 45-20 40 25 45-70 35 55 40-20v95z" />
        {:else if theme === 2}
          <path opacity="0.3" d="M70 370V280l75-105 55 75 60-110 90 140 40-50 40 60v80z" />
          <path fill="#fff" opacity="0.25" d="M145 175l-22 31 16-6 8 9 9-10 14 9z M260 140l-25 46 18-9 9 12 11-13 17 8z" />
          <path fill="#fff" opacity="0.55" d="M110 90h4v4h-4z M190 140h4v4h-4z M230 80h4v4h-4z M300 190h4v4h-4z M380 160h4v4h-4z M160 250h4v4h-4z M270 270h4v4h-4z M400 90h4v4h-4z" />
        {:else if theme === 3}
          <path opacity="0.3" d="M70 370V320l55-20 75-145h45l75 150 60 25 50-10v50z" />
          <path opacity="0.6" d="M210 155c-22-40 25-45 5-90 45 25 40 60 12 90z" />
          <path opacity="0.5" d="M222 155l-12 80 14 30-10 50 24-70-12-30 8-60z" />
        {:else if theme === 4}
          <path opacity="0.35" d="M105 370V190h-10v-16h56v16h-10v180z M230 370V250h-10v-16h56v16h-10v120z M350 370V210l14-24 9 30 15-17v171z" />
          <path opacity="0.3" d="M70 320q30-18 60 0t60 0t60 0t60 0t60 0t60 0v50H70z" />
          <path opacity="0.45" d="M70 345q30-14 60 0t60 0t60 0t60 0t60 0t60 0v25H70z" />
        {:else}
          <path opacity="0.3" d="M90 150q-5-35 35-35 15-32 52-14 40-18 52 20 42-6 36 29z M290 215q-4-27 27-27 12-24 40-11 32-12 40 16 30-4 27 22z" />
          <path opacity="0.6" d="M180 150l-24 62h22l-18 66 56-86h-26l18-42z" />
          <path opacity="0.4" d="M70 370v-35q45-28 90 0t120-8t150 8v35z" />
        {/if}
      </g>
    </g>

      <!-- The arch and its pillars. -->
      <path d="M70 370V220a180 180 0 0 1 360 0v150" fill="none" stroke="#54689c" stroke-width="12" />
      <path d="M70 370V220a180 180 0 0 1 360 0v150" fill="none" stroke="#0d1328" stroke-width="12" stroke-dasharray="2 26" />
      <path d="M24 70h30v300H24z M446 70h30v300h-30z M18 56h42v16H18z M440 56h42v16h-42z M18 358h42v12H18z M440 358h42v12h-42z" fill="#2a3660" />
    </g>

    <!-- The floor, its joints running towards the gate. -->
    <rect y={floor} {width} height={Math.max(0, height - floor)} fill="#1b2442" />
    <g stroke="#54689c" stroke-width="2" fill="none" opacity="0.7">
      {#each [0, 34, 80, 140] as depth}
        <path d="M0 {floor + depth * scale}H{width}" />
      {/each}
      {#each [-4, -3, -2, -1, 0, 1, 2, 3, 4] as i}
        <path d="M{cx + i * 90 * scale} {floor}L{cx + i * 180 * scale} {floor + 140 * scale}" />
      {/each}
    </g>
  </svg>
</div>

<style>
  .backdrop {
    position: fixed; inset: 0 0 0 auto; width: 66vw; z-index: -1; pointer-events: none; opacity: 0.85;
    mask-image: linear-gradient(to right, #0000, #000 var(--fade));
  }
  svg { width: 100%; height: 100%; }
</style>
