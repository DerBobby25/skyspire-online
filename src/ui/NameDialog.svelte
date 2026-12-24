<!-- Asks for the hero's name when the save has none: a new game, or one from before names. -->
<script lang="ts">
  import { NAME_LENGTH } from '../game/state';

  let { name, onname }: { name: string; onname: (name: string) => void } = $props();

  let dialog: HTMLDialogElement;
  let value = $state('');

  $effect(() => {
    if (!name && !dialog.open) {
      value = '';
      dialog.showModal();
    } else if (name && dialog.open) dialog.close();
  });

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (value.trim()) onname(value.trim().slice(0, NAME_LENGTH));
  }
</script>

<!-- A name is needed, so Esc does not close it. -->
<dialog bind:this={dialog} aria-labelledby="name-title" oncancel={(e) => e.preventDefault()} onclose={() => !name && dialog.showModal()}>
  <form onsubmit={submit}>
    <h2 id="name-title">What is your name, climber?</h2>
    <!-- svelte-ignore a11y_autofocus -->
    <input bind:value maxlength={NAME_LENGTH} placeholder="Your name" aria-label="Your name" autocomplete="off" spellcheck="false" autofocus />
    <button disabled={!value.trim()}>Enter the tower</button>
  </form>
</dialog>

<style>
  dialog { padding: 0; width: min(22rem, 92vw); background: #0a0f1f; color: var(--text); border: 1px solid var(--accent); border-radius: 10px; box-shadow: 0 10px 40px #000c; }
  dialog::backdrop { background: #000b; }
  form { display: flex; flex-direction: column; gap: 0.8rem; padding: 1.2rem; }
  h2 { margin: 0; font-size: 1.15rem; }
  input { font: inherit; padding: 0.5rem 0.7rem; background: #141c33; color: var(--text); border: 1px solid var(--line); border-radius: 6px; }
  input:focus { outline: 2px solid var(--accent); }
</style>
