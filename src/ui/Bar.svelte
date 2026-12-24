<script lang="ts">
  let { value, color, label }: { value: number; color: string; label: string } = $props();
</script>

<div class="bar">
  <div class="fill" style:width="{Math.max(0, Math.min(1, value)) * 100}%" style:background={color}></div>
  <span>{label}</span>
</div>

<style>
  .bar { position: relative; height: 1.4rem; background: #0a0f1f; border: 1px solid var(--line); border-radius: 4px; overflow: hidden; }
  .fill { position: absolute; inset: 0 auto 0 0; }
  span { position: relative; display: block; text-align: center; font-size: 0.8rem; line-height: 1.3rem; text-shadow: 0 0 3px #000; }
</style>
