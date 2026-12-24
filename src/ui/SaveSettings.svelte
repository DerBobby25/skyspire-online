<!-- The gear button: export, import and reset of the save. -->
<script lang="ts">
  let { onexport, onimport, onreset }: { onexport: () => void; onimport: () => void; onreset: () => void } = $props();

  let dialog: HTMLDialogElement;

  function choose(action: () => void) {
    dialog.close();
    action();
  }
</script>

<button class="gearbutton" aria-label="Save settings" title="Save settings" onclick={() => dialog.showModal()}>
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M10.3 3h3.4l.5 2.4 1.5.9 2.3-.8 1.7 3-1.8 1.6v1.8l1.8 1.6-1.7 3-2.3-.8-1.5.9-.5 2.4h-3.4l-.5-2.4-1.5-.9-2.3.8-1.7-3 1.8-1.6v-1.8L4.300 8.500l1.700-3 2.300.8 1.500-.9z" />
    <circle cx="12" cy="11" r="3" />
  </svg>
</button>

<!-- A click on the dialog element itself can only come from its backdrop: the content fills it. -->
<dialog bind:this={dialog} aria-label="Save settings" onclick={(e) => e.target === dialog && dialog.close()}>
  <div class="content">
    <h2>Save</h2>
    <small>Your progress is saved in this browser.</small>
    <button onclick={() => choose(onexport)}>Export save</button>
    <button onclick={() => choose(onimport)}>Import save</button>
    <button class="danger" onclick={() => choose(onreset)}>Reset progress</button>
    <button onclick={() => dialog.close()}>Close</button>
  </div>
</dialog>

<style>
  .gearbutton { display: flex; padding: 0.35rem 0.5rem; }
  svg { width: 1.3rem; height: 1.3rem; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
  dialog { padding: 0; min-width: 18rem; background: #0a0f1f; color: var(--text); border: 1px solid var(--accent); border-radius: 10px; box-shadow: 0 10px 40px #000c; }
  dialog::backdrop { background: #0009; }
  .content { display: flex; flex-direction: column; gap: 0.8rem; padding: 1.2rem; }
  h2 { margin: 0; }
  small { color: var(--muted); }
  .danger { color: #ff6b7d; border-color: #c2455a; }
</style>
