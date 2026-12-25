<!-- The skill tree over the whole page: nodes on a drawing, joined to the ones that open them. -->
<script lang="ts">
  import SkillIcon from './SkillIcon.svelte';
  import { canLearn, learn, respec, selectBuild, skillPoints } from '../game/engine';
  import { format } from '../game/format';
  import { bonusRanks } from '../game/relics';
  import { BOARD, LABELS, SKILLS, isOpen, keystones, nextCost, pointsSpent, ranksToPass, skillDef, type SkillDef } from '../game/skills';
  import type { GameState } from '../game/state';

  let { view, act }: { view: GameState; act: (action: (s: GameState) => unknown) => void } = $props();

  const KINDS = { small: '', notable: 'Great skill', art: 'Sword art', keystone: 'Keystone', bridge: 'Bridge', endless: 'Endless' };

  /** Every connection, from a parent (or the core) to the node it opens. */
  const links: { from: { x: number; y: number }; to: SkillDef; parent?: string }[] = SKILLS.flatMap((def) =>
    def.parents.length
      ? def.parents.map((id): { from: { x: number; y: number }; to: SkillDef; parent?: string } => ({ from: skillDef(id)!, to: def, parent: id }))
      : [{ from: BOARD.core, to: def, parent: undefined }],
  );
  const rankOf = (id: string) => view.skills[id] ?? 0;
  const passed = (id: string | undefined) => !id || rankOf(id) >= ranksToPass(skillDef(id)!);
  const names = (def: SkillDef) => def.parents.map((id) => `${ranksToPass(skillDef(id)!)} in ${skillDef(id)!.name.replace('Art: ', '')}`).join(' or ');
</script>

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
</div>

