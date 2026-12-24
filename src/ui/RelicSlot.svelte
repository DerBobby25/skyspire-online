<script lang="ts">
  import { RARITIES, type Relic } from '../game/relics';
  import RelicIcon from './RelicIcon.svelte';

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
  aria-label={relic ? `${label}: ${relic.name}` : `${label}: empty`}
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
  {#if relic}<RelicIcon kind={relic.kind} />{/if}
</button>

<style>
  .slot {
    aspect-ratio: 1; width: 100%; padding: 0; display: grid; place-items: center;
    background: #0a0f1f; border: 2px solid; border-color: #05080f #3a4a75 #3a4a75 #05080f; border-radius: 3px;
  }
  .filled {
    cursor: grab; color: var(--rarity); border-color: var(--rarity);
    background: color-mix(in srgb, var(--rarity) 18%, #0a0f1f);
  }
  .filled:hover:not(:disabled) { border-color: var(--rarity); filter: brightness(1.35); }
  .over { outline: 2px solid var(--accent); }
</style>
