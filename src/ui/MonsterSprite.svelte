<!-- The figure of a monster, drawn inside a 120×100 svg owned by the parent. What surrounds it in a fight is in
     MonsterEffects.svelte. -->
<script lang="ts">
  import PixelMonster, { ANCIENTS, PIXELS } from './PixelMonster.svelte';

  let { theme, index, rank = 'monster' }: { theme: number; index: number; rank?: 'monster' | 'elite' | 'boss' | 'ancient' | 'summit' } = $props();

  // The summit's lord shows the pixels of the last boss.
  let figure = $derived(
    rank === 'ancient' ? ANCIENTS[theme]!
    : rank === 'boss' || rank === 'summit' ? PIXELS[theme]!.boss
    : PIXELS[theme]!.monsters[index % PIXELS[theme]!.monsters.length]!,
  );
</script>

<PixelMonster {figure} />
