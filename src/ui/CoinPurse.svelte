<!-- The coins in the header: a minted coin and the amount on a small gold-rimmed plate. -->
<script lang="ts">
  import '@fontsource/cinzel/latin-700.css';
  import type Decimal from 'break_infinity.js';
  import { format } from '../game/format';

  let { coins }: { coins: Decimal } = $props();
</script>

<div class="purse" title="Coins" aria-label="{format(coins)} coins">
  <svg viewBox="0 0 32 32" aria-hidden="true">
    <circle cx="16" cy="16" r="15" fill="#8a5a0e" />
    <circle cx="16" cy="15" r="14" fill="#ffc83d" />
    <circle cx="16" cy="15" r="10.5" fill="#e9a51c" stroke="#fff0b0" stroke-width="1" />
    <path d="M16 7.5L22.5 15L16 22.5L9.500 15Z" fill="#fff0b0" />
    <path d="M16 11L19.5 15L16 19L12.500 15Z" fill="#c9860f" />
    <path d="M6 11C8 6 12 3 17 3" fill="none" stroke="#fff8d8" stroke-width="2" stroke-linecap="round" />
  </svg>
  <span>{format(coins)}</span>
</div>

<style>
  .purse {
    display: flex; align-items: center; gap: 0.5rem; padding: 0.1rem 0.9rem 0.1rem 0.2rem; min-width: 7rem;
    border: 1px solid #c9932a; border-radius: 999px;
    background: linear-gradient(#3a2a12, #171008);
    box-shadow: inset 0 1px 0 #ffe29a55, inset 0 0 10px #ffb0261f, 0 2px 8px #0008;
  }
  svg { width: 1.7rem; height: 1.7rem; flex: none; }
  span {
    flex: 1; text-align: right; font-family: 'Cinzel', Georgia, serif; font-weight: 700; font-size: 1.25rem; line-height: 1;
    font-variant-numeric: tabular-nums; letter-spacing: 0.03em; color: #ffe29a; text-shadow: 0 2px 2px #000;
  }
</style>
