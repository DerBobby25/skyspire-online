<!-- Shown for a save from before the last big change, until the player decides what to do with it. -->
<script lang="ts">
  let { open, onexport, onreset, onkeep }: { open: boolean; onexport: () => void; onreset: () => void; onkeep: () => void } = $props();

  let dialog: HTMLDialogElement;

  $effect(() => {
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  });
</script>

<!-- It takes a choice to get past: Esc does not close it. -->
<dialog bind:this={dialog} aria-labelledby="update-title" oncancel={(e) => e.preventDefault()} onclose={() => open && dialog.showModal()}>
  <div class="content">
    <h2 id="update-title">Skyspire has been updated</h2>
    <p>The game has been <b>rebalanced</b> and new things were added since you last played.</p>
    <p>Carrying on with your old save may cause problems, so we recommend starting over.</p>
    <small>You can export your old save first, to keep a copy of it.</small>
    <button onclick={onexport}>Export save</button>
    <button class="danger" onclick={onreset}>Reset and start over</button>
    <button onclick={onkeep}>Keep playing with my old save</button>
  </div>
</dialog>

<style>
  dialog { padding: 0; width: min(28rem, 92vw); background: #0a0f1f; color: var(--text); border: 1px solid var(--gold); border-radius: 10px; box-shadow: 0 10px 40px #000c; }
  dialog::backdrop { background: #000c; }
  .content { display: flex; flex-direction: column; gap: 0.8rem; padding: 1.2rem; }
  h2, p { margin: 0; }
  p { line-height: 1.45; }
  small { color: var(--muted); }
  .danger { color: #ff6b7d; border-color: #c2455a; }
</style>
