<!-- The small coloured icon for one thing a relic does: a stat it raises or the skill it grants. -->
<script lang="ts">
  import type { RelicStat } from '../game/relics';
  import SkillIcon from './SkillIcon.svelte';
  import { STAT_MARKS } from './pixel/marks';

  const COLOURS: Partial<Record<RelicStat, string>> = { attack: 'red', hp: 'red', coins: 'gold', critChance: 'gold', critDamage: 'gold', xp: 'blue' };

  let { stat, skill }: { stat?: RelicStat; skill?: string } = $props();
  let colour = $derived(stat ? COLOURS[stat] : 'skill');
</script>

<span class={colour}>
  {#if stat}
    <svg viewBox="0 0 9 9" aria-hidden="true"><path d={STAT_MARKS[stat]} /></svg>
  {:else if skill}
    <SkillIcon id={skill} pixel />
  {/if}
</span>

<style>
  /* Whoever shows the icon sets --mark, its size. */
  span { display: flex; flex: none; }
  span :global(svg) { width: var(--mark, 1rem); height: var(--mark, 1rem); fill: currentColor; stroke: none; shape-rendering: crispEdges; }
  .red { color: #ff6b7d; }
  .gold { color: var(--gold); }
  .blue { color: #6f9cff; }
  .skill { color: #6ee7a0; }
</style>
