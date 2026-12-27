<script lang="ts">
  import { flashOnUse } from './artFlash';
  import { soulOf } from '../game/souls';
  import {
    DUNGEON, enrageAfter, abandonRun, buyItem, canChoose, canEnter, chooseBuff, chooseOption, leaveShop, closeRun, cooldownLeft, currentRoom, difficultyFloor, dungeonArtReady,
    enterDungeon, enterRoom, nextTier, rest, runStats, unlockedTiers, upgradeBuff, useDungeonArt,
  } from '../game/dungeon';
  import { PLUS_POWER, buffDef, type OwnedBuff } from '../game/dungeonBuffs';
  import { curseDef, describe, type Effect } from '../game/dungeonEvents';
  import { ARTS } from '../game/engine';
  import { skillDef } from '../game/skills';
  import { floorInfo } from '../game/floors';
  import { format, formatHp } from '../game/format';
  import type { GameState } from '../game/state';
  import Backdrop from './Backdrop.svelte';
  import DungeonRoom from './DungeonRoom.svelte';
  import { DEED_MS, EVENT_ROOMS, OPEN_MS, type Deed, type RoomKind, type Tone } from './gfx/rooms/scene';
  import { motion } from './motion.svelte';
  import { play } from './sound';
  import Bar from './Bar.svelte';
  import DamageNumbers from './DamageNumbers.svelte';
  import DungeonMap from './DungeonMap.svelte';
  import HeroAvatar from './HeroAvatar.svelte';
  import Icon from './Icon.svelte';
  import { BUFF_ICONS, CURSE_ICONS } from './icons';
  import MonsterSprite from './MonsterSprite.svelte';

  const graves = import.meta.glob<string>('../assets/graves/*.png', { eager: true, query: '?url', import: 'default' });
  /** Width and height of a grave's picture. */
  const GRAVE = 128;
  import MonsterStage from './MonsterStage.svelte';
  import SkillIcon from './SkillIcon.svelte';

  let { view, act, sprite = $bindable(), figure = $bindable() }: {
    view: GameState;
    act: (action: (s: GameState) => unknown) => void;
    sprite?: HTMLDivElement;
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

  /** The choice being shown, before it takes effect. */
  let deed = $state<Deed | null>(null);
  let picked = $state('');

  const moves = () => motion.level === 'full' && !matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** Lets the room answer a choice, then carries it out. */
  function decide(tone: Tone, change: (s: GameState) => unknown, which = '') {
    if (deed && !deed.stay) return;
    if (!moves()) return void act(change);
    deed = { at: performance.now(), tone };
    picked = which;
    setTimeout(() => {
      act(change);
      deed = null;
      picked = '';
    }, DEED_MS);
  }

  /** Buying stays in the shop, so it happens at once. */
  function purchase(index: number) {
    act((s) => buyItem(s, index));
    play('buy');
    deed = null;
    if (!moves()) return;
    const bought = { at: performance.now(), tone: 'glint' as const, stay: true };
    deed = bought;
    setTimeout(() => {
      if (deed?.at === bought.at) deed = null;
    }, DEED_MS);
  }

  const isBad = (e: Effect) => e.type === 'curse' || (e.type === 'hp' && e.share < 0) || (e.type === 'glint' && e.amount < 0);
  const toneOf = (effects: readonly Effect[]): Tone =>
    effects.some((e) => e.type === 'curse') ? 'curse'
      : effects.some((e) => e.type === 'hp' && e.share < 0) ? 'hurt'
        : effects.some((e) => e.type === 'buff') ? 'buff'
          : effects.some((e) => e.type === 'hp') ? 'heal'
            : effects.length ? 'glint' : 'none';
  const optionIcon = (effects: readonly Effect[]) => {
    const gained = effects.find((e) => e.type === 'buff');
    if (gained) return BUFF_ICONS[gained.id]!;
    const curse = effects.find((e) => e.type === 'curse');
    if (curse) return CURSE_ICONS[curse.id]!;
    return ({ heal: 'heart', hurt: 'skull', glint: 'glint', none: 'gate', buff: 'chest', curse: 'skull' } as const)[toneOf(effects)];
  };
  const EVENT_COLOURS: Partial<Record<RoomKind, string>> = {
    shrine: '#8af0ff', spring: '#9af0d0', crossing: '#c89aff', collapse: '#e8b88a', altar: '#ff7a80', stranger: '#e8d08a', smith: '#ffa86a', sealed: '#c8c8f0',
  };

  function giveUp() {
    if (confirm('Give up this run? The dungeon goes on cooldown and you get nothing.')) act((s) => abandonRun(s, Date.now()));
  }
</script>

{#snippet scene(tier: number)}
  {const info = $derived(floorInfo(tier))}
  <!-- The dungeon's own landscape with its boss in front; it only moves under the mouse. -->
  <span class="scene" style:--theme={info.color}>
    <Backdrop theme={info.index} preview />
    <svg viewBox="-4 -20 128 116" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      {#if view.dungeon.cleared.includes(tier)}
        <!-- A beaten boss leaves only its grave, in pixels as large as the boss's own (scripts/pixel/graves.mjs). -->
        <image class="grave" href={graves[`../assets/graves/${info.index}.png`]} x={60 - (GRAVE * 0.62) / 2} y={92 - 119 * 0.62} width={GRAVE * 0.62} height={GRAVE * 0.62} />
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
    regenerates during fights. Buffs last for one run. The first clear of each dungeon up to floor 100 claims its boss's soul.
  </small>
  <div class="list">
    <div class="entry locked" data-still>
      <div class="window">
        {@render scene(nextTier(view.highestFloor))}
        <span class="seal"><Icon name="lock" size="3.5rem" /></span>
      </div>
      <b>Floor {nextTier(view.highestFloor)} dungeon</b>
      <small>Unlocks when you reach floor {nextTier(view.highestFloor)}.</small>
    </div>
    {#each tiers as tier (tier)}
      {const left = $derived(cooldownLeft(view, tier, now))}
      <div class="entry" data-still style:--theme={floorInfo(tier).color}>
        <div class="window">{@render scene(tier)}</div>
        <b>Floor {tier} dungeon · {floorInfo(tier).theme}</b>
        <small>Boss: Ancient {floorInfo(tier).boss}</small>
        <small>Recommended strength: floor {difficultyFloor(tier) + DUNGEON.recommendedExtra}</small>
        <small>{view.dungeon.cleared.includes(tier) ? '✔ Cleared' : tier <= 100 ? 'First clear: the boss\'s soul and a bigger reward' : 'First clear: a bigger reward'}</small>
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
      <!-- The map and the rooms carry their own titles, so they can use the whole height. -->
      {#if run.phase === 'fight'}
        <h2><Icon name="gate" /> Floor {run.tier} dungeon · {info?.theme}</h2>
      {/if}
      {#if run.phase === 'map'}
        <DungeonMap {run} title="Floor {run.tier} dungeon · {info?.theme}" pick={(id) => act((s) => enterRoom(s, id))} />
      {:else if run.phase === 'fight' && run.fight}
        <h3>{enemyName}</h3>
        <div class="monster" style:--theme={info!.color}>
          <div bind:this={sprite} class={['foe', { big: room?.kind !== 'monster', ancient: room?.kind === 'boss' }]}>
            <MonsterStage burning={(run.fight.burn ?? 0) > 0 && run.fight.enemyHp.gt(0)} theme={info!.index} index={room!.id} rank={room?.kind === 'boss' ? 'ancient' : room?.kind === 'elite' ? 'elite' : 'monster'} view={room?.kind === 'boss' ? [-4, -20, 128, 116] : [0, 0, 120, 100]} shadow={room?.kind === 'monster' ? { colour: '#0008', drop: 8 } : { colour: '#ffd166', drop: 0 }} />
          </div>
          <DamageNumbers target="enemy" />
        </div>
        <Bar trail="orange" slain={run.fight.enemyHp.lte(0)} value={run.fight.enemyHp.div(run.fight.enemyMaxHp).toNumber()} color="#c2455a" label="{formatHp(run.fight.enemyHp)} / {formatHp(run.fight.enemyMaxHp)}" />
        <small class={{ rage: enraged > 0 }}>
          {enraged > 0 ? `Enraged! Damage ×${format(Math.pow(1 + DUNGEON.enragePerSecond, enraged))}` : `Enrages in ${Math.ceil(-enraged)}s`}
        </small>
      {:else if run.phase === 'reward'}
        {const elite = $derived(room?.kind === 'elite')}
        <DungeonRoom kind={elite ? 'hoard' : 'treasure'} title={elite ? 'Elite hoard' : 'Spoils'} tone={elite ? '#ffd45a' : '#ffc98a'} {deed} delay={OPEN_MS}>
          {#snippet head()}<p>{elite ? 'Choose a legendary buff' : 'Choose a buff'}</p>{/snippet}
          <div class="cards">
            {#each run!.choices as id (id)}
              <button class={['card', { legendary: buffDef(id)!.legendary, picked: picked === id }]} onclick={() => decide('buff', (s) => chooseBuff(s, id), id)}>
                <span class="medal"><Icon name={BUFF_ICONS[id]!} size="2.4rem" /></span>
                <b>{buffDef(id)!.name}</b>
                <span>{effect(id, false)}</span>
              </button>
            {/each}
          </div>
        </DungeonRoom>
      {:else if run.phase === 'shop'}
        <DungeonRoom kind="shop" title="The Peddler" tone="#8ae0a8" {deed}>
          {#snippet head()}<p class="glint"><Icon name="glint" /> {run!.glint} Glint</p>{/snippet}
          <div class="cards">
            {#each run!.shop as item, i}
              <button class={['card', { legendary: buffDef(item.id)!.legendary, sold: item.sold }]} disabled={item.sold || run!.glint < item.price} onclick={() => purchase(i)}>
                <span class="medal"><Icon name={BUFF_ICONS[item.id]!} size="2.4rem" /></span>
                <b>{buffDef(item.id)!.name}</b>
                <span>{effect(item.id, false)}</span>
                <span class="price glint">{#if item.sold}Sold{:else}<Icon name="glint" /> {item.price}{/if}</span>
              </button>
            {/each}
          </div>
          <button class="onward" onclick={() => decide('none', leaveShop)}>Leave the shop</button>
        </DungeonRoom>
      {:else if run.phase === 'event' && run.event}
        <DungeonRoom kind={EVENT_ROOMS[run.event.title] ?? 'sealed'} title={run.event.title} tone={EVENT_COLOURS[EVENT_ROOMS[run.event.title] ?? 'sealed']} {deed}>
          {#snippet head()}<p class="story">{run!.event!.story}</p>{/snippet}
          <div class="cards">
            {#each run!.event!.options as option, i}
              <button class={['card', { picked: picked === String(i) }]} disabled={!canChoose(run!, option.effects)} onclick={() => decide(toneOf(option.effects), (s) => chooseOption(s, i), String(i))}>
                <span class="medal"><Icon name={optionIcon(option.effects)} size="2rem" /></span>
                <b>{option.label}</b>
                {#if option.hidden}
                  <span>{option.hidden}</span>
                {:else}
                  {#each option.effects as e}
                    <span class={isBad(e) ? 'bad' : 'up'}>{describe(e)}</span>
                  {:else}
                    <span>Nothing happens.</span>
                  {/each}
                {/if}
              </button>
            {/each}
          </div>
        </DungeonRoom>
      {:else if run.phase === 'campfire'}
        <DungeonRoom kind="camp" title="Campfire" tone="#ffb46a" {deed}>
          {#snippet head()}<p>Rest, or work on one of your buffs.</p>{/snippet}
          <button class={['card', 'rest', { picked: picked === 'rest' }]} onclick={() => decide('heal', rest, 'rest')}>
            <span class="medal"><Icon name="heart" size="1.8rem" /></span>
            <b>Rest</b>
            <span>Heal to full HP</span>
          </button>
          {#if run!.buffs.some((owned) => !owned.plus)}
            <div class="upgrades">
              {#each run!.buffs as owned, i}
                {#if !owned.plus}
                  <button class={['card', 'tile', { legendary: buffDef(owned.id)!.legendary, picked: picked === owned.id }]} onclick={() => decide('buff', (s) => upgradeBuff(s, i), owned.id)}>
                    <span class="medal"><Icon name={BUFF_ICONS[owned.id]!} size="1.8rem" /></span>
                    <b>{label(owned)}+</b>
                    <span class="up">→ {effect(owned.id, true)}</span>
                  </button>
                {/if}
              {/each}
            </div>
          {/if}
        </DungeonRoom>
      {:else if run.result}
        <DungeonRoom kind={run.result.won ? 'victory' : 'defeat'} title={run.result.won ? 'Dungeon cleared!' : 'Run failed'} tone={run.result.won ? '#ffe08a' : '#ff7a7a'}>
          {#if run!.result!.won}
            <div class="note loot">
              <p class="gain">+{format(run!.result!.coins)} coins</p>
              <p class="gain">+{format(run!.result!.xp)} XP</p>
              {#if run!.result!.first}
                <p class="gain aether"><Icon name="aether" /> +{run!.tier} Aether</p>
                {#if soulOf(run!.tier)}<p class="souls" style:color={soulOf(run!.tier)!.colour}><Icon name="soul" /> The soul of {soulOf(run!.tier)!.boss} is yours</p>{/if}
              {/if}
            </div>
          {:else}
            <p class="note">You leave with nothing this time.</p>
          {/if}
          <button class="onward" onclick={() => act(closeRun)}>Back to the dungeons</button>
        </DungeonRoom>
      {/if}
    </div>

    <div class="panel hero">
      <div class="figure">
        <div class="jolt" bind:this={figure}><HeroAvatar gear={view.gear} look={view.look} relics={view.equipped} /></div>
        <DamageNumbers target="hero" />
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
              style:position="relative"
              {@attach flashOnUse(left)}
              disabled={!dungeonArtReady(run, id)}
              title="{ARTS[id].name}: {skillDef(id)!.effect}. Cooldown {ARTS[id].cooldown}s. {view.autoArts ? (id === 'wind' ? 'It fires on its own once none of its healing would be wasted.' : 'It fires on its own as soon as it is ready.') : 'Click to use it.'}"
              aria-label="{ARTS[id].name}"
              onclick={() => act((s) => useDungeonArt(s, id, Date.now()))}
            >
              <SkillIcon {id} />
              <span>{left > 0 ? `${Math.ceil(left)}s` : 'Ready'}</span>
            </button>
          {/each}
        </div>
      {/if}
      {#if run.hero.arts.length && view.shop.owned.arts}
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
  .grave { image-rendering: pixelated; }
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
  .monster { position: relative; flex: none; height: calc(var(--ground) - 4.9rem); width: 100%; margin-top: var(--drop); }
  .foe { position: absolute; inset: 0; box-sizing: border-box; padding: 3rem max(2rem, calc(50% - 12rem)) 0; }
  /* The ancient boss reaches beyond its box with wings and horns. */
  .foe.ancient { padding-top: 0.5rem; padding-inline: max(1rem, calc(50% - 14rem)); }
  .rage { color: #ff6b6b; font-weight: 600; }
  .cards { display: flex; flex-wrap: wrap; justify-content: center; align-items: stretch; gap: 0.6rem; width: 100%; }
  .card { display: flex; flex-direction: column; gap: 0.25rem; flex: 1 1 8rem; max-width: 12rem; min-width: 0; min-height: 8rem; justify-content: flex-start; align-items: center; padding-block: 0.7rem; }
  .card b { font-size: 1.15rem; font-weight: 400; }
  .card span { color: #b8b4d0; font-size: 0.95rem; line-height: 1.2; }
  .card .medal { display: grid; place-items: center; width: 3rem; height: 3rem; color: #e4d4ff; background: #0c0a1c; border: 3px solid #3c3268; box-shadow: inset 0 0 12px #6a4ac0aa; }
  .card .up { color: #6ee7a0; }
  .card .bad { color: #ff8080; }
  .card .price { margin-top: auto; font-size: 1.1rem; color: #7fe7e0; }
  .card:hover:not(:disabled) .medal { border-color: #c8b0ff; }
  /* Many buffs can be upgraded, so those and resting lie flat: the sign on the left, the words beside it. */
  .upgrades { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.5rem; width: 100%; }
  .card.tile, .card.rest { display: grid; grid-template-columns: auto 1fr; align-content: center; column-gap: 0.7rem; row-gap: 0.1rem; max-width: none; min-height: 0; padding: 0.3rem 0.5rem; text-align: left; justify-items: start; }
  .tile .medal, .rest .medal { grid-row: span 2; align-self: center; width: 2.6rem; height: 2.6rem; }
  .card.tile { flex: 0 1 14.5rem; }
  .tile b { font-size: 1.05rem; }
  .card.rest { flex: none; width: 18rem; border-color: #c87a30; }
  .rest .medal { color: #ff8a90; }
  .card.picked { outline: 3px solid #fff2a8; box-shadow: 0 0 24px #ffd45a; }
  .card.sold { opacity: 0.45; }
  .legendary { border-color: var(--gold); }
  .legendary b { color: var(--gold); }
  .legendary .medal { color: var(--gold); border-color: #8a6a1c; box-shadow: inset 0 0 14px #ffb020aa; }
  .onward { padding-inline: 1.6rem; }
  .loot { display: flex; flex-direction: column; align-items: center; gap: 0.35rem; }
  .gain.aether { color: #7fe7e0; }
  .stage p { font-size: 1.15rem; }
  .story { max-width: 34rem; color: #e0dcf0 !important; }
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
  .gain { color: var(--gold); font-size: 1.2rem; }
</style>
