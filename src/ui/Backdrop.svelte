<!-- The tower hall behind the whole page: the floor's landscape seen through a great arch under the stage. -->
<script lang="ts">
  import { onMount } from 'svelte';

  let { theme, color, boss = false }: { theme: number; color: string; boss?: boolean } = $props();

  // Spikes sticking out all around the arch, the longest one at the top.
  const spikes = Array.from({ length: 11 }, (_, i) => {
    const angle = Math.PI * (1 + i / 10);
    const at = (radius: number, turn = 0) => `${250 + Math.cos(angle + turn) * radius} ${220 + Math.sin(angle + turn) * radius}`;
    return `M${at(184, -0.07)}L${at(i === 5 ? 232 : i % 2 ? 204 : 216)}L${at(184, 0.07)}z`;
  });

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

  // Flagstones in perspective: rows grow towards the viewer, joints run towards a point behind the gate.
  const TILE = 96;
  // A fixed pseudo-random number per stone, so the floor looks the same on every redraw.
  const noise = (a: number, b: number) => Math.abs(Math.sin(a * 127.1 + b * 311.7) * 43758.5453) % 1;
  let paving = $derived.by(() => {
    const stones: { d: string; fill: string; crack: string; moss: string }[] = [];
    const horizon = floor - 150 * scale;
    const x = (at: number, y: number) => cx + at * TILE * scale * ((y - horizon) / (floor - horizon));
    const columns = Math.ceil(Math.max(cx, width - cx) / (TILE * scale)) + 1;
    for (let row = 0, top = floor, deep = 20 * scale; top < height && row < 40; row++, top += deep, deep *= 1.22) {
      const bottom = top + deep;
      for (let column = -columns; column < columns; column++) {
        const left = column + (row % 2) / 2;
        const n = noise(left, row);
        const mid = x(left + 0.5, top + deep / 2);
        const size = deep * 0.3;
        stones.push({
          d: `M${x(left, top)} ${top}L${x(left + 1, top)} ${top}L${x(left + 1, bottom)} ${bottom}L${x(left, bottom)} ${bottom}Z`,
          fill: `hsl(226 34% ${16 + Math.floor(n * 4) * 2.2}%)`,
          crack: n > 0.86 ? `M${mid - size} ${top + deep * 0.2}l${size * 0.7} ${deep * 0.25}l${-size * 0.2} ${deep * 0.2}l${size * 0.8} ${deep * 0.25}` : '',
          moss: n < 0.09 ? `M${x(left, bottom)} ${bottom}q${size} ${-size} ${size * 2} ${-size * 0.3}t${size} ${size * 0.3}z` : '',
        });
      }
    }
    return stones;
  });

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

