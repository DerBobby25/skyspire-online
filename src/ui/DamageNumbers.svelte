<script lang="ts" module>
  // Floating numbers are what changes most on screen, so Svelte keeps no list of them. Every layer has a fixed set
  // of elements that are used over and over, and only the graphics card moves them: no element is made or removed,
  // and no script runs while a number is on its way.
  import { formatRate } from '../game/format';
  import type { HitEvent } from '../game/state';
  import { glide } from './frames';
  import { motion } from './motion.svelte';

  type Target = HitEvent['target'];
  type Show = (hit: HitEvent) => void;
  const layers: Record<Target, Set<Show>> = { enemy: new Set(), hero: new Set() };

  /** At most one new number of a sort in so many milliseconds. Faster than that nobody can read them. */
  const GAP = { hit: 160, crit: 220, hero: 250, other: 350 };
  /** What has come in since the last number of its sort: the biggest is shown when its turn comes. */
  const queue = new Map<string, { next: number; held: HitEvent | null }>();

  function emit(hit: HitEvent) {
    for (const show of layers[hit.target]) show(hit);
  }

  export function showHits(hits: readonly HitEvent[]): void {
    for (const hit of hits) {
      if (hit.kind === 'relic') continue;
      const key = `${hit.target} ${hit.kind} ${hit.crit}`;
      const gap = hit.kind !== 'damage' ? GAP.other : hit.target === 'hero' ? GAP.hero : hit.crit ? GAP.crit : GAP.hit;
      let turn = queue.get(key);
      if (!turn) queue.set(key, (turn = { next: 0, held: null }));
      const now = performance.now();
      if (turn.held) {
        if (hit.amount.gt(turn.held.amount)) turn.held = hit;
      } else if (now >= turn.next) {
        turn.next = now + gap;
        emit(hit);
      } else {
        turn.held = hit;
        const waiting = turn;
        setTimeout(() => {
          waiting.next = performance.now() + gap;
          emit(waiting.held!);
          waiting.held = null;
        }, turn.next - now);
      }
    }
  }

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  type Way = 'hit' | 'crit' | 'soft';

  /** The way of a number: how it arrives and drifts off. Only what the graphics card can do by itself. */
  function flight(way: Way, tilt: number): [Keyframe[], number] {
    const at = (y: number, scale: number, turn = 0) => `translate(-50%, ${y}px) rotate(${turn}deg) scale(${scale})`;
    // Minimal and reduced: it only rises, or numbers would cover each other.
    if (motion.level !== 'full' || calm.matches) {
      return [[{ transform: at(0, 1), opacity: 1 }, { opacity: 1, offset: 0.65 }, { transform: at(-60, 1), opacity: 0 }], 900];
    }
    // A critical hit comes down from far above its size, squashes, springs back and stands for a moment.
    if (way === 'crit') {
      return [[
        { transform: at(-12, 2.4, tilt * 2), opacity: 0, easing: 'cubic-bezier(0.5, 0, 1, 0.6)' },
        { transform: at(3, 0.82, tilt), opacity: 1, offset: 0.09, easing: 'ease-out' },
        { transform: at(-7, 1.28, tilt), offset: 0.18, easing: 'ease-in-out' },
        { transform: at(-5, 1, tilt), offset: 0.28 },
        { transform: at(-14, 1, tilt), opacity: 1, offset: 0.66, easing: 'ease-in' },
        { transform: at(-64, 0.9, tilt), opacity: 0 },
      ], 1100];
    }
    return [[
      { transform: at(5, way === 'hit' ? 1.45 : 1.2), opacity: 1, easing: 'ease-out' },
      { transform: at(-12, 1), offset: 0.16, easing: 'ease-out' },
      { opacity: 1, offset: 0.6 },
      { transform: at(-56, 0.92), opacity: 0 },
    ], 750];
  }

  /** A set of elements taken in turn; the oldest number makes way for the newest. */
  function pool(layer: HTMLElement, size: number, flash: boolean) {
    const spans = Array.from({ length: size }, () => {
      const span = layer.appendChild(document.createElement('span'));
      const text = span.appendChild(new Text());
      // A white copy on top, which goes at once: the flash of a critical hit.
      const white = flash ? span.appendChild(document.createElement('i')) : null;
      return { span, text, white, running: [] as Animation[] };
    });
    let next = 0;
    return (words: string, look: string, x: number, y: number, way: Way) => {
      const item = spans[next]!;
      next = (next + 1) % size;
      for (const animation of item.running) animation.cancel();
      const { span } = item;
      item.text.data = words;
      if (item.white) item.white.textContent = words;
      span.className = look;
      span.style.left = `${x}%`;
      span.style.setProperty('--y', String(y));
      const [frames, duration] = flight(way, next % 2 ? 4 : -4);
      item.running = [glide(span.animate(frames, { duration }))];
      if (item.white && way === 'crit' && motion.level === 'full' && !calm.matches) {
        item.running.push(glide(item.white.animate([{ opacity: 1 }, { opacity: 1, offset: 0.4 }, { opacity: 0 }], { duration: 220 })));
      }
    };
  }
