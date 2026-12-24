<script lang="ts">
  import { format } from '../game/format';
  import { RARITIES, type Relic, type RelicStat } from '../game/relics';
  import RelicIcon from './RelicIcon.svelte';
  import SkillIcon from './SkillIcon.svelte';
  import StatIcon, { type IconName } from './StatIcon.svelte';

  const ICONS: Record<RelicStat, IconName> = {
    attack: 'damage', hp: 'hp', block: 'block', coins: 'coins', xp: 'xp',
    critChance: 'critChance', critDamage: 'critDamage', speed: 'aps', evasion: 'evasion', accuracy: 'accuracy',
  };

  let {
    relic, label, onpick, ondrag, ondropped, onhover,
  }: {
    relic: Relic | undefined;
    label: string;
    onpick: (event: MouseEvent) => void;
    ondrag: (id: number | null) => void;
    ondropped: () => void;
    onhover: (id: number | null, element?: HTMLElement) => void;
  } = $props();

  let over = $state(false);
</script>

<button
  class={['slot', { filled: relic, over }]}
  style:--rarity={relic ? RARITIES[relic.rarity]!.color : null}
  aria-label={relic ? `${label}: ${relic.name}, level ${relic.level}` : `${label}: empty`}
  draggable={relic ? 'true' : 'false'}
  onclick={onpick}
  ondragstart={(e) => {
    if (!relic) return;
    e.dataTransfer?.setData('text/plain', String(relic.id));
    onhover(null);
    ondrag(relic.id);
  }}
  ondragend={() => ondrag(null)}
  ondragover={(e) => {
    e.preventDefault();
    over = true;
  }}
  ondragleave={() => (over = false)}
  ondrop={(e) => {
    e.preventDefault();
    over = false;
    ondropped();
  }}
  onpointerenter={(e) => relic && onhover(relic.id, e.currentTarget)}
  onpointerleave={() => onhover(null)}
  onfocus={(e) => relic && onhover(relic.id, e.currentTarget)}
  onblur={() => onhover(null)}
>
  {#if relic}
    <span class="level">{format(relic.level)}</span>
    <RelicIcon kind={relic.kind} />
    <!-- What the relic changes; a granted skill comes last, in green. -->
    <span class="stats">
      {#each relic.effects as effect (effect.stat)}
        <span class={ICONS[effect.stat]}><StatIcon name={ICONS[effect.stat]} /></span>
      {/each}
      {#if relic.skill}<span class="skill"><SkillIcon id={relic.skill} /></span>{/if}
    </span>
  {/if}
</button>

<style>
  .slot {
    position: relative; aspect-ratio: 1; width: 100%; min-width: 0; padding: 0; display: grid; place-items: center;
    background: #0a0f1f; border: 2px solid; border-color: #05080f #3a4a75 #3a4a75 #05080f; border-radius: 3px;
  }
  .filled {
    cursor: grab; color: var(--rarity); border-color: var(--rarity);
    background: color-mix(in srgb, var(--rarity) 18%, #0a0f1f);
  }
  .filled:hover:not(:disabled) { border-color: var(--rarity); filter: brightness(1.35); }
  /* The relic itself sits a little high, to leave the bottom row to the icons. */
  .slot > :global(svg) { width: 48%; height: 48%; translate: 0 -6%; }
  .stats { position: absolute; right: 2px; bottom: 2px; display: flex; gap: 1px; pointer-events: none; color: #e6ecff; filter: drop-shadow(0 0 2px #000) drop-shadow(0 1px 1px #000); }
  .stats span { display: flex; }
  .stats :global(svg) { width: 0.85rem; height: 0.85rem; stroke-width: 2.4; fill: none; stroke: currentColor; }
  .damage, .hp { color: #ff6b7d; }
  .coins, .critChance, .critDamage { color: var(--gold); }
  .xp { color: #6f9cff; }
  .skill { color: #6ee7a0; }
  .level {
    position: absolute; top: 1px; left: 4px; font-size: 0.8rem; font-weight: 800; line-height: 1.2; color: #fff;
    text-shadow: 0 0 3px #000, 0 1px 2px #000; pointer-events: none;
  }
  .over { outline: 2px solid var(--accent); }
</style>
