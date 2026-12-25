<script lang="ts">
  import { healPerSecond } from '../game/balance';
  import { afterBlock, enemyAccuracy, enemyEvasion, missChance } from '../game/balance';
  import { enemyAttack } from '../game/engine';
  import { format, formatRate, formatStat } from '../game/format';
  import type { GameState } from '../game/state';
  import type { Stats } from '../game/stats';
  import Stat, { type StatInfo } from './Stat.svelte';

  let { view, stats }: { view: GameState; stats: Stats } = $props();

  const percent = (value: number) => `${formatStat(value * 100)}%`;

  /** Share of the current enemy's hit that block takes away. */
  let blocked = $derived(1 - afterBlock(enemyAttack(view), stats.block).div(enemyAttack(view)).toNumber());

  let rows = $derived<StatInfo[]>([
    { icon: 'damage', value: format(stats.attack), name: 'Attack', text: 'Damage of each of your hits, before the enemy blocks.' },
    { icon: 'aps', value: (1 / stats.attackInterval).toFixed(2), name: 'Attack speed', text: 'Attacks per second.' },
    {
      icon: 'critChance', value: percent(stats.critChance), name: 'Critical chance',
      text: 'How often a hit is critical.',
    },
    {
      icon: 'critDamage', value: percent(stats.critMultiplier), name: 'Critical damage',
      text: 'Strength of a critical hit compared to a normal one.',
    },
    {
      icon: 'block', value: formatRate(stats.block), name: 'Block',
      text: `Reduces the damage you take. Currently ${percent(blocked)} of this enemy's hits.`,
    },
    {
      icon: 'regen', value: `${formatRate(healPerSecond(stats.maxHp, stats.regen))}/s`, name: 'HP regeneration',
      text: 'Health you recover every second.',
    },
    {
      icon: 'accuracy', value: formatStat(stats.accuracy), name: 'Accuracy',
      text: `Counters enemy evasion. You currently miss ${percent(missChance(enemyEvasion(view.floor), stats.accuracy))} of your hits.`,
    },
    {
      icon: 'evasion', value: formatStat(stats.evasion), name: 'Evasion',
      text: `Lets enemy hits miss. This enemy currently misses ${percent(missChance(stats.evasion, enemyAccuracy(view.floor)))}.`,
    },
  ]);
</script>

<div class="stats">
  {#each rows as stat (stat.icon)}
    <Stat {stat} side="left" />
  {/each}
</div>

<style>
  /* In front of what the hero's relics paint beyond the figure. */
  .stats { position: relative; z-index: 1; display: flex; flex-direction: column; justify-content: center; gap: 0.45rem; font-size: 0.9rem; text-shadow: 0 1px 2px #000, 0 0 4px #000; }
</style>
