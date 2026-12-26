<script lang="ts" module>
  import type { RelicKind } from '../game/relicNames';
  import { paintKind } from './pixel/relicArt';
  import { toUrl } from './pixel/url';

  // Painted once for every kind and rarity.
  const kept = new Map<string, string>();
  export function iconOf(kind: RelicKind, rarity: number): string {
    const key = `${kind} ${rarity}`;
    let url = kept.get(key);
    if (!url) kept.set(key, (url = toUrl([paintKind(kind, rarity)])));
    return url;
  }
</script>

<script lang="ts">
  let { kind, rarity }: { kind: RelicKind; rarity: number } = $props();

  let src = $derived(iconOf(kind, rarity));
</script>

<img {src} alt="" draggable="false" />

<style>
  img { width: 2rem; height: 2rem; flex-shrink: 0; image-rendering: pixelated; pointer-events: none; }
</style>
