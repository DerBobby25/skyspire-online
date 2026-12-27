<script lang="ts" module>
  export type { IconName } from './iconPaths';
</script>

<script lang="ts">
  import { STAT_PATHS, type IconName } from './iconPaths';
  let { name }: { name: IconName } = $props();
</script>

<svg viewBox="0 0 24 24" aria-hidden="true">
  <path d={STAT_PATHS[name]} />
</svg>

<style>
  svg { width: 1rem; height: 1rem; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
</style>
