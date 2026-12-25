// Whether the frame rate is shown. Set in the settings and kept in this browser; off unless asked for.

const KEY = 'skyspire-fps';

export const fps = $state({ shown: localStorage.getItem(KEY) === 'on' });

export function setFpsShown(shown: boolean): void {
  fps.shown = shown;
  localStorage.setItem(KEY, shown ? 'on' : 'off');
}
