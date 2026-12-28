<!-- The walkthrough: lights up one part of the page after the other and explains it. It is a modal dialog, so the
     game stands still and nothing underneath can be clicked by accident. -->
<script lang="ts">
  import { tick } from 'svelte';

  type Tab = 'tower' | 'dungeon' | 'skills' | 'souls' | 'shop' | 'raids';
  interface Step {
    tab: Tab;
    /** The part of the page it is about. */
    target: string;
    title: string;
    text: string[];
  }

  let { tab = $bindable(), ondone }: { tab: Tab; ondone: () => void } = $props();

  const STEPS: Step[] = [
    {
      tab: 'tower',
      target: '.profile',
      title: 'Your hero',
      text: [
        'Your hero fights on their own and earns XP and coins. Every level-up gives a skill point.',
        'Hover over a stat to see what it means. If you die, you respawn after 10 seconds.',
        'Sword arts you have learned appear below. Click one to use it; with the upgrade from the Shop they also fire on their own.',
        'The pencil changes your name and looks.',
      ],
    },
    {
      tab: 'tower',
      target: '.arena',
      title: 'Floors and bosses',
      text: [
        'Defeat 10 monsters to find the boss room. You have 30 seconds to beat the boss, and winning opens the next floor.',
        'Auto-advance, sold in the Shop, challenges bosses for you. Turn it off to stay and farm. A defeat turns it off by itself, and dying to normal monsters sends you one floor down.',
        'Overkill: a hit much stronger than a fresh monster counts for several of them, up to 10.',
        'Enemies can block and evade too. Accuracy counters evasion.',
      ],
    },
    {
      tab: 'tower',
      target: '.rail',
      title: 'The tower',
      text: ['Your way up. Click a floor you have reached to go there. The ▲ ▼ buttons above the monster do the same, one floor at a time.'],
    },
    {
      tab: 'tower',
      target: '.gear',
      title: 'Equipment',
      text: [
        'Spend coins to upgrade your gear. Shift-click buys 10 levels, Buy max spends what you can.',
        'New slots appear as you climb, and weapon and armor double in power every 25 levels.',
      ],
    },
    {
      tab: 'tower',
      target: '.relics',
      title: 'Relics',
      text: [
        'Monsters sometimes drop relics, bosses much more often. Equip up to 5. Rarer ones have more and stronger effects and can give bonus skill ranks.',
        'Drag them around, Shift-click to equip or take off, Ctrl-click to sell, or drag them onto the shop.',
        'With Auto-sell from the Shop, weaker rarities are sold at once. When the inventory is full, the weakest relic is sold.',
      ],
    },
    {
      tab: 'tower',
      target: '.tools',
      title: 'Currencies and tools',
      text: [
        'Your coins and Aether, which you spend in the Shop, then your chronicle and the settings.',
        'Behind the gear button are the volume of each sound, and Export save and Import save to move your progress to another device.',
      ],
    },
    {
      tab: 'skills',
      target: '.page.skills .window',
      title: 'Skill tree',
      text: [
        'Three branches, Blade, Guard and Fortune, each forking into two long paths. A skill opens once the one before it has enough ranks, and bridges join neighbouring branches.',
        'Keystones change how you fight, most with a drawback. A stronger one waits further along, and every further keystone of a kind costs more.',
        'Scroll to zoom, drag to move. Shift-click learns 10 ranks.',
      ],
    },
    {
      tab: 'skills',
      target: '.page.skills .bar',
      title: 'Builds',
      text: ['Build 1, 2 and 3 each hold their own allocation of all your points. The selected one is active. Switching and resetting are free.'],
    },
    {
      tab: 'dungeon',
      target: '.lobby, .run',
      title: 'Dungeons',
      text: [
        'A dungeon opens at floor 10, then every 10 floors, and every 50 after floor 100. Each asks for more strength than the floor that opened it.',
        'Entering freezes your gear, skills and relics, and the tower pauses while you are inside.',
        'The first clear claims the boss\'s soul, to offer in the Soul Offering tab, and leaves a grave behind. A beaten dungeon rests for 20 minutes.',
      ],
    },
    {
      tab: 'dungeon',
      target: '.lobby, .run',
      title: 'Inside a dungeon',
      text: [
        'Pick your way up a map of monsters, elites, shops, events and campfires to the boss. Fights run on their own, and enemies grow stronger the longer one lasts.',
        'HP carries over and only regenerates during fights. Dying ends the run.',
        'Winning fights gives buffs and Glint for the shops, which last for one run. Campfires heal you or upgrade a buff.',
      ],
    },
    {
      tab: 'raids',
      target: '.page',
      title: 'Raids',
      text: ['Something far harsher than any dungeon waits here. It is still sealed.'],
    },
    {
      tab: 'tower',
      target: 'nav',
      title: 'Off you go',
      text: ['These tabs take you between the parts of the game. The ? button brings this tour back.'],
    },
  ];

  let dialog: HTMLDialogElement;
  let index = $state(-1);
  let step = $derived(STEPS[index]);
  let box = $state.raw<{ left: number; top: number; width: number; height: number } | null>(null);
  let width = $state(0);
  let height = $state(0);
  let cardWidth = $state(0);
  let cardHeight = $state(0);
  let before: Tab = 'tower';

  export function start() {
    before = tab;
    dialog.showModal();
    void show(0);
  }

  async function show(next: number) {
    if (next >= STEPS.length) return dialog.close();
    index = Math.max(0, next);
    tab = STEPS[index]!.tab;
    await tick();
    const part = document.querySelector(STEPS[index]!.target);
    // Something taller than the window is shown from its top.
    part?.scrollIntoView({ block: part.getBoundingClientRect().height > innerHeight ? 'start' : 'nearest' });
  }

  function closed() {
    index = -1;
    box = null;
    tab = before;
    scrollTo(0, 0);
    ondone();
  }

  // Parts move when the window is resized or the page scrolls, so the light follows them frame by frame.
  $effect(() => {
    if (!step) return;
    const { target } = step;
    let frame = 0;
    const follow = () => {
      const r = document.querySelector(target)?.getBoundingClientRect();
      if (r) {
        const left = Math.max(4, r.left - 6);
        const top = Math.max(4, r.top - 6);
        const next = { left, top, width: Math.min(width - 4, r.right + 6) - left, height: Math.min(height - 4, r.bottom + 6) - top };
        if (!box || next.left !== box.left || next.top !== box.top || next.width !== box.width || next.height !== box.height) box = next;
      }
      frame = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(frame);
  });

  /** Beside the lit part if there is room, otherwise under or over it, otherwise on top of its lower end. */
  let place = $derived.by(() => {
    const gap = 14;
    const x = (at: number) => Math.min(Math.max(at, gap), width - cardWidth - gap);
    const y = (at: number) => Math.min(Math.max(at, gap), height - cardHeight - gap);
    if (!box) return { left: x((width - cardWidth) / 2), top: y((height - cardHeight) / 2) };
    const right = box.left + box.width;
    const bottom = box.top + box.height;
    if (width - right >= cardWidth + 2 * gap) return { left: right + gap, top: y(box.top) };
    if (box.left >= cardWidth + 2 * gap) return { left: box.left - cardWidth - gap, top: y(box.top) };
    const middle = x(box.left + (box.width - cardWidth) / 2);
    if (height - bottom >= cardHeight + 2 * gap) return { left: middle, top: bottom + gap };
    if (box.top >= cardHeight + 2 * gap) return { left: middle, top: box.top - cardHeight - gap };
    return { left: middle, top: y(height) };
  });

  function key(e: KeyboardEvent) {
    if (e.key === 'ArrowRight') void show(index + 1);
    if (e.key === 'ArrowLeft') void show(index - 1);
  }
</script>

<svelte:window bind:innerWidth={width} bind:innerHeight={height} />

<dialog bind:this={dialog} aria-labelledby="tour-title" onclose={closed} onkeydown={key}>
  {#if step}
    {#if box}
      <div class="light" style:left="{box.left}px" style:top="{box.top}px" style:width="{box.width}px" style:height="{box.height}px"></div>
    {/if}
    <div class="card" style:left="{place.left}px" style:top="{place.top}px" bind:offsetWidth={cardWidth} bind:offsetHeight={cardHeight}>
      <small>{index + 1} / {STEPS.length}</small>
      <h2 id="tour-title">{step.title}</h2>
      {#each step.text as line (line)}<p>{line}</p>{/each}
      <div class="buttons">
        <button class="skip" onclick={() => dialog.close()}>Skip tour</button>
        <button disabled={index === 0} onclick={() => show(index - 1)}>Back</button>
        <!-- svelte-ignore a11y_autofocus (the dialog should start on the button that goes on) -->
        <button class="next" autofocus onclick={() => show(index + 1)}>{index === STEPS.length - 1 ? 'Done' : 'Next'}</button>
      </div>
    </div>
  {/if}
</dialog>

<style>
  dialog { position: fixed; inset: 0; width: 100vw; height: 100vh; max-width: none; max-height: none; margin: 0; padding: 0; border: 0; overflow: hidden; background: transparent; color: var(--text); }
  dialog::backdrop { background: transparent; }
  /* Everything outside the lit part is darkened by its shadow. */
  .light { position: fixed; border: 2px solid var(--accent); border-radius: 10px; box-shadow: 0 0 0 200vmax #000b; transition: left 0.2s, top 0.2s, width 0.2s, height 0.2s; }
  .card {
    position: fixed; box-sizing: border-box; width: min(24rem, calc(100vw - 2rem)); max-height: calc(100vh - 2rem); overflow: auto;
    padding: 0.9rem 1.1rem 1rem; background: #0a0f1ffa; border: 1px solid var(--accent); border-radius: 10px; box-shadow: 0 10px 40px #000c; line-height: 1.45;
  }
  small { color: var(--muted); }
  h2 { margin: 0.1rem 0 0.4rem; font-size: 1.15rem; color: var(--accent); }
  p { margin: 0.4rem 0; font-size: 0.93rem; }
  .buttons { display: flex; gap: 0.4rem; margin-top: 0.8rem; }
  .skip { margin-right: auto; background: none; border-color: transparent; color: var(--muted); }
  .next { background: var(--accent); color: var(--bg); font-weight: 600; }
  @media (prefers-reduced-motion: reduce) { .light { transition: none; } }
</style>
