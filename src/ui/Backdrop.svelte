<!-- The tower hall behind the whole page: the floor's landscape seen through a great arch under the stage. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { BIOMES, SUMMIT_GATE, along, noise, pathOf } from './biomes';
  import Weather from './Weather.svelte';

  let { theme, color, boss = false, summit = false, preview = false }: {
    theme: number;
    color: string;
    boss?: boolean;
    summit?: boolean;
    /** A small still picture filling its parent, instead of the hall behind the page. */
    preview?: boolean;
  } = $props();

  // Several can be on the page at once, so what they define needs names of their own.
  const uid = $props.id();
  const ids = { stones: `${uid}-stones`, sky: `${uid}-sky`, foot: `${uid}-foot`, blood: `${uid}-blood`, arch: `${uid}-arch` };
  let boxWidth = $state(0);
  let boxHeight = $state(0);

  let biome = $derived(BIOMES[theme]!);
  let gate = $derived(summit ? SUMMIT_GATE : biome.gate);
  let rim = $derived(pathOf(gate));
  let hole = $derived(`${rim}Z`);
  let apex = $derived(Math.min(...gate.filter(([x]) => Math.abs(x - 250) < 70).map(([, y]) => y)));
  // Spikes sticking out all around the gate while a boss waits.
  let spikes = $derived(
    along(gate, summit ? 21 : 15).map(({ x, y, nx, ny }, i) => {
      const long = i % 2 ? 24 : 36;
      return `M${x - ny * 11} ${y + nx * 11}L${x + nx * long} ${y + ny * long}L${x + ny * 11} ${y - nx * 11}z`;
    }),
  );
  // Leaves, icicles or seaweed growing on the gate.
  let growth = $derived(along(gate, 34));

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
      case 5: return `M${x - s * 1.5} ${y - s * 0.4}q${s} ${s * 0.9} ${s * 1.6} ${s * 0.2}t${s * 1.4} ${s * 0.5}`;
      // Ripples of sand, rose petals, bolts and stars.
      case 6: return `M${x - s * 1.6} ${y}q${s * 0.8} ${-s * 0.7} ${s * 1.6} 0t${s * 1.6} 0`;
      case 7: return `M${x} ${y}q${s * 0.6} ${-s * 0.9} ${s} ${-s * 0.1}q${-s * 0.3} ${s * 0.6} ${-s} ${s * 0.1}z`;
      case 8: return `M${x - s} ${y}h.1M${x + s} ${y}h.1M${x - s * 0.5} ${y - s * 0.5}h${s}`;
      default: return `M${x} ${y - s}L${x + s * 0.3} ${y - s * 0.25}L${x + s * 1.3} ${y}L${x + s * 0.3} ${y + s * 0.25}L${x} ${y + s}L${x - s * 0.3} ${y + s * 0.25}L${x - s * 1.3} ${y}L${x - s * 0.3} ${y - s * 0.25}Z`;
    }
  }
  const MARKS = [
    { fill: '#4f9a52', stroke: 'none', opacity: 0.6 },
    { fill: '#8a7059', stroke: 'none', opacity: 0.55 },
    { fill: 'none', stroke: '#d6f3ff', opacity: 0.35 },
    { fill: 'none', stroke: '#ff8a2a', opacity: 0.85 },
    { fill: '#3fd0c0', stroke: '#9ff0e6', opacity: 0.22 },
    { fill: 'none', stroke: '#cdc2ff', opacity: 0.3 },
    { fill: 'none', stroke: '#ffdc9a', opacity: 0.3 },
    { fill: '#c92a4a', stroke: 'none', opacity: 0.6 },
    { fill: 'none', stroke: '#c5d3e6', opacity: 0.4 },
    { fill: '#ffe9b0', stroke: 'none', opacity: 0.55 },
  ];

  /** Vines, stalactites or icicles hanging from the top of the page. */
  let ceiling = $derived.by(() => {
    if (theme === 7 || theme === 8) {
      // Curtain swags, or chains with hooks.
      const gap = theme === 7 ? 120 : 150;
      return Array.from({ length: Math.ceil(width / gap) + 1 }, (_, i) =>
        theme === 7
          ? `M${i * gap - 2} -2q${gap / 2} ${58 + noise(i, 8) * 30} ${gap + 4} 0z`
          : `M${i * gap + noise(i, 8) * 40} 0v${40 + noise(i, 9) * 90}q0 14 10 12t6-12`,
      ).join('');
    }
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

  // A preview has no stage to follow: the gate simply stands in its middle.
  $effect(() => {
    if (!preview || !boxWidth) return;
    width = boxWidth;
    height = boxHeight;
    cx = boxWidth / 2;
    floor = boxHeight * 0.85;
    scale = Math.min(floor / 385, boxWidth / 465);
  });

  onMount(() => {
    if (preview) return;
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

<div class={['backdrop', { boss, preview }]} bind:this={box} bind:clientWidth={boxWidth} bind:clientHeight={boxHeight} style:--theme={color} aria-hidden="true">
  <svg>
    <defs>
      <pattern id={ids.stones} width={[50, 120, 64, 90, 84, 60, 96, 72, 100, 120][theme]} height={[26, 90, 40, 80, 60, 60, 48, 96, 100, 120][theme]} patternUnits="userSpaceOnUse" patternTransform="translate({tx} {ty}) scale({scale})">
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
          {:else if theme === 6}
            <!-- Sandstone blocks with old picture writing. -->
            <path d="M0 0H96 M0 24H96 M32 0V24 M80 24V48" stroke-width="2" stroke-opacity="0.28" />
            <path d="M8 8h10v8H8z M13 6v-3 M46 6l6 12h-12z M62 8a5 5 0 1 0 .1 0 M20 32q8-6 16 0q-8 6-16 0z M28 32h.1 M54 30v12 M50 34h8" stroke-opacity="0.35" />
          {:else if theme === 7}
            <!-- Damask wallpaper. -->
            <path d="M36 8q18 18 0 36q-18-18 0-36z M36 44q10 14 0 30q-10-16 0-30z M0 56q18 18 0 36 M72 56q-18 18 0 36 M36 74v22" stroke-opacity="0.22" />
            <circle cx="36" cy="26" r="3" fill={biome.joint} fill-opacity="0.25" stroke="none" />
          {:else if theme === 8}
            <!-- Riveted plates. -->
            <path d="M0 0H100 M0 50H100 M0 0V50 M50 50V100" stroke-width="3" stroke-opacity="0.25" />
            <path d="M8 8h.1 M42 8h.1 M8 42h.1 M92 8h.1 M58 58h.1 M92 92h.1 M58 92h.1" stroke-width="4" stroke-linecap="round" stroke-opacity="0.45" />
            <circle cx="75" cy="25" r="13" stroke-dasharray="5 3" stroke-width="4" /><circle cx="24" cy="76" r="9" stroke-dasharray="4 3" stroke-width="3" />
          {:else if theme === 9}
            <!-- Open space, crossed by constellations. -->
            <path d="M10 14l26 22l30-10l20 34 M66 26l10 62l-40 16" stroke-opacity="0.3" />
            <path d="M10 14h.1 M36 36h.1 M66 26h.1 M86 60h.1 M76 88h.1 M36 104h.1" stroke-width="3.5" stroke-linecap="round" stroke-opacity="0.9" />
            <path d="M104 12h.1 M18 80h.1 M112 104h.1 M54 62h.1" stroke-width="1.8" stroke-linecap="round" stroke-opacity="0.7" />
          {:else}
            <!-- Open sky above the clouds: no wall, only stars. -->
            <path d="M8 10h2v2H8z M41 34h1.5v1.5h-1.5z M25 52h1v1h-1z" stroke-opacity="0.55" />
          {/if}
        </g>
      </pattern>
      <linearGradient id={ids.sky} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color={biome.sky[0]} />
        <stop offset="1" stop-color={biome.sky[1]} />
      </linearGradient>
      <linearGradient id={ids.foot} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#000" stop-opacity="0.6" />
        <stop offset="1" stop-color="#000" stop-opacity="0" />
      </linearGradient>
      <radialGradient id={ids.blood} cx="0.5" cy="0.75" r="0.75">
        <stop offset="0" stop-color="#ff2a2a" stop-opacity="0.5" />
        <stop offset="1" stop-color="#2a0008" stop-opacity="0.65" />
      </radialGradient>
      <clipPath id={ids.arch}><path d={hole} /></clipPath>
    </defs>

    <rect {width} {height} fill={biome.wall} />
    <rect {width} {height} fill="url(#{ids.stones})" />
    {#if theme === 5}
      <g fill={biome.joint} opacity="0.12">
        {#each { length: 14 }, i}
          <ellipse cx={noise(i, 20) * width} cy={noise(i, 21) * height * 0.7} rx={80 + noise(i, 22) * 140} ry={18 + noise(i, 23) * 26} />
        {/each}
      </g>
    {/if}

    <g transform="translate({tx} {ty}) scale({scale})">
    {#if summit}
      <!-- A vast seal turns in the wall behind the gate. -->
      <g class="sigil" fill="none" stroke="#e8c56a">
        <circle cx="250" cy="180" r="300" stroke-width="3" stroke-dasharray="40 10 6 10" />
        <circle cx="250" cy="180" r="326" stroke-width="12" stroke-dasharray="3 26" />
        <path stroke-width="2" d="M250 -120L510 330H-10Z M250 480L-10 30H510Z" />
      </g>
      <g fill="#ffe9a8">
        {#each [-60, 8, 492, 560] as x, i}
          <path class="shaft" style:animation-delay="{-i * 0.7}s" d="M{x - 10} -200H{x + 10}L{x + 30} 370H{x - 30}Z" />
        {/each}
      </g>
    {/if}
    <g clip-path="url(#{ids.arch})">
      <rect x="40" y="20" width="420" height="350" fill="url(#{ids.sky})" />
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
        {:else if theme === 6}
          <circle cx="160" cy="160" r="48" fill="#ffd98a" opacity="0.85" />
          <path fill="#8a5a22" opacity="0.7" d="M205 320l75-150 75 150z M320 320l50-95 55 95z M80 320l45-80 45 80z" />
          <path fill="#000" opacity="0.25" d="M280 170l75 150h-60z M370 225l55 95h-42z" />
          <path fill="#c98a35" opacity="0.8" d="M70 370v-55q60-40 130-5q50 25 110-10q60-30 120 5v65z" />
          <path fill="#a86d24" d="M70 370v-25q80-30 160 5q90-30 200-5v25z" />
        {:else if theme === 7}
          <circle cx="250" cy="150" r="56" fill="#ff5b6e" opacity="0.85" />
          <circle cx="268" cy="138" r="56" fill="#3a0a18" opacity="0.35" />
          <path fill="#12050a" d="M70 370V300h30v-70l15-40 15 40v40h40v-90h20v-50l15-45 15 45v50h20v90h30v-70l20-60 20 60v70h25v-40h20l12-30 12 30v100z" />
          <path fill="#ffb03a" opacity="0.8" d="M112 250h6v14h-6z M232 210h8v16h-8z M262 240h6v12h-6z M346 232h6v14h-6z M406 290h5v12h-5z" />
          <path fill="#12050a" d="M150 110q10-10 18 0q8-10 18 0q-10-4-18 6q-8-10-18-6z M320 80q8-8 14 0q6-8 14 0q-8-3-14 5q-6-8-14-5z" />
        {:else if theme === 8}
          <path fill="#241c14" opacity="0.9" d="M70 370V250h25v-80h22v80h30v-50l20-15v15h20v-15l0 0 20 15v-90h26v90h22v60h40v-110h18v110h25v-70h30v70h22v80z" />
          <g fill="none" stroke="#b08a56" opacity="0.75" stroke-width="14">
            <circle class="wheel" cx="160" cy="180" r="44" stroke-dasharray="14 9" />
            <circle class="wheel back" cx="330" cy="140" r="62" stroke-dasharray="17 11" />
            <circle class="wheel" cx="276" cy="262" r="30" stroke-dasharray="11 7" />
          </g>
          <g fill="#cfd8e6" opacity="0.18"><circle cx="106" cy="140" r="20" /><circle cx="124" cy="112" r="28" /><circle cx="272" cy="80" r="22" /><circle cx="300" cy="62" r="30" /></g>
        {:else if theme === 9}
          <g class="galaxy" fill="none" stroke-linecap="round">
            <path d="M250 190q60-10 55 45q-10 60-90 45q-85-25-55-110q35-85 150-55" stroke="#c9a6ff" stroke-width="16" opacity="0.28" />
            <path d="M250 190q-60 10-55-45q10-60 90-45q85 25 55 110q-35 85-150 55" stroke="#ff8fe0" stroke-width="10" opacity="0.28" />
          </g>
          <circle cx="250" cy="190" r="46" fill="#fff6d8" opacity="0.22" />
          <circle cx="250" cy="190" r="26" fill="#fff6d8" opacity="0.5" />
          <path fill="#fff" opacity="0.85" d="M110 90h4v4h-4z M150 190h3v3h-3z M190 80h3v3h-3z M300 70h4v4h-4z M380 140h3v3h-3z M350 250h4v4h-4z M120 270h3v3h-3z M400 220h3v3h-3z M230 110h3v3h-3z M330 180h3v3h-3z" />
          <!-- The throne itself, far away. -->
          <path fill="#0d0720" d="M180 370v-40h20v-30h20v-20h8v-70l12 16 10-30 10 30 12-16v70h8v20h20v30h20v40z" />
          <path fill="none" stroke="#e8c56a" stroke-width="2.5" d="M180 370v-40h20v-30h20v-20h8v-70l12 16 10-30 10 30 12-16v70h8v20h20v30h20v40" />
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

      {#if theme === 9}
        <g fill="none" stroke="#e8c56a">
          <circle class="wheel" cx="250" cy="220" r="214" stroke-width="3" stroke-dasharray="60 14 6 14" opacity="0.7" />
          <circle class="wheel back" cx="250" cy="220" r="238" stroke-width="10" stroke-dasharray="2 22" opacity="0.55" />
        </g>
      {/if}

      {#if summit}
        <!-- Two great doors that part when the boss is called. -->
        <g clip-path="url(#{ids.arch})">
          {#each [['left', 'M30 -30H250V370H30Z'], ['right', 'M250 -30H470V370H250Z']] as [side, d]}
            <g class={['door', side, { open: boss }]}>
              <path {d} fill="#1b1030" stroke="#e8c56a" stroke-width="4" />
              <g transform={side === 'right' ? 'translate(500 0) scale(-1 1)' : undefined} fill="none" stroke="#8a6a2a" stroke-width="5">
                <path d="M70 90H228V180H70z M70 200H228V348H70z" />
                <path d="M149 90v90 M149 200v148" stroke-width="2" />
                {#each [[82, 102], [216, 102], [82, 168], [216, 168], [82, 212], [216, 212], [82, 336], [216, 336]] as [x, y]}
                  <circle cx={x} cy={y} r="4" fill="#e8c56a" stroke="none" />
                {/each}
              </g>
              <!-- Half of the seal on each door. -->
              <g fill="none" stroke="#ffd35a">
                <path class="seal" stroke-width="7" d={side === 'left' ? 'M250 120a70 70 0 0 0 0 140' : 'M250 120a70 70 0 0 1 0 140'} />
                <path class="seal" stroke-width="3" d={side === 'left' ? 'M250 140a50 50 0 0 0 0 100 M250 150L210 215H250' : 'M250 140a50 50 0 0 1 0 100 M250 150L290 215H250'} />
              </g>
            </g>
          {/each}
          {#if !boss}<path class="seam" d="M250 -30V370" stroke="#fff3c4" stroke-width="5" />{/if}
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
      {:else if theme === 6}
        <path d={rim} fill="none" stroke="#1d5f8a" stroke-width="4" stroke-dasharray="14 10" />
      {:else if theme === 7}
        <path d={rim} fill="none" stroke="#d9a441" stroke-width="2" />
      {:else if theme === 8}
        <path d={rim} fill="none" stroke="#d9c29a" stroke-width="7" stroke-dasharray="0.1 24" stroke-linecap="round" />
      {:else if theme === 9}
        <path d={rim} fill="none" stroke="#fff6d8" stroke-width="3" />
        <path d={rim} fill="none" stroke="#ffe3a0" stroke-width="34" stroke-opacity="0.16" />
        <path class="runes" d={rim} fill="none" stroke="#c9a6ff" stroke-width="5" stroke-dasharray="3 9 12 9" />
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

      {#if summit}
        <path d={rim} fill="none" stroke="#120a22" stroke-width="40" />
        <path d={rim} fill="none" stroke="#c99b3b" stroke-width="24" />
        <path d={rim} fill="none" stroke="#3a2457" stroke-width="12" />
        <path class="runes" d={rim} fill="none" stroke="#fff3c4" stroke-width="5" stroke-dasharray="3 9 12 9" />
        {#each gate.slice(2, -2) as [x, y]}
          <path d="M{x} {y - 13}L{x + 9} {y}L{x} {y + 13}L{x - 9} {y}Z" fill="#fff3c4" stroke="#8a6a2a" stroke-width="2" />
        {/each}
        {#each [-6, 506] as x}
          <g transform="translate({x} 0)">
            <path d="M-26 370L-18 20L0 -34L18 20L26 370Z" fill="#1b1030" stroke="#e8c56a" stroke-width="3" />
            <path class="runes" d="M0 40V330" fill="none" stroke="#c9a6ff" stroke-width="6" stroke-dasharray="3 9 12 9" />
            <path class="flame" d="M0 -110c10 26 30 34 24 56-4 14-14 20-24 20s-22-8-24-20c-2-16 8-24 12-30 1 12 8 15 12 16-2-14-8-24 0-42z" transform="translate(0 0)" fill="#c9a6ff" />
            <circle cy="-52" r="34" fill="#c9a6ff" opacity="0.25" />
          </g>
        {/each}
      {/if}

      <!-- A pillar of the theme on each side. -->
      {#each summit ? [] : ['translate(39 0)', 'translate(461 0) scale(-1 1)'] as place, side}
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
          {:else if theme === 6}
            <!-- A seated guardian on a stone plinth, then an obelisk. -->
            <path d="M-14 370l6-290 8-22 8 22 6 290z" fill="#b98a45" stroke="#5c3f16" stroke-width="2" />
            <path d="M-26 370v-26h52v26z" fill="#8a6330" />
            <path d="M-4 110h8v10h-8z M-5 150l10 0-5 14z M0 190a6 6 0 1 0 .1 0 M-5 236h10 M-5 244h10 M0 270v24 M-6 278h12" fill="none" stroke="#5c3f16" stroke-width="2.5" />
            <path d="M-8 80l8-22 8 22z" fill="#ffd166" />
          {:else if theme === 7}
            <path d="M-16 370V70h32v300z" fill="#2a0f1a" stroke="#6e2f42" stroke-width="2" />
            <path d="M-8 76V356 M8 76V356" stroke="#471827" stroke-width="3" />
            <path d="M-24 370v-18h48v18z M-24 70v-14h48v14z" fill="#6e2f42" />
            <path d="M-18 56q18-34 36 0z" fill="#9c2540" />
            <path d="M-22 150q-6 60 6 100q10-20 16 0q6-30 0-100z" fill="#8e1f3a" opacity="0.85" />
            <path class="flame" d="M0 6c4 9 9 11 7 19-2 6-12 6-14 0-2-8 4-11 7-19z" transform="translate(0 12)" fill="#ffb03a" />
          {:else if theme === 8}
            <path d="M-13 370V40h26v330z" fill="#6d5a44" stroke="#3a2f22" stroke-width="2" />
            <path d="M-6 44V366" stroke="#a89070" stroke-width="3" />
            <path d="M-19 110h38v14h-38z M-19 230h38v14h-38z M-22 356h44v14h-44z" fill="#8b7355" stroke="#3a2f22" stroke-width="2" />
            <g transform="translate(0 176)"><circle class="wheel" r="26" fill="none" stroke="#b08a56" stroke-width="10" stroke-dasharray="11 7" /><circle r="8" fill="#3a2f22" /></g>
            <circle cy="296" r="14" fill="#e8e0cf" stroke="#3a2f22" stroke-width="3" /><path d="M0 296l6-8" stroke="#c23b4a" stroke-width="2.5" />
          {:else if theme === 9}
            <!-- Broken golden spires that float. -->
            <path d="M-14 370l5-80h18l5 80z" fill="#3b2a66" stroke="#e8c56a" stroke-width="2" />
            <path class="float" d="M0 60l16 50-8 150-8 16-8-16-8-150z" fill="#2a1a52" stroke="#e8c56a" stroke-width="2.5" />
            <path class="float" d="M0 90l6 26-6 34-6-34z" fill="#fff6d8" />
            <path class="float slow" d="M0 4l12 18-12 24-12-24z" fill="#c9a6ff" stroke="#fff6d8" stroke-width="2" />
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
          <path d={hole} fill="url(#{ids.blood})" />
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
    <rect y={floor} {width} height={14 * scale} fill="url(#{ids.foot})" />
    <path d="M0 {floor}H{width}" stroke={biome.trim} stroke-width="3" />

    {#if theme === 0}
      <path d={ceiling} fill="none" stroke="#2c6b3c" stroke-width="4" stroke-linecap="round" />
    {:else if theme === 1}
      <path d={ceiling} fill="#3a2d23" />
    {:else if theme === 2}
      <path d={ceiling} fill="#bfe8fb" opacity="0.6" />
    {:else if theme === 7}
      <path d={ceiling} fill="#5e1226" stroke="#d9a441" stroke-width="2" />
    {:else if theme === 8}
      <path d={ceiling} fill="none" stroke="#8b7355" stroke-width="5" stroke-dasharray="9 3" stroke-linecap="round" />
    {/if}
  </svg>
</div>
{#if !preview}<Weather {theme} />{/if}

<style>
  .backdrop {
    position: fixed; inset: 0; z-index: -1; pointer-events: none; opacity: 0.85;
  }
  svg { width: 100%; height: 100%; }
  .boss { opacity: 0.95; }
  .preview { position: absolute; z-index: 0; opacity: 1; }
  .danger { animation: appear 0.5s ease-out; }
  .pulse { animation: pulse 1.4s ease-in-out infinite alternate; }
  .eyes { animation: pulse 0.7s ease-in-out infinite alternate; }
  .flame { transform-origin: 0 0; animation: flicker 0.8s ease-in-out infinite alternate; }
  .flame.inner { animation-duration: 0.5s; }
  .wheel { transform-box: fill-box; transform-origin: center; animation: turn 40s linear infinite; }
  .wheel.back { animation-duration: 60s; animation-direction: reverse; }
  .galaxy { transform-origin: 250px 190px; animation: turn 90s linear infinite; }
  .runes { animation: march 6s linear infinite; }
  .sigil { opacity: 0.35; transform-origin: 250px 180px; animation: turn 80s linear infinite; }
  .shaft { opacity: 0.06; animation: shine 3s ease-in-out infinite alternate; }
  .door { transition: transform 1.4s cubic-bezier(0.6, 0, 0.3, 1); }
  .door.left.open { transform: translateX(-190px); }
  .door.right.open { transform: translateX(190px); }
  .seal { filter: drop-shadow(0 0 6px #ffd35a); animation: shine 1.8s ease-in-out infinite alternate; }
  .seam { animation: shine 1.2s ease-in-out infinite alternate; }
  @keyframes shine { from { opacity: 0.08; } to { opacity: 0.75; } }
  .float { animation: bob 4s ease-in-out infinite alternate; }
  .float.slow { animation-duration: 5.5s; animation-delay: -2s; }
  @keyframes turn { to { transform: rotate(360deg); } }
  @keyframes march { to { stroke-dashoffset: -66; } }
  @keyframes bob { to { transform: translateY(-14px); } }
  @keyframes appear { from { opacity: 0; } }
  @keyframes pulse { from { opacity: 0.35; } }
  @keyframes flicker { to { transform: scale(0.9, 1.12) skewX(4deg); } }
  @media (prefers-reduced-motion: reduce) {
    .danger, .pulse, .eyes, .flame, .wheel, .galaxy, .runes, .float, .sigil, .shaft, .seal, .seam { animation: none; }
    .door { transition: none; }
  }
</style>
