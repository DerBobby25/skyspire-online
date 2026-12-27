// Which news the player has had. Kept apart from the save and settled before anything saves the game, which moves the
// save on to this version whether or not the news has been read.
import { APP_VERSION } from '../game/version';

const NEWS_SEEN = 'skyspire-news-seen';

export function lastNews(): string {
  const stored = localStorage.getItem(NEWS_SEEN);
  if (stored !== null) return stored;
  let played = APP_VERSION;
  try {
    const save = localStorage.getItem('skyspire-save');
    // Saves from before versions have none; someone new has nothing to catch up on.
    if (save) played = String(JSON.parse(save).appVersion ?? '');
  } catch {
    // A damaged save is dealt with by loading it.
  }
  localStorage.setItem(NEWS_SEEN, played);
  return played;
}

export const sawNews = (): void => localStorage.setItem(NEWS_SEEN, APP_VERSION);
