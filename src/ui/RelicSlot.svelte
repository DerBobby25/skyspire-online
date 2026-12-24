<script lang="ts">
  import { format } from '../game/format';
  import { RARITIES, type Relic } from '../game/relics';
  import RelicIcon from './RelicIcon.svelte';
  import RelicMark from './RelicMark.svelte';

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

  // Where the sparks of the rarer relics sit, in percent of the slot.
  const SPARKS = [[78, 18], [16, 58], [66, 62], [30, 14], [86, 44], [48, 74]];
  const SPARKS_PER_RARITY = [0, 0, 0, 2, 6, 6];
</script>

<button
  class={['slot', relic && `rarity-${relic.rarity}`, { filled: relic, over }]}
  style:--rarity={relic ? RARITIES[relic.rarity]!.color : null}
  style:--offset={relic ? `${-(relic.id % 17) * 0.43}s` : null}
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
    {#if relic.rarity > 0}
      <!-- What makes rarer relics stand out; it all lies behind the relic itself. -->
      <span class="fx" aria-hidden="true">
        <span class="glow"></span>
        {#if relic.rarity >= 4}<span class="rays"></span>{/if}
        {#if relic.rarity === 5}<span class="rainbow"></span>{/if}
        {#if relic.rarity === 2}<span class="ripple"></span>{/if}
        {#each SPARKS.slice(0, SPARKS_PER_RARITY[relic.rarity]) as [x, y], i}
          <span class="spark" style:left="{x}%" style:top="{y}%" style:--turn={i}></span>
        {/each}
      </span>
    {/if}
    <span class="level">{format(relic.level)}</span>
    <RelicIcon kind={relic.kind} />
    <!-- What the relic changes; a granted skill comes last, in green. -->
    <span class="stats">
      {#each relic.effects as effect (effect.stat)}
        <RelicMark stat={effect.stat} />
      {/each}
      {#if relic.skill}<RelicMark skill={relic.skill} />{/if}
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
  .stats { --mark: 0.85rem; position: absolute; right: 2px; bottom: 2px; display: flex; gap: 1px; pointer-events: none; color: #e6ecff; filter: drop-shadow(0 0 2px #000) drop-shadow(0 1px 1px #000); }
  .level {
    position: absolute; top: 1px; left: 4px; font-size: 0.8rem; font-weight: 800; line-height: 1.2; color: #fff;
    text-shadow: 0 0 3px #000, 0 1px 2px #000; pointer-events: none;
  }
  .over { outline: 2px solid var(--accent); }

  /* Animations by rarity. --offset keeps neighbouring relics out of step. Only opacity and transforms move. */
  .slot { isolation: isolate; }
  .fx { position: absolute; inset: 0; z-index: -1; overflow: hidden; pointer-events: none; }
  .fx span { position: absolute; }
  .glow { inset: 0; box-shadow: inset 0 0 12px var(--rarity); opacity: 0.25; animation: breathe 4s var(--offset) ease-in-out infinite alternate; }
  .rarity-2 .glow { animation-duration: 3.4s; }
  .rarity-3 .glow { box-shadow: inset 0 0 16px var(--rarity); animation-duration: 2.8s; }
  /* Rare: now and then a soft ring spreads from the relic. */
  .ripple { inset: 18%; border: 1px solid var(--rarity); border-radius: 50%; opacity: 0; animation: ripple 3.5s var(--offset) ease-out infinite; }
  .spark {
    width: 9px; height: 9px; margin: -4px; background: color-mix(in srgb, var(--rarity) 45%, #fff); opacity: 0;
    clip-path: polygon(50% 0, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0 50%, 38% 38%);
    animation: twinkle 3.6s calc(var(--offset) - var(--turn) * 1.3s) ease-in-out infinite;
  }

  /* Legendary may show off a little more. */
  .rarity-4 .glow { box-shadow: inset 0 0 20px 3px var(--rarity); opacity: 0.45; animation-duration: 1.8s; }
  .rarity-4 .spark { width: 11px; height: 11px; margin: -5px; background: #fff3c4; animation-duration: 2.4s; }
  .rays {
    inset: -30%; opacity: 0.4; animation: turn 9s var(--offset) linear infinite;
    background: repeating-conic-gradient(var(--rarity) 0 9deg, #0000 16deg 45deg);
    mask-image: radial-gradient(closest-side, #000 25%, #0000 72%);
  }
  .rarity-4 > :global(svg) { filter: drop-shadow(0 0 4px var(--rarity)); animation: float 2.6s var(--offset) ease-in-out infinite alternate; }

  /* Mythic: everything legendary does, in all colours of the rainbow. */
  .rarity-5 .glow { box-shadow: inset 0 0 22px 5px #fff; opacity: 0.35; animation-duration: 1.6s; }
  .rarity-5 .spark { width: 12px; height: 12px; margin: -6px; background: #fff; animation-duration: 2s; }
  .rarity-5 .rays { opacity: 0.8; animation-duration: 6s; background: repeating-conic-gradient(#ff3b5c 0 9deg, #0000 16deg 30deg, #ffb52e 36deg 45deg, #0000 52deg 66deg, #5fff7a 72deg 81deg, #0000 88deg 102deg, #35c8ff 108deg 117deg, #0000 124deg 138deg, #b56bff 144deg 153deg, #0000 160deg 180deg); }
  .rainbow {
    inset: 0; padding: 4px; animation: spin-hue 2.4s linear infinite;
    background: conic-gradient(from var(--spin), #ff3b5c, #ffb52e, #fff15a, #5fff7a, #35c8ff, #b56bff, #ff3b5c);
    mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
  }
  .rarity-5 .fx { z-index: -1; }
  .slot.rarity-5 { border-color: #fff; background: #1a1030; }
  .rarity-5 > :global(svg) { color: #fff; filter: drop-shadow(0 0 5px #fff); animation: float 2.2s var(--offset) ease-in-out infinite alternate; }
  .rarity-5 .stats { --mark: 0.72rem; gap: 0; }
  @property --spin { syntax: '<angle>'; inherits: false; initial-value: 0deg; }
  @keyframes spin-hue { to { --spin: 360deg; } }

  @keyframes breathe { to { opacity: 0.75; } }
  @keyframes ripple { 0% { opacity: 0; transform: scale(0.4); } 17% { opacity: 0.25; } 77%, 100% { opacity: 0; transform: scale(1.4); } }
  @keyframes twinkle { 0%, 55%, 100% { opacity: 0; transform: scale(0.3); } 75% { opacity: 1; transform: scale(1) rotate(45deg); } }
  @keyframes turn { to { transform: rotate(360deg); } }
  @keyframes float { to { translate: 0 -12%; } }
  @media (prefers-reduced-motion: reduce) {
    .glow, .rays, .rainbow, .rarity-4 > :global(svg), .rarity-5 > :global(svg) { animation: none; }
    .spark, .ripple { display: none; }
  }
</style>
