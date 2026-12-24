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

<div class="stats">
  {#each [combat, loot] as group}
    <div class="group">
      {#each group as stat (stat.icon)}
        <Stat {stat} side="left" reverse />
      {/each}
    </div>
  {/each}
</div>

<style>
  .stats { position: absolute; top: 0; right: 0; z-index: 2; display: flex; flex-direction: column; gap: 1rem; font-size: 0.85rem; }
  .group { display: flex; flex-direction: column; align-items: flex-end; gap: 0.25rem; }
</style>