<div class="board">
  <svg viewBox="0 0 {BOARD.width} {BOARD.height}" aria-hidden="true">
    {#each links as link}
      {const lit = $derived(passed(link.parent))}
      <line
        class={[link.to.branch, link.to.kind, { lit, taken: lit && rankOf(link.to.id) > 0 }]}
        x1={link.from.x} y1={link.from.y} x2={link.to.x} y2={link.to.y}
      />
    {/each}
    <circle class="core" cx={BOARD.core.x} cy={BOARD.core.y} r="34" />
    <path class="core-mark" d="M{BOARD.core.x} {BOARD.core.y - 20}l20 20-20 20-20-20z" />
  </svg>

  {#each LABELS as label}
    <span class={['label', label.branch]} style:left="{(label.x / BOARD.width) * 100}%" style:top="{(label.y / BOARD.height) * 100}%">{label.text}</span>
  {/each}

  {#each SKILLS as def (def.id)}
    {const rank = $derived(rankOf(def.id))}
    {const open = $derived(isOpen(view.skills, def))}
    {const able = $derived(canLearn(view, def.id))}
    {const bonus = $derived(bonusRanks(view.equipped, view.skills, def.id))}
    <div class={['node', def.branch, def.kind, { open, able, learned: rank > 0, full: rank >= def.max }]} style:left="{(def.x / BOARD.width) * 100}%" style:top="{(def.y / BOARD.height) * 100}%">
      <!-- Not `disabled`, so that locked nodes can still be read. -->
      <button aria-disabled={!able} aria-label="{def.name}, rank {rank}" onclick={(e) => act((s) => learn(s, def.id, e.shiftKey ? 10 : 1))}>
        <SkillIcon id={def.id} />
      </button>
      <span class="count">
        {#if def.max > 1}{rank}{def.max === Infinity ? '' : `/${def.max}`}{/if}
        {#if bonus}<span class="bonus">+{bonus}</span>{/if}
      </span>
      <div class={['tip', { up: def.y > BOARD.height / 2, left: def.x < 300, right: def.x > BOARD.width - 300 }]} role="tooltip">
        <b>{def.name}</b>
        {#if KINDS[def.kind]}<i>{KINDS[def.kind]}</i>{/if}
        <p>{def.effect}{def.max > 1 ? ' per rank' : ''}.</p>
        {#if rank < def.max}<span class="cost">Costs {nextCost(view.skills, def)} SP{def.kind === 'keystone' && keystones(view.skills) ? ' (dearer for every keystone you hold)' : ''}</span>{/if}
        {#if !open}<span class="need">Needs {names(def)}.</span>{/if}
        {#if bonus}<span class="bonus">+{bonus} from relics.</span>{/if}
      </div>
    </div>
  {/each}
</div>

<style>
  .bar { display: flex; justify-content: center; align-items: center; gap: 2rem; }
  .builds { display: flex; gap: 0.3rem; }
  .active { background: var(--accent); color: var(--bg); font-weight: 600; border-color: var(--accent); }
  .points { color: var(--accent); font-size: 1.1rem; }
  small { color: var(--muted); margin-left: 0.5rem; }
  /* As large as fits both ways; everything on it is measured in shares of its width. */
  .board { position: relative; width: min(100%, (100vh - 11rem) * 1600 / 820); aspect-ratio: 1600 / 820; margin: 0 auto; container-type: inline-size; }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; }

  .blade { --c: #ff6b6b; }
  .guard { --c: #4da6ff; }
  .fortune { --c: #ffc53d; }
  .bridge { --c: #b57bff; }

  line { stroke: #3a4568; stroke-width: 4; stroke-linecap: round; }
  line.bridge { stroke-dasharray: 2 12; }
  line.lit { stroke: color-mix(in srgb, var(--c) 45%, #2a3350); }
  line.taken { stroke: var(--c); stroke-width: 6; filter: drop-shadow(0 0 6px var(--c)); }
  .core { fill: #0d1428; stroke: var(--accent); stroke-width: 4; }
  .core-mark { fill: var(--accent); }

  .label { position: absolute; translate: -50% -50%; font-size: 1.4cqw; font-weight: 800; letter-spacing: 0.2em; text-transform: uppercase; color: var(--c); opacity: 0.7; text-shadow: 0 2px 4px #000; pointer-events: none; }

  .node { --size: 3.4cqw; position: absolute; width: var(--size); height: var(--size); translate: -50% -50%; }
  .node.notable, .node.art { --size: 4.2cqw; }
  .node.keystone { --size: 5cqw; }
  .node button { width: 100%; height: 100%; padding: 0; display: grid; place-items: center; border-radius: 50%; border: 2px solid #3a4568; background: #0b1020; color: #66739c; }
  .node button :global(svg) { width: 55%; height: 55%; }
  .node.open button { border-color: color-mix(in srgb, var(--c) 55%, #2a3350); color: #c9d3f0; }
  .node.able button { box-shadow: 0 0 0 3px color-mix(in srgb, var(--c) 30%, transparent), 0 0 14px var(--c); animation: ready 1.8s ease-in-out infinite alternate; }
  .node.learned button { border-color: var(--c); background: color-mix(in srgb, var(--c) 35%, #0b1020); color: #fff; }
  .node.full button { background: color-mix(in srgb, var(--c) 60%, #0b1020); border-width: 3px; }
  .node button[aria-disabled='true'] { cursor: default; }
  .node button:hover { filter: brightness(1.35); }
  .node.art button { outline: 2px solid var(--gold); outline-offset: 2px; }
  .node.bridge button { border-style: dashed; }
  /* Keystones are diamonds, with the icon standing upright inside. */
  .node.keystone button { border-radius: 18%; rotate: 45deg; border-width: 3px; }
  .node.keystone button :global(svg) { rotate: -45deg; }
  @keyframes ready { to { filter: brightness(1.3); } }

  .count { position: absolute; top: calc(100% + 0.2cqw); left: 50%; translate: -50% 0; white-space: nowrap; font-size: 0.85cqw; font-weight: 700; color: var(--muted); text-shadow: 0 1px 3px #000; pointer-events: none; }
  .keystone .count { top: calc(100% + 0.9cqw); }
  .learned .count { color: #fff; }
  .bonus { color: #6ee7a0; }

  .tip {
    display: none; position: absolute; z-index: 15; top: calc(100% + 1.4rem); left: 50%; translate: -50% 0; width: 15rem; padding: 0.5rem 0.7rem;
    background: #0a0f1ffa; border: 1px solid var(--c); border-radius: 6px; box-shadow: 0 6px 20px #000a; color: var(--muted); font-size: 0.85rem; pointer-events: none;
  }
  .tip.up { top: auto; bottom: calc(100% + 0.6rem); }
  .tip.left { left: 0; translate: none; }
  .tip.right { left: auto; right: 0; translate: none; }
  .tip b, .tip i, .tip span { display: block; }
  .tip p { margin: 0.2rem 0; color: var(--text); }
  .tip b { color: var(--text); font-size: 0.95rem; }
  .tip i { color: var(--c); font-size: 0.75rem; }
  .tip .cost { color: var(--accent); }
  .tip .need { color: #ff8a96; }
  .node:hover, .node:focus-within { z-index: 16; }
  .node:hover .tip, .node:focus-within .tip { display: block; }
  @media (prefers-reduced-motion: reduce) { .node.able button { animation: none; } }
</style>
