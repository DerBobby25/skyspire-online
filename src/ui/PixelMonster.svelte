<!-- A monster drawn in pixels: a strip of four frames, shown one after the other inside the monster's svg.
     The strips are made by scripts/pixel. -->
<script module lang="ts">
  const files = import.meta.glob<string>('../assets/monsters/*/*.png', { eager: true, query: '?url', import: 'default' });
  const sheet = (name: string) => files[`../assets/monsters/${name}.png`]!;

  /** Size of one frame in pixels, the row the figure stands on, and how large a pixel is in the svg. */
  const figure = (name: string, width = 128, height = 128, ground = 122, size = 0.8) => ({ href: sheet(name), width, height, ground, size });

  /** Per theme: the monsters in the order of their names, and the boss. Themes not listed are still drawn in lines. */
  export const PIXELS: Record<number, { monsters: ReturnType<typeof figure>[]; boss: ReturnType<typeof figure> }> = {
    0: {
      monsters: ['thornling', 'boar', 'wisp', 'toadstool', 'weaver', 'snail'].map((name) => figure(`verdant/${name}`)),
      boss: figure('verdant/warden', 192, 184, 170, 0.66),
    },
    4: {
      monsters: ['sentry', 'eel', 'husk', 'jelly', 'turtle', 'toad'].map((name) => figure(`sunken/${name}`)),
      boss: figure('sunken/regent', 192, 184, 170, 0.66),
    },
  };
</script>

<script lang="ts">
  let { figure: f }: { figure: ReturnType<typeof figure> } = $props();
</script>

<svg x={60 - (f.width * f.size) / 2} y={92 - f.ground * f.size} width={f.width * f.size} height={f.height * f.size} viewBox="0 0 {f.width} {f.height}" overflow="hidden">
  <image href={f.href} width={f.width * 4} height={f.height} style:--run="{-f.width * 4}px" />
</svg>

<style>
  image { image-rendering: pixelated; animation: frames 0.9s steps(4) infinite; }
  @keyframes frames { to { transform: translateX(var(--run)); } }
  @media (prefers-reduced-motion: reduce) { image { animation: none; } }
</style>
