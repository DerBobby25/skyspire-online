<!--
  What is settled before the game starts, over the picture of the loading screen: what is new since the last visit, an old
  save and who a new hero is. One after the other; main.ts starts the game once all is done.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import { loadGame, saveGame, serialize } from '../game/save';
  import { newGame } from '../game/state';
  import { APP_VERSION, isIncompatible, isOutdated } from '../game/version';
  import HeroDialog from './HeroDialog.svelte';
  import { sawNews } from './newsSeen';
  import UpdateNotice from './UpdateNotice.svelte';
  import WhatsNew from './WhatsNew.svelte';

  let { seen, unread, ondone }: {
    /** The version whose news the player has last had. */
    seen: string;
    /** Whether there is news since then. */
    unread: boolean;
    ondone: () => void;
  } = $props();

  let game = $state.raw(loadGame());
  let outdated = $state(untrack(() => isOutdated(game.appVersion)));
  let news = $state(untrack(() => unread));
  let editing = $state(false);
  // The notes come first, so that they are read even by someone who then starts over.
  let step = $derived(news ? 'news' : outdated ? 'save' : !game.name ? 'hero' : null);

  $effect(() => {
    if (!step) ondone();
  });

  function exportSave() {
    const text = btoa(serialize(game));
    // A long save may be cut short in the box, so it goes to the clipboard as well.
    void navigator.clipboard?.writeText(text).catch(() => {});
    prompt('Copy your save (it is in your clipboard too):', text);
  }

  function reset() {
    if (!confirm('Delete all progress and start over?')) return;
    // Someone starting over meets everything as it is.
    sawNews();
    game = newGame();
    saveGame(game);
    news = false;
    outdated = false;
  }

  function keep() {
    game.appVersion = APP_VERSION;
    saveGame(game);
    outdated = false;
  }
</script>

{#if step === 'save'}
  <UpdateNotice open incompatible={isIncompatible(game.appVersion)} onexport={exportSave} onreset={reset} onkeep={keep} />
{:else if step === 'news'}
  <WhatsNew
    {seen}
    button={false}
    onseen={() => {
      sawNews();
      news = false;
    }}
  />
{:else if step === 'hero'}
  <HeroDialog
    name=""
    look={game.look}
    gear={game.gear}
    bind:editing
    onsave={(name, look) => {
      game.name = name;
      game.look = look;
      saveGame(game);
      game = loadGame();
    }}
  />
{/if}
