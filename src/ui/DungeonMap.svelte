<script lang="ts">
  import { reachable, type Run } from '../game/dungeon';
  import { MAP_COLUMNS, MAP_ROWS, type Room } from '../game/dungeonMap';
  import RoomIcon from './RoomIcon.svelte';

  let { run, pick }: { run: Run; pick: (id: number) => void } = $props();

  const WIDTH = MAP_COLUMNS * 90;
  const HEIGHT = (MAP_ROWS + 1) * 50;
  const x = (room: Room) => room.col * 90 + 45;
  // The first row is at the bottom, the boss at the top.
  const y = (room: Room) => HEIGHT - room.row * 50 - 25;
  const NAMES = { monster: 'Monster', elite: 'Elite monster', shop: 'Shop', event: 'Event', campfire: 'Campfire', boss: 'Boss' };

  let open = $derived(reachable(run));
</script>

<div class="map" style:width="{WIDTH}px" style:height="{HEIGHT}px">
  <svg viewBox="0 0 {WIDTH} {HEIGHT}" aria-hidden="true">
    {#each run.rooms as room (room.id)}
      {#each room.next as id (id)}
        {const to = $derived(run.rooms[id]!)}
        <line x1={x(room)} y1={y(room)} x2={x(to)} y2={y(to)} class={{ open: room.id === run.at && open.includes(id) }} />
      {/each}
    {/each}
  </svg>
  {#each run.rooms as room (room.id)}
    <button
      class={[room.kind, { here: room.id === run.at, open: open.includes(room.id) }]}
      style:left="{x(room)}px"
      style:top="{y(room)}px"
      disabled={!open.includes(room.id)}
      title={NAMES[room.kind]}
      aria-label={NAMES[room.kind]}
      onclick={() => pick(room.id)}
    >
      <RoomIcon kind={room.kind} />
    </button>
  {/each}
</div>
<small>
  {#each Object.entries(NAMES) as [kind, name] (kind)}
    <span class="legend {kind}"><RoomIcon kind={kind as Room['kind']} /> {name}</span>
  {/each}
</small>

<style>
  .map {
    position: relative; margin: 0 auto; flex-shrink: 0; border-inline: 6px solid #2b3658; border-radius: 6px;
    background: repeating-linear-gradient(#0000 0 49px, #8fa3d61a 49px 50px), #0e1426;
  }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  line { stroke: var(--line); stroke-width: 2; stroke-dasharray: 5 4; }
  line.open { stroke: var(--accent); }
  button { position: absolute; transform: translate(-50%, -50%); width: 40px; height: 40px; padding: 0; display: grid; place-items: center; border-radius: 50%; background: #0a0f1f; }
  button:disabled { opacity: 0.55; }
  button.open { border-color: var(--accent); box-shadow: 0 0 10px var(--accent); }
  button.here { border-color: var(--gold); background: #2a2410; opacity: 1; }
  .elite { color: #e26d6d; }
  .campfire { color: #f0a44b; }
  .boss { color: var(--gold); }
  .shop { color: #6ee7a0; }
  .event { color: #c79bff; }
  small { display: flex; justify-content: center; flex-wrap: wrap; gap: 1rem; color: var(--muted); }
  .legend { display: flex; align-items: center; gap: 0.3rem; }
</style>
