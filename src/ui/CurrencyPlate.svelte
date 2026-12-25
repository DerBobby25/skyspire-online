<!-- A currency in the header: a small line symbol and the amount, as plain as the buttons beside it. -->
<script lang="ts">
  let { kind, amount }: { kind: 'coins' | 'souls'; amount: string } = $props();

  const ABOUT = {
    coins: { name: 'Coins', text: ['Earned by defeating enemies and selling relics.', 'Spend them on equipment.'] },
    souls: { name: 'Boss Souls', text: ['You get one for the first clear of each dungeon.', 'They cannot be spent yet.'] },
  };
  let about = $derived(ABOUT[kind]);
  const id = $props.id();
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex (focusable so the keyboard reaches the tooltip) -->
<div class={['plate', kind]} tabindex="0" aria-label="{about.name}: {amount}" aria-describedby={id}>
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    {#if kind === 'coins'}
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5L16 12L12 16.5L8 12Z" />
    {:else}
      <!-- A soul flame. -->
      <path d="M13 3c0 3.500 6 5.500 6 11a7 7 0 0 1-14 0c0-2.500 1.500-4 3-5 0 2 1 2.500 2 2.500 1-3 0-5.500 3-8.500z" />
    {/if}
  </svg>
  <span class="amount">{amount}</span>
  <div class="tip" role="tooltip" {id}>
    <b>{about.name}</b>
    {#each about.text as line (line)}<p>{line}</p>{/each}
  </div>
</div>

<style>
  /* Only a readout, so a quieter surface than the buttons, with the same outline and height. */
  .plate {
    position: relative; display: flex; align-items: center; gap: 0.5rem; height: 34px; box-sizing: border-box; padding: 0 0.7rem;
    border: 1px solid color-mix(in srgb, var(--tone) 40%, var(--line)); border-radius: 6px; background: color-mix(in srgb, var(--tone) 14%, #0d1428e6);
  }
  .coins { --tone: var(--gold); min-width: 7rem; }
  .souls { --tone: #b794f6; min-width: 4rem; }
  svg { width: 1.2rem; height: 1.2rem; flex: none; color: var(--tone); }
  .amount { flex: 1; text-align: right; font-weight: 600; font-size: 1.05rem; line-height: 1; font-variant-numeric: tabular-nums; }
  .tip {
    position: absolute; top: calc(100% + 8px); right: 0; z-index: 30; width: 15rem; pointer-events: none;
    padding: 0.5rem 0.7rem; border: 1px solid var(--line); border-radius: 6px; background: #0a0f1ff5; box-shadow: 0 6px 20px #000a;
    text-align: left; font-size: 0.85rem; line-height: 1.35; visibility: hidden; opacity: 0; transition: opacity 0.12s, visibility 0.12s;
  }
  .plate:hover .tip, .plate:focus-visible .tip { visibility: visible; opacity: 1; }
  .tip b { color: var(--tone); font-size: 0.95rem; }
  .tip p { margin: 0.2rem 0 0; color: #e6ecff; }
</style>
