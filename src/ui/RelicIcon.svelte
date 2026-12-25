<script lang="ts" module>
  // Painted once for every kind and rarity that shows up.
  const kept = new Map<string, string>();
</script>

<script lang="ts">
  import type { RelicKind } from '../game/relicNames';
  import { paintKind } from './pixel/relicArt';
  import { toUrl } from './pixel/url';

  let { kind, rarity }: { kind: RelicKind; rarity: number } = $props();

  let src = $derived.by(() => {
    const key = `${kind} ${rarity}`;
    let url = kept.get(key);
    if (!url) kept.set(key, (url = toUrl([paintKind(kind, rarity)])));
    return url;
  });
</script>

<img {src} alt="" draggable="false" />

<style>
  img { width: 2rem; height: 2rem; flex-shrink: 0; image-rendering: pixelated; pointer-events: none; }
</style>
