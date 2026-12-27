<script lang="ts">
  let { id }: { id: string } = $props();

  import { SKILL_PATHS } from './iconPaths';
</script>

<svg viewBox="0 0 24 24" aria-hidden="true">
  <path d={SKILL_PATHS[id]} />
</svg>

<style>
  svg { width: 1.7rem; height: 1.7rem; flex-shrink: 0; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
</style>
