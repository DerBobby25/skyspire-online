<script lang="ts">
  import dungeonHall from '../assets/scenery/dungeon-hall.png';
  import studyHall from '../assets/study/hall.png';
  import SkillIcon from './SkillIcon.svelte';
  import { every } from './tick';
  import { pointsSpent, skillDef } from '../game/skills';
  import { play, setDrone, unlockSound } from './sound';
  import Settings from './Settings.svelte';
  import GpuNotice from './gfx/GpuNotice.svelte';
  import FpsCounter from './FpsCounter.svelte';
  import { preloadFloor } from './preload';
  import { fps } from './fps.svelte';
  import { motion } from './motion.svelte';
  import Intro from './Intro.svelte';
  import Tour from './Tour.svelte';
  import Chronicle from './Chronicle.svelte';
  import HeroDialog from './HeroDialog.svelte';
  import HeroAvatar from './HeroAvatar.svelte';
  import { onMount } from 'svelte';
  import { BALANCE, xpToNext } from '../game/balance';
  import { ARTS, artReady, bossUnlocked, canChallengeBoss, challengeBoss, goToFloor, hasArt, useArt, skillPoints, enemyAttack, killReward } from '../game/engine';
  import { currentRoom, inDungeon, nextTier, unlockedTiers } from '../game/dungeon';
  import { advance, MAX_CATCH_UP, STEP } from '../game/loop';
  import Dungeon from './Dungeon.svelte';
  import { FLOORS_PER_THEME, floorInfo, isSummit, SUMMIT_EVERY } from '../game/floors';
  import { format, formatHp } from '../game/format';
  import { loadGame, saveGame, serialize, deserialize } from '../game/save';
  import { newGame, type GameState } from '../game/state';
  import type { ArtId } from '../game/skills';
  import { computeStats } from '../game/stats';
  import Bar from './Bar.svelte';
  import Icon from './Icon.svelte';
  import MonsterStage from './MonsterStage.svelte';
  import RelicDrop from './RelicDrop.svelte';
  import CurrencyPlate from './CurrencyPlate.svelte';
  import wordmark from '../assets/loading/wordmark.png';
  import { APP_VERSION, isIncompatible, isOutdated } from '../game/version';
  import WhatsNew from './WhatsNew.svelte';
  import { sawNews } from './newsSeen';
  import SummitSky from './SummitSky.svelte';
  import Backdrop from './Backdrop.svelte';
  import TowerRail from './TowerRail.svelte';
  import Fallen from './Fallen.svelte';
  import EnemyStats from './EnemyStats.svelte';
  import HeroStats from './HeroStats.svelte';
  import SoulOffering from './SoulOffering.svelte';
  import { flashOnUse } from './artFlash';
  import Shop from './Shop.svelte';
  import { aether } from '../game/engine';
  import { offeredSouls, ownedSouls, soulSlots } from '../game/souls';
  import { flare, flash } from './flare';
  import { glide, paced } from './frames';
  import DamageNumbers, { showHits } from './DamageNumbers.svelte';
  import { die, DEATH_MS } from './death';
  import Decimal from 'break_infinity.js';
  import Equipment from './Equipment.svelte';
  import Relics from './Relics.svelte';
  import SkillTree from './SkillTree.svelte';
  import Raids from './Raids.svelte';
  import RaidScreen from './RaidScreen.svelte';
  import { inRaid } from '../game/raid';

  /** Told once everything has been shown a first time. */
  let { onready }: { onready: () => void } = $props();


  let game: GameState = loadGame();
  // The engine mutates `game`; the UI reads a fresh copy after each change.
  const copy = (): GameState => {
    const run = game.dungeon.run;
    const dungeon = { ...game.dungeon, run: run && { ...run, fight: run.fight && { ...run.fight, arts: { ...run.fight.arts } } } };
    // Whatever the rules change in place has to be a new object, or the page does not see it.
    const way = game.raid.run;
    const raid = {
      ...game.raid,
      run: way && {
        ...way,
        effects: { ...way.effects },
        fight: way.fight && { ...way.fight, arts: structuredClone(way.fight.arts), blow: way.fight.blow && { ...way.fight.blow } },
      },
    };
    return { ...game, fight: { ...game.fight }, dungeon, raid };
  };
  let view = $state.raw(copy());

  let info = $derived(floorInfo(view.floor));
  let stats = $derived(computeStats(view));
  /** A hundredth floor, and whether the hero still stands before its closed gate. */
  let summit = $derived(isSummit(view.floor));

  // The floors one step away, and the summit last reached, which is a jump away at any time.
  let floorsNear = $derived(
    [view.floor - 1, view.floor, view.floor + 1, view.highestFloor - (view.highestFloor % SUMMIT_EVERY)].filter((f) => f >= 1).join(),
  );
  $effect(() => floorsNear.split(',').forEach((f) => preloadFloor(Number(f))));
  let sealed = $derived(summit && !view.fight.isBoss);
  let enemyName = $derived(summit || view.fight.isBoss ? info.towerBoss : info.enemy(view.fight.enemyIndex));

  const artIds = Object.keys(ARTS) as ArtId[];

  let nextKey = 0;

  let sprite: HTMLDivElement;
  let figure: HTMLDivElement;
  let dungeonFigure = $state<HTMLDivElement>();
  let dungeonSprite = $state<HTMLDivElement>();
  // A run in progress is where the player left off.
  let tab = $state<'tower' | 'dungeon' | 'skills' | 'souls' | 'shop' | 'raids'>(inDungeon(game) ? 'dungeon' : inRaid(game) ? 'raids' : 'tower');
  // The gate turns menacing while a boss is being fought.
  let bossFight = $derived(
    tab === 'tower'
      ? view.fight.isBoss
      : tab === 'dungeon' && view.dungeon.run?.phase === 'fight' && currentRoom(view.dungeon.run)?.kind === 'boss',
  );
  // Behind the dungeon tab: the landscape of the run, or of the newest dungeon.
  /** How many more souls could be offered right now. */
  let openPlaces = $derived.by(() => {
    const owned = ownedSouls(view.dungeon.cleared).length;
    return Math.min(owned, soulSlots(owned)) - offeredSouls(view.dungeon.cleared, view.dungeon.offered).length;
  });
  let walled = $derived(tab === 'raids' || tab === 'skills' || tab === 'souls' || tab === 'shop' || (tab === 'dungeon' && !view.dungeon.run));
  let scenery = $derived(
    tab !== 'dungeon' ? info : floorInfo(view.dungeon.run?.tier ?? unlockedTiers(view.highestFloor).at(-1) ?? nextTier(view.highestFloor)),
  );
  // What is out of sight must stand still: hiding it is not enough, its animations would go on being worked out on
  // every frame. The sky takes a few seconds to cover the hall at a summit, so that one waits.
  let covered = $derived(tab === 'tower' && summit && view.fight.isBoss);
  let buried = $state(false);
  $effect(() => {
    if (!covered) {
      buried = false;
      return;
    }
    const wait = setTimeout(() => (buried = true), 4000);
    return () => clearTimeout(wait);
  });
  let tour = $state<ReturnType<typeof Tour>>();
  // Behind the loading screen every tab is shown once. The browser needs a moment the first time it draws the effects
  // of one, which would otherwise be felt as a stutter on the first visit.
  let warming = $state(true);
  onMount(() => {
    const start = tab;
    // A page nobody is looking at draws no frames, so there is a time limit as well.
    const drawn = () => new Promise((done) => (requestAnimationFrame(() => requestAnimationFrame(done)), setTimeout(done, 500)));
    void (async () => {
      for (const next of ['dungeon', 'raids', 'skills', 'souls', 'shop', 'tower'] as const) {
        if (document.hidden) break;
        tab = next;
        await drawn();
      }
      tab = start;
      await drawn();
      warming = false;
      onready();
    })();
  });
  // What has to be settled first was settled before the game started (see Prelude.svelte); then comes the walkthrough.
  const TOURED = 'skyspire-tour-seen';
  let toured = $state(localStorage.getItem(TOURED) === '1');

  function finishTour() {
    localStorage.setItem(TOURED, '1');
    toured = true;
  }
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  /** Whether nothing is to be thrown about, by the system's wish or the game's setting. */
  const stillness = () => reducedMotion.matches || motion.level === 'minimal';
  /** Filters are redrawn on every frame, so only the full setting flashes with them. */
  const tint = (filter: string) => (motion.level === 'full' ? filter : 'none');

  let flinch: Animation | undefined;
  let glare: Animation | undefined;
  /** When the enemy last took a critical hit. One that follows soon on another throws it about much less. */
  let lastCrit = -Infinity;
  const CRIT_LULL = 1000;

  function shakeEnemy(crit: boolean) {
    if (stillness()) return;
    // A summit boss is far too mighty to be thrown about: it barely flinches.
    const heavy = !inDungeon(game) && game.fight.isBoss && isSummit(game.floor);
    // Only ever from side to side: tipping or swelling would smear the pixels.
    const fresh = crit && performance.now() - lastCrit >= CRIT_LULL;
    if (crit) lastCrit = performance.now();
    const x = heavy ? (fresh ? 4 : crit ? 2 : 1) : fresh ? 18 : crit ? 8 : 5;
    // A raid moves its enemy itself.
    if (inRaid(game)) return;
    const foe = inDungeon(game) ? dungeonSprite : sprite;
    if (!foe?.checkVisibility()) return;
    const timing = { duration: fresh ? 420 : crit ? 240 : 200, easing: 'ease-out' };
    // The jolt and the flash are apart, on the box and on what is in it, and a new hit ends the last one's: two
    // movements at once, or both in one, would have to be worked out on every frame.
    flinch?.cancel();
    glare?.cancel();
    const jerk = foe?.animate(
      [
        { transform: 'none' },
        { transform: `translateX(${-x}px)` },
        { transform: `translateX(${x}px)` },
        { transform: `translateX(${-x / 2}px)` },
        { transform: `translateX(${x / 3}px)` },
        { transform: 'none' },
      ],
      timing,
    );
    flinch = jerk && glide(jerk);
    if (motion.level === 'full') {
      const bright = `brightness(${fresh ? (heavy ? 1.35 : 2) : crit ? (heavy ? 1.2 : 1.45) : heavy ? 1.1 : 1.3})`;
      const inner = foe.firstElementChild;
      glare = inner ? glide(inner.animate([{ filter: 'none' }, { filter: bright, offset: 0.2 }, { filter: 'none' }], timing)) : undefined;
    }
  }

  let jolt: Animation | undefined;

  /** A hit on the hero: a short jolt with a red flash. */
  function shakeHero() {
    const hero = inRaid(game) ? raidFigure : inDungeon(game) ? dungeonFigure : figure;
    if (stillness() || !hero?.checkVisibility()) return;
    // A new hit ends the last jolt: two at once would have to be worked out on every frame.
    jolt?.cancel();
    jolt = glide(hero.animate(
      [
        { transform: 'none' },
        { transform: 'translateX(-7px) rotate(-4deg)', filter: tint('brightness(1.4) sepia(1) hue-rotate(-50deg) saturate(4)') },
        { transform: 'translateX(6px) rotate(3deg)' },
        { transform: 'translateX(-3px)' },
        { transform: 'none' },
      ],
      { duration: 240, easing: 'ease-out' },
    ));
  }

  const monster = (s: GameState) => `${s.floor}-${s.fight.enemyIndex}-${s.fight.isBoss}`;
  let lastMonster = monster(game);

  /** How long the bar of a beaten monster stays, empty. */
  const SLAIN_MS = 350;
  /** Deaths closer together than this are not shown, so that the monsters after them are seen as well. */
  const DEATH_GAP = 800;
  let diedAt = -DEATH_GAP;
  /** The monster just beaten, whose name and empty bar are still shown. */
  let slain = $state.raw<{ name: string; max: Decimal; boss: boolean; floor: number } | null>(null);

  // Called before `view` is renewed: it and the page still show the fight as it was.
  function watchSpawn() {
    if (monster(game) === lastMonster) return;
    lastMonster = monster(game);
    // Only a victory counts the enemies up.
    const killed = game.fight.enemyIndex > view.fight.enemyIndex;
    let dying = false;
    if (killed && !document.hidden && performance.now() - diedAt >= DEATH_GAP) {
      diedAt = performance.now();
      slain = { name: enemyName, max: view.fight.enemyMaxHp, boss: view.fight.isBoss, floor: view.floor };
      setTimeout(() => (slain = null), SLAIN_MS);
      if (!stillness() && sprite?.checkVisibility()) {
        die(sprite);
        dying = true;
      }
    }
    if (stillness() || !sprite?.checkVisibility()) return;
    // The next one appears as the beaten one is nearly gone.
    paced(sprite.animate(dying ? [{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }] : [{ opacity: 0 }, { opacity: 1 }], { duration: dying ? DEATH_MS + 100 : 300, easing: 'ease-in' }));
  }

  /** A won dungeon fight stays on screen for a moment, so that the enemy is seen to fall. */
  const HELD_MS = 600;
  let held = $state.raw<GameState | null>(null);

  function watchDungeon() {
    const before = view.dungeon.run;
    const run = game.dungeon.run;
    if (held || before?.phase !== 'fight' || !before.fight || !run || run.phase === 'fight' || run.result?.won === false) return;
    held = { ...view, dungeon: { ...view.dungeon, run: { ...before, fight: { ...before.fight, enemyHp: new Decimal(0) } } } };
    setTimeout(() => (held = null), HELD_MS);
    if (!stillness() && dungeonSprite?.checkVisibility() && !document.hidden) {
      die(dungeonSprite);
      dungeonSprite.style.visibility = 'hidden';
    }
  }

  let editingHero = $state(false);
  let raidFigure = $state<HTMLDivElement>();

  /** Relics that just dropped. They have their own list, so damage numbers cannot crowd them out. */
  let drops = $state.raw<{ key: number; rarity: number; shift: number }[]>([]);

  const FANFARE = 6200;
  let fanfareEnds = 0;

  /** A shockwave for every second attack of a summit boss, starting where the boss stands. */
  let attacks = 0;
  let waves = $state.raw<{ key: number; x: number; y: number }[]>([]);

  function sendWave() {
    const attacked = game.hits.some((hit) => hit.target === 'hero' && (hit.kind === 'damage' || hit.kind === 'miss'));
    if (!attacked || tab !== 'tower' || !game.fight.isBoss || !isSummit(game.floor) || !sprite) return;
    // Every other attack only, so the fight is not drowned in them.
    if (attacks++ % 2) return;
    const box = sprite.getBoundingClientRect();
    // The first waves stay silent, so they do not drum over the arrival music.
    if (performance.now() >= fanfareEnds) play('wave');
    waves = [...waves, { key: nextKey++, x: box.left + box.width / 2, y: box.top + box.height * 0.55 }].slice(-4);
  }

  /** Turns the engine's new hits into floating numbers. */
  function collectHits() {
    if (!game.hits.length) return;
    // Hidden tabs do not animate, so nothing is queued there.
    if (!document.hidden) {
      sendWave();
      // Misses do not move the enemy; one shake per update, the critical one wins.
      const landed = game.hits.filter((hit) => hit.target === 'enemy' && hit.kind === 'damage');
      if (landed.length) shakeEnemy(landed.some((hit) => hit.crit));
      if (game.hits.some((hit) => hit.target === 'hero' && hit.kind === 'damage')) shakeHero();
      showHits(game.hits);
      for (const hit of game.hits.filter((h) => h.kind === 'relic')) {
        // Relics that drop together stand side by side.
        const shift = [0, -130, 130][drops.length % 3]!;
        drops = [...drops, { key: nextKey++, rarity: hit.amount.toNumber(), shift }].slice(-3);
      }
      for (const hit of game.hits) {
        if (hit.kind === 'miss') play('miss');
        else if (hit.kind === 'relic') play(`relic${hit.amount.toNumber() as 0 | 1 | 2 | 3 | 4 | 5}`);
        else if (hit.kind === 'heal') play('heal');
        else if (hit.kind === 'damage') play(hit.target === 'hero' ? 'hurt' : hit.crit ? 'crit' : 'hit');
      }
    }
    game.hits = [];
  }

  const FLASH_GAP = 1500;
  /** Counts level-up flashes; each new value restarts the animation. */
  let levelFlash = $state(0);
  let lastLevel = game.level;
  let lastFlash = -FLASH_GAP;

  function watchLevel() {
    // Spaced out, so rapid level-ups do not turn into a constant flicker.
    if (game.level > lastLevel && performance.now() - lastFlash >= FLASH_GAP) {
      levelFlash += 1;
      play('level');
      lastFlash = performance.now();
    }
    lastLevel = game.level;
  }

  let lastFloor = game.highestFloor;
  let dead = game.respawn > 0;
  let runOver = game.dungeon.run?.phase === 'over';

  /** Where the starry sky tears open: the middle of the boss. */
  let skyOrigin = $state.raw({ x: window.innerWidth * 0.75, y: window.innerHeight * 0.45 });
  /** Counts summit bosses arriving, to play their entrance. */
  let arrival = $state(0);
  let facingSummit = game.fight.isBoss && isSummit(game.floor);

  /** Whether a boss other than a summit's stands before the hero, in the tower and in a dungeon. */
  const towerBoss = (s: GameState) => s.fight.isBoss && !isSummit(s.floor);
  const dungeonBoss = ({ dungeon: { run } }: GameState) => run?.phase === 'fight' && currentRoom(run)?.kind === 'boss';
  let facingBoss = towerBoss(game);
  let facingDungeonBoss = dungeonBoss(game);

  /** The gatekeeper on screen and its phase, to sound each of its entrances. */
  const gatekeeper = ({ raid: { run } }: GameState) => (run?.fight && run.steps[run.at] === 'boss' ? run.fight.phase : -1);
  let facingGatekeeper = gatekeeper(game);
  let raidOver = game.raid.run?.phase === 'over';

  function watchRaid() {
    const phase = gatekeeper(game);
    // Each keeper is heard arriving and changing shape; the third has one phase more.
    const cries = [['bellwarden', 'phase1', 'phase2'], ['shepherd', 'shepherd1', 'shepherd2'], ['jailer', 'jailer2', 'jailer3', 'horrorshift']] as const;
    const cry = phase > facingGatekeeper ? cries[game.raid.run!.raid]?.[phase] : undefined;
    if (cry) play(cry);
    if (phase === -1 && facingGatekeeper >= 0 && game.raid.run?.phase === 'gate') play(game.raid.run.raid === 2 ? 'portalopen' : 'gate');
    facingGatekeeper = phase;
    const result = game.raid.run?.result;
    if (result && !raidOver) play(result.outcome === 'left' ? 'boss' : (['gameover', 'deepover', 'abyssover'] as const)[game.raid.run!.raid]!);
    raidOver = !!result;
  }

  function watchFight() {
    watchRaid();
    // A summit's lord has an arrival of its own, further down.
    if ((towerBoss(game) && !facingBoss) || (dungeonBoss(game) && !facingDungeonBoss)) play(towerBoss(game) && !facingBoss && game.floor % FLOORS_PER_THEME === 0 ? 'overlord' : 'arrive');
    facingBoss = towerBoss(game);
    facingDungeonBoss = dungeonBoss(game);
    const summoned = game.fight.isBoss && isSummit(game.floor);
    if (summoned && !facingSummit) {
      play('summit');
      const box = sprite?.getBoundingClientRect();
      if (box?.width) skyOrigin = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
      fanfareEnds = performance.now() + FANFARE;
      arrival += 1;
      attacks = 0;
      if (sprite && !stillness()) {
        paced(sprite.animate(
          [{ opacity: 0, transform: 'scale(0.2)', filter: 'brightness(8)' }, { opacity: 0, transform: 'scale(0.2)', offset: 0.35 }, { opacity: 1, transform: 'scale(1.15)', filter: 'brightness(3)', offset: 0.8 }, { transform: 'none' }],
          { duration: 2000, easing: 'ease-out' },
        ));
      }
    }
    if (!summoned) arrival = 0;
    facingSummit = summoned;
    // The hum fades in as the arrival music dies away, and lasts as long as the fight.
    setDrone(summoned && tab === 'tower' && performance.now() >= fanfareEnds - 1200);
    if (game.highestFloor > lastFloor) play('boss');
    if (game.respawn > 0 && !dead) play('death');
    lastFloor = game.highestFloor;
    dead = game.respawn > 0;
    const result = game.dungeon.run?.result;
    if (result && !runOver) play(result.won ? 'boss' : 'death');
    runOver = !!result;
  }

  /** What the player's clicks can change, to pick the matching sound. */
  const wealth = () => ({
    gear: Object.values(game.gear).reduce((sum, level) => sum + level, 0),
    points: pointsSpent(game.skills),
    build: game.activeBuild,
    coins: game.coins,
    glint: game.dungeon.run?.glint ?? 0,
    effects: (game.dungeon.run?.buffs.length ?? 0) + (game.dungeon.run?.curses.length ?? 0),
    plus: game.dungeon.run?.buffs.filter((b) => b.plus).length ?? 0,
    resting: game.dungeon.run?.phase === 'campfire',
  });

  function act(action: (s: GameState) => unknown) {
    const before = wealth();
    action(game);
    const after = wealth();
    if (after.gear > before.gear) play('buy');
    else if (after.build === before.build && after.points > before.points) play('learn');
    else if (after.coins.gt(before.coins)) play('sell');
    // Dungeon choices: paying Glint, gaining something, or resting at a campfire.
    if (after.glint < before.glint) play('buy');
    else if (after.effects > before.effects || after.plus > before.plus) play('learn');
    else if (after.glint > before.glint) play('sell');
    else if (before.resting && !after.resting) play('heal');
    collectHits();
    watchFight();
    watchSpawn();
    watchDungeon();
    view = copy();
  }

  function replace(next: GameState) {
    game = next;
    lastLevel = next.level;
    lastFloor = next.highestFloor;
    dead = next.respawn > 0;
    runOver = next.dungeon.run?.phase === 'over';
    levelFlash = 0;
    saveGame(game);
    view = copy();
  }

  /** Set once the page is about to be loaded anew. */
  let leaving = false;

  /**
   * Back to the start, for a save that has something to settle before the game. The page is left as it is until it is
   * gone: shown the new save, it would already ask those things over the running game.
   */
  function restart(next: GameState) {
    leaving = true;
    game = next;
    saveGame(game);
    location.reload();
  }

  function exportSave() {
    const text = btoa(serialize(game));
    // A long save may be cut short in the box, so it goes to the clipboard as well.
    void navigator.clipboard?.writeText(text).catch(() => {});
    prompt('Copy your save (it is in your clipboard too):', text);
  }

  function importSave() {
    const text = prompt('Paste your save:');
    if (!text) return;
    try {
      const loaded = deserialize(atob(text.trim()));
      // Refused before it replaces anything: the current progress stays.
      if (isIncompatible(loaded.appVersion)) alert('That save is from an older version and is not compatible with this one.');
      else if (!loaded.name || isOutdated(loaded.appVersion)) restart(loaded);
      else replace(loaded);
    } catch {
      alert('That save could not be read.');
    }
  }

  function reset() {
    if (!confirm('Delete all progress and start over?')) return;
    // Someone starting over meets everything as it is.
    sawNews();
    restart(newGame());
  }

  onMount(() => {
    let last = performance.now();
    let pending = 0;
    // On the sprites' clock, so that the numbers change in the same frames.
    const stopLoop = every(100, () => {
      const now = performance.now();
      // Nothing happens while the player reads or fills in a dialog. Nor does a raid's fight go on behind the loading
      // screen: its screen, which holds it for what is told before it, is not there yet.
      if (leaving || (warming && game.raid.run?.phase === 'fight') || document.querySelector('dialog[open]')) {
        last = now;
        return;
      }
      // Background tabs run timers rarely, so catch up in small steps.
      pending = Math.min(MAX_CATCH_UP, pending + (now - last) / 1000);
      last = now;
      while (pending >= STEP) {
        advance(game, STEP, Date.now());
        pending -= STEP;
      }
      collectHits();
      watchLevel();
      watchFight();
      watchSpawn();
      watchDungeon();
      view = copy();
    });
    const autosave = setInterval(() => saveGame(game), 5000);
    const flush = () => saveGame(game);
    window.addEventListener('pagehide', flush);
    return () => {
      stopLoop();
      clearInterval(autosave);
      window.removeEventListener('pagehide', flush);
    };
  });
