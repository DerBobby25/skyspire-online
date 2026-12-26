<!-- The dungeon's rooms as a yellowed treasure map, as tall as the page. -->
<script lang="ts">
  import { reachable, type Run } from '../game/dungeon';
  import { MAP_COLUMNS, MAP_ROWS, type Room } from '../game/dungeonMap';
  import { noise } from './biomes';
  import RoomIcon from './RoomIcon.svelte';
  import { motion } from './motion.svelte';

  let { run, title, pick }: { run: Run; title: string; pick: (id: number) => void } = $props();

  const NAMES = { monster: 'Monster', elite: 'Elite', shop: 'Shop', event: 'Event', campfire: 'Campfire', boss: 'Boss' };

  // Places are percentages of the drawing area. Rooms sit a little off the grid, as if drawn by hand.
  const cellX = (column: number) => ((column + 0.5) / MAP_COLUMNS) * 100;
  // The first row is at the bottom, the boss at the top.
  const cellY = (row: number) => 100 - ((row + 0.5) / (MAP_ROWS + 1)) * 100;
  const x = (room: Room) => cellX(room.col) + (room.kind === 'boss' ? 0 : (noise(room.id, 1) - 0.5) * 9);
  const y = (room: Room) => cellY(room.row) + (noise(room.id, 2) - 0.5) * 2.4;

  /** A trail that bends a bit on its way, never quite straight. */
  function trail(from: Room, to: Room): string {
    const bend = (noise(from.id, to.id) - 0.5) * 10;
    return `M${x(from)} ${y(from)}Q${(x(from) + x(to)) / 2 + bend} ${(y(from) + y(to)) / 2} ${x(to)} ${y(to)}`;
  }

  // Little drawings where no room is, the way old maps fill their blank spaces.
  const DOODLES = [
    'M2 20L9 6l4 8 3-5 6 11 M7 10l2 2 2-2',
    'M8 21v-5 M8 16L3 16l5-7-4 0 4-6 4 6h-4l5 7z M17 21v-4 M17 17h-4l4-9 4 9z',
    'M2 9q3-4 6 0t6 0t6 0 M5 15q3-4 6 0t6 0t5 0',
    'M7 12a5 5 0 1 1 10 0q0 3-2 4v3H9v-3q-2-1-2-4z M10 12h0 M14 12h0 M11 19v-2 M13 19v-2',
    'M4 20V9l3 2 2-6 3 5 3-5 2 6 3-2v11z M10 20v-5h4v5',
  ];
  let doodles = $derived.by(() => {
    const taken = new Set(run.rooms.map((room) => `${room.row}:${room.col}`));
    const free: { x: number; y: number; d: string }[] = [];
    for (let row = 0; row < MAP_ROWS; row++) {
      for (let column = 0; column < MAP_COLUMNS; column++) {
        const n = noise(row + run.tier, column + 3);
        if (!taken.has(`${row}:${column}`) && n > 0.45) free.push({ x: cellX(column), y: cellY(row), d: DOODLES[Math.floor(n * 97) % DOODLES.length]! });
      }
    }
    return free;
  });

  // The torn edge of the sheet.
  const torn = (() => {
    const edge: string[] = [];
    const steps = 26;
    const wobble = (i: number, side: number) => (noise(i, side) * 1.3).toFixed(2);
    for (let i = 0; i <= steps; i++) edge.push(`${(i / steps) * 100}% ${wobble(i, 11)}%`);
    for (let i = 1; i <= steps; i++) edge.push(`${100 - +wobble(i, 12)}% ${(i / steps) * 100}%`);
    for (let i = steps - 1; i >= 0; i--) edge.push(`${(i / steps) * 100}% ${100 - +wobble(i, 13)}%`);
    for (let i = steps - 1; i > 0; i--) edge.push(`${wobble(i, 14)}% ${(i / steps) * 100}%`);
    return `polygon(${edge.join(',')})`;
  })();

  let open = $derived(reachable(run));

  /**
   * The open rooms beckon and the ways to them march. Both are moved a dozen times a second rather than by the
   * stylesheet: that has the map drawn anew on every screen frame, hundreds of times a second on fast screens.
   */
  const beckoning = (node: HTMLElement) => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const timer = setInterval(() => {
      if (motion.level === 'minimal' || calm.matches) {
        node.style.removeProperty('--beckon');
        node.style.removeProperty('--march');
        return;
      }
      // There and back in 2.2 seconds; the dashes move on by one pattern in 0.9.
      const swing = (performance.now() / 1100) % 2;
      node.style.setProperty('--beckon', (swing > 1 ? 2 - swing : swing).toFixed(2));
      node.style.setProperty('--march', String(-Math.round(((performance.now() / 900) % 1) * 26)));
    }, 80);
    return () => clearInterval(timer);
  };
</script>

