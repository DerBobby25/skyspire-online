<!-- The gear button: everything there is to set, animations, the frame rate, sound and the save. -->
<script lang="ts">
  import { fps, LIMITS, setFpsLimit, setFpsShown, type Limit } from './fps.svelte';
  import { limitStyles } from './frames';
  import { gpu, overrule } from './gfx/gpu';
  import { MOTIONS, motion, setMotion } from './motion.svelte';
  import { CHANNELS, play, setSoundOn, setVolume, soundSettings, soundVolumes, type Channel, type Sound } from './sound';

  let { onexport, onimport, onreset }: { onexport: () => void; onimport: () => void; onreset: () => void } = $props();

  /** What a channel sounds like, to hear the level just set. */
  const SAMPLES: Record<Channel, Sound> = { ui: 'buy', combat: 'hit', loot: 'relic2', death: 'death', raidfx: 'creak', raidcombat: 'smite0', raidmusic: 'triumph' };

  let settings = $state(soundSettings());
  let volumes = $state(soundVolumes());
  let dialog: HTMLDialogElement;

  function limit(to: Limit) {
    setFpsLimit(to);
    limitStyles();
  }

  function toggle(channel: Channel, on: boolean) {
    settings[channel] = on;
    setSoundOn(channel, on);
  }

  function slide(channel: Channel, volume: number) {
    volumes[channel] = volume;
    setVolume(channel, volume);
  }

  /** The dialog closes first, so that what follows is not hidden behind it. */
  function choose(action: () => void) {
    dialog.close();
    action();
  }
</script>

<button class="gearbutton" aria-label="Settings" title="Settings" onclick={() => dialog.showModal()}>
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M10.3 3h3.4l.5 2.4 1.5.9 2.3-.8 1.7 3-1.8 1.6v1.8l1.8 1.6-1.7 3-2.3-.8-1.5.9-.5 2.4h-3.4l-.5-2.4-1.5-.9-2.3.8-1.7-3 1.8-1.6v-1.8L4.300 8.500l1.700-3 2.300.8 1.500-.9z" />
    <circle cx="12" cy="11" r="3" />
  </svg>
</button>

<!-- A click on the dialog element itself can only come from its backdrop: the content fills it. -->
<dialog bind:this={dialog} aria-labelledby="settings-title" onclick={(e) => e.target === dialog && dialog.close()}>
  <div class="content">
    <div class="head">
      <h2 id="settings-title">Settings</h2>
      <button class="close" aria-label="Close" title="Close" onclick={() => dialog.close()}>✕</button>
    </div>
    <div class="body">
      <section>
        <h3>Animations</h3>
        <div class="levels" role="group" aria-label="Animations">
          {#each MOTIONS as level (level.id)}
            <button class={{ on: motion.level === level.id }} aria-pressed={motion.level === level.id} disabled={!gpu.on} onclick={() => setMotion(level.id)}>{level.name}</button>
          {/each}
        </div>
        <small>{MOTIONS.find((m) => m.id === motion.level)!.text}</small>
        {#if !gpu.on}
          <small>Hardware acceleration is off in your browser, so only Minimal is available. Turn it on there and restart the browser.</small>
          <button onclick={() => overrule(true)} title="The game may run very slowly">Try the effects anyway</button>
        {:else if gpu.overruled}
          <small>No graphics card was found, the effects are forced on.</small>
          <button onclick={() => overrule(false)}>Stop forcing them</button>
        {/if}
        <b>Frame limit</b>
        <div class="levels limits" role="group" aria-label="Frame limit">
          {#each LIMITS as rate (rate)}
            <button class={{ on: fps.limit === rate }} aria-pressed={fps.limit === rate} onclick={() => limit(rate)}>{rate || 'Unlimited'}</button>
          {/each}
        </div>
        <label>
          <input type="checkbox" checked={fps.shown} onchange={(e) => setFpsShown(e.currentTarget.checked)} />
          <span><b>Show FPS</b><small>Frames per second, in the bottom left corner.</small></span>
        </label>
      </section>
      <section>
        <h3>Sound</h3>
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
                style:--fill="{Math.round(volumes[channel.id] * 100)}%"
                oninput={(e) => slide(channel.id, Number(e.currentTarget.value) / 100)}
                onchange={() => play(SAMPLES[channel.id])}
              />
              <span>{Math.round(volumes[channel.id] * 100)}%</span>
            </div>
          </div>
        {/each}
      </section>
      <section>
        <h3>Save</h3>
        <small>Your progress is saved in this browser.</small>
        <div class="buttons">
          <button onclick={() => choose(onexport)}>Export save</button>
          <button onclick={() => choose(onimport)}>Import save</button>
        </div>
        <button class="danger" onclick={() => choose(onreset)}>Reset progress</button>
      </section>
    </div>
  </div>
</dialog>

<style>
  .gearbutton { display: flex; padding: 0.35rem 0.5rem; }
  svg { width: 1.3rem; height: 1.3rem; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
  dialog { padding: 0; width: min(24rem, 92vw); background: #0a0f1f; color: var(--text); border: 1px solid var(--accent); border-radius: 10px; box-shadow: 0 10px 40px #000c; }
  dialog::backdrop { background: #0009; }
  .content { display: flex; flex-direction: column; gap: 0.8rem; padding: 1.2rem; max-height: 85vh; box-sizing: border-box; }
  .body { display: flex; flex-direction: column; gap: 1.2rem; min-height: 0; overflow: auto; }
  section { display: flex; flex-direction: column; gap: 0.7rem; }
  h2, h3 { margin: 0; }
  .head { display: flex; justify-content: space-between; align-items: center; gap: 1rem; }
  .close { width: 2.2rem; height: 2.2rem; padding: 0; line-height: 1; }
  h3 { color: var(--accent); font-size: 1rem; border-bottom: 1px solid var(--line); padding-bottom: 0.3rem; }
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
  .buttons { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }
  .levels { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 0.5rem; }
  .levels .on { background: var(--accent); border-color: var(--accent); color: var(--bg); }
  .limits { grid-template-columns: repeat(4, 1fr) auto; }
  .danger { color: #ff6b7d; border-color: #c2455a; }
</style>
