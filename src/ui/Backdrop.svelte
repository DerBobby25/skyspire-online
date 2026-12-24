<!-- The tower hall behind the whole page: the floor's landscape seen through a great arch under the stage. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { BIOMES, along, noise, pathOf } from './biomes';
  import Weather from './Weather.svelte';

  let { theme, color, boss = false }: { theme: number; color: string; boss?: boolean } = $props();

  let biome = $derived(BIOMES[theme]!);
  let rim = $derived(pathOf(biome.gate));
  let hole = $derived(`${rim}Z`);
  let apex = $derived(Math.min(...biome.gate.filter(([x]) => Math.abs(x - 250) < 70).map(([, y]) => y)));
  // Spikes sticking out all around the gate while a boss waits.
  let spikes = $derived(
    along(biome.gate, 15).map(({ x, y, nx, ny }, i) => {
      const long = i % 2 ? 24 : 36;
      return `M${x - ny * 11} ${y + nx * 11}L${x + nx * long} ${y + ny * long}L${x + ny * 11} ${y - nx * 11}z`;
    }),
  );
  // Leaves, icicles or seaweed growing on the gate.
  let growth = $derived(along(biome.gate, 34));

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
  let paving = $derived.by(() => {
    const [hue, saturation, lightness] = biome.floor;
    const stones: { d: string; fill: string; mark: string }[] = [];
    const horizon = floor - 150 * scale;
    const x = (at: number, y: number) => cx + at * TILE * scale * ((y - horizon) / (floor - horizon));
    const columns = Math.ceil(Math.max(cx, width - cx) / (TILE * scale)) + 1;
    for (let row = 0, top = floor, deep = 20 * scale; top < height && row < 40; row++, top += deep, deep *= 1.22) {
      const bottom = top + deep;
      for (let column = -columns; column < columns; column++) {
        const left = column + (row % 2) / 2;
        const n = noise(left, row);
        const mid = x(left + 0.3 + noise(row, left) * 0.4, top + deep / 2);
        const y = top + deep * (0.35 + noise(left, row + 7) * 0.35);
        const s = deep * 0.3;
        stones.push({
          d: `M${x(left, top)} ${top}L${x(left + 1, top)} ${top}L${x(left + 1, bottom)} ${bottom}L${x(left, bottom)} ${bottom}Z`,
          fill: `hsl(${hue} ${saturation}% ${lightness + Math.floor(n * 4) * 2.2}%)`,
          mark: noise(left + 11, row) < 0.72 ? '' : mark(mid, y, s),
        });
      }
    }
    return stones;
  });

  /** Grass, pebbles, ice shine, glowing cracks, puddles or wet marble. */
  function mark(x: number, y: number, s: number): string {
    switch (theme) {
      case 0: return `M${x - s} ${y}l${s * 0.2} ${-s * 0.9}l${s * 0.3} ${s * 0.7}l${s * 0.3} ${-s * 1.3}l${s * 0.3} ${s * 1.2}l${s * 0.4} ${-s * 0.8}l${s * 0.1} ${s * 1.1}z`;
      case 1: return `M${x - s} ${y}q${s * 0.5} ${-s} ${s} 0z M${x + s * 0.4} ${y + s * 0.4}q${s * 0.4} ${-s * 0.7} ${s * 0.8} 0z`;
      case 2: return `M${x - s} ${y + s * 0.5}l${s * 1.4} ${-s}M${x - s * 0.2} ${y + s * 0.6}l${s} ${-s * 0.7}`;
      case 3: return `M${x - s * 1.4} ${y}l${s} ${s * 0.3}l${s * 0.5} ${-s * 0.6}l${s} ${s * 0.5}l${s * 0.6} ${-s * 0.2}`;
      case 4: return `M${x - s * 1.6} ${y}a${s * 1.6} ${s * 0.55} 0 1 0 ${s * 3.2} 0a${s * 1.6} ${s * 0.55} 0 1 0 ${-s * 3.2} 0z`;
      default: return `M${x - s * 1.5} ${y - s * 0.4}q${s} ${s * 0.9} ${s * 1.6} ${s * 0.2}t${s * 1.4} ${s * 0.5}`;
    }
  }
  const MARKS = [
    { fill: '#4f9a52', stroke: 'none', opacity: 0.6 },
    { fill: '#8a7059', stroke: 'none', opacity: 0.55 },
    { fill: 'none', stroke: '#d6f3ff', opacity: 0.35 },
    { fill: 'none', stroke: '#ff8a2a', opacity: 0.85 },
    { fill: '#3fd0c0', stroke: '#9ff0e6', opacity: 0.22 },
    { fill: 'none', stroke: '#cdc2ff', opacity: 0.3 },
  ];

  /** Vines, stalactites or icicles hanging from the top of the page. */
  let ceiling = $derived.by(() => {
    if (theme > 2) return '';
    const step = theme === 0 ? 74 : theme === 1 ? 66 : 34;
    return Array.from({ length: Math.ceil(width / step) + 1 }, (_, i) => {
      const x = i * step + noise(i, 8) * step * 0.4;
      const long = 16 + noise(i, 9) ** 2 * (theme === 2 ? 44 : 104);
      if (theme === 0) return `M${x} 0q${14} ${long * 0.3} 0 ${long * 0.6}t0 ${long * 0.5}`;
      const half = theme === 1 ? 26 : 9;
      return `M${x - half} -2L${x} ${long}L${x + half} -2z`;
    }).join('');
  });

  onMount(() => {
    let frame = 0;
    const follow = () => {
      frame = requestAnimationFrame(follow);
      const stage = document.querySelector('[data-stage]')?.getBoundingClientRect();
      if (!stage?.width) return;
      const own = box.getBoundingClientRect();
      // The floor line is a fixed mark on the stage, so nothing the stage shows can move the hall.
      const ground = document.querySelector('[data-ground]')?.getBoundingClientRect().top;
      // The screen shake of a death should shake the menus, not the whole tower.
      if (ground === undefined || document.querySelector('main.shake')) return;
      width = own.width;
      height = own.height;
      cx = stage.left + stage.width / 2 - own.left;
      floor = ground - own.top;
      scale = Math.max(0.5, Math.min((ground - Math.max(stage.top, 0)) / 395, stage.width / 465));
    };
    follow();
    return () => cancelAnimationFrame(frame);
  });