</script>

{#if !warming && toured}
  <GpuNotice />
{/if}

<svelte:window onpointerdown={unlockSound} onkeydown={unlockSound} />

<!-- The skill tree has a hall of its own. The dungeon list shows many landscapes and the raids are not on any floor, so
     behind them there is only a stone wall. The floor's hall is just hidden, not removed: it keeps its place. -->
<div class={['hall', { gone: walled, covered, asleep: walled || buried || !!view.raid.run }]}>
  <Backdrop theme={scenery.index} boss={bossFight} summit={tab === 'tower' && summit} greater={tab === 'tower' && view.floor % FLOORS_PER_THEME === 0} />
</div>
{#if tab === 'skills'}
  <div class="plain" style:background-image="radial-gradient(ellipse at 50% 45%, #0000 45%, #0007), url({studyHall})" aria-hidden="true"></div>
{:else if walled}
  <!-- The picture is named here and not in the stylesheet, where the dev server leaves its path unresolved. -->
  <div class={['plain', { ember: tab === 'raids' }]} style:background-image="radial-gradient(ellipse at 50% 30%, #0000 40%, #0008), linear-gradient(var(--tint, #0000), var(--tint, #0000)), url({dungeonHall})" aria-hidden="true"></div>
{/if}

{#if tab === 'tower'}
  <SummitSky on={summit && view.fight.isBoss} origin={skyOrigin} {waves} done={(key) => (waves = waves.filter((w) => w.key !== key))} />
{/if}

{#if arrival && tab === 'tower'}
  <!-- A summit boss arriving: the page flashes and its name is called out. -->
  {#key arrival}
    <div class="arrival" aria-hidden="true">
      <div class="herald"><small>Summit Lord of floor {view.floor}</small><b>{info.towerBoss}</b></div>
    </div>
  {/key}
{/if}

{#if view.raid.run && !warming}
  <RaidScreen {view} {act} bind:figure={raidFigure}>
    {#snippet settings()}<Settings onexport={exportSave} onimport={importSave} onreset={reset} />{/snippet}
  </RaidScreen>
{/if}

<!-- A raid takes the whole screen: what is behind it is not drawn at all. -->
<main style:--theme={info.color} style:display={view.raid.run && !warming ? 'none' : null} class={{ away: tab !== 'tower' }}>
  <header>
    <h1>
      <img src={wordmark} alt="Skyspire" />
      <small class="version" title="Game version">v{APP_VERSION}</small>
    </h1>
    <nav>
      <button class={{ on: tab === 'tower' }} aria-pressed={tab === 'tower'} onclick={() => (tab = 'tower')}><Icon name="tower" /> Tower</button>
      <button class={['skilltab', { on: tab === 'skills' }]} aria-pressed={tab === 'skills'} onclick={() => (tab = 'skills')}>
        <Icon name="hero" /> Skills
        {#if skillPoints(view) > 0}<span class="badge" title="Free skill points">{format(skillPoints(view))}</span>{/if}
      </button>
      <button class={['soultab', { on: tab === 'souls' }]} aria-pressed={tab === 'souls'} onclick={() => (tab = 'souls')}>
        <Icon name="soul" /> Soul Offering
        {#if openPlaces > 0}<span class="badge" title="Souls that could be offered">{openPlaces}</span>{/if}
      </button>
      <button class={['shoptab', { on: tab === 'shop' }]} aria-pressed={tab === 'shop'} onclick={() => (tab = 'shop')}>
        <Icon name="aether" /> Shop
      </button>
      <button class={['challenge', { on: tab === 'dungeon' }]} aria-pressed={tab === 'dungeon'} onclick={() => (tab = 'dungeon')}><Icon name="gate" /> Dungeon</button>
      <button class={['raid', { on: tab === 'raids' }]} aria-pressed={tab === 'raids'} onclick={() => (tab = 'raids')}><Icon name="raid" /> Raids</button>
    </nav>
    <div class="tools">
      <CurrencyPlate kind="coins" amount={format(view.coins)} />
      <CurrencyPlate kind="aether" amount={String(aether(view))} />
      <Chronicle {view} />
      <Settings onexport={exportSave} onimport={importSave} onreset={reset} />
      {#if !warming}
  <Intro first={!toured} ontour={() => tour?.start()} />
        <WhatsNew seen={APP_VERSION} onseen={sawNews} />
        <HeroDialog
          name={view.name}
          look={view.look}
          gear={view.gear}
          bind:editing={editingHero}
          onsave={(name, look) =>
            act((s) => {
              s.name = name;
              s.look = look;
              saveGame(s);
            })}
        />
      {/if}
    </div>
  </header>

  {#if tab === 'skills'}
    <section class="page skills">
      <SkillTree {view} {act} />
    </section>
  {/if}

  {#if tab === 'souls'}
    <section class="page">
      <SoulOffering {view} {act} />
    </section>
  {/if}

  {#if tab === 'shop'}
    <section class="page">
      <Shop {view} {act} />
    </section>
  {/if}

  {#if tab === 'raids'}
    <section class="page">
      <Raids {view} {act} />
    </section>
  {/if}

  {#if tab === 'dungeon'}
    <section class="page">
      <Dungeon view={held ?? view} {act} bind:sprite={dungeonSprite} bind:figure={dungeonFigure} />
    </section>
  {/if}

  <section class={['panel', 'profile', { shake: view.respawn > 0 }]}>
    {#if view.respawn > 0}<Fallen left={view.respawn} total={BALANCE.respawnTime} />{/if}
    {#key levelFlash}
      {#if levelFlash}<div class="levelup frame" aria-hidden="true" {@attach flare}></div>{/if}
    {/key}
    <div class="figure">
      <!-- What happens to the hero shows on the hero: damage and healing numbers, and the jolt. -->
      <div class="portrait-box">
        <div class="jolt" bind:this={figure}><HeroAvatar gear={view.gear} look={view.look} relics={view.equipped} /></div>
        <DamageNumbers target="hero" />
      </div>
      <HeroStats {view} {stats} />
    </div>

    <h2 class="who">
      <Icon name="hero" /> {view.name || 'Climber'} · Lv {format(view.level)}
      <button class="edit" aria-label="Change your hero" title="Change your hero" onclick={() => (editingHero = true)}>✎</button>
    </h2>
    <div class="stage">
      <Bar trail="green" value={view.heroHp.div(stats.maxHp).toNumber()} color="#2f9e63" label="{formatHp(view.heroHp)} / {formatHp(stats.maxHp)}" />
    </div>
    <div class="stage">
      <Bar value={view.xp.div(xpToNext(view.level)).toNumber()} color="#3b6fd4" label="XP {format(view.xp)} / {format(xpToNext(view.level))}" />
      {#key levelFlash}
        {#if levelFlash}<div class="levelup bright" aria-hidden="true" {@attach flash}></div>{/if}
      {/key}
    </div>
    <div class="arts" role="group" aria-label="Sword arts">
      {#each artIds.filter((id) => hasArt(view, id)) as id (id)}
        {const left = $derived(view.arts[id].cooldown)}
        <div class="tile">
          <button class="art" style:position="relative" {@attach flashOnUse(left)} disabled={!artReady(view, id)} aria-label="{ARTS[id].name}, {left > 0 ? `ready in ${Math.ceil(left)} seconds` : 'ready'}" onclick={() => act((s) => useArt(s, id))}>
            <SkillIcon {id} />
            <span class="cost">{left > 0 ? `${Math.ceil(left)}s` : 'Ready'}</span>
          </button>
          <div class="tip" role="tooltip">
            <b>{ARTS[id].name}</b>
            {skillDef(id)!.effect}.
            <span>Cooldown {ARTS[id].cooldown}s. {view.autoArts ? (id === 'wind' ? 'It fires on its own once none of its healing would be wasted.' : 'It fires on its own as soon as it is ready.') : 'Click to use it.'}</span>
          </div>
        </div>
      {:else}
        <small>Learn sword arts in the Skills tab.</small>
      {/each}
    </div>
    {#if artIds.some((id) => hasArt(view, id))}
      {#if view.shop.owned.arts}
        <label class="auto-arts">
          <input type="checkbox" checked={view.autoArts} onchange={(e) => act((s) => (s.autoArts = e.currentTarget.checked))} />
          Use sword arts automatically
        </label>
      {/if}
    {/if}
  </section>

  <section class="arena" data-stage>
    <i class="groundline" data-ground aria-hidden="true"></i>
    {#if inDungeon(view)}
      <p class="paused">The tower is paused while your dungeon run goes on.</p>
    {/if}
    <div class="row">
      <button disabled={view.floor <= 1} onclick={() => act((s) => goToFloor(s, s.floor - 1))} aria-label="Floor down">▼</button>
      <div class="title">
        <h2>Floor {view.floor}</h2>
        <small>{info.theme}</small>
      </div>
      <button disabled={view.floor >= view.highestFloor} onclick={() => act((s) => goToFloor(s, s.floor + 1))} aria-label="Floor up">▲</button>
    </div>

    <div class="stage monster">
    <!-- The summit's lord floats: up and down by the outer box, sideways by the inner. -->
    <div class={['mount', { floating: summit && view.fight.isBoss }]}>
      <div class="sway">
        <div bind:this={sprite} class={['foe', { boss: view.fight.isBoss, summit, sealed, dead: view.wait > 0 }]}>
          <MonsterStage burning={(view.fight.burn ?? 0) > 0 && view.wait <= 0} theme={info.index} index={view.fight.enemyIndex} rank={summit ? 'summit' : !view.fight.isBoss ? 'monster' : view.floor % FLOORS_PER_THEME === 0 ? 'overlord' : 'boss'} view={summit ? [-4, -24, 128, 120] : [0, 0, 120, 100]} shadow={summit ? { colour: '#ffd35a', halo: '#1a0430', drop: 0 } : !view.fight.isBoss ? { colour: '#0008', drop: 8 } : view.floor % FLOORS_PER_THEME === 0 ? { colour: '#8a2be2', halo: '#0b0014', drop: 0 } : { colour: info.color, drop: 0 }} />
        </div>
      </div>
    </div>
      <DamageNumbers target="enemy" />
      {#each drops as drop (drop.key)}
        <RelicDrop rarity={drop.rarity} shift={drop.shift} done={() => (drops = drops.filter((d) => d.key !== drop.key))} />
      {/each}
    </div>

    <h3 class={{ boss: slain ? slain.boss : view.fight.isBoss, greater: (slain?.floor ?? view.floor) % FLOORS_PER_THEME === 0 }}>{slain?.name ?? enemyName}</h3>
    {#if view.fight.isBoss}
      <p class="hint"><small>Bosses grow stronger the longer a fight lasts.</small></p>
    {/if}
    {#if !sealed}<EnemyStats floor={view.floor} attack={enemyAttack(view)} growing={view.fight.isBoss} hero={stats} maxMiss={view.fight.isBoss ? BALANCE.bossMaxMiss : 1} reward={killReward(view, stats)} />{/if}
    {#if sealed}
      <p><small>No monsters dwell here. Only the Summit Lord waits behind the gate.</small></p>
    {:else}
      <Bar trail="orange" slain={!!slain} value={slain ? 0 : view.fight.enemyHp.div(view.fight.enemyMaxHp).toNumber()} color="#c2455a" label={slain ? `0 / ${formatHp(slain.max)}` : `${formatHp(view.fight.enemyHp)} / ${formatHp(view.fight.enemyMaxHp)}`} />
    {/if}

    {#if view.floor === view.highestFloor}
      {#if !summit}
        <Bar
          value={view.exploration / stats.killsNeeded}
          color="#6b56c9"
          label={bossUnlocked(view) ? 'Boss room found' : `Exploring ${view.exploration} / ${stats.killsNeeded}`}
        />
      {/if}
      <div class="row">
        {#if view.shop.owned.advance}
        <label>
          <input type="checkbox" checked={view.autoBoss} onchange={(e) =>
              act((s) => {
                s.autoBoss = e.currentTarget.checked;
                // Switched on by hand, it goes right away.
                if (s.autoBoss) s.bossCooldown = 0;
              })} />
          Auto-advance
          {#if view.bossCooldown > 0 && view.autoBoss}<small>(retry in {Math.ceil(view.bossCooldown)}s)</small>{/if}
        </label>
        {:else}
          <small>Auto-advance is sold in the Shop.</small>
        {/if}
        <button disabled={!canChallengeBoss(view)} onclick={() => act(challengeBoss)}>Challenge {info.towerBoss}</button>
      </div>
    {:else}
      {#if summit}
        <p><small>Already defeated: another victory is worth almost nothing.</small></p>
        <button disabled={!canChallengeBoss(view)} onclick={() => act(challengeBoss)}>Challenge {info.towerBoss} again</button>
      {:else}
        <p><small>Floor cleared. Farming here.</small></p>
      {/if}
      <button onclick={() => act((s) => goToFloor(s, s.highestFloor))}>Return to floor {view.highestFloor}</button>
    {/if}
  </section>

  <aside class="panel rail" aria-label="Tower">
    <TowerRail {view} {act} />
  </aside>

  <section class="panel gear">
    <Equipment {view} {act} />
  </section>

  <section class="panel relics">
    <Relics {view} {act} />
  </section>

</main>

{#if !warming}
  <Tour bind:this={tour} bind:tab ondone={finishTour} />
{/if}
{#if fps.shown}<FpsCounter />{/if}



<style>
  main { max-width: 2560px; margin: 0 auto; padding: 1rem 1rem 0.25rem; display: grid; grid-template-columns: minmax(19rem, 21rem) minmax(21rem, 27rem) minmax(22rem, 1fr) 5.5rem; grid-template-rows: auto auto auto auto; align-items: start; gap: 1rem; }
  /* Equal side columns keep the tabs in the middle, however wide the title and the tools are. */
  header { grid-column: 1 / -1; margin-bottom: 0.6rem; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 0.5rem; }
  /* A light shade over the hall, from the top of the page down to the logo's lower edge, so that what is up
     there stands out. The shadow carries it to both edges of the window without making the page wider. */
  header { position: relative; }
  header::before {
    content: ''; position: absolute; z-index: -1; left: 0; right: 0; top: -2rem; height: calc(50% + 3.65rem); pointer-events: none;
    background: var(--shade); box-shadow: 0 0 0 100vmax var(--shade); clip-path: inset(0 -100vmax); --shade: #04060c8c;
  }
  header > h1 { justify-self: start; }
  header > .tools { justify-self: end; }
  /* Level with the title, in the middle of the shaded strip. */
  header > nav, header > .tools { position: relative; top: -0.3rem; }
  h1 { position: relative; top: -0.3rem; isolation: isolate; margin: 0; font-size: 1.4rem; text-shadow: 0 2px 4px #000; display: flex; align-items: center; gap: 0.5rem; }
  /* The painted name, its letters level with the tabs; the dot of the I stands out above them. */
  h1 img { display: block; margin: -8px 0 -10px -4px; image-rendering: pixelated; }
  /* Reaches out to the page edges, past main's padding. */
  h2 { margin: 0; font-size: 1.1rem; }
  h3 { margin: 0.5rem 0 0; font-size: 0.95rem; }
  small { color: var(--muted); }
  p { margin: 0; }
  .tools { display: flex; align-items: center; gap: 1rem; }
  .on { border-color: var(--accent); }
  nav { display: flex; gap: 0.3rem; }
  nav .on { background: var(--accent); color: var(--bg); font-weight: 600; }
  /* Orange and set a little apart: a challenge, not one of the everyday views. */
  nav .challenge { margin-left: 0.7rem; border-color: #ff9f43; color: #ffb366; }
  nav .challenge.on { background: #ff9f43; color: #241200; }
  /* Beyond the dungeon: glowing from orange into red. */
  nav .raid { border-color: #ff5a1f; background: linear-gradient(135deg, #ff9f4333, #e0240f66); color: #ffc08a; font-weight: 600; box-shadow: 0 0 10px #ff3b1466; }
  nav .raid.on { background: linear-gradient(135deg, #ffa62b, #e0240f); color: #fff; box-shadow: 0 0 18px #ff3b14; text-shadow: 0 1px 2px #5a0a00; }
  .page { grid-column: 1 / -1; }
  /* What is out of sight is hidden and its animations are paused. Not with content-visibility: the browser no longer
     restyles what that hides, so the pause would never reach it and the animations would run on. */
  .hall.gone { visibility: hidden; }
  /* Only once the starry sky has fully opened over it; it is back at once when the sky closes. */
  .hall.covered { visibility: hidden; transition: visibility 0s 4s; }
  .hall.asleep :global(*) { animation-play-state: paused !important; }
  /* A wall of dark grey blocks, a little darker towards the edges. */
  .plain {
    position: fixed; inset: 0; z-index: -1; pointer-events: none;
    background-position: 50% 100%; background-size: cover;
    image-rendering: pixelated;
  }
  /* The same wall for the raids, in the glow of something hot behind it. */
  .plain.ember { --tint: #ff6a1f2e; }
  .skills { display: flex; flex-direction: column; gap: 0.6rem; }
  .badge { display: inline-block; min-width: 1.3rem; margin-left: 0.2rem; padding: 0 0.3rem; border-radius: 0.7rem; background: var(--gold); color: #1a1200; font-size: 0.75rem; font-weight: 800; }
  .paused { color: var(--gold); }
  /* The tower stays in the page, only hidden, so its parts keep their state. */
  main.away > :not(header, .page) { display: none; }
  /* No empty rows below the dungeon: their gaps would make the page scroll. */
  main.away { grid-template-rows: auto auto; }
  .panel { background: color-mix(in srgb, var(--panel) 88%, transparent); border: 1px solid var(--line); border-radius: 10px; padding: 1rem; display: flex; flex-direction: column; gap: 0.6rem; }
  .stage { position: relative; }
  .profile { position: relative; }
  /* Blinked by flare.ts. Hard edges only: a soft glow costs far more to mix. */
  .levelup { position: absolute; pointer-events: none; opacity: 0; }
  .levelup.frame { inset: -1px; border: 3px solid var(--accent); box-shadow: 0 0 0 3px #5ad1ff59, inset 0 0 0 3px #5ad1ff59; }
  .levelup.bright { inset: 0; border-radius: 4px; background: #bdeeff80; }
  .shake { animation: shake 0.5s; }
  @keyframes shake {
    20%, 60% { transform: translateX(-10px); }
    40%, 80% { transform: translateX(10px); }
  }
  @media (prefers-reduced-motion: reduce) {
    .shake { animation: none; }
  }
  .profile { grid-column: 1; grid-row: 2; position: relative; }
  .edit { margin-left: auto; padding: 0 0.45rem; font-size: 0.9rem; line-height: 1.5; }
  h2.who { display: flex; align-items: center; gap: 0.35rem; }
  .gear { grid-column: 1; grid-row: 3; align-self: stretch; }
  /* As tall as the panels beside it: it takes its rows' height and scrolls within. */
  .relics { grid-column: 2; grid-row: 2 / span 2; align-self: stretch; contain: size; overflow: auto; }
  /* Fixed, so three sword arts never resize the row. */
  .profile { height: calc(31rem + var(--room) + var(--grow)); }
  .monster { flex: 1; min-height: 0; }
  /* No box: the enemy stands right in the scenery, and stays in view while the menus scroll. */
  .arena {
    grid-column: 3; grid-row: 2 / span 2; display: flex; flex-direction: column; align-items: center; gap: 0.6rem; text-align: center;
  }
  /* The enemy and the floors beside it share one height and stay in view while the menus scroll. */
  .arena, .rail { align-self: start; position: sticky; top: 0.5rem; height: var(--stage); }
  .arena { height: calc(var(--stage) + var(--drop)); }
  /* The floors reach as far down as the panels on the left: the rail takes its rows' height and scrolls within. */
  .rail { grid-column: 4; grid-row: 2 / span 2; position: static; align-self: stretch; height: auto; contain: size; padding: 0.5rem 0.4rem; gap: 0.3rem; }
  /* Nothing is squeezed where a summit has more to say than its height holds: it reaches further down instead. */
  .arena > :global(*) { width: min(100%, 34rem); flex-shrink: 0; }
  /* A header of fixed height and a monster box that ends just below the floor line. */
  .arena > .row:first-of-type { height: 4rem; flex-shrink: 0; }
  .arena > .monster { width: 100%; flex: none; height: calc(var(--ground) - 3.4rem); margin-top: var(--drop); }
  .arena > .paused { position: absolute; top: 4rem; z-index: 3; }
  .arena h2 { font-size: 1.6rem; }
  /* A legendary drop lights up the whole page, over the panels beside the arena. */
  .arena:has(:global(.drop.r4)), .arena:has(:global(.drop.r5)) { z-index: 20; }
  .arena h3 { font-size: 1.3rem; }
  .arena h3.boss { font-size: 1.6rem; color: #ffbf7a; text-shadow: 0 1px 4px #000, 0 0 8px #ff8a1fb3, 0 0 16px #ff7a1a66; }
  /* The boss that ends a theme, every tenth floor, is the harder one. */
  .arena h3.boss.greater { color: #ff9a3d; text-shadow: 0 1px 4px #000, 0 0 8px #ff7a1a, 0 0 18px #ff6a00cc, 0 0 32px #ff5a0080; }
  /* Close under the name: most of the gap of the column is taken back. */
  .arena .hint { margin-top: -0.5rem; line-height: 1.2; }
  .arena .title, .arena h3, .arena p, .arena label { text-shadow: 0 1px 4px #000, 0 0 8px #000; }
  .arena .title small { color: var(--text); }
  .row { display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; }
  .row small { display: block; }
  .title { flex: 1; }
  .mount, .sway, .foe { position: absolute; inset: 0; }
  .foe { box-sizing: border-box; transition: opacity 0.2s; }
  /* Room on both sides, so wide figures stay clear of the enemy stats. */
  .foe { padding: 3rem max(5rem, calc(50% - 12rem)) 0; }
  /* The shadow is on the figure alone: around moving effects it would be worked out on every frame. */
  /* The summit boss is far too big and busy for glow filters. Its glow is a still picture behind it instead. */
  .arena .monster:has(.foe.summit.boss)::before {
    content: ''; position: absolute; inset: -5% 0; pointer-events: none;
    background: radial-gradient(closest-side, color-mix(in srgb, var(--theme) 45%, transparent), #0000);
  }
  .foe.dead { opacity: 0.15; }
  /* Same tiles as in the skill tree. */
  .figure { display: grid; grid-template-columns: minmax(0, 1fr) 5.4rem; gap: 0.5rem; align-items: center; height: var(--figure); flex-shrink: 0; }
  .portrait-box, .jolt { position: relative; height: var(--figure); }
  /* The hero gives up a little height for the switch below the sword arts, which would sit on the panel's frame. */
  .profile { --figure: calc(17rem + var(--room) + var(--grow)); }
  .profile:has(.auto-arts) { --figure: calc(16rem + var(--room) + var(--grow)); }
  .arts { display: flex; justify-content: center; gap: 0.5rem; margin-top: auto; }
  .tile { position: relative; }
  .auto-arts { display: flex; justify-content: center; align-items: center; gap: 0.4rem; font-size: 0.85rem; color: var(--muted); cursor: pointer; }
  .art { width: 4.2rem; display: flex; flex-direction: column; align-items: center; gap: 0.15rem; padding: 0.35rem 0; border-color: var(--gold); }
  .art :global(svg) { width: 1.7rem; height: 1.7rem; }
  .cost { color: var(--accent); font-size: 0.75rem; }
  .tip {
    display: none; position: absolute; z-index: 15; bottom: calc(100% + 6px); left: 0; width: 13rem; padding: 0.4rem 0.6rem;
    background: #0a0f1ffa; border: 1px solid var(--accent); border-radius: 6px; box-shadow: 0 6px 20px #000a;
    color: var(--muted); font-size: 0.8rem; pointer-events: none;
  }
  .tip b, .tip span { display: block; }
  .tip b { color: var(--text); font-size: 0.85rem; }
  /* Centred over its button; the outer ones open inwards so they stay on screen. */
  .tip { left: 50%; translate: -50% 0; }
  .tile:first-child .tip { left: 0; translate: none; }
  .tile:last-child:not(:first-child) .tip { left: auto; right: 0; translate: none; }
  /* Not after a mouse click, so the tooltip does not stay in the way of what is under it. */
  .tile:hover .tip, .tile:has(:focus-visible) .tip { display: block; }
  @media (min-width: 1700px) {
    main { grid-template-columns: minmax(20rem, calc(23.5rem + var(--grow) * 0.65)) minmax(23rem, calc(28rem + var(--grow) * 0.65)) minmax(24rem, 1fr) 6rem; }
  }
  /* Six tabs leave no room for equal side columns: each part takes what it needs, and draws in. */
  @media (max-width: 1850px) {
    header { grid-template-columns: auto auto auto; justify-content: space-between; }
    .tools { gap: 0.4rem; }
    nav button { padding-inline: 0.6rem; }
    nav .challenge { margin-left: 0.3rem; }
  }
  /* Narrower still: the tabs get a row of their own. */
  @media (max-width: 1500px) {
    header { grid-template-columns: auto auto; }
    nav { grid-column: 1 / -1; grid-row: 2; justify-self: center; }
    header > nav { top: 0; }
    /* With the tabs on a row of their own, the shade covers both rows. */
    header::before { height: auto; bottom: -0.5rem; }
  }
  /* Too narrow for side by side: the enemy goes on top. */
  @media (max-width: 1150px) {
    main { grid-template-columns: 1fr 1.2fr 5.5rem; }
    .arena { grid-column: 1 / 3; grid-row: 2; position: relative; top: 0; }
    .rail { grid-column: 3; grid-row: 2; position: static; }
    .profile { grid-row: 3; }
    .gear { grid-row: 4; }
    .relics { grid-column: 2 / -1; grid-row: 3 / span 2; contain: none; }
  }
  /* The summit boss gets all the room there is; before it is called, only the gate shows. */
  .arena .foe.summit { padding: 3.2rem max(1rem, calc(50% - 16rem)) 0.4rem; }
  /* Its wings and swords reach past the stage, so the floor's title and its name stay on top. */
  .arena .row, .arena h3, .arena .monster ~ p { position: relative; z-index: 2; }
  .arena .foe.sealed { visibility: hidden; }
  /* While fought it floats in the open sky. Sideways is slower than up and down, so its path never looks like a
     plain loop. */
  .arena .mount.floating { animation: hover 2.4s ease-in-out infinite alternate; }
  .arena .floating .sway { animation: drift 3.9s ease-in-out infinite alternate; }
  @keyframes drift { from { transform: translateX(-22px); } to { transform: translateX(22px); } }
  @keyframes hover { from { transform: translateY(18px); } to { transform: translateY(-32px); } }
  @media (prefers-reduced-motion: reduce) { .arena .mount.floating, .arena .floating .sway { animation: none; } }
  .arrival { position: fixed; inset: 0; z-index: 30; pointer-events: none; display: grid; place-items: center; animation: flash 2.8s ease-out forwards; }
  .herald { text-align: center; padding: 1rem 4rem; background: linear-gradient(90deg, #0000, #0b0618f2 20% 80%, #0000); border-block: 2px solid #e8c56a; animation: herald 2.8s ease-out forwards; }
  .herald small { display: block; color: #c9a6ff; letter-spacing: 0.35em; text-transform: uppercase; }
  .herald b { display: block; font-size: 2.6rem; color: #ffe29a; letter-spacing: 0.08em; text-shadow: 0 0 18px #ffb52e, 0 3px 4px #000; }
  @keyframes flash { 0% { background: #0000; } 8% { background: #fff6d8cc; } 30% { background: #05020fb0; } 80% { background: #05020f80; } 100% { background: #0000; } }
  @keyframes herald { 0% { opacity: 0; transform: scale(1.6); } 15%, 80% { opacity: 1; transform: scale(1); } 100% { opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .arrival { display: none; } }
  h1 .version { font-size: 0.7rem; font-weight: 600; letter-spacing: 0.04em; color: var(--muted); align-self: flex-end; }
</style>
