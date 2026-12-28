<!-- The way of a raid as a strip of old map: walked from the foot up to the gate, the trodden part traced in red. -->
<script lang="ts">
  import type { RaidRun } from '../game/raid';
  import { noise } from './biomes';
  import { motion } from './motion.svelte';
  import RoomIcon from './RoomIcon.svelte';
  import { MAPS } from './raidMaps';

  /** `onflee`: giving the raid up, written below the start of the way, back down where one came from. */
  let { run, onflee }: { run: RaidRun; onflee?: () => void } = $props();

  const NAMES = { monster: 'Monster', event: 'Event', shop: 'Trader', shady: 'Shady trader', campfire: 'Campfire', boss: 'Gatekeeper' };
  const ICONS = { monster: 'monster', event: 'event', shop: 'shop', shady: 'shady', campfire: 'campfire', boss: 'boss' } as const;

  // Places are percentages of the sheet. The way winds upward, as if drawn by hand; -1 is where it begins.
  const y = (i: number) => (i < 0 ? 91.5 : 88 - (i / (run.steps.length - 1)) * 81.5);
  // From side to side and back every six steps, so that the stops have room between them.
  const x = (i: number) => 50 + (Math.abs((((i + 1.5 + run.raid) % 6) + 6) % 6 - 3) / 1.5 - 1) * 23 + (noise(i + 2, 5) - 0.5) * 5;
  /** One stretch of the way, from the step before to this one, bent a little. */
  const stretch = (i: number) => `Q${(x(i - 1) + x(i)) / 2 + (noise(i + 2, 9) - 0.5) * 8} ${(y(i - 1) + y(i)) / 2} ${x(i)} ${y(i)}`;
  const trail = (to: number) => `M${x(-1)} ${y(-1)}` + Array.from({ length: to + 1 }, (_, i) => stretch(i)).join('');

  let whole = $derived(trail(run.steps.length - 1));
  let walked = $derived(trail(run.at));
  /** Each landmark stands on the side the way has swung away from at its height. */
  let landmarks = $derived((MAPS[run.raid] ?? []).map((mark) => {
    const near = Math.max(0, Math.min(run.steps.length - 1, Math.round(((88 - mark.y) / 81.5) * (run.steps.length - 1))));
    return { ...mark, x: x(near) > 50 ? 15 : 85 };
  }));
  /** The fires are counted as the days of the journey. */
  let camps = $derived(run.steps.flatMap((step, i) => (step === 'campfire' ? [i] : [])));
  /** What lies ahead is not known, but for the fires and the end. */
  const known = (i: number) => i <= run.at || run.steps[i] === 'campfire' || run.steps[i] === 'boss';

  // The torn edge of the sheet: ragged all round, with a few deeper rips.
  const torn = (() => {
    const edge: string[] = [];
    // Uneven but not toothed: a slow waver, a little fray, and here and there a rip.
    const wobble = (i: number, side: number, much: number) =>
      +(much * (0.5 + 0.35 * Math.sin(i * 0.55 + side) * noise(i >> 2, side + 20) + 0.25 * noise(i, side)) + (noise(i, side + 40) > 0.93 ? much * 1.4 : 0)).toFixed(2);
    for (let i = 0; i <= 12; i++) edge.push(`${(i / 12) * 100}% ${wobble(i, 11, 0.7)}%`);
    for (let i = 1; i <= 60; i++) edge.push(`${100 - wobble(i, 12, 4)}% ${i / 0.6}%`);
    for (let i = 11; i >= 0; i--) edge.push(`${(i / 12) * 100}% ${100 - wobble(i, 13, 0.7)}%`);
    for (let i = 59; i > 0; i--) edge.push(`${wobble(i, 14, 4)}% ${i / 0.6}%`);
    return `polygon(${edge.join(',')})`;
  })();
</script>

