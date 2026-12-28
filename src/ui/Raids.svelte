<!-- The raids to come: nothing to play yet, only the promise of something terrible behind a chained gate. -->
<script lang="ts">
  import { canRaid, enterRaid, raidStarts, raidsOpen } from '../game/raid';
  import { RAIDS } from '../game/raidContent';
  import type { GameState } from '../game/state';
  import Icon from './Icon.svelte';
  import { raidsScene } from './gfx/raids/scene';
  import { stage } from './gfx/stage';

  let { view, act }: { view: GameState; act: (action: (s: GameState) => unknown) => void } = $props();

  /** The floor to clear before raids open. */
  const FLOOR = 100;
  const cleared = $derived(Math.min(FLOOR, view.highestFloor - 1));
  const unlocked = $derived(raidsOpen(view));

  /** The space above and below the content of the frame, and the size of a rem: both as the styles have them. */
  let rem = 16;
  const scene = stage((time, width, height) => raidsScene(time, width, height, 3 * rem, rem));
  function canvas(node: HTMLCanvasElement) {
    rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    return scene(node);
  }
</script>

<div class={['raids', { unlocked }]}>
  <canvas aria-hidden="true" {@attach canvas}></canvas>

  <div class="words">
    <h2>Raids</h2>
    <p class="motto">Where dungeons end, the slaughter begins.</p>
  </div>

  <div class="notice">
    {#if unlocked}
      <p>The chains have broken. Die inside and you lose what you carry.</p>
      {#each raidStarts(view) as raid (raid)}
        <button class="enter" disabled={!canRaid(view, raid)} onclick={() => act((s) => enterRaid(s, raid))}>Enter {RAIDS[raid]!.name}</button>
      {/each}
      {#if view.fight.isBoss}<small>Finish your boss fight first.</small>{:else if view.dungeon.run}<small>Finish your dungeon first.</small>{/if}
    {:else}
      <b class="locked"><Icon name="lock" size="1.3em" /> Sealed</b>
      <p>Unlocks after clearing Floor {FLOOR}</p>
      <div class="progress" role="progressbar" aria-valuenow={cleared} aria-valuemin="0" aria-valuemax={FLOOR} aria-label="Floors cleared">
        <span style:width="{(100 * cleared) / FLOOR}%"></span>
      </div>
      <small>{cleared} / {FLOOR} floors cleared</small>
    {/if}
  </div>
</div>

<style>
  .raids {
    position: relative; isolation: isolate; overflow: hidden; height: calc(100vh - 7rem); min-height: 32rem; display: flex; flex-direction: column;
    justify-content: space-between; align-items: center; padding: 1.5rem 1rem; text-align: center; container-type: size;
    border: 4px solid #b3361a; box-shadow: 0 0 0 4px #1c0605;
  }
  /* The gate and what waits behind it, painted by gfx/raids. */
  canvas { position: absolute; z-index: -1; inset: 0; width: 100%; height: 100%; }
  h2 {
    margin: 0; font-size: clamp(3.5rem, 11vh, 7rem); line-height: 1; letter-spacing: 0.3em; margin-right: -0.3em; text-transform: uppercase; font-weight: 900;
    background: linear-gradient(#fff1c4 0 30%, #ffd45a 30% 46%, #ffa62b 46% 62%, #f0601a 62% 78%, #e0240f 78%); -webkit-background-clip: text; background-clip: text; color: transparent;
    font-weight: 400; filter: drop-shadow(0 4px 0 #3a0500) drop-shadow(0 4px 0 #1c0200);
  }
  .motto { margin: 0.4rem 0 0; color: #ffc9a3; font-size: 1.05rem; letter-spacing: 0.25em; text-transform: uppercase; text-shadow: 0 2px 6px #000; }
  .notice {
    min-width: min(24rem, 90%); padding: 0.8rem 2.5rem 1rem; background: #140304f2;
    border: 4px solid #8a3018; box-shadow: 0 0 0 4px #0a0202, inset 0 0 0 4px #3a0d08; display: flex; flex-direction: column; align-items: center; gap: 0.35rem;
  }
  .notice p { margin: 0; color: #ffe3cf; }
  .notice b { display: flex; align-items: center; gap: 0.5rem; letter-spacing: 0.3em; text-transform: uppercase; }
  .locked { color: #ff6b4a; font-size: 1.4rem; }
  .progress { width: 18rem; height: 0.7rem; background: #2a0d0b; border: 2px solid #8a3018; }
  .progress span { display: block; height: 100%; background: linear-gradient(90deg, #e0240f, #ffa62b); }
  small { color: #d9a48c; }
  .enter { font-size: 1.2rem; padding: 0.5rem 1.5rem; border-color: #ffa62b; color: #ffd45a; }
</style>
