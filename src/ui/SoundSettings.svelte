<script lang="ts">
  import { CHANNELS, setSoundOn, soundSettings, type Channel } from './sound';

  let settings = $state(soundSettings());
  let dialog: HTMLDialogElement;
  let silent = $derived(Object.values(settings).every((on) => !on));

  function toggle(channel: Channel, on: boolean) {
    settings[channel] = on;
    setSoundOn(channel, on);
  }
</script>

<button class="speaker" aria-label="Sound settings" title="Sound settings" onclick={() => dialog.showModal()}>
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 9h4l5-4v14l-5-4H4z" />
    <path d={silent ? 'M16 9l6 6 M22 9l-6 6' : 'M16.500 8.500a5 5 0 0 1 0 7 M19 6a8.500 8.500 0 0 1 0 12'} />
  </svg>
</button>

<!-- A click on the dialog element itself can only come from its backdrop: the content fills it. -->
<dialog bind:this={dialog} aria-label="Sound settings" onclick={(e) => e.target === dialog && dialog.close()}>
  <div class="content">
    <h2>Sound</h2>
    {#each CHANNELS as channel (channel.id)}
      <label>
        <input type="checkbox" checked={settings[channel.id]} onchange={(e) => toggle(channel.id, e.currentTarget.checked)} />
        <span><b>{channel.name}</b><small>{channel.text}</small></span>
      </label>
    {/each}
    <button onclick={() => dialog.close()}>Close</button>
  </div>
</dialog>

<style>
  .speaker { display: flex; padding: 0.35rem 0.5rem; }
  svg { width: 1.3rem; height: 1.3rem; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
  dialog { padding: 0; min-width: 18rem; background: #0a0f1f; color: var(--text); border: 1px solid var(--accent); border-radius: 10px; box-shadow: 0 10px 40px #000c; }
  dialog::backdrop { background: #0009; }
  .content { display: flex; flex-direction: column; gap: 0.8rem; padding: 1.2rem; }
  h2 { margin: 0; }
  label { display: flex; align-items: center; gap: 0.7rem; cursor: pointer; }
  input { width: 1.1rem; height: 1.1rem; accent-color: var(--accent); }
  b, small { display: block; }
  small { color: var(--muted); }
</style>
