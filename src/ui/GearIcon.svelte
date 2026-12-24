<script lang="ts">
  import type { GearId } from '../game/gear';

  let { id }: { id: GearId } = $props();

  const paths: Record<GearId, string> = {
    blade: 'M21 3l-1 5-10 10-4-4L16 4z M4 12l8 8 M8 16l-5 5',
    coat: 'M8 3L3 7l2 5 2-1v10h10V11l2 1 2-5-5-4-4 4z',
    shield: 'M12 2l9 3v7c0 5-4 8.500-9 10-5-1.500-9-5-9-10V5z M12 6v12 M7 11h10',
    boots: 'M7 3h7v10l6 3v5H7z M7 17h13',
    ring: 'M12 9a6 6 0 1 0 0 12a6 6 0 1 0 0-12z M9 6l3-4 3 4-3 3z',
    gloves: 'M7 21v-5l-3-5 2-2 3 3V4h3v6V3h3v7-5h3v9l-2 7z',
    charm: 'M12 12C8 12 5 10 6 7s6-1 6 5c0-6 5-8 6-5s-2 5-6 5c4 0 7 2 6 5s-6 1-6-5c0 6-5 8-6 5s2-5 6-5z',
    cloak: 'M9 3h6l2 4 3 14-5-2-3 3-3-3-5 2L7 7z M9 3l3 5 3-5',
    journal: 'M5 3h14v18H5a2 2 0 0 1 0-4h14 M9 7h6 M9 11h6',
  };
</script>

<svg viewBox="0 0 24 24" aria-hidden="true">
  <path d={paths[id]} />
</svg>

<style>
  svg { width: 1.7rem; height: 1.7rem; flex-shrink: 0; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
</style>