<div class="map">
  <div class="paper" style:clip-path={torn}></div>

  <h2>{title}</h2>

  <div class="field" {@attach beckoning}>
    <svg class="trails" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {#each run.rooms as room (room.id)}
        {#each room.next as id (id)}
          <path d={trail(room, run.rooms[id]!)} class={{ open: room.id === run.at && open.includes(id) }} />
        {/each}
      {/each}
    </svg>
    {#each doodles as doodle}
      <svg class="doodle" viewBox="0 0 24 24" style:left="{doodle.x}%" style:top="{doodle.y}%" aria-hidden="true"><path d={doodle.d} /></svg>
    {/each}
    {#each run.rooms as room (room.id)}
      <button
        class={[room.kind, { here: room.id === run.at, open: open.includes(room.id) }]}
        style:left="{x(room)}%"
        style:top="{y(room)}%"
        disabled={!open.includes(room.id)}
        title={NAMES[room.kind]}
        aria-label={NAMES[room.kind]}
        onclick={() => pick(room.id)}
      >
        <RoomIcon kind={room.kind} />
      </button>
    {/each}
  </div>

  <div class="legend">
    {#each Object.entries(NAMES) as [kind, name] (kind)}
      <span class={kind}><RoomIcon kind={kind as Room['kind']} /> {name}</span>
    {/each}
  </div>

  <!-- Compass rose. -->
  <svg class="compass" viewBox="-30 -36 60 66" aria-hidden="true">
    <circle r="19" /><circle r="15" />
    <path d="M0 -26L5 -5L26 0L5 5L0 26L-5 5L-26 0L-5 -5Z" />
    <path class="filled" d="M0 -26L0 0L-5 -5Z M26 0L0 0L5 -5Z M0 26L0 0L5 5Z M-26 0L0 0L-5 5Z" />
    <text y="-28">N</text>
  </svg>
</div>

<style>
  .map {
    --ink: #3f2b16;
    position: relative; display: flex; flex-direction: column; gap: 0.3rem; padding: 1.1rem 1.4rem 0.9rem;
    width: min(100%, 44rem); height: max(38rem, calc(100vh - 6.1rem)); flex-shrink: 0;
    color: var(--ink); font-family: 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif;
    filter: drop-shadow(0 12px 22px #000b);
  }
  /* Yellowed paper: stains, fibres and scorched edges. */
  .paper {
    position: absolute; inset: 0; z-index: -1;
    background:
      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.35 0 0 0 0 0.22 0 0 0 0 0.08 0 0 0 0.55 -0.12'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23g)'/%3E%3C/svg%3E"),
      radial-gradient(ellipse 30% 14% at 18% 22%, #9c6b2a33, #0000 70%),
      radial-gradient(ellipse 22% 18% at 84% 62%, #8a551d40, #0000 70%),
      radial-gradient(ellipse 40% 12% at 40% 86%, #9c6b2a2e, #0000 70%),
      radial-gradient(circle at 76% 12%, #7a46162e 0 3%, #7a461655 3.3%, #0000 4%),
      radial-gradient(ellipse at center, #ecd9a6 35%, #d9bd7f 68%, #b08a4c 90%, #7d5a2c 100%);
    box-shadow: inset 0 0 34px 8px #5c3a14aa;
  }
  h2 { margin: 0; text-align: center; font-size: 1.45rem; font-style: italic; border-bottom: 3px double #3f2b1688; padding-bottom: 0.3rem; }
  .field { position: relative; flex: 1; min-height: 0; }
  .trails { position: absolute; inset: 0; width: 100%; height: 100%; }
  .trails path { fill: none; stroke: var(--ink); stroke-width: 2; stroke-opacity: 0.55; stroke-dasharray: 7 6; stroke-linecap: round; vector-effect: non-scaling-stroke; }
  .trails path.open { stroke: #a5241b; stroke-width: 3.5; stroke-opacity: 1; stroke-dashoffset: var(--march, 0); }
  .doodle { position: absolute; transform: translate(-50%, -50%); width: 2.4rem; height: 2.4rem; fill: none; stroke: var(--ink); stroke-width: 1.2; stroke-linecap: round; stroke-linejoin: round; opacity: 0.32; }
  button {
    position: absolute; transform: translate(-50%, -50%); width: 2.75rem; height: 2.75rem; padding: 0; display: grid; place-items: center;
    border-radius: 48% 52% 50% 50% / 52% 48% 52% 48%; background: #f0dfae; border: 2px solid var(--ink); color: var(--ink);
  }
  button:disabled { opacity: 1; cursor: default; }
  button:disabled:not(.here, .boss) { border-color: #3f2b1677; }
  button.open { border: 3px solid #a5241b; background: #fbeec4; }
  /* A ring of its own that grows and fades, moved on a few times a second by `beckoning`. */
  button.open::after { content: ''; position: absolute; inset: -3px; border-radius: inherit; box-shadow: 0 0 0 6px #a5241b33; pointer-events: none; opacity: var(--beckon, 0); transform: scale(calc(0.82 + 0.18 * var(--beckon, 0))); }
  button.open:hover { background: #fff8dc; transform: translate(-50%, -50%) scale(1.15); }
  button.here { background: var(--ink); color: #f6e7ba; border-color: var(--ink); box-shadow: 0 0 0 3px #f0dfae, 0 0 0 5px var(--ink); }
  button.boss { width: 4rem; height: 4rem; border-width: 3px; background: #e9c98a; }
  button.boss :global(svg) { width: 2.3rem; height: 2.3rem; }
  .elite { color: #992018; }
  .campfire { color: #a5500f; }
  .boss { color: #7d120d; }
  .shop { color: #2f6330; }
  .event { color: #57307a; }
  .legend { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.2rem 0.9rem; font-size: 0.85rem; padding: 0.3rem 3rem 0 0; border-top: 3px double #3f2b1688; }
  .legend span { display: flex; align-items: center; gap: 0.25rem; }
  .legend :global(svg) { width: 1.15rem; height: 1.15rem; }
  .compass { position: absolute; right: 0.7rem; top: 4rem; width: 4.2rem; fill: none; stroke: var(--ink); stroke-width: 1; opacity: 0.75; pointer-events: none; }
  .compass .filled { fill: var(--ink); stroke: none; }
  .compass text { fill: var(--ink); stroke: none; font-size: 11px; font-weight: bold; text-anchor: middle; }
  @media (max-width: 1150px) {
    .map { height: 44rem; }
  }
  @media (prefers-reduced-motion: reduce) {
  }
</style>
