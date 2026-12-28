<!-- The figure of a monster, drawn inside a 120×100 svg owned by the parent. In a fight it is painted by gfx/monster instead. -->
<script lang="ts">
  import PixelMonster, { figureOf } from './PixelMonster.svelte';

  let { theme, index, rank = 'monster' }: { theme: number; index: number; rank?: 'monster' | 'elite' | 'boss' | 'overlord' | 'ancient' | 'summit' } = $props();

  let figure = $derived(figureOf(theme, index, rank));
</script>

<PixelMonster {figure} />
