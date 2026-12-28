<!-- The climb so far, from the record in the save (game/history.ts): how long it took to get where. -->
<script lang="ts">
  import { floorInfo } from '../game/floors';
  import { RAIDS } from '../game/raidContent';
  import type { GameState } from '../game/state';
  import Icon from './Icon.svelte';

  let { view }: { view: GameState } = $props();

  let dialog: HTMLDialogElement;
  let open = $state(false);

  function time(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    if (minutes < 1) return 'under 1m';
    return minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`;
  }

  // Worked out only while it is read.
  let chronicle = $derived.by(() => {
    if (!open) return null;
    const { history, highestFloor, dungeon } = view;
    const reached = new Map(history.floors.map(([floor, play]) => [floor!, play!]));
    const milestones: { floor: number; play: number | undefined }[] = [];
    // Floor 10 is cleared by reaching floor 11.
    for (let floor = 10; floor < highestFloor; floor += 10) milestones.push({ floor, play: reached.get(floor + 1) });
    const dungeons = [...dungeon.cleared].sort((a, b) => a - b).map((tier) => {
      const runs = history.dungeons.filter((run) => run[0] === tier);
      const first = runs.findIndex((run) => run[1] === 1);
      return { tier, play: runs[first]?.[2], tries: first + 1 };
    });
    const defeats = new Map<number, number>();
    for (const [floor, outcome] of history.bosses) if (outcome === 0) defeats.set(floor!, (defeats.get(floor!) ?? 0) + 1);
    const wall = [...defeats].sort((a, b) => b[1] - a[1])[0];
    const raids = view.raid.cleared.map((raid) => ({ raid, play: history.raids.find((row) => row[0] === raid && row[1] === 1)?.[3] }));
    return { history, milestones, dungeons, wall, raids };
  });

  export function show(): void {
    open = true;
    dialog.showModal();
  }
</script>

<button class="open" aria-label="Chronicle" title="Chronicle" onclick={show}><Icon name="page" size="1.45em" /></button>

<dialog bind:this={dialog} aria-labelledby="chronicle-title" onclose={() => (open = false)} onclick={(e) => e.target === dialog && dialog.close()}>
  {#if chronicle}
    {const { history, milestones, dungeons, wall, raids } = $derived(chronicle)}
    <div class="content">
      <h2 id="chronicle-title">Chronicle</h2>
      {#if history.from > 1}
        <div class="old" role="note">
          <b>These statistics are incomplete</b>
          <p>This save comes from an older version. Time played and everything else here only counts from floor {history.from} on; what came before is not available.</p>
        </div>
      {/if}
      <dl>
        <div><dt>Time played</dt><dd>{time(history.play)}</dd></div>
        <div><dt>Highest floor</dt><dd>{view.highestFloor}</dd></div>
        <div><dt>Bosses beaten</dt><dd>{history.totals.bossWins}</dd></div>
        <div><dt>Deaths</dt><dd>{history.totals.deaths}</dd></div>
        <div><dt>Monsters slain</dt><dd>{history.totals.kills.toLocaleString('en')}</dd></div>
      </dl>
      {#if wall && wall[1] >= 2}
        <p>Toughest wall: <b>{floorInfo(wall[0]).towerBoss}</b> on floor {wall[0]}, {wall[1]} defeats.</p>
      {/if}
      <div class="columns">
        <section>
          <h3>Floors cleared</h3>
          {#each milestones as { floor, play } (floor)}
            <p class="row"><span>Floor {floor}</span><b>{play === undefined ? '–' : time(play)}</b></p>
          {:else}
            <p class="none">Every tenth floor shows here.</p>
          {/each}
        </section>
        <section>
          <h3>Dungeons cleared</h3>
          {#each dungeons as { tier, play, tries } (tier)}
            <p class="row">
              <span>Floor {tier}{#if tries > 1}<small> · try {tries}</small>{/if}</span>
              <b>{play === undefined ? '–' : time(play)}</b>
            </p>
          {:else}
            <p class="none">None yet.</p>
          {/each}
        </section>
      </div>
      {#if raids.length}
        <section>
          <h3>Gatekeepers beaten</h3>
          {#each raids as { raid, play } (raid)}
            <p class="row"><span>{RAIDS[raid]?.gatekeeper}</span><b>{play === undefined ? '–' : time(play)}</b></p>
          {/each}
        </section>
      {/if}
      <p class="none">Times are time played until then.</p>
      <div class="buttons"><button class="primary" onclick={() => dialog.close()}>Close</button></div>
    </div>
  {/if}
</dialog>

<style>
  /* The size of the buttons beside it. */
  .open { display: flex; align-items: center; justify-content: center; width: 39px; height: 34px; padding: 0; }
  dialog { padding: 0; width: min(34rem, 92vw); background: #0a0f1f; color: var(--text); border: 1px solid var(--accent); border-radius: 10px; box-shadow: 0 10px 40px #000c; }
  dialog::backdrop { background: #000b; }
  .content { display: flex; flex-direction: column; gap: 0.9rem; padding: 1.2rem; max-height: 85vh; overflow: auto; box-sizing: border-box; }
  h2, h3, p, dl, dd { margin: 0; }
  h3 { margin-bottom: 0.3rem; color: var(--accent); font-size: 1rem; }
  .old { padding: 0.7rem 0.9rem; border: 2px solid var(--gold); border-radius: 8px; background: #ffd1661f; text-align: center; }
  .old b { display: block; color: var(--gold); font-size: 1.3rem; }
  dl { display: flex; flex-wrap: wrap; gap: 0.5rem; }
  dl div { flex: 1; min-width: 5.5rem; padding: 0.4rem 0.5rem; border: 1px solid #ffffff1f; border-radius: 6px; text-align: center; }
  dt { color: var(--muted); font-size: 0.75rem; }
  dd { font-size: 1.15rem; font-weight: 700; }
  dl div:first-child dd { color: var(--gold); }
  .columns { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; align-items: start; }
  .row { display: flex; justify-content: space-between; gap: 0.5rem; padding: 0.15rem 0; border-bottom: 1px solid #ffffff14; }
  small, .none { color: var(--muted); }
  .none { font-size: 0.85rem; }
  .buttons { display: flex; justify-content: flex-end; }
  .primary { background: var(--accent); color: var(--bg); font-weight: 600; }
</style>