<div class={['map', { lively: motion.level === 'full' }]} aria-label="The way to the gate" role="group">
  <div class="paper" style:clip-path={torn}></div>
  <svg class="trails" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <path class="ahead" d={whole} />
    {#if run.at >= 0}<path class="walked" d={walked} />{/if}
  </svg>
  {#each landmarks as mark, i (i)}
    <div class="landmark" style:left="{mark.x}%" style:top="{mark.y}%">
      <svg viewBox="0 0 24 24" style:width="{mark.size}rem" style:height="{mark.size}rem" aria-hidden="true"><path d={mark.d} /></svg>
      {#if mark.name}<small>{mark.name}</small>{/if}
    </div>
  {/each}
  {#each run.steps as step, i (i)}
    <span class={['step', `k-${step}`, { done: i < run.at, here: i === run.at, dot: !known(i) }]} style:left="{x(i)}%" style:top="{y(i)}%" title={known(i) ? NAMES[step] : 'Unknown'}>
      {#if known(i)}<RoomIcon kind={ICONS[step]} />{/if}
    </span>
  {/each}
  <!-- Noted beside each fire, toward the middle of the sheet. -->
  {#each camps as i, day (i)}
    <small class={['camp', { leftward: x(i) > 50 }]} style:left="{x(i)}%" style:top="{y(i)}%">Camp Day {day + 1}</small>
  {/each}
  {#if onflee}
    <button class="flee" onclick={onflee}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c-2 4 2 7 0 11M12 21l-6-8M12 21l7-7.5M12 21V13" /></svg>
      Give up
    </button>
  {/if}
  {#key run.at}
    <!-- At a fire its note is in the way, so the word goes to the other side. -->
    <div class={['you', { leftward: x(run.at) > 50 !== (run.steps[run.at] === 'campfire'), low: run.at < 6 }]} style:left="{x(run.at)}%" style:top="{y(run.at)}%">
      <svg viewBox="0 0 40 34" aria-hidden="true"><path pathLength="1" d="M31 7C24 1 9 2 5 11S8 30 20 31s18-7 16-16S24 2 13 5" /></svg>
      <b>You Are Here</b>
    </div>
  {/key}
</div>

<style>
  .map {
    --ink: #341f0c;
    --red: #a5180f;
    position: relative; isolation: isolate; height: 100%; container-type: size; color: var(--ink); text-shadow: none;
    /* A hand with a quill: what the system has of handwriting. */
    font-family: 'Ink Free', 'Segoe Print', 'Bradley Hand', cursive;
    /* The pen is pressed a little harder: these hands are thin on their own. */
    -webkit-text-stroke: 0.035em currentColor;
    filter: drop-shadow(0 6px 10px #000b);
  }
  /* Old paper, much handled: folds, water stains, a mug's ring, burns, grime and scorched edges. */
  .paper {
    position: absolute; inset: 0; z-index: -1;
    background:
      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.28 0 0 0 0 0.16 0 0 0 0 0.05 0 0 0 0.95 -0.22'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23g)'/%3E%3C/svg%3E"),
      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='160'%3E%3Cfilter id='b'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.018 0.03' numOctaves='4' seed='7' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.3 0 0 0 0 0.17 0 0 0 0 0.04 0 0 0 2.6 -1.2'/%3E%3C/filter%3E%3Crect width='600' height='160' filter='url(%23b)'/%3E%3C/svg%3E"),
      /* The folds: a shadow and the worn light beside it. */
      linear-gradient(180deg, #0000 calc(33% - 9px), #5c3a1455 33%, #fff0c866 calc(33% + 2px), #0000 calc(33% + 10px)),
      linear-gradient(180deg, #0000 calc(67% - 9px), #fff0c855 calc(67% - 2px), #5c3a1460 67%, #0000 calc(67% + 9px)),
      linear-gradient(90deg, #0000 48%, #5c3a1426 50%, #fff0c833 52%, #0000 55%),
      radial-gradient(circle 2.6rem at 79% 80%, #0000 80%, #6b3e1270 86%, #6b3e1238 92%, #0000 100%),
      radial-gradient(ellipse 1.1rem 0.8rem at 29% 74%, #1c0c02 0 30%, #4a240ac0 55%, #0000 100%),
      radial-gradient(ellipse 0.7rem 0.6rem at 61% 18%, #1c0c02e0 0 25%, #5a2c0aa0 60%, #0000 100%),
      radial-gradient(ellipse 9rem 5rem at 0 100%, #2c1404d0, #0000 70%),
      radial-gradient(ellipse 7rem 4rem at 100% 0, #2c1404c0, #0000 70%),
      radial-gradient(ellipse 60% 14% at 100% 53%, #5a2c0a55, #0000 70%),
      radial-gradient(ellipse at center, #d8c08a 35%, #bd9c5e 68%, #876234 90%, #4a2e12 100%);
    box-shadow: inset 0 0 26px 9px #3a2008cc;
  }
  .trails { position: absolute; inset: 0; width: 100%; height: 100%; }
  .trails path { fill: none; stroke-linecap: round; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
  .ahead { stroke: var(--ink); stroke-width: 2; stroke-opacity: 0.6; stroke-dasharray: 6 6; }
  .walked { stroke: var(--red); stroke-width: 3.5; }
  .step, .landmark, .you { position: absolute; transform: translate(-50%, -50%); }
  .step { box-sizing: border-box; width: min(1.4rem, 3cqh); height: min(1.4rem, 3cqh); display: grid; place-items: center; border-radius: 50%; background: #f0dfae; border: 1.5px solid var(--ink); }
  .step :global(svg) { width: 72%; height: 72%; }
  .step.dot { width: min(0.6rem, 1.3cqh); height: min(0.6rem, 1.3cqh); background: #c9ac72; }
  .step.done, .step.here { border-color: var(--red); }
  .step.k-campfire { color: #a5500f; }
  .step.k-boss { width: min(2rem, 4.4cqh); height: min(2rem, 4.4cqh); color: #7d120d; background: #e9c98a; }
    .landmark { display: flex; flex-direction: column; align-items: center; opacity: 1; white-space: nowrap; }
  .landmark svg { fill: none; stroke: var(--ink); stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
  .landmark small { width: 4.6rem; white-space: normal; text-align: center; font-size: 1rem; font-weight: 700; line-height: 1; }
  .camp { position: absolute; translate: 0.95rem -50%; rotate: -4deg; white-space: nowrap; font-size: min(1.15rem, 2.7cqh); font-weight: 700; line-height: 1; text-shadow: 0 0 3px #d8c08a, 0 0 3px #d8c08a, 0 0 5px #d8c08a; pointer-events: none; }
  .camp.leftward { translate: calc(-100% - 0.95rem) -50%; rotate: 3deg; }
  /* Circled by hand in red, with a word beside it. */
  .you { z-index: 1; width: 2.6rem; height: 2.2rem; pointer-events: none; }
  .you svg { width: 100%; height: 100%; overflow: visible; }
  .you path { fill: none; stroke: var(--red); stroke-width: 2.4; stroke-linecap: round; }
  .you b { position: absolute; top: 50%; left: 100%; translate: 0 -50%; rotate: -5deg; width: min-content; line-height: 1; text-align: center; font-size: 1.1rem; font-weight: 700; color: var(--red); text-shadow: 0 0 4px #f0dfae, 0 0 4px #f0dfae, 0 0 6px #f0dfae; }
  .you.leftward b { left: auto; right: 100%; }
  /* At the foot of the sheet the word moves up, clear of "Give up". */
  .you.leftward.low b { top: -30%; }
  .lively .you path { stroke-dasharray: 1; animation: circle 0.7s ease-out both; }
  @keyframes circle { from { stroke-dashoffset: 1; } }
  /* Scrawled at the foot of the sheet, with an arrow that points the way back out. */
  .flee { position: absolute; bottom: 2.2%; left: 28%; translate: -50% 0; rotate: -9deg; display: flex; flex-direction: column-reverse; align-items: center; padding: 0 0.6rem; background: none; border: 0; min-height: 0; color: var(--red); font: inherit; font-size: min(1.9rem, 4.6cqh); font-weight: 700; line-height: 1; white-space: nowrap; cursor: pointer; }
  .flee svg { width: min(2.8rem, 6.4cqh); height: min(2.8rem, 6.4cqh); fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
  .flee:hover { color: #e0180c; scale: 1.08; }
</style>