<div class={['backdrop', { boss }]} bind:this={box} style:--theme={color} aria-hidden="true">
  <svg>
    <defs>
      <pattern id="stones" width="50" height="26" patternUnits="userSpaceOnUse" patternTransform="translate({tx} {ty}) scale({scale})">
        <path d="M0 0H50 M0 13H50 M12 0V13 M37 13V26" fill="none" stroke="#8fa3d6" stroke-opacity="0.16" />
      </pattern>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="var(--theme)" stop-opacity="0.08" />
        <stop offset="1" stop-color="var(--theme)" stop-opacity="0.45" />
      </linearGradient>
      <linearGradient id="foot" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#000" stop-opacity="0.6" />
        <stop offset="1" stop-color="#000" stop-opacity="0" />
      </linearGradient>
      <radialGradient id="blood" cx="0.5" cy="0.75" r="0.75">
        <stop offset="0" stop-color="#ff2a2a" stop-opacity="0.5" />
        <stop offset="1" stop-color="#2a0008" stop-opacity="0.65" />
      </radialGradient>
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

      {#if boss}
        <!-- A boss is waiting: the sky burns, the arch grows teeth and fires light up. -->
        <g class="danger">
          <path d="M70 370V220a180 180 0 0 1 360 0v150z" fill="url(#blood)" />
          <path class="pulse" d="M70 370V220a180 180 0 0 1 360 0v150" fill="none" stroke="#ff3b3b" stroke-width="34" stroke-opacity="0.25" />
          <path d="M70 370V220a180 180 0 0 1 360 0v150" fill="none" stroke="#8d2630" stroke-width="12" />
          <path d="M70 370V220a180 180 0 0 1 360 0v150" fill="none" stroke="#2a0a10" stroke-width="12" stroke-dasharray="2 26" />
          {#each spikes as d}
            <path {d} fill="#8d2630" stroke="#2a0a10" stroke-width="2" />
          {/each}
          <!-- Skull on the keystone. -->
          <g transform="translate(250 40)">
            <path d="M-19 -2a19 18 0 0 1 38 0q0 9-8 12v8h-22v-8q-8-3-8-12z" fill="#d9d2c3" stroke="#2a0a10" stroke-width="3" />
            <path class="eyes" d="M-12 -4l10 3-3 6-6-2z M12 -4l-10 3 3 6 6-2z" fill="#ff3b3b" />
            <path d="M0 5l-3 6h6z M-5 14v4 M0 14v4 M5 14v4" stroke="#2a0a10" stroke-width="2" fill="#2a0a10" />
          </g>
          {#each [39, 461] as x}
            <g transform="translate({x} 225)">
              <path d="M-13 14h26l-7 13h-12z" fill="#2a0a10" stroke="#8d2630" stroke-width="3" />
              <path class="flame" d="M0 -46c5 14 18 19 15 32-2 9-8 14-15 14s-14-5-15-14c-1-9 5-13 7-17 0 7 2 9 5 10 0-9-4-15 3-25z" fill="#e0452f" />
              <path class="flame inner" d="M0 -24c3 8 9 10 8 16-1 5-4 8-8 8s-8-3-8-8c0-4 2-6 4-8 0 3 1 4 3 4 0-4-1-7 1-12z" fill="#ffc24a" />
            </g>
          {/each}
        </g>
      {/if}
    </g>

    <!-- The floor. -->
    <rect y={floor} {width} height={Math.max(0, height - floor)} fill="#10162c" />
    <g stroke="#0b1020" stroke-width="3">
      {#each paving as stone}
        <path d={stone.d} fill={stone.fill} />
      {/each}
    </g>
    <g fill="none" stroke="#070b17" stroke-width="2" stroke-linejoin="round">
      {#each paving as stone}
        {#if stone.crack}<path d={stone.crack} />{/if}
      {/each}
    </g>
    <g fill="#3f7a55" opacity="0.45">
      {#each paving as stone}
        {#if stone.moss}<path d={stone.moss} />{/if}
      {/each}
    </g>
    <!-- A worn runner leading to the gate, in the colour of the floor's theme. -->
    <path d="M{cx - 74 * scale} {floor}H{cx + 74 * scale}L{cx + 74 * scale * ((height - floor) / (150 * scale) + 1)} {height}H{cx - 74 * scale * ((height - floor) / (150 * scale) + 1)}Z"
      fill="var(--theme)" fill-opacity="0.14" stroke="var(--theme)" stroke-opacity="0.4" stroke-width="3" />
    <!-- Shade where wall and floor meet. -->
    <rect y={floor} {width} height={14 * scale} fill="url(#foot)" />
    <path d="M0 {floor}H{width}" stroke="#54689c" stroke-width="3" />
  </svg>
</div>

<style>
  .backdrop {
    position: fixed; inset: 0; z-index: -1; pointer-events: none; opacity: 0.85;
  }
  svg { width: 100%; height: 100%; }
  .boss { opacity: 0.95; }
  .danger { animation: appear 0.5s ease-out; }
  .pulse { animation: pulse 1.4s ease-in-out infinite alternate; }
  .eyes { animation: pulse 0.7s ease-in-out infinite alternate; }
  .flame { transform-origin: 0 0; animation: flicker 0.8s ease-in-out infinite alternate; }
  .flame.inner { animation-duration: 0.5s; }
  @keyframes appear { from { opacity: 0; } }
  @keyframes pulse { from { opacity: 0.35; } }
  @keyframes flicker { to { transform: scale(0.9, 1.12) skewX(4deg); } }
  @media (prefers-reduced-motion: reduce) {
    .danger, .pulse, .eyes, .flame { animation: none; }
  }
</style>
