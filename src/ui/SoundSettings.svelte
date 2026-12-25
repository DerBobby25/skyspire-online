<script lang="ts">
  import { CHANNELS, play, setSoundOn, setVolume, soundSettings, soundVolumes, type Channel, type Sound } from './sound';

  /** What a channel sounds like, to hear the level just set. */
  const SAMPLES: Record<Channel, Sound> = { ui: 'buy', combat: 'hit', loot: 'relic2', death: 'death' };

  let settings = $state(soundSettings());
  let volumes = $state(soundVolumes());
  let dialog: HTMLDialogElement;
  let silent = $derived(CHANNELS.every(({ id }) => !settings[id] || volumes[id] === 0));

  function toggle(channel: Channel, on: boolean) {
    settings[channel] = on;
    setSoundOn(channel, on);
  }

  function slide(channel: Channel, volume: number) {
    volumes[channel] = volume;
    setVolume(channel, volume);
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
      <div class="channel">
        <label>
          <input type="checkbox" checked={settings[channel.id]} onchange={(e) => toggle(channel.id, e.currentTarget.checked)} />
          <span><b>{channel.name}</b><small>{channel.text}</small></span>
        </label>
        <div class="volume">
          <input
            type="range" min="0" max="100" step="5" aria-label="{channel.name} volume" disabled={!settings[channel.id]}
            value={Math.round(volumes[channel.id] * 100)}
            oninput={(e) => slide(channel.id, Number(e.currentTarget.value) / 100)}
            onchange={() => play(SAMPLES[channel.id])}
          />
          <span>{Math.round(volumes[channel.id] * 100)}%</span>
        </div>
      </div>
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
  input { accent-color: var(--accent); }
  input[type='checkbox'] { width: 1.1rem; height: 1.1rem; }
  .channel { display: flex; flex-direction: column; gap: 0.2rem; }
  /* Under the name, past the box. */
  .volume { display: flex; align-items: center; gap: 0.6rem; padding-left: 1.8rem; }
  input[type='range'] { flex: 1; cursor: pointer; }
  input:disabled { opacity: 0.4; cursor: default; }
  .volume span { width: 2.8rem; text-align: right; color: var(--muted); font-size: 0.85rem; }
  b, small { display: block; }
  small { color: var(--muted); }
</style>
