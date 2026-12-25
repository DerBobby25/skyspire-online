<!-- Over the hero's own panel while the hero is down. The rest of the page stays clear to work with. -->
<script lang="ts">
  let { left, total }: { left: number; total: number } = $props();
</script>

<div class="fallen" role="status">
  <strong>DEFEATED</strong>
  <span>Respawning in {Math.ceil(left)}s</span>
  <div class="track"><div style:width="{(1 - left / total) * 100}%"></div></div>
</div>

<style>
  .fallen {
    position: absolute; inset: 0; z-index: 6; pointer-events: none; border-radius: inherit;
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.6rem;
    color: #f3d9de; text-shadow: 0 2px 4px #000; background: radial-gradient(ellipse at center, #19050acc 30%, #19050af0 100%);
    box-shadow: inset 0 0 60px 8px #7a0f22; animation: appear 0.6s ease-out;
  }
  strong { font-size: 2.2rem; letter-spacing: 0.2em; margin-right: -0.2em; color: #ff4d63; text-shadow: 0 0 20px #d1203a, 0 3px 0 #3a0410; }
  .track { width: 70%; height: 8px; background: #000; border: 1px solid #5a1220; border-radius: 4px; overflow: hidden; }
  .track div { height: 100%; background: #ff4d63; transition: width 0.1s linear; }
  @keyframes appear { from { opacity: 0; } }
</style>
