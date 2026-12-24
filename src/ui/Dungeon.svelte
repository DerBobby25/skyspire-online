<script lang="ts">
  import {
    DUNGEON, abandonRun, buyItem, canChoose, canEnter, chooseBuff, chooseOption, leaveShop, closeRun, cooldownLeft, currentRoom, difficultyFloor, dungeonArtReady,
    enterDungeon, enterRoom, nextTier, rest, runStats, unlockedTiers, upgradeBuff, useDungeonArt,
  } from '../game/dungeon';
  import { PLUS_POWER, buffDef, type OwnedBuff } from '../game/dungeonBuffs';
  import { curseDef, describe } from '../game/dungeonEvents';
  import { ARTS } from '../game/engine';
  import { floorInfo } from '../game/floors';
  import { format } from '../game/format';
  import type { GameState } from '../game/state';
  import Bar from './Bar.svelte';
  import DamageNumbers, { type Float } from './DamageNumbers.svelte';
  import DungeonMap from './DungeonMap.svelte';
  import SkillIcon from './SkillIcon.svelte';

  let { view, act, floats, done, sprite = $bindable() }: {
    view: GameState;
    act: (action: (s: GameState) => unknown) => void;
    floats: Float[];
    done: (key: number) => void;
    sprite?: SVGSVGElement;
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
  let enraged = $derived((run?.fight?.elapsed ?? 0) - DUNGEON.enrageAfter);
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

{#if !run}
  <div class="head">
    <h2>Dungeons</h2>
    <span class="souls">✦ {view.dungeon.souls} Boss Souls</span>
  </div>
  <small>
    Entering freezes your gear, skills and relics, and the tower pauses. HP carries over from room to room and only
    regenerates during fights. Buffs last for one run. The first clear of each dungeon gives a Boss Soul.
  </small>
  <div class="list">
    <div class="entry locked">
      <b>Floor {nextTier(view.highestFloor)} dungeon</b>
      <small>Unlocks when you reach floor {nextTier(view.highestFloor)}.</small>
    </div>
    {#each tiers as tier (tier)}
      {const left = $derived(cooldownLeft(view, tier, now))}
      <div class="entry">
        <b>Floor {tier} dungeon · {floorInfo(tier).theme}</b>
        <small>Recommended strength: floor {difficultyFloor(tier)}</small>
        <small>{view.dungeon.cleared.includes(tier) ? '✔ Cleared' : 'First clear: Boss Soul and a bigger reward'}</small>
        <button disabled={!canEnter(view, tier, now)} onclick={() => act((s) => enterDungeon(s, tier, Date.now()))}>
          {left ? `Ready in ${clock(left)}` : 'Enter'}
        </button>
      </div>
    {/each}
  </div>
{:else}
  <div class="head">
    <h2>Floor {run.tier} dungeon</h2>
    {#if run.phase !== 'over'}<button onclick={giveUp}>Give up</button>{/if}
  </div>
  <div class="run">
    <div class="stagebox">
      {#if run.phase === 'map'}
        {#if run.notice}<p class="notice">{run.notice}</p>{/if}
        <DungeonMap {run} pick={(id) => act((s) => enterRoom(s, id))} />
      {:else if run.phase === 'fight' && run.fight}
        <h3>{enemyName}</h3>
        <div class="monster">
          <svg bind:this={sprite} viewBox="0 0 120 100" class={{ big: room?.kind !== 'monster' }} aria-hidden="true">
            <ellipse cx="60" cy="90" rx="34" ry="6" fill="#000" opacity="0.4" />
            {#if room?.kind === 'boss'}
              <path d="M25 85 L30 40 L18 12 L45 30 L60 8 L75 30 L102 12 L90 40 L95 85 Z" fill={info?.color} />
            {:else if room?.kind === 'elite'}
              <path d="M22 86 L30 45 L14 22 L42 34 L60 18 L78 34 L106 22 L90 45 L98 86 Z" fill={info?.color} />
            {:else}
              <path d="M30 85 Q25 35 60 32 Q95 35 90 85 Z" fill={info?.color} />
            {/if}
            <circle cx="50" cy="55" r="4" fill="#0b1020" />
            <circle cx="70" cy="55" r="4" fill="#0b1020" />
          </svg>
          <DamageNumbers floats={floats.filter((f) => f.target === 'enemy')} {done} />
        </div>
        <Bar value={run.fight.enemyHp.div(run.fight.enemyMaxHp).toNumber()} color="#c2455a" label="{format(run.fight.enemyHp.max(0))} HP" />
        <small class={{ rage: enraged > 0 }}>
          {enraged > 0 ? `Enraged! Damage ×${format(Math.pow(1 + DUNGEON.enragePerSecond, enraged))}` : `Enrages in ${Math.ceil(-enraged)}s`}
        </small>
      {:else if run.phase === 'reward'}
        <h3>{room?.kind === 'elite' ? 'Choose a legendary buff' : 'Choose a buff'}</h3>
        <div class="cards">
          {#each run.choices as id (id)}
            <button class={['card', { legendary: buffDef(id)!.legendary }]} onclick={() => act((s) => chooseBuff(s, id))}>
              <b>{buffDef(id)!.name}</b>
              <span>{effect(id, false)}</span>
            </button>
          {/each}
        </div>
      {:else if run.phase === 'shop'}
        <h3>Shop</h3>
        <p class="glint">◆ {run.glint} Glint</p>
        <div class="cards">
          {#each run.shop as item, i}
            <button class={['card', { legendary: buffDef(item.id)!.legendary }]} disabled={item.sold || run.glint < item.price} onclick={() => act((s) => buyItem(s, i))}>
              <b>{buffDef(item.id)!.name}</b>
              <span>{effect(item.id, false)}</span>
              <span class="glint">{item.sold ? 'Sold' : `◆ ${item.price}`}</span>
            </button>
          {/each}
        </div>
        <button onclick={() => act(leaveShop)}>Leave the shop</button>
      {:else if run.phase === 'event' && run.event}
        <h3>{run.event.title}</h3>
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
        <button class="card" onclick={() => act(rest)}>
          <b>Rest</b>
          <span>Heal to full HP</span>
        </button>
        <small>… or upgrade one buff:</small>
        <div class="cards">
          {#each run.buffs as owned, i}
            {#if !owned.plus}
              <button class={['card', { legendary: buffDef(owned.id)!.legendary }]} onclick={() => act((s) => upgradeBuff(s, i))}>
                <b>{label(owned)}+</b>
                <span>{effect(owned.id, false)}</span>
                <span class="up">→ {effect(owned.id, true)}</span>
              </button>
            {/if}
          {/each}
        </div>
      {:else if run.result}
        <h3 class={run.result.won ? 'won' : 'lost'}>{run.result.won ? 'Dungeon cleared!' : 'Run failed'}</h3>
        {#if run.result.won}
          <p class="gain">+{format(run.result.coins)} coins</p>
          <p class="gain">+{format(run.result.xp)} XP</p>
          {#if run.result.first}<p class="souls">+1 Boss Soul</p>{/if}
        {:else}
          <p><small>You leave with nothing this time.</small></p>
        {/if}
        <button onclick={() => act(closeRun)}>Back to the dungeons</button>
      {/if}
    </div>

    <aside>
      {#if stats}
        <div class="hp">
          <Bar value={run.hp.div(stats.maxHp).toNumber()} color="#2f9e63" label="HP {format(run.hp)} / {format(stats.maxHp)}" />
          <DamageNumbers floats={floats.filter((f) => f.target === 'hero')} {done} />
        </div>
        <small>Attack {format(stats.attack)} · {(1 / stats.attackInterval).toFixed(2)}/s · Crit {Math.round(stats.critChance * 100)}%</small>
      {/if}
      {#if run.phase === 'fight'}
        {#each run.hero.arts as id (id)}
          <button class="art" disabled={!dungeonArtReady(run, id)} onclick={() => act((s) => useDungeonArt(s, id, true, Date.now()))}>
            <SkillIcon {id} />
            <b>{ARTS[id].name}</b>
            <span>{run.fight!.arts[id].cooldown > 0 ? `${Math.ceil(run.fight!.arts[id].cooldown)}s` : 'Ready'}</span>
          </button>
        {/each}
      {/if}
      <p class="glint">◆ {run.glint} Glint</p>
      <h3>Buffs</h3>
      {#each run.buffs as owned}
        <div class={['buff', { legendary: buffDef(owned.id)!.legendary }]}>
          <b>{label(owned)}</b>
          <small>{effect(owned.id, owned.plus)}</small>
        </div>
      {:else}
        <small>Win fights to collect buffs.</small>
      {/each}
      {#each run.curses as id}
        <div class="buff curse">
          <b>{curseDef(id)!.name}</b>
          <small>{curseDef(id)!.text}</small>
        </div>
      {/each}
    </aside>
  </div>
{/if}

<style>
  .glint { color: #7fe7e0; font-weight: 600; }
  .notice { color: #7fe7e0; }
  .story { color: var(--muted); }
  .card .bad { color: #ff8080; }
  .buff.curse { border-color: #a8435a; }
  .buff.curse b { color: #ff8080; }
  .head { display: flex; justify-content: space-between; align-items: center; gap: 1rem; }
  h2, h3, p { margin: 0; }
  h2 { font-size: 1.2rem; }
  h3 { font-size: 1rem; text-align: center; }
  small { color: var(--muted); }
  .souls { color: #c79bff; font-weight: 600; }
  .list { display: grid; grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr)); gap: 0.8rem; }
  .entry { display: flex; flex-direction: column; gap: 0.4rem; border: 1px solid var(--line); border-radius: 8px; padding: 0.8rem; }
  .entry button { margin-top: auto; }
  .locked { opacity: 0.55; border-style: dashed; }
  .run { display: grid; grid-template-columns: minmax(0, 1fr) 17rem; gap: 1rem; align-items: start; }
  .stagebox { display: flex; flex-direction: column; gap: 0.8rem; min-height: 36rem; text-align: center; justify-content: center; }
  .monster { position: relative; height: 16rem; }
  .monster svg { width: 100%; height: 100%; }
  .monster svg.big { filter: drop-shadow(0 0 12px var(--gold)); }
  .rage { color: #ff6b6b; font-weight: 600; }
  .cards { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.6rem; }
  .card { display: flex; flex-direction: column; gap: 0.4rem; width: 12rem; min-height: 6rem; justify-content: center; align-items: center; align-self: center; }
  .card span { color: var(--muted); font-size: 0.85rem; }
  .card .up { color: #6ee7a0; }
  .legendary { border-color: var(--gold); }
  .legendary b { color: var(--gold); }
  aside { display: flex; flex-direction: column; gap: 0.5rem; border-left: 1px solid var(--line); padding-left: 1rem; }
  .hp { position: relative; }
  .art { display: flex; align-items: center; gap: 0.4rem; height: 40px; padding: 0 0.4rem; text-align: left; border-color: var(--gold); }
  .art b { flex: 1; font-size: 0.85rem; }
  .art span { font-size: 0.75rem; color: var(--accent); }
  .buff { border: 1px solid var(--line); border-radius: 6px; padding: 0.3rem 0.5rem; }
  .buff.legendary { border-color: var(--gold); }
  .buff b { display: block; font-size: 0.85rem; }
  .won { color: #6ee7a0; font-size: 1.6rem; }
  .lost { color: #ff6b6b; font-size: 1.6rem; }
  .gain { color: var(--gold); font-size: 1.2rem; }
  .stagebox > button { align-self: center; }
</style>
