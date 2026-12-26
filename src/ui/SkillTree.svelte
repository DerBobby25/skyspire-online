<!-- The skill tree over the whole page: a large drawing to zoom and drag around in. -->
<script lang="ts">
  import SkillIcon from './SkillIcon.svelte';
  import { canLearn, learn, respec, selectBuild, skillPoints } from '../game/engine';
  import { format } from '../game/format';
  import { bonusRanks } from '../game/relics';
  import { BOARD, LABELS, SKILLS, isOpen, keystones, nextCost, pointsSpent, ranksToPass, skillDef, type SkillDef } from '../game/skills';
  import type { GameState } from '../game/state';

  let { view, act }: { view: GameState; act: (action: (s: GameState) => unknown) => void } = $props();

  const KINDS = { small: '', notable: 'Great skill', art: 'Sword art', keystone: 'Keystone', bridge: 'Bridge', endless: 'Endless' };
  const MAX_ZOOM = 3;

  type Spot = { x: number; y: number };
  /** Every connection, from a parent (or the core) to the node it opens. */
  const links: { from: Spot; to: SkillDef; parent?: string }[] = SKILLS.flatMap((def) =>
    def.parents.length
      ? def.parents.map((id): { from: Spot; to: SkillDef; parent?: string } => ({ from: skillDef(id)!, to: def, parent: id }))
      : [{ from: BOARD.core, to: def, parent: undefined }],
  );

  let width = $state(0);
  let height = $state(0);
  /** Zoom 0 stands for "fit the whole tree". It opens closer, so the nodes can be read. */
  let zoom = $state(0.75);
  /** The board point in the middle of the window. */
  let centre = $state<Spot>({ ...BOARD.core });
  let hovered = $state<string | null>(null);

  const fit = $derived(Math.min(width / BOARD.width, height / BOARD.height) || 0.4);
  const scale = $derived(zoom || fit);
  const left = $derived(width / 2 - centre.x * scale);
  const top = $derived(height / 2 - centre.y * scale);

  function zoomTo(next: number, at: Spot) {
    // Further out than "fit", so there is room around the tree.
    next = Math.min(MAX_ZOOM, Math.max(fit * 0.6, next));
    // The point under the mouse stays where it is.
    const board = { x: (at.x - left) / scale, y: (at.y - top) / scale };
    centre = { x: board.x + (width / 2 - at.x) / next, y: board.y + (height / 2 - at.y) / next };
    zoom = next;
  }

  const zoomStep = (factor: number) => zoomTo(scale * factor, { x: width / 2, y: height / 2 });
  /** Keeps a part of the tree in view, however far it is dragged. */
  const within = (value: number, size: number) => Math.min(size, Math.max(0, value));

  function reset() {
    zoom = 0;
    centre = { ...BOARD.core };
  }

  function wheel(node: HTMLElement) {
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const box = node.getBoundingClientRect();
      zoomTo(scale * Math.exp(-e.deltaY * 0.0025), { x: e.clientX - box.left, y: e.clientY - box.top });
    };
    // Not passive, so the page does not scroll along.
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => node.removeEventListener('wheel', onWheel);
  }

  let drag: { x: number; y: number; from: Spot; moved: boolean } | null = null;
  function down(e: PointerEvent) {
    if (e.button === 0) drag = { x: e.clientX, y: e.clientY, from: { ...centre }, moved: false };
  }
  function move(e: PointerEvent) {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    drag.moved = true;
    centre = { x: within(drag.from.x - dx / scale, BOARD.width), y: within(drag.from.y - dy / scale, BOARD.height) };
  }
  /** A drag that ends on a node must not buy it. */
  let swallow = false;
  function up() {
    swallow = drag?.moved ?? false;
    drag = null;
    setTimeout(() => (swallow = false));
  }

  const rankOf = (id: string) => view.skills[id] ?? 0;
  const passed = (id: string | undefined) => !id || rankOf(id) >= ranksToPass(skillDef(id)!);
  const names = (def: SkillDef) => def.parents.map((id) => `${ranksToPass(skillDef(id)!)} in ${skillDef(id)!.name.replace('Art: ', '')}`).join(' or ');
  const tip = $derived(hovered ? skillDef(hovered) : undefined);
</script>

<svelte:window onpointerup={up} onpointermove={move} />

