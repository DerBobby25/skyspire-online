<!--
  The moment of death: it darkens the whole page briefly, then gets out of the way. The rest of the
  wait is shown on the hero's panel (Fallen.svelte).
-->
<script lang="ts">
  let { left, total }: { left: number; total: number } = $props();
</script>

<div class="veil" aria-hidden="true"></div>
<div class="flash" aria-hidden="true"></div>
<div class="banner" role="status">
  <strong>DEFEATED</strong>
  <span>Respawning in {Math.ceil(left)}s</span>
  <div class="track"><div style:width="{(1 - left / total) * 100}%"></div></div>
</div>

<style>
  .veil, .flash, .banner { position: fixed; pointer-events: none; }
  /* Everything leaves again after the opening moment. */
  .veil, .banner { opacity: 0; visibility: hidden; }
  .veil {
    inset: 0; z-index: 30; animation: moment 2s ease-out;
    background: radial-gradient(ellipse at center, #19050a80 30%, #19050ae0 100%);
    box-shadow: inset 0 0 160px 40px #7a0f22;
  }
  .flash { inset: 0; z-index: 31; box-shadow: inset 0 0 220px 90px #ff2440; animation: flash 1.2s ease-out forwards; }
  .banner {
    left: 0; right: 0; top: 50%; translate: 0 -50%; z-index: 32; display: flex; flex-direction: column; align-items: center; gap: 0.6rem;
    padding: 1.6rem 0 1.8rem; color: #f3d9de; font-size: 1.1rem; text-shadow: 0 2px 4px #000;
    background: linear-gradient(90deg, transparent, #14030af2 25%, #14030af2 75%, transparent);
    animation: unroll 0.45s ease-out, moment 2s ease-out;
  }
  /* Thin red rules above and below, fading out to the sides. */
  .banner::before, .banner::after { content: ''; position: absolute; left: 0; right: 0; height: 2px; background: linear-gradient(90deg, transparent 8%, #d1203a 35%, #ff4d63, #d1203a 65%, transparent 92%); }
  .banner::before { top: 0; }
  .banner::after { bottom: 0; }
  strong { font-size: clamp(3rem, 7vw, 6rem); line-height: 1; letter-spacing: 0.35em; margin-right: -0.35em; color: #ff4d63; text-shadow: 0 0 30px #d1203a, 0 4px 0 #3a0410; animation: slam 0.6s ease-out; }
  .track { width: min(24rem, 60%); height: 8px; background: #000; border: 1px solid #5a1220; border-radius: 4px; overflow: hidden; }
  .track div { height: 100%; background: #ff4d63; transition: width 0.1s linear; }
  @keyframes flash { from { opacity: 1; } to { opacity: 0; } }
  /* Without `forwards`: when it ends, the hidden state above takes over. */
  @keyframes moment { 0% { opacity: 0; visibility: visible; } 25%, 70% { opacity: 1; visibility: visible; } 100% { opacity: 0; visibility: visible; } }
  @keyframes unroll { from { transform: scaleY(0); } }
  @keyframes slam { from { transform: scale(2.5); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) {
    .flash { display: none; }
    .banner { animation: moment 2s ease-out; }
    strong { animation: none; }
  }
</style>