</script>

<script lang="ts">
  import '@fontsource/jersey-10/latin-400.css';

  let { target }: { target: Target } = $props();

  function mount(layer: HTMLElement) {
    const plain = pool(layer, target === 'enemy' ? 8 : 6, false);
    // Critical hits have their own, so that the many others never push one out early.
    const crits = pool(layer, 6, true);
    /** How many have been shown; heights go by the golden ratio, so that neighbours never form a line. */
    let count = 0;
    const show: Show = (hit) => {
      // Behind another tab nobody sees them, but they would still be animated.
      if (!layer.checkVisibility()) return;
      const words = hit.kind === 'miss' ? 'MISS' : hit.kind === 'overkill' ? `OVERKILL ×${hit.amount.toNumber()}`
        : `${hit.kind === 'heal' ? '+' : hit.target === 'hero' ? '−' : ''}${formatRate(hit.amount)}`;
      const strong = hit.crit && hit.kind === 'damage';
      (strong ? crits : plain)(words, `${hit.target} ${hit.kind}${strong ? ' crit' : ''}`, 35 + Math.random() * 30, (count++ * 0.618) % 1,
        strong ? 'crit' : hit.kind === 'damage' || hit.kind === 'burn' ? 'hit' : 'soft');
    };
    layers[target].add(show);
    return () => {
      layers[target].delete(show);
      layer.replaceChildren();
    };
  }
</script>

<div class="layer" aria-hidden="true" {@attach mount}></div>

<style>
  .layer {
    position: absolute; inset: 0; pointer-events: none;
    /* A pixel font, to go with the art. It has one weight only, so none is made up for it. */
    font-family: 'Jersey 10', system-ui, sans-serif; font-weight: 400;
  }
  /* Out of sight until an animation shows it. The outline is one stroke under the letters, which is far cheaper to
     draw than shadows to every side. All sizes of the numbers are here. */
  .layer :global(span) {
    position: absolute; opacity: 0; white-space: nowrap; line-height: 1;
    -webkit-text-stroke: 0.18em #0a0612; paint-order: stroke fill;
  }
  .layer :global(.enemy) { bottom: calc(2% + var(--y) * 42%); font-size: 2.35rem; color: #fff; z-index: 1; }
  .layer :global(.hero) { bottom: calc(34% + var(--y) * 16%); font-size: 2.1rem; color: #ff4054; }
  /* A critical hit: much bigger, gold, on a deep orange edge. */
  .layer :global(.enemy.crit) { font-size: 3.2rem; color: #ffd23c; text-shadow: 0 0.1em 0 #d0520c, 0 0.19em 0 #0a0612; z-index: 2; }
  .layer :global(.enemy.burn) { color: #ff8a2a; z-index: 1; }
  .layer :global(.hero.heal) { color: #52f08f; }
  .layer :global(.miss) { color: #c4d0ee; font-size: 1.7rem; }
  .layer :global(.enemy.overkill) { bottom: 60%; font-size: 1.7rem; letter-spacing: 0.1em; color: #ff8a3d; }
  .layer :global(i) { position: absolute; inset: 0; opacity: 0; font-style: normal; color: #fff; text-shadow: none; }
</style>
