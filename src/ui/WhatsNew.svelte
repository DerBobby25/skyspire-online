<!--
  What versions brought. Before the game it opens by itself for a save from an older version, telling of everything
  since the player last had the news; the button beside the help shows the notes of all versions at any time.
-->
<script lang="ts">
  import { allNews, newsSince } from '../game/news';
  import { APP_VERSION } from '../game/version';

  let { seen, button = true, onseen }: {
    /** The version whose news the player has last had. */
    seen: string;
    /** Whether the button that opens it stands on the page. Without one it only tells what has not been read. */
    button?: boolean;
    onseen: () => void;
  } = $props();

  let dialog: HTMLDialogElement;
  let body: HTMLDivElement;
  let unread = $derived(newsSince(seen, APP_VERSION));
  let asked = $state(false);
  let releases = $derived(asked || !unread.length ? allNews(APP_VERSION) : unread);

  function show() {
    dialog.showModal();
    body.scrollTop = 0;
  }

  function open() {
    asked = true;
    show();
  }

  $effect(() => {
    if (!button && !dialog.open) show();
  });

  function closed() {
    asked = false;
    // Also after a look by button, or a later dialog would tell of the same again.
    onseen();
  }
</script>

{#if button}
  <button class="news" aria-label="What's new" title="What's new" onclick={open}>
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2l2.6 6.4L21 11l-6.4 2.6L12 20l-2.6-6.4L3 11l6.4-2.6z M19 17v5 M16.5 19.5h5" />
    </svg>
  </button>
{/if}

<dialog bind:this={dialog} aria-labelledby="news-title" onclose={closed} onclick={(e) => e.target === dialog && dialog.close()}>
  <div class="content">
    <h2 id="news-title">
      What's new
      <!-- Only for what has not been read: looked up by button, the number would say nothing. -->
      {#if !asked && unread.length > 1}<span class="badge" title="{releases.length} updates in these notes">{releases.length}</span>{/if}
    </h2>
    <div class="body" bind:this={body}>
      {#each releases as release (release.version)}
        <h3>{release.title} <small>v{release.version}</small></h3>
        {#each release.sections as section (section.heading)}
          <h4>{section.heading}</h4>
          <ul>
            {#each section.items as item (item)}<li>{item}</li>{/each}
          </ul>
        {/each}
      {/each}
    </div>
    <div class="buttons"><button class="primary" onclick={() => dialog.close()}>Got it</button></div>
  </div>
</dialog>

<style>
  /* The size of the buttons beside it. */
  .news { display: flex; align-items: center; justify-content: center; width: 39px; height: 34px; padding: 0; }
  svg { width: 1.3rem; height: 1.3rem; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
  dialog { padding: 0; width: min(36rem, 92vw); background: #0a0f1f; color: var(--text); border: 1px solid var(--accent); border-radius: 10px; box-shadow: 0 10px 40px #000c; }
  dialog::backdrop { background: #000b; }
  .content { display: flex; flex-direction: column; gap: 0.8rem; padding: 1.2rem; max-height: 85vh; box-sizing: border-box; }
  .body { overflow: auto; padding-right: 0.5rem; line-height: 1.35; }
  h2, h3, h4 { margin: 0; }
  h2 { display: flex; align-items: center; gap: 0.6rem; }
  /* The tag of the counts in the header. */
  .badge { min-width: 1.7rem; padding: 0 0.3rem; border-radius: 0.7rem; background: var(--gold); color: #1a1200; font-size: 0.75rem; font-weight: 800; text-align: center; }
  h3 { margin-top: 0.4rem; color: var(--gold); font-size: 1.15rem; }
  h3 small { color: var(--muted); font-size: 0.85rem; }
  h4 { margin-top: 0.8rem; color: var(--accent); font-size: 1rem; }
  ul { margin: 0.3rem 0 0; padding-left: 1.2rem; }
  li { margin: 0.2rem 0; }
  .buttons { display: flex; justify-content: flex-end; }
  .primary { background: var(--accent); color: var(--bg); font-weight: 600; }
</style>
