<!-- Shown once, on the way into the first raid: how a raid goes, and above all the choice after each gatekeeper. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import camp from '../assets/raids/ossuary/campfire.png';
  import flask from '../assets/raids/ossuary/flask-heal.png';
  import gate from '../assets/raids/ossuary/gate.png';
  import road from '../assets/raids/ossuary/road.png';
  import sack from '../assets/raids/ossuary/sack.png';

  let { onclose }: { onclose: () => void } = $props();

  let dialog: HTMLDialogElement;
  onMount(() => dialog.showModal());
</script>

<dialog bind:this={dialog} aria-labelledby="rules-title" {onclose}>
  <h2 id="rules-title">How a raid works</h2>

  <div class="steps">
    <figure><img src={road} alt="" /><figcaption><b>The way</b>Walk on, stop by stop: fights, strange finds and traders. At the end waits the gatekeeper.</figcaption></figure>
    <figure><img class="flame" src={camp} alt="" /><figcaption><b>Campfires</b>Rest here to heal. Your HP does not come back on the way.</figcaption></figure>
    <figure><img src={flask} alt="" /><figcaption><b>Flasks</b>You carry three. Drink them in a fight with keys 4 to 6. Sword Arts are on 1 to 3.</figcaption></figure>
  </div>

  <h3>After every gatekeeper, you choose</h3>
  <div class="choice">
    <figure class="leave">
      <img src={sack} alt="" />
      <figcaption><b>Leave with your loot</b>The coins and XP of the raid are yours. The raid ends.</figcaption>
    </figure>
    <span class="or">or</span>
    <figure class="deeper">
      <img src={gate} alt="" />
      <figcaption><b>Go deeper</b>On to the next, harder raid, with more to win. Your HP and flasks come with you.</figcaption>
    </figure>
  </div>
  <p class="warn">Die or give up, and <b>all the loot of the run is lost</b>.</p>

  <div class="buttons"><button class="primary" onclick={() => dialog.close()}>Got it</button></div>
</dialog>

<style>
  dialog { width: min(54rem, 94vw); max-height: 92vh; padding: 1.4rem 1.6rem; box-sizing: border-box; background: #0a0f1f; color: var(--text); border: 2px solid #6ff6ff; border-radius: 10px; box-shadow: 0 10px 40px #000c; text-align: center; line-height: 1.45; }
  dialog::backdrop { background: #000b; }
  h2 { margin: 0 0 0.8rem; }
  h3 { margin: 1.2rem 0 0.6rem; font-size: 1.3rem; color: var(--gold); }
  figure { margin: 0; padding: 0.6rem; display: flex; flex-direction: column; align-items: center; gap: 0.3rem; background: #0006; border: 1px solid #ffffff22; border-radius: 8px; }
  img { height: 5.5rem; image-rendering: pixelated; }
  /* The fire is a strip of four pictures side by side: only the first is shown. */
  img.flame { width: 4.4rem; object-fit: cover; object-position: left; }
  figcaption { display: flex; flex-direction: column; gap: 0.3rem; font-size: 0.95rem; }
  figcaption b { font-size: 1.15rem; color: var(--accent); }
  .steps { display: grid; grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr)); gap: 0.8rem; }
  .choice { display: flex; align-items: stretch; justify-content: center; gap: 0.8rem; }
  .choice figure { flex: 1; border-width: 2px; }
  .leave { border-color: var(--gold); }
  .deeper { border-color: #e0455a; }
  .or { align-self: center; font-weight: 800; text-transform: uppercase; opacity: 0.7; }
  .warn { margin: 0.8rem 0 1rem; }
  .warn b { color: #ff6b6b; }
  .buttons { display: flex; justify-content: center; }
  .primary { min-width: 10rem; background: var(--accent); color: var(--bg); font-weight: 700; }
</style>