</script>

<div class={['backdrop', { boss }]} bind:this={box} style:--theme={color} aria-hidden="true">
  <svg>
    <defs>
      <pattern id="stones" width={[50, 120, 64, 90, 84, 60][theme]} height={[26, 90, 40, 80, 60, 60][theme]} patternUnits="userSpaceOnUse" patternTransform="translate({tx} {ty}) scale({scale})">
        <g fill="none" stroke={biome.joint} stroke-opacity="0.16">
          {#if theme === 0}
            <path d="M0 0H50 M0 13H50 M12 0V13 M37 13V26" />
            <path d="M3 13q5-6 11 0q-6 5-11 0z M30 4q4-5 9 0q-4 4-9 0z" fill={biome.joint} fill-opacity="0.18" stroke="none" />
          {:else if theme === 1}
            <path d="M0 22L30 8L58 26L92 4L120 22 M30 8L26 -2 M58 26L50 58L14 68L0 56 M50 58L84 68L120 56 M92 4L96 -2 M14 68L22 90 M84 68L78 90" stroke-width="2" />
            <path fill="#ffd27a" opacity="0.7" d="M112 330l9-30 9 30z M124 334l7-18 7 18z M360 322l10-34 10 34z" />
        {:else if theme === 2}
            <path d="M0 0H64 M0 20H64 M16 0V20 M48 20V40" />
            <path d="M22 4l-10 12 M28 5l-5 7 M54 26l-10 11" stroke-width="2" />
          {:else if theme === 3}
            <path d="M6 -4L18 18L12 34L28 48L22 70L30 84 M18 18L34 26 M28 48L46 52L56 68 M66 -4L60 14L72 30" stroke-opacity="0.5" stroke-width="1.6" />
            <path fill="#ff7a2a" opacity="0.85" d="M70 352q45-12 90 0t90 0t90 0t90 0v18H70z" />
          <path fill="#ffd35a" opacity="0.7" d="M227 175h45l8 16q-30 12-60 0z" />
        {:else if theme === 4}
            <path d="M0 0H84 M0 30H84 M28 0V30 M70 30V60" stroke-width="2.5" stroke-opacity="0.2" />
            <circle cx="52" cy="15" r="6" />
          {:else}
            <!-- Open sky above the clouds: no wall, only stars. -->
            <path d="M8 10h2v2H8z M41 34h1.5v1.5h-1.5z M25 52h1v1h-1z" stroke-opacity="0.55" />
          {/if}
        </g>
      </pattern>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color={biome.sky[0]} />
        <stop offset="1" stop-color={biome.sky[1]} />
      </linearGradient>
      <linearGradient id="foot" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#000" stop-opacity="0.6" />
        <stop offset="1" stop-color="#000" stop-opacity="0" />
      </linearGradient>
      <radialGradient id="blood" cx="0.5" cy="0.75" r="0.75">
        <stop offset="0" stop-color="#ff2a2a" stop-opacity="0.5" />
        <stop offset="1" stop-color="#2a0008" stop-opacity="0.65" />
      </radialGradient>
      <clipPath id="arch"><path d={hole} /></clipPath>
    </defs>

    <rect {width} {height} fill={biome.wall} />
    <rect {width} {height} fill="url(#stones)" />
    {#if theme === 5}
      <g fill={biome.joint} opacity="0.12">
        {#each { length: 14 }, i}
          <ellipse cx={noise(i, 20) * width} cy={noise(i, 21) * height * 0.7} rx={80 + noise(i, 22) * 140} ry={18 + noise(i, 23) * 26} />
        {/each}
      </g>
    {/if}

    <g transform="translate({tx} {ty}) scale({scale})">
    <g clip-path="url(#arch)">
      <rect x="40" y="20" width="420" height="350" fill="url(#sky)" />
      <circle cx="340" cy="120" r="26" fill="var(--theme)" opacity="0.45" />
      <g fill="var(--theme)">
        {#if theme === 0}
          <path opacity="0.9" fill="#1f5a35" d="M78 370l26-78 26 78z M356 370l30-96 30 96z M322 370l20-60 20 60z" />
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
          <path fill="#2a2058" d="M96 262h62l-12 16-10 4-8 20-10-22-12-4z M340 196h54l-10 12-12 4-6 18-8-20z" />
          <path fill="#c9bcff" opacity="0.6" d="M116 262v-30h8v30z M362 196v-22h7v22z" />
        {/if}
      </g>
    </g>

      <!-- What grows on the gate. -->
      {#if theme === 2}
        <g fill="#d8f4ff" opacity="0.85">
          {#each growth as { x, y }, i}
            {#if y < 240}<path d="M{x - 6} {y}L{x} {y + 14 + noise(i, 30) * 34}L{x + 6} {y}z" />{/if}
          {/each}
        </g>
      {/if}

      <!-- The gate. -->
      <path d={rim} fill="none" stroke={biome.trim} stroke-width={theme === 1 ? 20 : 13} stroke-linejoin={theme === 0 ? 'round' : 'miter'} />
      {#if theme === 1 || theme === 3}
        <path d={rim} fill="none" stroke={biome.shade} stroke-width="5" />
      {:else}
        <path d={rim} fill="none" stroke={biome.shade} stroke-width="13" stroke-dasharray="2 26" />
      {/if}
      {#if theme === 3}
        <path d={rim} fill="none" stroke="#ff7a2a" stroke-width="2.5" stroke-dasharray="26 14 8 20" />
      {:else if theme === 5}
        <path d={rim} fill="none" stroke="#e4dcff" stroke-width="2.5" />
        <path d={rim} fill="none" stroke="#b6a8ff" stroke-width="28" stroke-opacity="0.18" />
      {/if}
      {#if theme === 0 || theme === 4}
        {#each growth as { x, y, nx, ny }, i}
          {#if theme === 0}
            <ellipse cx={x + nx * (noise(i, 31) * 12 - 4)} cy={y + ny * (noise(i, 31) * 12 - 4)} rx={8 + noise(i, 32) * 7} ry="6" transform="rotate({noise(i, 33) * 180} {x} {y})" fill={noise(i, 34) > 0.5 ? '#3f9a4f' : '#2c6b3c'} />
            {#if noise(i, 35) > 0.82}<circle cx={x} cy={y} r="3.5" fill="#ffd9ec" />{/if}
          {:else if y < 200 && noise(i, 36) > 0.45}
            <path d="M{x} {y}q10 {14 + noise(i, 37) * 18} -2 {30 + noise(i, 38) * 34}" fill="none" stroke="#2f8a63" stroke-width="4" stroke-linecap="round" />
          {/if}
        {/each}
      {/if}

      <!-- A pillar of the theme on each side. -->
      {#each ['translate(39 0)', 'translate(461 0) scale(-1 1)'] as place, side}
        <g transform={place}>
          {#if theme === 0}
            <path d="M-14 370q8-20 7-60q-3-90 1-150q1-50-4-90h22q-6 50-2 100q6 100 2 150q2 34 14 50l-14-6-8 6-6-8z" fill="#4a3524" />
            <path d="M-3 120v60 M5 220v90 M-4 260v40" stroke="#2c1f15" stroke-width="3" fill="none" />
            <g fill="#2c6b3c"><circle cx="-12" cy="66" r="30" /><circle cx="18" cy="52" r="26" /><circle cx="4" cy="30" r="24" /></g>
            <g fill="#3f9a4f"><circle cx="-4" cy="52" r="18" /><circle cx="20" cy="36" r="13" /></g>
          {:else if theme === 1}
            <path d="M-26 370l12-60-6-40 10-70-4-50 8-60 6-40 8 50 10 30-6 60 12 60-4 50 12 40 6 30z" fill="#4a3a2d" />
            <path d="M0 50l-4 90 8 70-6 80 6 80" stroke="#6b5440" stroke-width="3" fill="none" />
            <path d="M16 370l8-34 9 34z M-30 370l7-22 8 22z" fill="#e0a85a" opacity="0.8" />
          {:else if theme === 2}
            <path d="M-20 370l4-200 14-110 14 90 8 220z" fill="#7cc4e6" opacity="0.75" />
            <path d="M-32 370l-2-90 16-52 10 60 2 82z M8 370l4-120 14-46 8 70-4 96z" fill="#a9def5" opacity="0.7" />
            <path d="M-2 60l2 310" stroke="#eafaff" stroke-width="2" opacity="0.8" />
          {:else if theme === 3}
            <path d="M-24 370l8-120-8-20 14-80 2-40 10-70 8 90 12 30-6 50 12 60-8 20 8 80z" fill="#1a1013" stroke="#4a2620" stroke-width="2" />
            <path d="M2 80l-6 80 10 40-8 70 6 40-4 60" stroke="#ff6a2a" stroke-width="3" fill="none" />
          {:else if theme === 4}
            {const top = $derived(side ? 150 : 60)}
            <path d="M-17 370V{top + 14}l8-14 8 9 9-13 9 18v{356 - top}z" fill="#3c6f69" />
            <path d="M-8 {top + 24}V356 M2 {top + 24}V356 M12 {top + 24}V356" stroke="#23494a" stroke-width="3" />
            <path d="M-23 354h46v16h-46z" fill="#5d958a" />
            <path d="M-20 370q-6-40 6-60t-2-50" stroke="#2f8a63" stroke-width="5" fill="none" stroke-linecap="round" />
          {:else}
            <path d="M-14 330l5-230 9-22 9 22 5 230-14 16z" fill="#4a3f8a" />
            <path d="M-16 370l4-18h24l4 18z M-10 346h20l-10-10z" fill="#3a2f6e" />
            <path d="M0 110v200" stroke="#d8ceff" stroke-width="2" stroke-dasharray="14 10" />
            <circle cy="48" r="12" fill="#e4dcff" /><circle cy="48" r="20" fill="#b6a8ff" opacity="0.3" />
          {/if}
        </g>
      {/each}

      {#if boss}
        <!-- A boss is waiting: the sky burns, the arch grows teeth and fires light up. -->
        <g class="danger">
          <path d={hole} fill="url(#blood)" />
          <path class="pulse" d={rim} fill="none" stroke="#ff3b3b" stroke-width="34" stroke-opacity="0.25" />
          <path d={rim} fill="none" stroke="#8d2630" stroke-width="13" />
          <path d={rim} fill="none" stroke="#2a0a10" stroke-width="13" stroke-dasharray="2 26" />
          {#each spikes as d}
            <path {d} fill="#8d2630" stroke="#2a0a10" stroke-width="2" />
          {/each}
          <!-- Skull on the keystone. -->
          <g transform="translate(250 {apex})">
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
    <rect y={floor} {width} height={Math.max(0, height - floor)} fill={biome.gap} />
    <g stroke={biome.gap} stroke-width={theme === 3 ? 2 : 3}>
      {#each paving as stone}
        <path d={stone.d} fill={stone.fill} />
      {/each}
    </g>
    <g fill={MARKS[theme]!.fill} stroke={MARKS[theme]!.stroke} opacity={MARKS[theme]!.opacity} stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">
      {#each paving as stone}
        {#if stone.mark}<path d={stone.mark} />{/if}
      {/each}
    </g>
    <!-- A worn runner leading to the gate, in the colour of the floor's theme. -->
    <path d="M{cx - 74 * scale} {floor}H{cx + 74 * scale}L{cx + 74 * scale * ((height - floor) / (150 * scale) + 1)} {height}H{cx - 74 * scale * ((height - floor) / (150 * scale) + 1)}Z"
      fill="var(--theme)" fill-opacity="0.14" stroke="var(--theme)" stroke-opacity="0.4" stroke-width="3" />
    <!-- Shade where wall and floor meet. -->
    <rect y={floor} {width} height={14 * scale} fill="url(#foot)" />
    <path d="M0 {floor}H{width}" stroke={biome.trim} stroke-width="3" />

    {#if theme === 0}
      <path d={ceiling} fill="none" stroke="#2c6b3c" stroke-width="4" stroke-linecap="round" />
    {:else if theme === 1}
      <path d={ceiling} fill="#3a2d23" />
    {:else if theme === 2}
      <path d={ceiling} fill="#bfe8fb" opacity="0.6" />
    {/if}
  </svg>
</div>
<Weather {theme} />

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
