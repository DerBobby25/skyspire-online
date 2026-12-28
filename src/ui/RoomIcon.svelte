<script lang="ts">
  import type { RoomKind } from '../game/dungeonMap';

  let { kind }: { kind: RoomKind | 'shady' } = $props();

  const paths: Record<RoomKind | 'shady', string> = {
    // A wide hat pulled low.
    shady: 'M2 17c4 3 16 3 20 0 M7 16.500L8 7c2-2 2.500 0 4 0s2-2 4 0l1 9.500 M7.500 13h9',
    monster: 'M21 3l-1 5-10 10-4-4L16 4z M4 12l8 8 M8 16l-5 5',
    elite: 'M3 3l5 5h8l5-5v8c0 6-4 10-9 10s-9-4-9-10z M9 13h0 M15 13h0 M9 17h6',
    shop: 'M4 8h16l-1 13H5z M8 8V6a4 4 0 0 1 8 0v2',
    event: 'M8 8a4 4 0 1 1 6 3.500c-1.500 1-2 1.500-2 3.500 M12 19.500v0.500',
    campfire: 'M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-6 1-9z M4 21l16-3 M4 18l16 3',
    boss: 'M3 18L2 6l6 5 4-8 4 8 6-5-1 12z M4 21h16',
  };
</script>

<svg viewBox="0 0 24 24" aria-hidden="true"><path d={paths[kind]} /></svg>

<style>
  svg { width: 1.5rem; height: 1.5rem; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
</style>
