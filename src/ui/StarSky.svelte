<!-- While a summit boss is being fought, the area gives way to open starry sky. It tears open from the boss and closes again. -->
<script lang="ts">
  let { on, origin }: { on: boolean; origin: { x: number; y: number } } = $props();

  /** Repeatable scatter, so the sky looks the same every time. */
  const random = (i: number) => {
    const x = Math.sin(i * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  };
  const star = (i: number) => ({ x: random(i) * 1600, y: random(i + 1000) * 900, r: 0.5 + random(i + 2000) ** 3 * 2.2, late: -random(i + 3000) * 4 });
  const dust = Array.from({ length: 950 }, (_, i) => star(i));
  const twinkling = Array.from({ length: 130 }, (_, i) => star(i + 5000));
  const bright = Array.from({ length: 26 }, (_, i) => star(i + 6000));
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
    <g class="turning">
      <g fill="#dfe6ff">
        {#each dust as s}<circle cx={s.x} cy={s.y} r={s.r} opacity="0.75" />{/each}
      </g>
      <g fill="#fff">
        {#each twinkling as s}<circle class="twinkle" style:animation-delay="{s.late}s" cx={s.x} cy={s.y} r={s.r + 0.6} />{/each}
      </g>
      <g fill="#fff3c4">
        {#each bright as s}
          <path class="twinkle" style:animation-delay="{s.late}s" d="M{s.x} {s.y - 14}Q{s.x} {s.y} {s.x + 14} {s.y}Q{s.x} {s.y} {s.x} {s.y + 14}Q{s.x} {s.y} {s.x - 14} {s.y}Q{s.x} {s.y} {s.x} {s.y - 14}Z" />
        {/each}
      </g>
    </g>
    {#each [[300, 60, 0], [1150, 20, 2.3], [820, 140, 4.1]] as [x, y, delay]}
      <path class="shooting" style:animation-delay="{delay}s" d="M{x} {y}l-120 -60" stroke="#fff3c4" stroke-width="2.5" stroke-linecap="round" />
    {/each}
  </svg>
  <i class="edge"></i>
</div>

<style>
  /* Covers the scenery at the same depth, so every panel stays in front. */
  .sky {
    position: fixed; inset: 0; z-index: -1; pointer-events: none; overflow: hidden; visibility: hidden;
    background: radial-gradient(circle at var(--x) var(--y), #241650, #0a0724 45%, #020109);
    clip-path: circle(0 at var(--x) var(--y));
    transition: clip-path 1.2s ease-in, visibility 0s 1.2s;
  }
  /* Opens only once the flash of the arrival has cleared. */
  .sky.on {
    visibility: visible; clip-path: circle(150vmax at var(--x) var(--y));
    transition: clip-path 2.6s cubic-bezier(0.5, 0, 0.3, 1) 1.3s, visibility 0s;
  }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  .turning { transform-origin: 800px 450px; animation: turn 240s linear infinite; }
  .twinkle { animation: twinkle 2s ease-in-out infinite alternate; }
  .shooting { opacity: 0; animation: shoot 6s linear infinite; }
  /* A ring of light on the rim of the opening. */
  .edge { position: absolute; left: var(--x); top: var(--y); width: 20vmax; height: 20vmax; margin: -10vmax; border-radius: 50%; border: 0.4vmax solid #fff3c4; box-shadow: 0 0 3vmax #c9a6ff, inset 0 0 3vmax #c9a6ff; opacity: 0; }
  .on .edge { animation: rim 2.6s cubic-bezier(0.5, 0, 0.3, 1) 1.3s; }
  @keyframes rim { 0% { transform: scale(0); opacity: 1; } 70% { opacity: 0.8; } 100% { transform: scale(15); opacity: 0; } }
  @keyframes turn { to { transform: rotate(360deg); } }
  @keyframes twinkle { from { opacity: 0.15; } to { opacity: 1; } }
  @keyframes shoot { 0% { opacity: 0; transform: translate(0, 0); } 3% { opacity: 1; } 14% { opacity: 0; transform: translate(320px, 160px); } 100% { opacity: 0; transform: translate(320px, 160px); } }
  @media (prefers-reduced-motion: reduce) {
    .sky, .sky.on { clip-path: none; transition: visibility 0s; }
    .turning, .twinkle, .shooting, .edge { animation: none; }
  }
</style>
