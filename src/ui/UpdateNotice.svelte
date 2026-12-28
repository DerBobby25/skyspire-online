<!-- Shown for a save from before a big change, until the player decides what to do with it. -->
<script lang="ts">
  let { open, incompatible, onexport, onreset, onkeep }: {
    open: boolean;
    /** The save cannot be carried on at all. */
    incompatible: boolean;
    onexport: () => void;
    onreset: () => void;
    onkeep: () => void;
  } = $props();

  let dialog: HTMLDialogElement;

  $effect(() => {
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  });
</script>

<!-- It takes a choice to get past: Esc does not close it. -->
<dialog bind:this={dialog} class={{ incompatible }} aria-labelledby="update-title" oncancel={(e) => e.preventDefault()} onclose={() => open && dialog.showModal()}>
  <div class="content">
    <h2 id="update-title">{incompatible ? 'Your save is no longer compatible' : 'Skyspire has been updated'}</h2>
    {#if incompatible}
      <p>The game has changed so much that your old save <b>does not work with this version</b>.</p>
      <p>To keep playing you have to start over.</p>
      <small>You can export your old save first, to keep a copy of it. It cannot be imported into this version.</small>
    {:else}
      <p>The game has been <b>rebalanced</b> and new things were added since you last played.</p>
      <p>Carrying on with your old save may cause problems, and its statistics in the Chronicle will be incomplete, so we recommend starting over.</p>
      <small>You can export your old save first, to keep a copy of it.</small>
    {/if}
    <button onclick={onexport}>Export save</button>
    <button class="danger" onclick={onreset}>Reset and start over</button>
    {#if !incompatible}
      <button onclick={onkeep}>Keep playing with my old save</button>
    {/if}
  </div>
</dialog>

<style>
  dialog { padding: 0; width: min(28rem, 92vw); background: #0a0f1f; color: var(--text); border: 1px solid var(--gold); border-radius: 10px; box-shadow: 0 10px 40px #000c; }
  dialog::backdrop { background: #000c; }
  dialog.incompatible { border-color: #c2455a; }
  .content { display: flex; flex-direction: column; gap: 0.8rem; padding: 1.2rem; }
  h2, p { margin: 0; }
  p { line-height: 1.45; }
  small { color: var(--muted); }
  .danger { color: #ff6b7d; border-color: #c2455a; }
</style>
