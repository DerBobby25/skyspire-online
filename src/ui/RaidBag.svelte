<!-- What is carried on a raid, in a backpack: hovered over, it opens up its contents. -->
<script lang="ts">
  import type { RaidRun } from '../game/raid';
  import { format } from '../game/format';

  let { run }: { run: RaidRun } = $props();
  const id = $props.id();
  let coins = $derived(format(run.coins));
  let xp = $derived(format(run.xp));
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex (focusable so the keyboard reaches the contents) -->
<div class="bag" tabindex="0" aria-label="Backpack: {coins} coins, {xp} XP" aria-describedby={id}>
  <svg viewBox="0 0 16 17" shape-rendering="crispEdges" aria-hidden="true">
    <path fill="#1a0c04" d="M5 0h6v1h1v2h2v1h1v2h1v9h-1v1h-1v1H2v-1H1v-1H0V6h1V4h1V3h2V1h1z" />
    <path fill="#8a5a2e" d="M5 1h6v2H9V2H7v1H5zM2 4h12v2h1v9h-1v1H2v-1H1V6h1z" />
    <path fill="#b07c44" d="M2 4h12v4h-1v1H3V8H2z" />
    <path fill="#d3a262" d="M3 4h10v1H3z" />
    <path fill="#5a3618" d="M3 10h10v5H3zM1 9h1v5H1zM14 9h1v5h-1z" />
    <path fill="#8a5a2e" d="M4 11h8v3H4z" />
    <path fill="#1a0c04" d="M4 7h2v4H4zM10 7h2v4h-2z" />
    <path fill="#ffd35c" d="M4 8h2v2H4zM10 8h2v2h-2z" />
  </svg>
  <div class="tip" role="tooltip" {id}>
    <b>Carried</b>
    <p class="coins">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7.5L16 12L12 16.5L8 12Z" /></svg>
      <span>{coins}</span> Coins
    </p>
    <p class="xp"><i aria-hidden="true">XP</i><span>{xp}</span> Experience</p>
    <small>Lost if you die or give up.</small>
  </div>
</div>

<style>
  .bag { position: relative; width: 3.4rem; cursor: help; }
  .bag > svg { display: block; width: 100%; filter: drop-shadow(0 3px 3px #000a); }
  .bag:hover > svg, .bag:focus-visible > svg { filter: drop-shadow(0 0 8px #ffe6a0) drop-shadow(0 3px 3px #000a); }
  .tip {
    position: absolute; bottom: calc(100% + 8px); left: 0; z-index: 30; width: max-content; min-width: 12rem; pointer-events: none;
    padding: 0.6rem 0.8rem; background: #0a0810f5; border: 2px solid #8a6a2c; visibility: hidden; opacity: 0; transition: opacity 0.12s, visibility 0.12s;
  }
  .bag:hover .tip, .bag:focus-visible .tip { visibility: visible; opacity: 1; }
  .tip > b { color: var(--gold); }
  p { display: flex; align-items: center; gap: 0.5rem; margin: 0.4rem 0 0; }
  p span { font-weight: 700; font-variant-numeric: tabular-nums; }
  p svg { width: 1.2rem; height: 1.2rem; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linejoin: round; }
  .coins { color: var(--gold); }
  .xp { color: #7aa8ff; }
  .xp i { display: grid; place-items: center; width: 1.2rem; height: 1.2rem; font-style: normal; font-size: 0.62rem; font-weight: 800; border: 1.5px solid currentColor; border-radius: 50%; }
  small { display: block; margin-top: 0.5rem; color: #ff8a96; }
</style>
