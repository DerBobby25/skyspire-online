<script lang="ts">
  import { enemyAccuracy, enemyBlock, enemyEvasion, missChance } from '../game/balance';
  import { formatRate, formatStat } from '../game/format';
  import type Decimal from 'break_infinity.js';
  import Stat, { type StatInfo } from './Stat.svelte';

  let { floor, attack, growing, hero, maxMiss = 1, reward }: {
    /** The floor whose block, accuracy and evasion the enemy has. */
    floor: number;
    attack: Decimal;
    /** Whether the attack rises while the fight lasts. */
    growing: boolean;
    hero: { evasion: number; accuracy: number; dodge?: number };
    /** The most often this enemy can be made to miss by evasion. */
    maxMiss?: number;
    /** What a kill is worth, where it is worth something on its own. */
    reward?: { xp: Decimal; coins: Decimal };
  } = $props();

  const percent = (value: number) => `${formatStat(value * 100)}%`;
  let evade = $derived(Math.min(maxMiss, missChance(hero.evasion, enemyAccuracy(floor))));

  let combat = $derived<StatInfo[]>([
    {
      icon: 'damage', value: formatRate(attack), name: 'Enemy attack', growing: growing ? attack.toNumber() : undefined,
      text: growing ? 'Damage per hit, before your block. It rises the longer the fight lasts.' : 'Damage per hit, before your block.',
    },
    { icon: 'block', value: formatRate(enemyBlock(floor)), name: 'Enemy block', text: 'Reduces the damage of your hits.' },
    {
      icon: 'accuracy', value: formatStat(enemyAccuracy(floor)), name: 'Enemy accuracy',
      text: `Counters your evasion. It currently misses you ${percent(evade + (1 - evade) * (hero.dodge ?? 0))} of the time.`,
    },
    {
      icon: 'evasion', value: formatStat(enemyEvasion(floor)), name: 'Enemy evasion',
      text: `Makes your hits miss. You currently miss ${percent(missChance(enemyEvasion(floor), hero.accuracy))} of the time.`,
    },
  ]);
  let loot = $derived<StatInfo[]>(reward ? [
    { icon: 'xp', value: formatRate(reward.xp), name: 'XP per kill', text: 'Including your bonuses.' },
    { icon: 'coins', value: formatRate(reward.coins), name: 'Coins per kill', text: 'Including your bonuses.' },
  ] : []);
</script>

<!-- One plate under the enemy's name: what it brings to the fight on the left, what it is worth on the right. -->
<div class={['stats', { alone: !loot.length }]}>
  {#each loot.length ? [combat, loot] : [combat] as group}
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
  .alone { justify-content: center; }
  .group { display: flex; gap: 1.1rem; }
</style>
