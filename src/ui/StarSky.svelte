<!-- While a summit boss is being fought, the area gives way to open starry sky. It tears open from the boss and closes again. -->
<script lang="ts">
  let { on, origin }: { on: boolean; origin: { x: number; y: number } } = $props();

  /** Repeatable scatter, so the sky looks the same every time. */
  const random = (i: number) => {
    const x = Math.sin(i * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  };
  // The sky stands still: huge turning layers of stars were by far the costliest thing in the game. It is painted
  // once, into one picture the size of the window, and only a few stars of their own twinkle over it.
  const twinkles = Array.from({ length: 7 }, (_, i) => ({ left: random(i + 7) * 100, top: random(i + 907) * 100, late: -random(i + 1907) * 4, size: 6 + Math.round(random(i + 2907) * 2) * 3 }));

  function paint(canvas: HTMLCanvasElement) {
    const draw = () => {
      const w = (canvas.width = innerWidth), h = (canvas.height = innerHeight);
      const c = canvas.getContext('2d')!;
      /** A soft cloud: an ellipse of light, fading outwards. */
      const nebula = (x: number, y: number, rx: number, ry: number, rgb: string, turn = 0, strength = 1) => {
        c.save();
        c.translate(x * w, y * h);
        c.rotate(turn);
        c.scale(rx * w, ry * h);
        const fill = c.createRadialGradient(0, 0, 0, 0, 0, 1);
        for (const [at, a] of [[0, 0.5], [0.5, 0.16], [1, 0]]) fill.addColorStop(at!, `rgba(${rgb},${a! * strength})`);
        c.fillStyle = fill;
        c.fillRect(-1, -1, 2, 2);
        c.restore();
      };
      nebula(0.5, 0.5, 0.69, 0.23, '138,77,255', -0.42);
      nebula(0.16, 0.22, 0.29, 0.36, '47,123,255');
      nebula(0.83, 0.78, 0.33, 0.38, '255,77,154');
      nebula(0.76, 0.37, 0.26, 0.47, '255,181,46', 0, 0.55);
      const area = (w * h) / (1600 * 900);
      let n = 0;
      for (const [count, size, alpha] of [[2600, 1, 0.55], [800, 2, 0.75], [160, 3, 0.95]]) {
        c.fillStyle = `rgba(228,234,255,${alpha})`;
        for (let i = 0; i < count! * area; i++, n++) c.fillRect(Math.floor(random(n) * w), Math.floor(random(n + 100_000) * h), size!, size!);
      }
      // The bright ones: small crosses.
      c.fillStyle = '#fff3c4';
      for (let i = 0; i < 50 * area; i++) {
        const x = Math.floor(random(i + 50_000) * w), y = Math.floor(random(i + 60_000) * h);
        c.fillRect(x - 1, y - 5, 2, 12);
        c.fillRect(x - 5, y - 1, 10, 2);
      }
    };
    draw();
    addEventListener('resize', draw);
    return () => removeEventListener('resize', draw);
  }
</script>

<div class={['sky', { on }]} style:--x="{origin.x}px" style:--y="{origin.y}px" aria-hidden="true">
  <canvas {@attach paint}></canvas>
  {#each twinkles as s}
    <i class="twinkle" style:left="{s.left}%" style:top="{s.top}%" style:width="{s.size}px" style:height="{s.size}px" style:animation-delay="{s.late}s"></i>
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
    /* Not rendered while closed. */
    content-visibility: hidden;
    transition: clip-path 1.2s ease-in, visibility 0s 1.2s, content-visibility 0s 1.2s allow-discrete;
  }
  /* Opens only once the flash of the arrival has cleared. */
  .sky.on {
    visibility: visible; content-visibility: visible; clip-path: circle(150vmax at var(--x) var(--y));
    transition: clip-path 2.6s cubic-bezier(0.5, 0, 0.3, 1) 1.3s, visibility 0s, content-visibility 0s allow-discrete;
  }
  /* A closed sky stands still, or its stars would go on being worked out behind the hall. */
  .sky:not(.on) > i { animation-play-state: paused !important; }
  canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
  /* A small cross of two bars. Nothing is cut to shape, which the graphics card would have to do on every frame. */
  .twinkle { position: absolute; background: linear-gradient(#fff6d8 0 0) center / 100% 2px no-repeat, linear-gradient(#fff6d8 0 0) center / 2px 100% no-repeat; will-change: opacity; animation: twinkle 2s ease-in-out infinite alternate; }
  /* A streak pointing the way it flies, brightest at its head. */
  .shooting { position: absolute; width: 9vmax; height: 2.5px; border-radius: 2px; background: linear-gradient(90deg, #0000, #fff3c4); rotate: 26.5deg; opacity: 0; animation: shoot 6s linear infinite; }
  /* A ring of light on the rim of the opening. */
  .edge { position: absolute; left: var(--x); top: var(--y); width: 20vmax; height: 20vmax; margin: -10vmax; border-radius: 50%; border: 0.4vmax solid #fff3c4; box-shadow: 0 0 3vmax #c9a6ff, inset 0 0 3vmax #c9a6ff; opacity: 0; }
  .on .edge { animation: rim 2.6s cubic-bezier(0.5, 0, 0.3, 1) 1.3s; }
  @keyframes rim { 0% { transform: scale(0); opacity: 1; } 70% { opacity: 0.8; } 100% { transform: scale(15); opacity: 0; } }
  @keyframes twinkle { from { opacity: 0.1; } to { opacity: 1; } }
  @keyframes shoot { 0% { opacity: 0; translate: 0 0; } 3% { opacity: 1; } 14% { opacity: 0; translate: 20vmax 10vmax; } 100% { opacity: 0; translate: 20vmax 10vmax; } }
  @media (prefers-reduced-motion: reduce) {
    .sky, .sky.on { clip-path: none; transition: visibility 0s; }
    .twinkle, .shooting, .edge { animation: none; }
  }
</style>
