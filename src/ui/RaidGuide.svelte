<!-- Shown once, as the first fight of a raid begins: how each kind of blow is answered, with its picture. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { RAID } from '../game/raid';
  import { motion } from './motion.svelte';

  let { onclose }: { onclose: () => void } = $props();

  let dialog: HTMLDialogElement;
  onMount(() => dialog.showModal());
</script>

<dialog bind:this={dialog} class={motion.level} aria-labelledby="guide-title" {onclose}>
  <h2 id="guide-title">When a blow is coming</h2>
  <p>
    Circles appear and a ring closes onto each. Answer <b>as the ring meets the circle</b>, with <kbd>Space</kbd> or a
    click.
  </p>

  <div class="kinds">
    <figure>
      <div class="art"><span class="target"><span class="ring"></span></span></div>
      <figcaption><b>Single</b>Press once as the ring closes.</figcaption>
    </figure>
    <figure>
      <div class="art row">
        {#each [1, 2, 3] as n (n)}
          <span class="target small"><span class="ring" style:animation-delay="{(n - 1) * 0.45}s"></span><em>{n}</em></span>
        {/each}
      </div>
      <figcaption><b>In a row</b>Several circles. Press for each, in the order of their numbers.</figcaption>
    </figure>
    <figure>
      <div class="art">
        <span class="target volley"><span class="ring"></span><span class="ring" style:animation-delay="0.3s"></span><em>×2</em></span>
      </div>
      <figcaption><b>Double</b>A double rim: press once for every ring, quickly after each other.</figcaption>
    </figure>
    <figure>
      <div class="art"><span class="target hold"><span class="fill"></span><span class="ring"></span><em>HOLD</em></span></div>
      <figcaption><b>Hold</b><span>Violet: press, <b>keep it down</b> and let go as the ring closes. Only the strongest foes ask this.</span></figcaption>
    </figure>
  </div>

  <ul>
    <li><i class="gold"></i><b>Gold</b>, perfect timing: you take no damage.</li>
    <li><i class="green"></i><b>Green</b>, good timing: only {Math.round(RAID.goodShare * 100)}% of the blow lands.</li>
    <li><i class="red"></i>Missed: the whole blow lands.</li>
  </ul>

  <div class="buttons"><button class="primary" onclick={() => dialog.close()}>Got it</button></div>
</dialog>

<style>
  dialog { width: min(58rem, 94vw); max-height: 92vh; padding: 1.4rem 1.6rem; box-sizing: border-box; background: #0a0f1f; color: var(--text); border: 2px solid #6ff6ff; border-radius: 10px; box-shadow: 0 10px 40px #000c; text-align: center; line-height: 1.45; }
  dialog::backdrop { background: #000b; }
  h2 { margin: 0 0 0.4rem; }
  p { margin: 0 0 1rem; }
  kbd { padding: 0.05rem 0.5rem; border: 1px solid var(--text); border-bottom-width: 3px; border-radius: 4px; font: inherit; font-weight: 700; }
  .kinds { display: grid; grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr)); gap: 0.8rem; }
  figure { margin: 0; padding: 0.6rem; background: #0006; border: 1px solid #ffffff22; border-radius: 8px; }
  figcaption { display: flex; flex-direction: column; gap: 0.3rem; font-size: 0.95rem; }
  figcaption > b:first-child { font-size: 1.2rem; color: var(--accent); }
  .art { height: 9rem; display: flex; align-items: center; justify-content: center; overflow: hidden; }
  .row { gap: 0.6rem; }
  /* The circles as they look in a fight, a little smaller. */
  .target { position: relative; flex: none; width: 4.4rem; height: 4.4rem; box-sizing: border-box; border: 4px solid #fff2c0; border-radius: 50%; background: radial-gradient(circle, #8a1410, #2a0406 72%); box-shadow: 0 0 0 2px #000; }
  .small { width: 2.8rem; height: 2.8rem; border-width: 3px; }
  .volley { border-style: double; border-width: 9px; }
  .hold { width: 5.6rem; height: 5.6rem; border-color: #d8b0ff; background: radial-gradient(circle, #5a1ea0, #14042a 72%); }
  em { position: absolute; z-index: 2; inset: 0; display: grid; place-items: center; font-style: normal; font-weight: 900; font-size: 1.2rem; color: #fff; -webkit-text-stroke: 4px #000; paint-order: stroke fill; }
  /* The ring closes, stands a moment on the circle, where it shows gold, and sets off again. */
  .ring { position: absolute; inset: -4px; border: 3px solid #22c2dc; border-radius: 50%; box-shadow: 0 0 8px #22c2dc; scale: 1.5; }
  .full .ring, .reduced .ring { scale: 1; animation: guide-close 2s linear infinite backwards; }
  .fill { position: absolute; inset: 0.3rem; border-radius: 50%; background: var(--gold); opacity: 0.8; scale: 0.6; }
  .full .fill, .reduced .fill { animation: guide-fill 2s linear infinite; }
  @keyframes guide-close {
    from { scale: 1.6; opacity: 0; }
    15% { opacity: 1; }
    70% { scale: 1; border-color: #22c2dc; box-shadow: 0 0 8px #22c2dc; }
    72%, 88% { scale: 1; border-color: #ffd23a; box-shadow: 0 0 26px 8px #ffd23a; }
    to { scale: 1; opacity: 0; }
  }
  @keyframes guide-fill { from { scale: 0; } 70%, 88% { scale: 1; } to { scale: 1; opacity: 0; } }
  ul { display: inline-flex; flex-direction: column; gap: 0.3rem; margin: 1rem 0; padding: 0; list-style: none; text-align: left; }
  li i { display: inline-block; width: 0.9rem; height: 0.9rem; margin-right: 0.6rem; border-radius: 50%; }
  .gold { background: #ffd23a; box-shadow: 0 0 8px #ffd23a; }
  .green { background: #3dff8a; box-shadow: 0 0 8px #3dff8a; }
  .red { background: #ff3030; box-shadow: 0 0 8px #ff3030; }
  .buttons { display: flex; justify-content: center; }
  .primary { min-width: 10rem; background: var(--accent); color: var(--bg); font-weight: 700; }
</style>
