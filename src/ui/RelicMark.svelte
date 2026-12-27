<!-- The small coloured icon for one thing a relic does: a stat it raises or the skill it grants. -->
<script lang="ts">
  import type { RelicStat } from '../game/relics';
  import SkillIcon from './SkillIcon.svelte';
  import StatIcon, { type IconName } from './StatIcon.svelte';

  const ICONS: Record<RelicStat, IconName> = {
    attack: 'damage', hp: 'hp', block: 'block', coins: 'coins', xp: 'xp',
    critChance: 'critChance', critDamage: 'critDamage', speed: 'aps', evasion: 'evasion', accuracy: 'accuracy',
    regen: 'regen', ward: 'ward',
  };

  let { stat, skill }: { stat?: RelicStat; skill?: string } = $props();
  let kind = $derived(stat ? ICONS[stat] : 'skill');
</script>

<span class={kind}>
  {#if stat}<StatIcon name={ICONS[stat]} />{:else if skill}<SkillIcon id={skill} />{/if}
</span>

<style>
  /* Whoever shows the icon sets --mark, its size. */
  span { display: flex; flex: none; }
  span :global(svg) { width: var(--mark, 1rem); height: var(--mark, 1rem); stroke-width: 2.4; fill: none; stroke: currentColor; }
  .damage, .hp { color: #ff6b7d; }
  .regen { color: #6ee7a0; }
  .coins, .critChance, .critDamage { color: var(--gold); }
  .xp { color: #6f9cff; }
  .skill { color: #6ee7a0; }
</style>
