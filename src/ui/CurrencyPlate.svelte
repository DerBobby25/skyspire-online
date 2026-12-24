<!-- A currency in the header: its token and the amount on a small rimmed plate. -->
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
  <svg viewBox="0 0 32 32" aria-hidden="true">
    {#if kind === 'coins'}
      <circle cx="16" cy="16" r="15" fill="#8a5a0e" />
      <circle cx="16" cy="15" r="14" fill="#ffc83d" />
      <circle cx="16" cy="15" r="10.5" fill="#e9a51c" stroke="#fff0b0" stroke-width="1" />
      <path d="M16 7.5L22.5 15L16 22.5L9.500 15Z" fill="#fff0b0" />
      <path d="M16 11L19.5 15L16 19L12.500 15Z" fill="#c9860f" />
    {:else}
      <circle cx="16" cy="16" r="15" fill="#3d1f70" />
      <circle cx="16" cy="15" r="14" fill="#a66bff" />
      <circle cx="16" cy="15" r="10.5" fill="#5a2ea6" stroke="#e4ccff" stroke-width="1" />
      <!-- A soul flame. -->
      <path d="M17 6c0 4 6 6 6 11a7 6.500 0 0 1-14 0c0-3 2-4 3-5 0 2 1 2.500 2 2.500 1-3 0-5 3-8.500z" fill="#f1e2ff" />
      <path d="M13.500 17v1.500 M18.500 17v1.500" stroke="#5a2ea6" stroke-width="2" stroke-linecap="round" />
    {/if}
    <path d="M6 11C8 6 12 3 17 3" fill="none" stroke="#fff" stroke-opacity="0.8" stroke-width="2" stroke-linecap="round" />
  </svg>
  <span class="amount">{amount}</span>
  <div class="tip" role="tooltip" {id}>
    <b>{about.name}</b>
    {#each about.text as line (line)}<p>{line}</p>{/each}
  </div>
</div>

<style>
  .plate {
    position: relative; display: flex; align-items: center; gap: 0.6rem; padding: 0 1.2rem 0 0.15rem;
    border: 1px solid var(--rim); border-radius: 999px; background: linear-gradient(var(--top), var(--bottom));
    box-shadow: inset 0 1px 0 color-mix(in srgb, var(--text) 35%, transparent), inset 0 0 10px color-mix(in srgb, var(--rim) 20%, transparent), 0 2px 8px #0008;
    color: var(--text);
  }
  .coins { --rim: #c9932a; --top: #3a2a12; --bottom: #171008; --text: #ffe29a; min-width: 10rem; }
  .souls { --rim: #8b5fd6; --top: #2b1a4a; --bottom: #120a22; --text: #e0c8ff; min-width: 6rem; }
  svg { width: 2.1rem; height: 2.1rem; flex: none; }
  .amount { flex: 1; text-align: right; font-weight: 800; font-size: 1.5rem; line-height: 1; font-variant-numeric: tabular-nums; text-shadow: 0 2px 2px #000; }
  .tip {
    position: absolute; top: calc(100% + 8px); right: 0; z-index: 30; width: 15rem; pointer-events: none;
    padding: 0.5rem 0.7rem; border: 2px solid var(--rim); border-radius: 6px; background: #0a0f1ff5; box-shadow: 0 6px 20px #000a;
    text-align: left; font-size: 0.85rem; line-height: 1.35; visibility: hidden; opacity: 0; transition: opacity 0.12s, visibility 0.12s;
  }
  .plate:hover .tip, .plate:focus-visible .tip { visibility: visible; opacity: 1; }
  .tip b { color: var(--text); font-size: 0.95rem; }
  .tip p { margin: 0.2rem 0 0; color: #e6ecff; }
</style>
