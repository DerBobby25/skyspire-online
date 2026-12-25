<script lang="ts">
  import {
    DUNGEON, enrageAfter, abandonRun, buyItem, canChoose, canEnter, chooseBuff, chooseOption, leaveShop, closeRun, cooldownLeft, currentRoom, difficultyFloor, dungeonArtReady,
    enterDungeon, enterRoom, nextTier, rest, runStats, unlockedTiers, upgradeBuff, useDungeonArt,
  } from '../game/dungeon';
  import { PLUS_POWER, buffDef, type OwnedBuff } from '../game/dungeonBuffs';
  import { curseDef, describe } from '../game/dungeonEvents';
  import { ARTS } from '../game/engine';
  import { skillDef } from '../game/skills';
  import { floorInfo } from '../game/floors';
  import { format, formatHp } from '../game/format';
  import type { GameState } from '../game/state';
  import Backdrop from './Backdrop.svelte';
  import Bar from './Bar.svelte';
  import DamageNumbers, { type Float } from './DamageNumbers.svelte';
  import DungeonMap from './DungeonMap.svelte';
  import HeroAvatar from './HeroAvatar.svelte';
  import Icon from './Icon.svelte';
  import { BUFF_ICONS, CURSE_ICONS, EVENT_ICONS } from './icons';
  import MonsterSprite from './MonsterSprite.svelte';
  import SkillIcon from './SkillIcon.svelte';

  let { view, act, floats, done, sprite = $bindable(), figure = $bindable() }: {
    view: GameState;
    act: (action: (s: GameState) => unknown) => void;
    floats: Float[];
    done: (key: number) => void;
    sprite?: SVGSVGElement;
    figure?: HTMLDivElement;
  } = $props();

  // `view` is replaced ten times a second, which also moves the countdowns along.
  const timeOf = (_: GameState) => Date.now();
  let now = $derived(timeOf(view));
  let run = $derived(view.dungeon.run);
  let stats = $derived(run && runStats(run));
  let info = $derived(run && floorInfo(run.tier));
  let room = $derived(run && currentRoom(run));
  let enemyName = $derived(
    !info || !room ? '' : room.kind === 'boss' ? `Ancient ${info.boss}` : room.kind === 'elite' ? `Elite ${info.enemy(room.id)}` : info.enemy(room.id),
  );
  let enraged = $derived((run?.fight?.elapsed ?? 0) - enrageAfter(room?.kind, run?.tier ?? 0));
  let tiers = $derived(unlockedTiers(view.highestFloor).reverse());

  const clock = (ms: number) => {
    const seconds = Math.ceil(ms / 1000);
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  };
  const label = (owned: OwnedBuff) => `${buffDef(owned.id)!.name}${owned.plus ? '+' : ''}`;
  const effect = (id: string, plus: boolean) => buffDef(id)!.text(plus ? PLUS_POWER : 1);

  function giveUp() {
    if (confirm('Give up this run? The dungeon goes on cooldown and you get nothing.')) act((s) => abandonRun(s, Date.now()));
  }
</script>