<div class="bar">
  <div class="builds" role="group" aria-label="Builds">
    {#each view.builds as _, i}
      <button class={{ active: view.activeBuild === i }} aria-pressed={view.activeBuild === i} onclick={() => act((s) => selectBuild(s, i))}>
        Build {i + 1}
      </button>
    {/each}
  </div>
  <span><b class="points">{format(skillPoints(view))} skill points</b> <small>{format(pointsSpent(view.skills))} spent · Shift-click learns 10</small></span>
  <button onclick={() => act(respec)}>Reset (free)</button>
  <div class="zoom" role="group" aria-label="Zoom">
    <button aria-label="Zoom out" onclick={() => zoomStep(1 / 1.4)}>−</button>
    <button onclick={reset}>Whole tree</button>
    <button aria-label="Zoom in" onclick={() => zoomStep(1.4)}>+</button>
  </div>
  <small>Scroll to zoom, drag to move</small>
</div>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="window" bind:clientWidth={width} bind:clientHeight={height} {@attach wheel} onpointerdown={down}>
  <div class="board" style:width="{BOARD.width}px" style:height="{BOARD.height}px" style:transform="translate({left}px, {top}px) scale({scale})">
    <svg viewBox="0 0 {BOARD.width} {BOARD.height}" aria-hidden="true">
      {#each links as link}
        {const lit = $derived(passed(link.parent))}
        <line
          class={[link.to.branch, link.to.kind, { lit, taken: lit && rankOf(link.to.id) > 0 }]}
          x1={link.from.x} y1={link.from.y} x2={link.to.x} y2={link.to.y}
        />
      {/each}
      <circle class="core" cx={BOARD.core.x} cy={BOARD.core.y} r="38" />
      <path class="core-mark" d="M{BOARD.core.x} {BOARD.core.y - 22}l22 22-22 22-22-22z" />
    </svg>

    {#each LABELS as label}
      <span class={['label', label.branch]} style:left="{label.x}px" style:top="{label.y}px">{label.text}</span>
    {/each}

    {#each SKILLS as def (def.id)}
      {const rank = $derived(rankOf(def.id))}
      {const open = $derived(isOpen(view.skills, def))}
      {const able = $derived(canLearn(view, def.id))}
      {const bonus = $derived(bonusRanks(view.equipped, view.skills, def.id))}
      <div class={['node', def.branch, def.kind, { open, able, learned: rank > 0, full: rank >= def.max, second: def.tier === 2 }]} style:left="{def.x}px" style:top="{def.y}px">
        <!-- Not `disabled`, so that locked nodes can still be read. -->
        <button
          aria-disabled={!able}
          aria-label="{def.name}, rank {rank}"
          onclick={(e) => !swallow && act((s) => learn(s, def.id, e.shiftKey ? 10 : 1))}
          onpointerenter={() => (hovered = def.id)}
          onpointerleave={() => (hovered = null)}
          onfocus={() => (hovered = def.id)}
          onblur={() => (hovered = null)}
        >
          <SkillIcon id={def.id} />
        </button>
        <span class="count">
          {#if def.max > 1}{rank}{def.max === Infinity ? '' : `/${def.max}`}{/if}
          {#if bonus}<span class="bonus">+{bonus}</span>{/if}
        </span>
      </div>
    {/each}
  </div>

  {#if tip}
    {const x = $derived(left + tip.x * scale)}
    {const y = $derived(top + tip.y * scale)}
    {const rank = $derived(rankOf(tip.id))}
    <!-- Outside the board, so it stays readable however far out the view is. -->
    <div
      class={['tip', tip.branch, tip.kind]}
      role="tooltip"
      style:left="{Math.min(width - 248, Math.max(8, x - 120))}px"
      style:top={y > height / 2 ? 'auto' : `${y + 40 * scale + 14}px`}
      style:bottom={y > height / 2 ? `${height - y + 40 * scale + 8}px` : 'auto'}
    >
      <b>{tip.name}</b>
      {#if KINDS[tip.kind]}<i>{KINDS[tip.kind]}</i>{/if}
      <p>{tip.effect}{tip.max > 1 ? ' per rank' : ''}.</p>
      {#if rank < tip.max}<span class="cost">Costs {nextCost(view.skills, tip)} SP{tip.tier && keystones(view.skills, tip.tier) ? ' (dearer for every keystone of this kind you hold)' : ''}</span>{/if}
      {#if !isOpen(view.skills, tip)}<span class="need">Needs {names(tip)}.</span>{/if}
      {#if bonusRanks(view.equipped, view.skills, tip.id)}<span class="bonus">+{bonusRanks(view.equipped, view.skills, tip.id)} from relics.</span>{/if}
    </div>
  {/if}
</div>

<style>
  .bar { display: flex; justify-content: center; align-items: center; gap: 1.2rem; flex-wrap: wrap; }
  .builds, .zoom { display: flex; gap: 0.3rem; }
  .zoom button { min-width: 2.2rem; }
  .active { background: var(--accent); color: var(--bg); font-weight: 600; border-color: var(--accent); }
  .points { color: var(--accent); font-size: 1.1rem; }
  small { color: var(--muted); }
  .window { position: relative; height: calc(100vh - 10rem); min-height: 24rem; overflow: hidden; cursor: grab; touch-action: none; user-select: none; border: 1px solid var(--line); border-radius: 10px; background: #070b17b0; }
  .window:active { cursor: grabbing; }
  .board { position: absolute; left: 0; top: 0; transform-origin: 0 0; }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; }

  .blade { --c: #ff6b6b; }
  .guard { --c: #4da6ff; }
  .fortune { --c: #ffc53d; }
  .bridge { --c: #b57bff; }

  line { stroke: #3a4568; stroke-width: 5; stroke-linecap: round; }
  line.bridge { stroke-dasharray: 2 14; }
  line.lit { stroke: color-mix(in srgb, var(--c) 45%, #2a3350); }
  line.taken { stroke: var(--c); stroke-width: 8; filter: drop-shadow(0 0 6px var(--c)); }
  .core { fill: #0d1428; stroke: var(--accent); stroke-width: 5; }
  .core-mark { fill: var(--accent); }

  .label { position: absolute; translate: -50% -50%; font-size: 36px; font-weight: 800; letter-spacing: 0.2em; text-transform: uppercase; color: var(--c); opacity: 0.75; text-shadow: 0 2px 4px #000; pointer-events: none; white-space: nowrap; }

  .node { --size: 56px; position: absolute; width: var(--size); height: var(--size); translate: -50% -50%; }
  .node.notable, .node.art { --size: 68px; }
  .node.keystone { --size: 76px; }
  .node.keystone.second { --size: 90px; }
  .node button { width: 100%; height: 100%; padding: 0; display: grid; place-items: center; border-radius: 50%; border: 3px solid #3a4568; background: #0b1020; color: #66739c; }
  .node button :global(svg) { width: 58%; height: 58%; }
  .node.open button { border-color: color-mix(in srgb, var(--c) 55%, #2a3350); color: #c9d3f0; }
  .node.able button { box-shadow: 0 0 0 5px color-mix(in srgb, var(--c) 30%, transparent), 0 0 22px var(--c); }
  /* The brightening is a light layer that fades in: a filter would have every such button drawn anew on every frame. */
  .node.able button { position: relative; }
  .node.able button::after { content: ''; position: absolute; inset: 0; border-radius: inherit; background: #fff; opacity: 0; pointer-events: none; will-change: opacity; animation: ready 1.8s ease-in-out infinite alternate; }
  .node.learned button { border-color: var(--c); background: color-mix(in srgb, var(--c) 35%, #0b1020); color: #fff; }
  .node.full button { background: color-mix(in srgb, var(--c) 60%, #0b1020); border-width: 5px; }
  .node button[aria-disabled='true'] { cursor: default; }
  .node button:hover { filter: brightness(1.35); }
  .node.art button { outline: 3px solid var(--gold); outline-offset: 3px; }
  .node.bridge button { border-style: dashed; }
  /* Keystones are diamonds, with the icon standing upright inside; the stronger ones are framed twice. */
  .node.keystone button { border-radius: 18%; rotate: 45deg; border-width: 4px; }
  .node.keystone.second button { outline: 4px double var(--gold); outline-offset: 5px; }
  .node.keystone button :global(svg) { rotate: -45deg; }
  @keyframes ready { to { opacity: 0.13; } }

  .count { position: absolute; top: calc(100% + 3px); left: 50%; translate: -50% 0; white-space: nowrap; font-size: 15px; font-weight: 700; color: var(--muted); text-shadow: 0 1px 3px #000; pointer-events: none; }
  .keystone .count { top: calc(100% + 16px); }
  .learned .count { color: #fff; }
  .bonus { color: #6ee7a0; }

  .tip {
    position: absolute; z-index: 15; width: 15rem; padding: 0.5rem 0.7rem; background: #0a0f1ffa; border: 1px solid var(--c);
    border-radius: 6px; box-shadow: 0 6px 20px #000a; color: var(--muted); font-size: 0.85rem; pointer-events: none;
  }
  .tip b, .tip i, .tip span { display: block; }
  .tip p { margin: 0.2rem 0; color: var(--text); }
  .tip b { color: var(--text); font-size: 0.95rem; }
  .tip i { color: var(--c); font-size: 0.75rem; }
  .tip .cost { color: var(--accent); }
  .tip .need { color: #ff8a96; }
  @media (prefers-reduced-motion: reduce) { .node.able button { animation: none; } }
</style>
