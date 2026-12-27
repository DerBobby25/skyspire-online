<!-- A monster in a fight: its figure with what surrounds it (see gfx/monster), as large as fits and standing on the
     lower edge of the space given. The parent decides on that space. -->
<script lang="ts">
  import { marginOf, monsterScene, type Monster } from './gfx/monster/scene';
  import { stage } from './gfx/stage';

  let { theme, index, rank = 'monster', view, shadow }: Monster = $props();

  let margin = $derived(marginOf(rank));
  const scene = (time: number, width: number) => monsterScene({ theme, index, rank, view, shadow }, time, width);
</script>

<div class="room">
  <div class="fit" style:--ratio={view[2] / view[3]}>
    <canvas
      aria-hidden="true"
      style:left="{-margin.side * 100}%"
      style:top="{-margin.top * 100}%"
      style:width="{(1 + margin.side * 2) * 100}%"
      style:height="{(1 + margin.top + margin.bottom) * 100}%"
      {@attach stage(scene)}
    ></canvas>
  </div>
</div>

<style>
  .room { position: relative; width: 100%; height: 100%; container-type: size; }
  .fit { position: absolute; bottom: 0; left: 0; right: 0; margin-inline: auto; width: min(100cqw, 100cqh * var(--ratio)); aspect-ratio: var(--ratio); }
  /* Larger than the box: its place and size come from the margins above. */
  canvas { position: absolute; max-width: none; pointer-events: none; }
</style>