{#snippet scene(tier: number)}
  {const info = $derived(floorInfo(tier))}
  <!-- The dungeon's own landscape with its boss in front; it only moves under the mouse. -->
  <span class="scene" style:--theme={info.color}>
    <Backdrop theme={info.index} color={info.color} preview />
    <svg viewBox="-4 -20 128 116" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      {#if view.dungeon.cleared.includes(tier)}
        <!-- A beaten boss leaves only its grave. -->
        <g class="grave" stroke="#0b1020" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">
          <ellipse cx="60" cy="91" rx="36" ry="5" fill="#000" opacity="0.45" stroke="none" />
          <path d="M38 90V44C38 30 48 22 60 22S82 30 82 44V90Z" fill="#8b909c" />
          <path d="M43 86V45C43 34 50 27 60 27S77 34 77 45V86" fill="none" stroke="#b9bec8" />
          <path d="M50 46L52 37L56 42L60 35L64 42L68 37L70 46Z" fill="var(--theme)" />
          <path d="M49 56H71M52 63H68M54 70H66" fill="none" stroke="#4a4f5c" stroke-width="2.5" />
          <path d="M76 33L71 43L76 49L72 58" fill="none" />
          <path d="M26 92C32 84 44 86 50 88C60 83 74 84 80 88C88 85 94 88 96 92Z" fill="#3a332c" />
        </g>
      {:else}
        <MonsterSprite theme={info.index} index={0} rank="ancient" />
      {/if}
    </svg>
  </span>
{/snippet}

{#if !run}
  <div class="lobby">
  <div class="panel">
  <div class="head">
    <h2><Icon name="gate" /> Dungeons</h2>
  </div>
  <small>
    Entering freezes your gear, skills and relics, and the tower pauses. HP carries over from room to room and only
    regenerates during fights. Buffs last for one run. The first clear of each dungeon gives a Boss Soul.
  </small>
  <div class="list">
    <div class="entry locked">
      <div class="window">
        {@render scene(nextTier(view.highestFloor))}
        <span class="seal"><Icon name="lock" size="3.5rem" /></span>
      </div>
      <b>Floor {nextTier(view.highestFloor)} dungeon</b>
      <small>Unlocks when you reach floor {nextTier(view.highestFloor)}.</small>
    </div>
    {#each tiers as tier (tier)}
      {const left = $derived(cooldownLeft(view, tier, now))}
      <div class="entry" style:--theme={floorInfo(tier).color}>
        <div class="window">{@render scene(tier)}</div>
        <b>Floor {tier} dungeon · {floorInfo(tier).theme}</b>
        <small>Boss: Ancient {floorInfo(tier).boss}</small>
        <small>Recommended strength: floor {difficultyFloor(tier) + DUNGEON.recommendedExtra}</small>
        <small>{view.dungeon.cleared.includes(tier) ? '✔ Cleared' : 'First clear: Boss Soul and a bigger reward'}</small>
        <button disabled={!canEnter(view, tier, now)} onclick={() => act((s) => enterDungeon(s, tier, Date.now()))}>
          {left ? `Ready in ${clock(left)}` : 'Enter'}
        </button>
      </div>
    {/each}
  </div>
  </div>
  </div>
{:else}
  <div class="run">
    <div class="stage" data-stage>
      <i class="groundline" data-ground aria-hidden="true"></i>
      <!-- The map carries its own title, so it can use the whole height. -->
      {#if run.phase !== 'map'}
        <h2><Icon name="gate" /> Floor {run.tier} dungeon · {info?.theme}</h2>
      {/if}
      {#if run.phase === 'map'}
        <DungeonMap {run} title="Floor {run.tier} dungeon · {info?.theme}" pick={(id) => act((s) => enterRoom(s, id))} />
      {:else if run.phase === 'fight' && run.fight}
        <h3>{enemyName}</h3>
        <div class="monster" style:--theme={info!.color}>
          <svg bind:this={sprite} viewBox={room?.kind === 'boss' ? '-4 -20 128 116' : '0 0 120 100'} preserveAspectRatio="xMidYMax meet" class={{ big: room?.kind !== 'monster', ancient: room?.kind === 'boss' }} aria-hidden="true">
            <MonsterSprite theme={info!.index} index={room!.id} rank={room?.kind === 'boss' ? 'ancient' : room?.kind === 'elite' ? 'elite' : 'monster'} />
          </svg>
          <DamageNumbers floats={floats.filter((f) => f.target === 'enemy')} {done} />
        </div>
        <Bar trail="orange" value={run.fight.enemyHp.div(run.fight.enemyMaxHp).toNumber()} color="#c2455a" label="{formatHp(run.fight.enemyHp)} / {formatHp(run.fight.enemyMaxHp)}" />
        <small class={{ rage: enraged > 0 }}>
          {enraged > 0 ? `Enraged! Damage ×${format(Math.pow(1 + DUNGEON.enragePerSecond, enraged))}` : `Enrages in ${Math.ceil(-enraged)}s`}
        </small>
      {:else if run.phase === 'reward'}
        <h3>{room?.kind === 'elite' ? 'Choose a legendary buff' : 'Choose a buff'}</h3>
        <span class={['emblem', { gold: room?.kind === 'elite' }]}><Icon name={room?.kind === 'elite' ? 'crown' : 'chest'} size="3.5rem" /></span>
        <div class="cards">
          {#each run.choices as id (id)}
            <button class={['card', { legendary: buffDef(id)!.legendary }]} onclick={() => act((s) => chooseBuff(s, id))}>
              <Icon name={BUFF_ICONS[id]!} size="2.4rem" />
              <b>{buffDef(id)!.name}</b>
              <span>{effect(id, false)}</span>
            </button>
          {/each}
        </div>
      {:else if run.phase === 'shop'}
        <h3>Shop</h3>
        <span class="emblem shop"><Icon name="bag" size="3.5rem" /></span>
        <p class="glint"><Icon name="glint" /> {run.glint} Glint</p>
        <div class="cards">
          {#each run.shop as item, i}
            <button class={['card', { legendary: buffDef(item.id)!.legendary }]} disabled={item.sold || run.glint < item.price} onclick={() => act((s) => buyItem(s, i))}>
              <Icon name={BUFF_ICONS[item.id]!} size="2.4rem" />
              <b>{buffDef(item.id)!.name}</b>
              <span>{effect(item.id, false)}</span>
              <span class="glint">{#if item.sold}Sold{:else}<Icon name="glint" /> {item.price}{/if}</span>
            </button>
          {/each}
        </div>
        <button onclick={() => act(leaveShop)}>Leave the shop</button>
      {:else if run.phase === 'event' && run.event}
        <h3>{run.event.title}</h3>
        <span class="emblem event"><Icon name={EVENT_ICONS[run.event.title] ?? 'eye'} size="4.5rem" /></span>
        <p class="story">{run.event.story}</p>
        <div class="cards">
          {#each run.event.options as option, i}
            <button class="card" disabled={!canChoose(run, option.effects)} onclick={() => act((s) => chooseOption(s, i))}>
              <b>{option.label}</b>
              {#if option.hidden}
                <span>{option.hidden}</span>
              {:else}
                {#each option.effects as e}
                  <span class={e.type === 'curse' || (e.type === 'hp' && e.share < 0) || (e.type === 'glint' && e.amount < 0) ? 'bad' : 'up'}>{describe(e)}</span>
                {:else}
                  <span>Nothing happens.</span>
                {/each}
              {/if}
            </button>
          {/each}
        </div>
      {:else if run.phase === 'campfire'}
        <h3>Campfire</h3>
        <svg class="fire" viewBox="0 0 60 60" aria-hidden="true">
          <path class="flame" d="M30 4c4 12 18 16 16 30-1 9-8 14-16 14s-15-5-16-14c-1-8 4-12 7-16 0 7 2 9 5 10 0-9-3-14 4-24z" fill="#f0893b" />
          <path class="flame inner" d="M30 24c3 8 10 10 9 17-1 5-5 7-9 7s-9-3-9-8c0-4 2-6 4-8 0 3 1 4 3 5 0-5-1-8 2-13z" fill="#ffd35a" />
          <path d="M8 46l44 12 M52 46L8 58" stroke="#8a5a3b" stroke-width="5" stroke-linecap="round" />
        </svg>
        <button class="card" onclick={() => act(rest)}>
          <b>Rest</b>
          <span>Heal to full HP</span>
        </button>
        <small>… or upgrade one buff:</small>
        <div class="cards">
          {#each run.buffs as owned, i}
            {#if !owned.plus}
              <button class={['card', { legendary: buffDef(owned.id)!.legendary }]} onclick={() => act((s) => upgradeBuff(s, i))}>
                <Icon name={BUFF_ICONS[owned.id]!} size="2.4rem" />
                <b>{label(owned)}+</b>
                <span>{effect(owned.id, false)}</span>
                <span class="up">→ {effect(owned.id, true)}</span>
              </button>
            {/if}
          {/each}
        </div>
      {:else if run.result}
        <span class={['emblem', run.result.won ? 'gold' : 'bad-end']}><Icon name={run.result.won ? 'crown' : 'skull'} size="5rem" /></span>
        <h3 class={run.result.won ? 'won' : 'lost'}>{run.result.won ? 'Dungeon cleared!' : 'Run failed'}</h3>
        {#if run.result.won}
          <p class="gain">+{format(run.result.coins)} coins</p>
          <p class="gain">+{format(run.result.xp)} XP</p>
          {#if run.result.first}<p class="souls"><Icon name="soul" /> +1 Boss Soul</p>{/if}
        {:else}
          <p><small>You leave with nothing this time.</small></p>
        {/if}
        <button onclick={() => act(closeRun)}>Back to the dungeons</button>
      {/if}
    </div>

    <div class="panel hero">
      <div class="figure">
        <div class="jolt" bind:this={figure}><HeroAvatar gear={view.gear} look={view.look} relics={view.equipped} /></div>
        <DamageNumbers floats={floats.filter((f) => f.target === 'hero')} {done} />
      </div>
      <h3>{view.name || 'Climber'}</h3>
      {#if stats}
        <div class="hp">
          <Bar trail="green" value={run.hp.div(stats.maxHp).toNumber()} color="#2f9e63" label="{formatHp(run.hp)} / {formatHp(stats.maxHp)}" />
        </div>
        <small>Attack {format(stats.attack)} · {(1 / stats.attackInterval).toFixed(2)}/s · Crit {Math.round(stats.critChance * 100)}%</small>
      {/if}
      {#if run.phase === 'fight' && run.hero.arts.length}
        <div class="arts" role="group" aria-label="Sword arts">
          {#each run.hero.arts as id (id)}
            {const left = $derived(run!.fight!.arts[id].cooldown)}
            <button
              class="art"
              disabled={!dungeonArtReady(run, id)}
              title="{ARTS[id].name}: {skillDef(id)!.effect}. Cooldown {ARTS[id].cooldown}s. {view.autoArts ? 'It fires on its own; clicking first makes it 25% stronger.' : 'Click to use it, 25% stronger than on automatic.'}"
              aria-label="{ARTS[id].name}"
              onclick={() => act((s) => useDungeonArt(s, id, true, Date.now()))}
            >
              <SkillIcon {id} />
              <span>{left > 0 ? `${Math.ceil(left)}s` : 'Ready'}</span>
            </button>
          {/each}
        </div>
      {/if}
      {#if run.hero.arts.length}
        <label class="auto-arts">
          <input type="checkbox" checked={view.autoArts} onchange={(e) => act((s) => (s.autoArts = e.currentTarget.checked))} />
          Use sword arts automatically
        </label>
      {/if}
      <p class="glint"><Icon name="glint" /> {run.glint} Glint</p>
      {#if run.phase === 'map' && run.notice}<p class="notice">{run.notice}</p>{/if}
      {#if run.phase !== 'over'}<button class="giveup" onclick={giveUp}>Give up</button>{/if}
    </div>
    <div class="panel buffs">
      <h3>Buffs</h3>
      {#each run.buffs as owned}
        <div class={['buff', { legendary: buffDef(owned.id)!.legendary }]}>
          <Icon name={BUFF_ICONS[owned.id]!} size="1.6rem" />
          <span><b>{label(owned)}</b><small>{effect(owned.id, owned.plus)}</small></span>
        </div>
      {:else}
        <small>Win fights to collect buffs.</small>
      {/each}
      {#each run.curses as id}
        <div class="buff curse">
          <Icon name={CURSE_ICONS[id]!} size="1.6rem" />
          <span><b>{curseDef(id)!.name}</b><small>{curseDef(id)!.text}</small></span>
        </div>
      {/each}
    </div>
  </div>
{/if}

<style>
  .window { position: relative; overflow: hidden; flex: none; aspect-ratio: 3 / 1; border-radius: 6px; border: 1px solid color-mix(in srgb, var(--theme, #888) 45%, transparent); content-visibility: auto; }
  .scene { position: absolute; inset: 0; }
  /* Stands on the floor line of the landscape behind it. Its wings reach twice as wide as its own box, so that
     box takes half the card's width. */
  .scene > svg { position: absolute; z-index: 1; left: 25%; bottom: 9%; width: 50%; height: 74%; overflow: visible; }
  .entry:hover .scene > svg { filter: drop-shadow(0 0 10px var(--theme)); }
  /* Still pictures cost next to nothing; only the one under the mouse comes to life, with its glow. */
  .entry:not(:hover) .scene :global(*) { animation: none !important; filter: none !important; }
  /* What is still locked shows as a shadow. */
  .locked .scene { filter: grayscale(1) brightness(0.55); }
  .entry.locked .scene > svg { filter: brightness(0) !important; }
  .seal { position: absolute; z-index: 2; inset: 0; display: grid; place-items: center; color: #e8e2d6; filter: drop-shadow(0 2px 6px #000); }
  .emblem { display: flex; justify-content: center; color: var(--muted); }
  .emblem.gold { color: var(--gold); }
  .emblem.shop { color: #6ee7a0; }
  .emblem.event { color: #c79bff; }
  .emblem.bad-end { color: #ff6b6b; }
  .fire { width: 6rem; height: 6rem; align-self: center; filter: drop-shadow(0 0 16px #f0893b99); }
  .flame { transform-origin: 30px 48px; animation: flicker 0.9s ease-in-out infinite alternate; }
  .flame.inner { animation-duration: 0.55s; }
  @keyframes flicker { to { transform: scale(0.92, 1.08) skewX(3deg); } }
  @media (prefers-reduced-motion: reduce) { .flame { animation: none; } }
  .glint { color: #7fe7e0; font-weight: 600; }
  .notice { color: #7fe7e0; }
  .story { color: var(--muted); }
  .card .bad { color: #ff8080; }
  .buff.curse { border-color: #a8435a; }
  .buff.curse b { color: #ff8080; }
  .panel {
    background: color-mix(in srgb, var(--panel) 88%, transparent); border: 1px solid var(--line); border-radius: 10px; padding: 1rem;
    display: flex; flex-direction: column; gap: 0.6rem;
  }
  /* The same columns as the tower: menus on the left, the scenery and its enemy on the right. */
  .run { display: grid; grid-template-columns: minmax(19rem, 21rem) minmax(19rem, 23rem) minmax(24rem, 1fr); gap: 1rem; align-items: start; }
  /* Exactly fills the screen below the header; many dungeons scroll inside the box. */
  .lobby { display: flex; flex-direction: column; height: calc(100vh - 6.6rem); }
  /* See-through like the skill tree, so the wall shows. */
  .lobby > .panel { flex: 1; min-height: 0; background: #070b1780; }
  .lobby .entry { background: #070b17a6; }
  .hero { grid-column: 1; grid-row: 1; }
  .figure { position: relative; height: calc(17rem + var(--room) + var(--grow)); flex-shrink: 0; }
  .jolt { height: 100%; }
  .figure :global(.layer span.hero) { bottom: 42%; font-size: 2.64rem; }
  .buffs { grid-column: 2; grid-row: 1; }
  .stage {
    grid-column: 3; grid-row: 1; position: sticky; top: 0.5rem; min-height: var(--stage);
    display: flex; flex-direction: column; align-items: center; gap: 0.8rem; text-align: center;
  }
  .stage > :global(*) { max-width: 100%; }
  .stage h2, .stage h3, .stage p, .stage small { text-shadow: 0 1px 4px #000, 0 0 8px #000; }
  .stage h2 { font-size: 1.6rem; height: 2.5rem; line-height: 2.5rem; white-space: nowrap; }
  .stage h3 { font-size: 1.3rem; height: 2rem; line-height: 2rem; }
  .stage > :global(.bar) { width: min(100%, 34rem); }
  @media (min-width: 1700px) {
    .run { grid-template-columns: minmax(20rem, calc(23.5rem + var(--grow) * 0.65)) minmax(20rem, 25rem) minmax(24rem, 1fr); }
  }
  /* Too narrow for side by side: the stage goes on top. */
  @media (max-width: 1150px) {
    .run { grid-template-columns: 1fr 1fr; }
    .stage { grid-column: 1 / -1; grid-row: 1; position: relative; top: 0; }
    .hero, .buffs { grid-row: 2; }
  }
  .head { display: flex; justify-content: space-between; align-items: center; gap: 1rem; }
  h2, h3, p { margin: 0; }
  h3 { font-size: 1rem; text-align: center; }
  small { color: var(--muted); }
  .souls { color: #c79bff; font-weight: 600; }
  .list { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); align-content: start; flex: 1; min-height: 0; overflow-y: auto; gap: 0.8rem; }
  @media (max-width: 800px) { .list { grid-template-columns: 1fr; } }
  .entry { display: flex; flex-direction: column; gap: 0.4rem; border: 1px solid var(--line); border-radius: 8px; padding: 0.8rem; }
  .entry button { margin-top: auto; }
  .locked { border-style: dashed; }
  .locked > b, .locked > small { opacity: 0.55; }
  /* Ends just below the floor line: under the two headings in a fight, at the top of the stage in the lobby. */
  .monster { position: relative; flex: none; height: calc(var(--ground) - 4.9rem); width: 100%; }
  .monster svg { position: absolute; inset: 0; width: 100%; height: 100%; box-sizing: border-box; padding: 3rem max(2rem, calc(50% - 12rem)) 0; }
  .monster svg { filter: drop-shadow(0 8px 12px #0008); }
  .monster svg.big { filter: drop-shadow(0 0 12px var(--gold)); }
  /* The ancient boss reaches beyond its box with wings and horns. */
  .monster svg.ancient { overflow: visible; padding-top: 0.5rem; padding-inline: max(1rem, calc(50% - 14rem)); }
  /* Numbers to match the size of the enemy. */
  .monster :global(.layer span) { font-size: 3.12rem; }
  .monster :global(.layer span.crit) { font-size: 3.7rem; }
  .monster :global(.layer span.miss) { font-size: 2.16rem; }
  .rage { color: #ff6b6b; font-weight: 600; }
  .cards { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.6rem; }
  .card { display: flex; flex-direction: column; gap: 0.4rem; width: 12rem; min-height: 6rem; justify-content: center; align-items: center; align-self: center; }
  .card span { color: var(--muted); font-size: 0.85rem; }
  .card .up { color: #6ee7a0; }
  .legendary { border-color: var(--gold); }
  .legendary b { color: var(--gold); }
  .giveup { margin-top: auto; }
  .hp { position: relative; }
  .arts { display: flex; justify-content: center; gap: 0.5rem; }
  .art { width: 4.2rem; display: flex; flex-direction: column; align-items: center; gap: 0.15rem; padding: 0.35rem 0; border-color: var(--gold); }
  .art :global(svg) { width: 1.7rem; height: 1.7rem; }
  .auto-arts { display: flex; justify-content: center; align-items: center; gap: 0.4rem; font-size: 0.85rem; color: var(--muted); cursor: pointer; }
  .art span { font-size: 0.75rem; color: var(--accent); }
  .buff { display: flex; align-items: center; gap: 0.5rem; border: 1px solid var(--line); border-radius: 6px; padding: 0.3rem 0.5rem; }
  .buff small { display: block; }
  .buff.legendary { border-color: var(--gold); }
  .buff b { display: block; font-size: 0.85rem; }
  .won { color: #6ee7a0; font-size: 1.6rem; }
  .lost { color: #ff6b6b; font-size: 1.6rem; }
  .gain { color: var(--gold); font-size: 1.2rem; }
</style>
