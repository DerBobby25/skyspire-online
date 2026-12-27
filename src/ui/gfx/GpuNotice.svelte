<!-- Shown when the browser draws without the graphics card, or when the game is so slow that it seems to. It does
     not hold up the game. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { calm, motion } from '../motion.svelte';
  import { gpu, overrule } from './gpu';
  import { watchSpeed } from './speed';

  // Once per visit is enough; a player who keeps the effects is not asked again.
  const SEEN = 'skyspire-gpu-notice', KEEP = 'skyspire-keep-effects';
  /** `off`: there is no graphics card to be had. `slow`: the effects were switched off because of the frame rate. */
  let kind = $state<'off' | 'slow' | null>(!gpu.on && !sessionStorage.getItem(SEEN) ? 'off' : null);

  onMount(() => {
    if (!gpu.on || motion.level === 'minimal' || localStorage.getItem(KEEP)) return;
    return watchSpeed(() => {
      calm(true);
      kind = 'slow';
    });
  });

  function close() {
    sessionStorage.setItem(SEEN, '1');
    kind = null;
  }

  function keep() {
    localStorage.setItem(KEEP, '1');
    calm(false);
    kind = null;
  }
</script>

{#if kind}
  <div class="notice" role="alert">
    <h2>{kind === 'off' ? 'Hardware acceleration is off' : 'The game is running very slowly'}</h2>
    {#if kind === 'off'}
      <p>Your browser is not using the graphics card, so animations and effects are switched off.</p>
      <p>To get them, turn on <b>hardware acceleration</b> in your browser's settings and restart the browser.</p>
    {:else}
      <p>Animations and effects are switched off for now.</p>
      <p>Most likely <b>hardware acceleration</b> is turned off in your browser's settings. Turn it on and restart the browser.</p>
    {/if}
    <div>
      <button onclick={close}>Got it</button>
      {#if kind === 'off'}
        <button onclick={() => overrule(true)} title="The game may run very slowly">Try the effects anyway</button>
      {:else}
        <button onclick={keep}>Keep the effects</button>
      {/if}
    </div>
  </div>
{/if}

<style>
  .notice { position: fixed; z-index: 40; left: 50%; bottom: 1rem; translate: -50% 0; width: min(32rem, 92vw); padding: 1rem 1.2rem; display: flex; flex-direction: column; gap: 0.6rem; background: #0a0f1ff5; border: 1px solid var(--gold); border-radius: 10px; box-shadow: 0 10px 40px #000c; }
  h2, p { margin: 0; }
  h2 { font-size: 1.3rem; }
  p { line-height: 1.45; }
  .notice > div { display: flex; gap: 0.6rem; flex-wrap: wrap; }
</style>
