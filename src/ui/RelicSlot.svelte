<script lang="ts" module>
  import { paintSlotFx, SLOT_FRAMES } from './pixel/relicArt';
  import { toUrl } from './pixel/url';

  const loops = new Map<number, string>();
  export function loopOf(rarity: number): string {
    let url = loops.get(rarity);
    if (!url) loops.set(rarity, (url = toUrl(Array.from({ length: SLOT_FRAMES }, (_, f) => paintSlotFx(rarity, f)))));
    return url;
  }
</script>

<script lang="ts">
  import { format } from '../game/format';
  import { bobbing, filmstrip } from './flipbook';
  import { RARITIES, type Relic } from '../game/relics';
  import RelicIcon from './RelicIcon.svelte';
  import { levelPicture, marksPicture, PAD } from './slotPictures';
  import { SLOT_FPS } from './pixel/relicArt';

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

  /** Keeps neighbouring relics out of step. */
  let ahead = $derived(relic ? (relic.id % 17) * 430 : 0);
  /** The two rarest also bob, a few hard steps up and down. */
  let level = $derived(relic && levelPicture(format(relic.level)));
  let marks = $derived(relic && marksPicture(relic.effects.map((effect) => effect.stat), relic.skill, relic.rarity === 5));
  let bob = $derived(relic && relic.rarity >= 4 ? (relic.rarity === 4 ? 2.6 : 2.2) : 0);

  // The loop behind a rarer relic is the same for all of its rarity, so it is painted only once.
  let fx = $derived(relic && relic.rarity > 0 ? loopOf(relic.rarity) : '');
</script>

<button
  class={['slot', relic && `rarity-${relic.rarity}`, { filled: relic, over }]}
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
  {@attach bob ? bobbing(bob, 16, ahead) : null}
>
  {#if relic}
    {#if fx}
      <!-- What makes rarer relics stand out; it all lies behind the relic itself. -->
      <span class="fx" aria-hidden="true">
        <img src={fx} alt="" draggable="false" style:width="{SLOT_FRAMES * 100}%" {@attach filmstrip(SLOT_FRAMES, SLOT_FRAMES / SLOT_FPS, ahead)} />
      </span>
    {/if}
    <img class="level" src={level!.url} alt="" draggable="false" style:width="{level!.width}px" style:height="{level!.height}px" style:margin="{-PAD}px" />
    <RelicIcon kind={relic.kind} rarity={relic.rarity} />
    <!-- What the relic changes; a granted skill comes last, in green. -->
    <img class="stats" src={marks!.url} alt="" draggable="false" style:width="{marks!.width}px" style:height="{marks!.height}px" style:margin="{-PAD}px" />
  {/if}
</button>

<style>
  .slot {
    position: relative; aspect-ratio: 1; width: 100%; min-width: 0; padding: 0; display: grid; place-items: center;
    background: #0a0f1f; border: 2px solid; border-color: #05080f #3a4a75 #3a4a75 #05080f; border-radius: 0;
    isolation: isolate;
  }
  .filled {
    cursor: grab; border-color: var(--rarity);
    background: color-mix(in srgb, var(--rarity) 18%, #0a0f1f);
  }
  .filled:hover:not(:disabled) { border-color: var(--rarity); filter: brightness(1.35); }
  /* The relic itself sits a little high, to leave the bottom row to the icons. */
  .slot > :global(img:not(.level, .stats)) { width: 66%; height: 66%; translate: 0 -6%; }
  /* The level and the signs are pictures; their margin takes back the room left for their shadows. */
  .stats { position: absolute; right: 2px; bottom: 2px; pointer-events: none; }
  .slot.rarity-5 { border-color: #fff; background: #1a1030; }
  .level { position: absolute; top: 1px; left: 4px; pointer-events: none; }
  .over { outline: 2px solid var(--accent); }

  /* The loop of pixel pictures behind the relic. It is moved by a script on the shared clock: a CSS animation has the
     page put together anew on every screen frame, even between two steps. */
  .fx { position: absolute; inset: 0; z-index: -1; overflow: hidden; pointer-events: none; }
  .fx img { display: block; max-width: none; height: 100%; image-rendering: pixelated; }
</style>
