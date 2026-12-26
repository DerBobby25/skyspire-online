// Whether the graphics card draws for the browser. Without it the game stands still (see motion.svelte.ts) and the
// scenes are painted on a plain 2D canvas. The player can overrule the answer, should it be wrong for them.

const OVERRIDE = 'skyspire-gpu';

/** Renderers that only pretend to be a graphics card. */
const IMITATION = /swiftshader|llvmpipe|softpipe|basic render|software/i;

function detect(): boolean {
  // For trying out what such a player sees.
  if (new URLSearchParams(location.search).has('nogpu')) return false;
  const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
  if (!gl) return false;
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return !IMITATION.test(name);
}

const found = detect();
const overruled = localStorage.getItem(OVERRIDE) === 'on';

export const gpu = {
  /** What the browser was found to offer. */
  found,
  /** The player wants the effects although none was found. */
  overruled: !found && overruled,
  /** Whether the game is drawn as with a graphics card. */
  on: found || overruled,
};

/** Takes effect by loading the page anew. */
export function overrule(on: boolean): void {
  if (on) localStorage.setItem(OVERRIDE, 'on');
  else localStorage.removeItem(OVERRIDE);
  location.reload();
}
