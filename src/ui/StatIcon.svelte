<script lang="ts">
  export type IconName = 
    'damage' | 'block' | 'accuracy' | 'evasion' | 'xp' | 'coins' | 'aps' | 'regen' | 'critChance' | 'critDamage' | 'hp';
  let { name }: { name: IconName } = $props();

  const paths: Record<IconName, string> = {
    damage: 'M21 3l-1 5-10 10-4-4L16 4z M4 12l8 8 M8 16l-5 5',
    block: 'M12 2l9 3v7c0 5-4 8.500-9 10-5-1.500-9-5-9-10V5z',
    accuracy: 'M2 12c3-5 6.500-7 10-7s7 2 10 7c-3 5-6.500 7-10 7s-7-2-10-7z M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z',
    // Gusts of wind: the blow hits only air.
    evasion: 'M3 8h11a3 3 0 1 0-3-3 M3 12h16a3 3 0 1 1-3 3 M3 16h7',
    xp: 'M12 2l3 6.500 7 1-5 5 1.500 7-6.500-3.500-6.500 3.500 1.500-7-5-5 7-1z',
    coins: 'M12 3l8 9-8 9-8-9z M12 8l4 4-4 4-4-4z',
    aps: 'M4 5l7 7-7 7 M13 5l7 7-7 7',
    regen: 'M12 21C5 16 3 12.500 3 9a4.500 4.500 0 0 1 9-1.500A4.500 4.500 0 0 1 21 9c0 3.500-2 7-9 12z M12 9v6 M9 12h6',
    critChance: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16z M12 1v6 M12 17v6 M1 12h6 M17 12h6',
    critDamage: 'M12 2l2 6 6-3-3 6 5 3-6 1 1 7-5-5-5 5 1-7-6-1 5-3-3-6 6 3z',
    hp: 'M12 21C5 16 3 12.500 3 9a4.500 4.500 0 0 1 9-1.500A4.500 4.500 0 0 1 21 9c0 3.500-2 7-9 12z',
  };
</script>

<svg viewBox="0 0 24 24" aria-hidden="true">
  <path d={paths[name]} />
</svg>

<style>
  svg { width: 1rem; height: 1rem; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
</style>
