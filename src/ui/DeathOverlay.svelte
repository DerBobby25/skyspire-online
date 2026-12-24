<script lang="ts">
  let { left, total }: { left: number; total: number } = $props();
</script>

<div class="flash" aria-hidden="true"></div>
<div class="overlay" role="status">
  <strong>DEFEATED</strong>
  <span>Respawning in {Math.ceil(left)}s</span>
  <div class="track"><div style:width="{(1 - left / total) * 100}%"></div></div>
</div>

<style>
  .flash {
    position: fixed; inset: 0; pointer-events: none; z-index: 10;
    box-shadow: inset 0 0 180px 60px #d1203a; animation: flash 1.2s ease-out forwards;
  }
  .overlay {
    position: absolute; inset: 0; z-index: 5; display: flex; flex-direction: column;
    justify-content: center; align-items: center; gap: 0.8rem; border-radius: inherit;
    background: #19050ae0; animation: appear 0.6s ease-out;
  }
  strong { font-size: 2.4rem; letter-spacing: 0.3em; color: #ff4d63; text-shadow: 0 0 18px #d1203a; animation: slam 0.6s ease-out; }
  .track { width: 60%; height: 6px; background: #000; border-radius: 3px; overflow: hidden; }
  .track div { height: 100%; background: #ff4d63; transition: width 0.1s linear; }
  @keyframes flash { from { opacity: 1; } to { opacity: 0; } }
  @keyframes appear { from { opacity: 0; } }
  @keyframes slam { from { transform: scale(2.5); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) {
    .flash { display: none; }
    strong { animation: none; }
  }
</style>
