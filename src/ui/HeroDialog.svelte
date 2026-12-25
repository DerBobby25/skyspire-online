<!--
  Who the hero is: name, face and hair. It opens by itself while the save has no name (a new game, or
  one from before names) and can be reopened later to change things.
-->
<script lang="ts">
  import type { GearId } from '../game/gear';
  import { FACES, HAIRSTYLES, HAIR_COLORS, LOOK_SIZES, SKINS, type Look } from '../game/look';
  import { NAME_LENGTH } from '../game/state';
  import HeroPortrait from './HeroPortrait.svelte';

  let { name, held, look, gear, editing = $bindable(), onsave }: {
    name: string;
    /** Another dialog comes first, so this one does not open by itself yet. */
    held: boolean;
    look: Look;
    gear: Record<GearId, number>;
    editing: boolean;
    onsave: (name: string, look: Look) => void;
  } = $props();

  let dialog: HTMLDialogElement;
  let value = $state('');
  let draft = $state<Look>({ skin: 0, face: 0, hair: 0, hairColor: 0 });

  /** A hero without a name has to be made before the game goes on. */
  let required = $derived(!name && !held);
  let wanted = $derived(required || editing);

  $effect(() => {
    if (wanted && !dialog.open) {
      // Read once when opening: the game keeps updating underneath.
      value = name;
      draft = { ...look };
      dialog.showModal();
    } else if (!wanted && dialog.open) dialog.close();
  });

  const step = (key: keyof Look, by: number) => (draft[key] = (draft[key] + by + LOOK_SIZES[key]) % LOOK_SIZES[key]);

  function shuffle() {
    for (const key of Object.keys(LOOK_SIZES) as (keyof Look)[]) draft[key] = Math.floor(Math.random() * LOOK_SIZES[key]);
  }

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (!value.trim()) return;
    onsave(value.trim().slice(0, NAME_LENGTH), { ...draft });
    editing = false;
  }
</script>

<dialog
  bind:this={dialog}
  aria-labelledby="hero-title"
  oncancel={(e) => required && e.preventDefault()}
  onclose={() => (required ? dialog.showModal() : (editing = false))}
>
  <form onsubmit={submit}>
    <h2 id="hero-title">{required ? 'Who are you, climber?' : 'Change your hero'}</h2>
    <div class="columns">
      <div class="preview">
        <HeroPortrait {gear} look={draft} />
      </div>
      <div class="options">
        <!-- svelte-ignore a11y_autofocus -->
        <input bind:value maxlength={NAME_LENGTH} placeholder="Your name" aria-label="Your name" autocomplete="off" spellcheck="false" autofocus />

        {#each [['face', 'Face', FACES], ['hair', 'Hairstyle', HAIRSTYLES]] as const as [key, label, names] (key)}
          <div class="row" role="group" aria-label={label}>
            <span>{label}</span>
            <button type="button" aria-label="Previous {label.toLowerCase()}" onclick={() => step(key, -1)}>◀</button>
            <b aria-live="polite">{names[draft[key]]}</b>
            <button type="button" aria-label="Next {label.toLowerCase()}" onclick={() => step(key, 1)}>▶</button>
          </div>
        {/each}

        {#each [['hairColor', 'Hair colour', HAIR_COLORS], ['skin', 'Skin', SKINS]] as const as [key, label, colors] (key)}
          <div class="swatches" role="radiogroup" aria-label={label}>
            <span>{label}</span>
            {#each colors as color, i (color)}
              <button type="button" role="radio" aria-checked={draft[key] === i} aria-label="{label} {i + 1}" style:background={color} onclick={() => (draft[key] = i)}></button>
            {/each}
          </div>
        {/each}

        <button type="button" onclick={shuffle}>Random look</button>
      </div>
    </div>
    <div class="actions">
      {#if !required}<button type="button" onclick={() => (editing = false)}>Cancel</button>{/if}
      <button class="confirm" disabled={!value.trim()}>{required ? 'Enter the tower' : 'Save'}</button>
    </div>
  </form>
</dialog>

<style>
  dialog { padding: 0; width: min(36rem, 94vw); background: #0a0f1f; color: var(--text); border: 1px solid var(--accent); border-radius: 10px; box-shadow: 0 10px 40px #000c; }
  dialog::backdrop { background: #000b; }
  form { display: flex; flex-direction: column; gap: 1rem; padding: 1.2rem; }
  h2 { margin: 0; font-size: 1.2rem; }
  .columns { display: grid; grid-template-columns: 12rem minmax(0, 1fr); gap: 1rem; }
  .preview { min-height: 17rem; background: radial-gradient(ellipse at 50% 60%, #24325c, #0e142a); border: 1px solid var(--line); border-radius: 8px; padding: 0.5rem; }
  .options { display: flex; flex-direction: column; gap: 0.7rem; }
  input { font: inherit; padding: 0.5rem 0.7rem; background: #141c33; color: var(--text); border: 1px solid var(--line); border-radius: 6px; }
  input:focus { outline: 2px solid var(--accent); }
  .row { display: grid; grid-template-columns: 5.5rem auto 1fr auto; align-items: center; gap: 0.4rem; }
  .row b { text-align: center; }
  .row button { padding: 0.25rem 0.6rem; }
  .swatches { display: flex; flex-wrap: wrap; align-items: center; gap: 0.35rem; }
  .swatches span { width: 100%; }
  .swatches button { width: 1.6rem; height: 1.6rem; padding: 0; border-radius: 50%; border: 2px solid #0b1020; }
  .swatches button[aria-checked='true'] { outline: 2px solid var(--accent); outline-offset: 1px; }
  span { color: var(--muted); font-size: 0.85rem; }
  .actions { display: flex; justify-content: flex-end; gap: 0.6rem; }
  .confirm { flex: 1; }
</style>
