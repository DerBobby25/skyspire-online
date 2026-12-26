import { mount } from 'svelte';
import { loadGame } from './game/save';
import App from './ui/App.svelte';
import { loadAll } from './ui/preload';
import './ui/app.css';
import './ui/motion.css';

// The loading screen is part of index.html, so that it shows before any of this has arrived.
const screen = document.getElementById('loading')!;
const bar = screen.querySelector<HTMLElement>('[role="progressbar"]')!;

void loadAll(loadGame(), (share) => {
  bar.style.setProperty('--share', String(share));
  bar.setAttribute('aria-valuenow', String(Math.round(share * 100)));
}).then(() => {
  // The game starts only now: nothing of it runs behind the loading screen.
  mount(App, { target: document.getElementById('app')! });
  screen.remove();
});
