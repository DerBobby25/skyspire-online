<script lang="ts">
  let { id }: { id: string } = $props();

  const infinity = 'M12 12c-2-3-3.500-4-5.500-4a4 4 0 0 0 0 8c2 0 3.500-1 5.500-4s3.500-4 5.500-4a4 4 0 0 1 0 8c-2 0-3.500-1-5.500-4z';
  const paths: Record<string, string> = {
    edge: 'M21 3l-1 5-10 10-4-4L16 4z M4 12l8 8 M8 16l-5 5',
    cleave: 'M5 3c10 1 16 7 16 16-3-7-8-11-16-16z M3 14l7 7',
    eye: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16z M12 1v6 M12 17v6 M1 12h6 M17 12h6',
    aim: 'M2 12c3-5 6.500-7 10-7s7 2 10 7c-3 5-6.500 7-10 7s-7-2-10-7z M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z',
    brutal: 'M12 2l2 6 6-3-3 6 5 3-6 1 1 7-5-5-5 5 1-7-6-1 5-3-3-6 6 3z',
    mastery: 'M4 3c9 1 14 6 14 14-2-6-7-10-14-14z M9 2c8 1 13 6 13 13 M3 15l6 6',
    endlessEdge: infinity,
    vigor: 'M12 21C5 16 3 12.500 3 9a4.500 4.500 0 0 1 9-1.500A4.500 4.500 0 0 1 21 9c0 3.500-2 7-9 12z',
    wind: 'M3 8h11a3 3 0 1 0-3-3 M3 12h16a3 3 0 1 1-3 3 M3 16h7',
    bulwark: 'M12 2l9 3v7c0 5-4 8.500-9 10-5-1.500-9-5-9-10V5z M12 6v12 M7 11h10',
    parry: 'M4 4l13 13 M20 4L7 17 M14 20l6-6 M4 14l6 6',
    footwork: 'M7 3h7v10l6 3v5H7z M2 8h3 M1 13h4 M2 18h3',
    recovery: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
    endlessGuard: infinity,
    scavenger: 'M12 3l8 9-8 9-8-9z M12 8l4 4-4 4-4-4z',
    student: 'M5 3h14v18H5a2 2 0 0 1 0-4h14 M9 7h6 M9 11h6',
    path: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z M16 8l-2.500 5.500L8 16l2.500-5.500z',
    rush: 'M4 5l7 7-7 7 M13 5l7 7-7 7',
    haggle: 'M19 5L5 19 M7 5a2.500 2.500 0 1 0 0 5a2.500 2.500 0 1 0 0-5z M17 14a2.500 2.500 0 1 0 0 5a2.500 2.500 0 1 0 0-5z',
    endlessGreed: infinity,
    heavy: 'M14 4l6 6-4 4-6-6z M11 11l-8 8 2 2 8-8',
    glass: 'M7 3h10l-1 8a4 4 0 0 1-8 0z M12 15v6 M8 21h8 M13 3l-2 5 3 2-2 3',
    flurry: 'M3 7h9 M2 12h13 M5 17h9 M16 4l5 8-5 8',
    perfect: 'M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20z M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10z M12 11v2',
    wall: 'M3 5h18v14H3z M3 12h18 M9 5v7 M15 12v7',
    immovable: 'M3 20l6-12 4 7 2-3 6 8z M9 8V3h5l-2 2 2 2H9',
    windstep: 'M4 18c4-1 6-4 7-9l4 2c0 4 2 6 5 7v2H4z M3 6h6 M2 10h5',
    phoenix: 'M12 21c-4-1-6-4-6-7 0-4 4-5 4-11 4 3 8 6 8 11 0 3-2 6-6 7z M12 21c-2-2-2-5 0-7 2 2 2 5 0 7z',
    trade: 'M4 8h14l-4-4 M20 16H6l4 4',
    hoard: 'M4 10h16v9H4z M4 10l2-5h12l2 5 M10 13h4',
    midas: 'M4 18h16 M4 18L3 7l5 4 4-7 4 7 5-4-1 11',
    momentum: 'M3 12h12 M11 6l6 6-6 6 M19 5v14',
    trail: 'M5 21c0-6 14-6 14-12 M19 9l-4 1 M19 9l1 4 M5 3v6 M2 6h6',
    counter: 'M20 7H9a5 5 0 0 0 0 10h3 M16 3l4 4-4 4 M13 14l4 3-4 3',
    bounty: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8z M12 1v5 M12 18v5 M1 12h5 M18 12h5',
    veteran: 'M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6-5.3-3-5.3 3 1.1-6-4.4-4.2 6-.8z',
  };
</script>

<svg viewBox="0 0 24 24" aria-hidden="true">
  <path d={paths[id]} />
</svg>

<style>
  svg { width: 1.7rem; height: 1.7rem; flex-shrink: 0; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
</style>
