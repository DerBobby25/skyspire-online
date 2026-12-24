<script lang="ts">
  import type { RelicKind } from '../game/relicNames';

  let { kind }: { kind: RelicKind } = $props();

  const paths: Record<RelicKind, string> = {
    ring: 'M12 9a6 6 0 1 0 0 12a6 6 0 1 0 0-12z M9 6l3-4 3 4-3 3z',
    necklace: 'M4 3c0 8 4 11 8 11s8-3 8-11 M12 14l3 4-3 4-3-4z',
    bracelet: 'M3 12c0-4 4-6 9-6s9 2 9 6-4 6-9 6-9-2-9-6z M6 12c0-1.5 2.5-2.5 6-2.5s6 1 6 2.5',
    earring: 'M14 4a3 3 0 1 0-2 5v3 M12 12c-2.500 3-4 4.500-4 6.500a4 3.500 0 0 0 8 0c0-2-1.500-3.500-4-6.500z',
    brooch: 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8z M12 2v6 M12 16v6 M2 12h6 M16 12h6 M5 5l4 4 M15 15l4 4',
    belt: 'M2 9h6 M16 9h6 M2 15h6 M16 15h6 M8 6h8v12H8z M8 12h5',
    circlet: 'M3 16L4 7l5 4 3-7 3 7 5-4-1 9z M4 20h16',
    talisman: 'M9 2h6 M12 2v4 M6 6h12l-2 13-4 3-4-3z M12 10l2 3-2 3-2-3z',
  };
</script>

<svg viewBox="0 0 24 24" aria-hidden="true">
  <path d={paths[kind]} />
</svg>

<style>
  svg { width: 2rem; height: 2rem; flex-shrink: 0; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
</style>
