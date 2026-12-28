<script lang="ts">
  import { flashOnRise } from './riseFlash';
  import StatIcon, { type IconName } from './StatIcon.svelte';

  export type StatInfo = { icon: IconName; value: string; name: string; text: string; growing?: number };

  /** `side` is where the tooltip opens; `reverse` puts the value before the icon. */
  let { stat, side, reverse = false }: { stat: StatInfo; side: 'start' | 'end' | 'left' | 'top'; reverse?: boolean } = $props();
</script>

<!-- Focusable, so the tooltip also works from the keyboard. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div class={['stat', stat.icon, { reverse, growing: stat.growing !== undefined }]} tabindex="0" role="group" aria-label="{stat.name}: {stat.value}. {stat.text}">
  <span class="icon"><StatIcon name={stat.icon} /></span>
  <span class="value" {@attach flashOnRise(stat.value, stat.growing)}></span>
  <div class={['tip', side]} aria-hidden="true">
    <b>{stat.name}</b>
    {stat.text}
  </div>
</div>

<style>
  .stat { position: relative; display: flex; align-items: center; gap: 0.4rem; cursor: help; }
  .reverse { flex-direction: row-reverse; }
  .value { display: inline-block; }
  /* A number that rises while one watches glows like an ember. */
  .growing > .value { color: #ffb15c; text-shadow: 0 0 6px #ff7a1acc, 0 0 14px #ff7a1a80; }
  .growing .icon :global(svg) { color: #ff6b7d; filter: drop-shadow(0 0 5px #ff7a1a); }
  .icon { display: flex; color: var(--muted); }
  .damage .icon, .regen .icon { color: #ff6b7d; }
  .coins .icon, .critChance .icon, .critDamage .icon { color: var(--gold); }
  .xp .icon { color: #6f9cff; }
  .tip {
    display: none; position: absolute; z-index: 15; width: 13rem; padding: 0.4rem 0.6rem;
    background: #0a0f1ffa; border: 1px solid var(--accent); border-radius: 6px; box-shadow: 0 6px 20px #000a;
    color: var(--muted); font-size: 0.8rem; text-align: left; line-height: 1.35; pointer-events: none;
  }
  .tip b { display: block; color: var(--text); font-size: 0.85rem; }
  .start { top: calc(100% + 6px); left: 0; }
  .end { top: calc(100% + 6px); right: 0; }
  .left { top: 50%; right: calc(100% + 8px); translate: 0 -50%; }
  .top { bottom: calc(100% + 8px); left: 50%; translate: -50% 0; }
  .stat:hover .tip, .stat:focus-visible .tip { display: block; }
</style>
