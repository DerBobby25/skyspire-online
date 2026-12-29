<script module lang="ts">
  const PATHS: Record<string, string> = {
    tower: 'M7 22V8H5V3h3v2h2V3h4v2h2V3h3v5h-2v14z M10 22v-5a2 2 0 0 1 4 0v5 M12 9v3',
    gate: 'M4 22V10a8 8 0 0 1 16 0v12 M8 22V11a4 4 0 0 1 8 0v11 M12 7.500V22 M8 15h8',
    lock: 'M6 11h12v10H6z M9 11V8a3 3 0 0 1 6 0v3 M12 15v2',
    hero: 'M12 3a4 4 0 1 0 0 8a4 4 0 1 0 0-8z M4 21c1-5 4-7 8-7s7 2 8 7',
    crown: 'M3 18L2 6l6 5 4-8 4 8 6-5-1 12z M4 21h16',
    anvil: 'M3 7h13c0 3 2 4 5 4v2c-4 0-6 1-6 3v2h2v3H7v-3h2v-2c0-3-3-4-6-5z',
    gem: 'M6 3h12l4 6-10 12L2 9z M2 9h20 M9 3L7 9l5 12 5-12-2-6',
    soul: 'M12 2c1 5 7 7 7 13a7 7 0 0 1-14 0c0-3 2-5 3-6 0 2 1 3 2 3 1-3 0-6 2-10z M10 16h0 M14 16h0',
    glint: 'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z',
    sword: 'M21 3l-1 5-10 10-4-4L16 4z M4 12l8 8 M8 16l-5 5',
    heart: 'M12 21C5 16 3 12.500 3 9a4.500 4.500 0 0 1 9-1.500A4.500 4.500 0 0 1 21 9c0 3.500-2 7-9 12z',
    speed: 'M4 5l7 7-7 7 M13 5l7 7-7 7',
    crit: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16z M12 1v6 M12 17v6 M1 12h6 M17 12h6',
    burst: 'M12 2l2 6 6-3-3 6 5 3-6 1 1 7-5-5-5 5 1-7-6-1 5-3-3-6 6 3z',
    shield: 'M12 2l9 3v7c0 5-4 8.500-9 10-5-1.500-9-5-9-10V5z',
    wind: 'M3 8h11a3 3 0 1 0-3-3 M3 12h16a3 3 0 1 1-3 3 M3 16h7',
    plus: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
    bolt: 'M13 2L4 14h6l-1 8 9-12h-6z',
    bowl: 'M3 11h18a9 9 0 0 1-18 0z M7 21h10 M9 3c-1 2 1 3 0 5 M15 3c-1 2 1 3 0 5',
    fang: 'M4 4c4 2 12 2 16 0l-3 10-3-6-2 13-2-13-3 6z',
    axe: 'M14 3c5 0 7 4 7 7-3-1-5 0-7 1z M14 6L4 21 M11 6h3v5h-3z',
    feather: 'M20 4C10 4 5 10 5 19 M20 4c0 9-5 13-13 12 M4 21l10-12',
    triple: 'M5 4v12 M12 4v12 M19 4v12 M5 20h0 M12 20h0 M19 20h0',
    broken: 'M21 3l-1 5-5 5-2-3-2 3 1 2-2 2-4-4L16 4z M4 12l8 8 M8 16l-5 5',
    chain: 'M10 14l4-4 M7 11l-3 3a4 4 0 0 0 6 6l3-3 M17 13l3-3a4 4 0 0 0-6-6l-3 3',
    eye: 'M2 12c3-5 6.500-7 10-7s7 2 10 7c-3 5-6.500 7-10 7s-7-2-10-7z M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z',
    shrine: 'M3 8l9-5 9 5z M6 9v10 M18 9v10 M3 21h18 M12 11a2.500 2.500 0 1 0 0 5a2.500 2.500 0 1 0 0-5z',
    drop: 'M12 3c4 6 7 9 7 12a7 7 0 0 1-14 0c0-3 3-6 7-12z M9 15a3 3 0 0 0 3 3',
    spore: 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8z M12 8V4 M12 16v4 M8 12H4 M16 12h4 M9 9L6 6 M15 15l3 3 M15 9l3-3 M9 15l-3 3',
    poison: 'M9 3h6 M10 3v5l-5 9a3 3 0 0 0 3 4h8a3 3 0 0 0 3-4l-5-9V3 M7 15h10 M11 18h0 M14 17h0',
    skull: 'M12 3a9 8 0 0 0-5 14v4h10v-4a9 8 0 0 0-5-14z M9 11h0 M15 11h0 M10 21v-2 M14 21v-2',
    crack: 'M2 9h8l-2 4 4 3-1 5 M22 9h-8l2 3-3 4 2 5 M6 3v3 M12 2v5 M18 3v3',
    altar: 'M5 21h14 M7 21l1-8h8l1 8 M5 10h14v3H5z M12 2c2 3 3 4 3 5.500a3 3 0 0 1-6 0C9 6 10 5 12 2z',
    hood: 'M12 3c-6 2-8 8-7 18h14c1-10-1-16-7-18z M12 8c-3 1-4 4-3 7h6c1-3 0-6-3-7z',
    hammer: 'M4 6l5-4 6 6-4 5z M12 10l9 9-2 2-9-9',
    chest: 'M3 10c0-4 3-6 9-6s9 2 9 6v10H3z M3 11h18 M10 11v4h4v-4',
    // A sheet with a turned corner and lines of writing.
    page: 'M6 2h9l5 5v15H6z M15 2v5h5 M9 12h8 M9 15.500h8 M9 19h5',
    // A horned skull.
    raid: 'M7 9a5 5 0 0 1 10 0v5l-2 2v3H9v-3l-2-2z M7 9C3 9 2 6 2 2c2 3 4 4 6 3 M17 9c4 0 5-3 5-7-2 3-4 4-6 3 M10 11h0 M14 11h0 M11 19v-2 M13 19v-2',
    // Aether: the same sign in the header and in the shop.
    aether: 'M12 2L19 9L12 22L5 9Z M5 9h14',
    bag: 'M4 8h16l-1 13H5z M8 8V6a4 4 0 0 1 8 0v2',
  };
  export type IconName = keyof typeof PATHS;
</script>

<script lang="ts">
  let { name, size = '1.2em' }: { name: IconName; size?: string } = $props();
</script>

<svg viewBox="0 0 24 24" style:width={size} style:height={size} aria-hidden="true"><path d={PATHS[name]} /></svg>

<style>
  svg { flex-shrink: 0; vertical-align: -0.2em; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
</style>
