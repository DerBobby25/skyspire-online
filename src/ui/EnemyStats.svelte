<script lang="ts">
  import { enemyAccuracy, enemyBlock, enemyEvasion, missChance } from '../game/balance';
  import { enemyAttack, killReward } from '../game/engine';
  import { formatRate, formatStat } from '../game/format';
  import type { GameState } from '../game/state';
  import type { Stats } from '../game/stats';
  import Stat, { type StatInfo } from './Stat.svelte';

  let { view, stats }: { view: GameState; stats: Stats } = $props();

  const percent = (value: number) => `${formatStat(value * 100)}%`;

  let combat = $derived<StatInfo[]>([
    { icon: 'damage', value: formatRate(enemyAttack(view)), name: 'Enemy attack', text: 'Damage per hit, before your block.' },
    { icon: 'block', value: formatRate(enemyBlock(view.floor)), name: 'Enemy block', text: 'Reduces the damage of your hits.' },
    {
      icon: 'accuracy', value: formatStat(enemyAccuracy(view.floor)), name: 'Enemy accuracy',
      text: `Counters your evasion. It currently misses you ${percent(missChance(stats.evasion, enemyAccuracy(view.floor)))} of the time.`,
    },
    {
      icon: 'evasion', value: formatStat(enemyEvasion(view.floor)), name: 'Enemy evasion',
      text: `Makes your hits miss. You currently miss ${percent(missChance(enemyEvasion(view.floor), stats.accuracy))} of the time.`,
    },
  ]);
  let reward = $derived(killReward(view, stats));
  let loot = $derived<StatInfo[]>([
    { icon: 'xp', value: formatRate(reward.xp), name: 'XP per kill', text: 'Including your bonuses.' },
    { icon: 'coins', value: formatRate(reward.coins), name: 'Coins per kill', text: 'Including your bonuses.' },
  ]);
</script>

<!-- One plate under the enemy's name: what it brings to the fight on the left, what it is worth on the right. -->
<div class="stats">
  {#each [combat, loot] as group}
    <div class="group">
      {#each group as stat (stat.icon)}
        <Stat {stat} side="top" />
      {/each}
    </div>
  {/each}
</div>

<style>
  /* Above the bars that follow it, so that its tooltips are not covered by them. */
  .stats {
    position: relative; z-index: 3; box-sizing: border-box; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.2rem 1rem;
    padding: 0.25rem 0.8rem; font-size: 1.05rem;
    /* A shade like the one behind the tabs, only lighter; the text brings its own shadow. */
    background: #04060c4d; text-shadow: 0 1px 2px #000, 0 0 4px #000;
  }
  .group { display: flex; gap: 1.1rem; }
</style>
