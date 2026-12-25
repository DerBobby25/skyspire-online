<!-- While a summit boss is being fought, the area gives way to open starry sky. It tears open from the boss and closes again. -->
<script lang="ts">
  let { on, origin }: { on: boolean; origin: { x: number; y: number } } = $props();

  /** Repeatable scatter, so the sky looks the same every time. */
  const random = (i: number) => {
    const x = Math.sin(i * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  };
  // The stars fill a square wider than the screen's diagonal, so turning it never leaves a corner bare.
  const star = (i: number) => ({ x: random(i) * 2000, y: random(i + 100_000) * 2000, r: 0.8 + random(i + 200_000) ** 3 * 2, late: -random(i + 300_000) * 4 });
  /** Thousands of small dots, drawn as one path per size: a dot is a line of no length with round ends. */
  const dust = [
    { size: 1.2, count: 7000, opacity: 0.6 },
    { size: 1.9, count: 2600, opacity: 0.75 },
    { size: 3, count: 600, opacity: 0.9 },
  ].map(({ size, count, opacity }, layer) => ({
    size,
    opacity,
    d: Array.from({ length: count }, (_, i) => {
      const s = star(i + layer * 10_000);
      return `M${s.x.toFixed(1)} ${s.y.toFixed(1)}h0`;
    }).join(''),
  }));
  // Every third star shares a beat.
  const twinkling = [0, 1, 2].map((beat) => ({
    late: -beat * 1.3,
    dots: Array.from({ length: 150 }, (_, i) => star(i + 40_000 + beat * 1000)),
    bright: Array.from({ length: 27 }, (_, i) => star(i + 50_000 + beat * 1000)),
  }));
</script>

<div class={['sky', { on }]} style:--x="{origin.x}px" style:--y="{origin.y}px" aria-hidden="true">
  <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
    <defs>
      {#each [['violet', '#8a4dff'], ['blue', '#2f7bff'], ['rose', '#ff4d9a'], ['gold', '#ffb52e']] as [id, color]}
        <radialGradient id="nebula-{id}">
          <stop offset="0" stop-color={color} stop-opacity="0.5" />
          <stop offset="0.5" stop-color={color} stop-opacity="0.16" />
          <stop offset="1" stop-color={color} stop-opacity="0" />
        </radialGradient>
      {/each}
    </defs>
    <!-- Nebulae and the band of the galaxy. -->
    <ellipse cx="800" cy="450" rx="1100" ry="210" fill="url(#nebula-violet)" transform="rotate(-24 800 450)" />
    <ellipse cx="260" cy="200" rx="460" ry="320" fill="url(#nebula-blue)" />
    <ellipse cx="1320" cy="700" rx="520" ry="340" fill="url(#nebula-rose)" />
    <ellipse cx="1220" cy="330" rx="420" ry="420" fill="url(#nebula-gold)" opacity="0.55" />
  </svg>
  <!-- Nothing inside these pictures moves: each is drawn once, then only turned and faded. -->
  <svg class="field" viewBox="0 0 2000 2000" fill="none" stroke="#e4eaff" stroke-linecap="square">
    {#each dust as layer}<path d={layer.d} stroke-width={layer.size} opacity={layer.opacity} />{/each}
  </svg>
  {#each twinkling as layer}
    <svg class="field twinkle" style:animation-delay="0s, {layer.late}s" viewBox="0 0 2000 2000">
      <g fill="#fff">
        {#each layer.dots as s}<rect x={s.x - s.r} y={s.y - s.r} width={s.r * 2} height={s.r * 2} />{/each}
      </g>
      <g fill="#fff3c4">
        {#each layer.bright as s}
          <path d="M{s.x - 2} {s.y - 10}h4v8h8v4h-8v8h-4v-8h-8v-4h8Z" />
        {/each}
      </g>
    </svg>
  {/each}
  {#each [[19, 7, 0], [72, 2, 2.3], [51, 16, 4.1]] as [left, top, delay]}
    <i class="shooting" style:left="{left}%" style:top="{top}%" style:animation-delay="{delay}s"></i>
  {/each}
  <i class="edge"></i>
</div>

<style>
  /* Covers the scenery at the same depth, so every panel stays in front. */
  .sky {
    position: fixed; inset: 0; z-index: -1; pointer-events: none; overflow: hidden; visibility: hidden;
    background: radial-gradient(circle at var(--x) var(--y), #241650, #0a0724 45%, #020109);
    clip-path: circle(0 at var(--x) var(--y));
    /* Not rendered while closed: hidden alone, the turning stars would go on being worked out on every frame. */
    content-visibility: hidden;
    transition: clip-path 1.2s ease-in, visibility 0s 1.2s, content-visibility 0s 1.2s allow-discrete;
  }
  /* Opens only once the flash of the arrival has cleared. */
  .sky.on {
    visibility: visible; content-visibility: visible; clip-path: circle(150vmax at var(--x) var(--y));
    transition: clip-path 2.6s cubic-bezier(0.5, 0, 0.3, 1) 1.3s, visibility 0s, content-visibility 0s allow-discrete;
  }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  .field { inset: auto; left: 50%; top: 50%; width: 145vmax; height: 145vmax; margin: -72.5vmax; animation: turn 240s linear infinite; will-change: transform; }
  .field.twinkle { animation: turn 240s linear infinite, twinkle 2s ease-in-out infinite alternate; will-change: transform, opacity; }
  /* A streak pointing the way it flies, brightest at its head. */
  .shooting { position: absolute; width: 9vmax; height: 2.5px; border-radius: 2px; background: linear-gradient(90deg, #0000, #fff3c4); rotate: 26.5deg; opacity: 0; animation: shoot 6s linear infinite; }
  /* A ring of light on the rim of the opening. */
  .edge { position: absolute; left: var(--x); top: var(--y); width: 20vmax; height: 20vmax; margin: -10vmax; border-radius: 50%; border: 0.4vmax solid #fff3c4; box-shadow: 0 0 3vmax #c9a6ff, inset 0 0 3vmax #c9a6ff; opacity: 0; }
  .on .edge { animation: rim 2.6s cubic-bezier(0.5, 0, 0.3, 1) 1.3s; }
  @keyframes rim { 0% { transform: scale(0); opacity: 1; } 70% { opacity: 0.8; } 100% { transform: scale(15); opacity: 0; } }
  @keyframes turn { to { transform: rotate(360deg); } }
  @keyframes twinkle { from { opacity: 0.15; } to { opacity: 1; } }
  @keyframes shoot { 0% { opacity: 0; translate: 0 0; } 3% { opacity: 1; } 14% { opacity: 0; translate: 20vmax 10vmax; } 100% { opacity: 0; translate: 20vmax 10vmax; } }
  @media (prefers-reduced-motion: reduce) {
    .sky, .sky.on { clip-path: none; transition: visibility 0s; }
    .field, .field.twinkle, .shooting, .edge { animation: none; }
  }
</style>
