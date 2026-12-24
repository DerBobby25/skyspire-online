<script lang="ts">
  import SkillIcon from './SkillIcon.svelte';
  import { canLearn, learn, respec, selectBuild, skillPoints } from '../game/engine';
  import { format } from '../game/format';
  import { bonusRanks } from '../game/relics';
  import { BRANCHES, SKILLS, pointsSpent, rankCost } from '../game/skills';
  import type { GameState } from '../game/state';

  let { view, act }: { view: GameState; act: (action: (s: GameState) => unknown) => void } = $props();
</script>

<div class="tabs builds" role="group" aria-label="Builds">
  {#each view.builds as _, i}
    <button class={{ active: view.activeBuild === i }} aria-pressed={view.activeBuild === i} onclick={() => act((s) => selectBuild(s, i))}>
      Build {i + 1}
    </button>
  {/each}
</div>

<div class="row">
  <span><b class="points">{format(skillPoints(view))} skill points</b> <small class="hint">Shift-click learns 10</small></span>
  <button onclick={() => act(respec)}>Reset (free)</button>
</div>

{#each BRANCHES as branch (branch.id)}
<div class="branch">
<h3>{branch.name} · {format(pointsSpent(view.skills, branch.id))}</h3>
<div class="grid">
  {#each SKILLS.filter((s) => s.branch === branch.id) as def, i (def.id)}
    {const rank = $derived(view.skills[def.id] ?? 0)}
    {const locked = $derived(pointsSpent(view.skills, def.branch) < def.requires)}
    {const bonus = $derived(bonusRanks(view.equipped, view.skills, def.id))}
    <div class="tile">
      <button
        class={{ art: def.art }}
        disabled={!canLearn(view, def.id)}
        onclick={(e) => act((s) => learn(s, def.id, e.shiftKey ? 10 : 1))}
      >
        <SkillIcon id={def.id} />
        <span class="name">
          <b>{def.name.replace('Art: ', '')}</b>
          <span class="meta">
            <small>
              {rank}{def.max === Infinity ? '' : `/${def.max}`}
              {#if bonus}<span class="bonus">+{bonus}</span>{/if}
            </small>
            <span class="cost">{locked ? `🔒${def.requires}` : rank >= def.max ? 'Max' : `${rankCost(def, rank)} SP`}</span>
          </span>
        </span>
      </button>
      <div class={['tip', { end: i % 2, up: branch.id === 'fortune' }]} role="tooltip">
        <b>{def.name}</b>
        {def.effect}{def.art ? '' : ' per rank'}
        {#if locked}<span>Needs {def.requires} points in this branch.</span>{/if}
        {#if bonus}<span class="bonus">+{bonus} from relics.</span>{/if}
      </div>
    </div>
  {/each}
</div>
</div>
{/each}

<style>
  .row { display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; }
  .tabs { display: flex; gap: 0.3rem; }
  .tabs button { flex: 1; padding-inline: 0.2rem; }
  .active { border-color: var(--accent); }
  .builds .active { background: var(--accent); color: var(--bg); font-weight: 600; }
  .bonus { color: #6ee7a0; }
  .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.4rem; }
  .tile { position: relative; }
  .tile > button { width: 100%; height: 40px; display: flex; align-items: center; gap: 0.4rem; padding: 0 0.4rem; text-align: left; }
  .name { flex: 1; min-width: 0; line-height: 1.2; }
  /* One line each, so every tile has the same height. */
  .name b { display: block; font-size: 0.85rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .meta { display: flex; justify-content: space-between; gap: 0.3rem; }
  .cost { color: var(--accent); white-space: nowrap; font-size: 0.75rem; }
  .art { border-color: var(--gold); }
  .tip {
    display: none; position: absolute; z-index: 15; top: calc(100% + 6px); left: 0; width: 13rem; padding: 0.4rem 0.6rem;
    background: #0a0f1ffa; border: 1px solid var(--accent); border-radius: 6px; box-shadow: 0 6px 20px #000a;
    color: var(--muted); font-size: 0.8rem; pointer-events: none;
  }
  /* The last branch opens upwards, so the box does not cut it off. */
  .tip.up { top: auto; bottom: calc(100% + 6px); }
  .tip.end { left: auto; right: 0; }
  .tip b, .tip span { display: block; }
  .tip b { color: var(--text); font-size: 0.85rem; }
  .tile:hover .tip, .tile:focus-within .tip { display: block; }
  .branch { display: flex; flex-direction: column; gap: 0.3rem; }
  .branch + .branch { margin-top: 0.5rem; }
  h3 { margin: 0; font-size: 0.85rem; color: var(--muted); }
  .hint { display: inline; margin-left: 0.4rem; font-size: 0.75rem; }
  .points { color: var(--accent); }
  small { display: block; color: var(--muted); }
</style>
