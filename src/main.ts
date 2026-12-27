import { mount, unmount } from 'svelte';
import { newsSince } from './game/news';
import { loadGame } from './game/save';
import { APP_VERSION, isOutdated } from './game/version';
import App from './ui/App.svelte';
import { lastNews } from './ui/newsSeen';
import Prelude from './ui/Prelude.svelte';
import { loadAll, paintHero } from './ui/preload';
import './ui/app.css';
import './ui/pixel.css';
import './ui/motion.css';

// The loading screen is part of index.html, so that it shows before any of this has arrived.
const screen = document.getElementById('loading')!;
const bar = screen.querySelector<HTMLElement>('[role="progressbar"]')!;
const told = screen.querySelector('output')!;
// Set by index.html: the loading screen's own pictures come first, and it is shown once they are there.
const shown = (window as { loadingShown?: Promise<void> }).loadingShown ?? Promise.resolve();

/** Settles what comes before the game, on the loading screen's picture, its bar gone. */
async function prelude(): Promise<void> {
  // First of all: saving the game moves it on to this version.
  const seen = lastNews();
  const unread = newsSince(seen, APP_VERSION).length > 0;
  const save = loadGame();
  if (!isOutdated(save.appVersion) && !unread && save.name) return;
  screen.classList.add('waiting');
  await new Promise<void>((done) => {
    const dialogs = mount(Prelude, {
      target: document.getElementById('app')!,
      props: { seen, unread, ondone: () => void unmount(dialogs).then(done) },
    });
  });
  await paintHero(loadGame());
}

void shown.then(() => loadAll(loadGame(), (share) => {
  bar.style.setProperty('--share', String(share));
  bar.setAttribute('aria-valuenow', String(Math.round(share * 100)));
  told.textContent = `${Math.round(share * 100)}%`;
})).then(prelude).then(() => {
  // The game starts only now, still behind the loading screen, which goes once every tab has been drawn.
  mount(App, { target: document.getElementById('app')!, props: { onready: () => screen.remove() } });
});
