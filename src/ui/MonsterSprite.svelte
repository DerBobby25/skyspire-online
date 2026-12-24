<!-- The figure of a monster, drawn inside a 120×100 svg owned by the parent. -->
<script lang="ts">
  let { theme, index, rank = 'monster' }: { theme: number; index: number; rank?: 'monster' | 'elite' | 'boss' } = $props();

  // Same order as the enemy names of each theme.
  const SHAPES = [
    ['plant', 'beast', 'wisp'],
    ['bug', 'grub', 'bat'],
    ['beast', 'crystal', 'blob'],
    ['beast', 'bug', 'imp'],
    ['knight', 'serpent', 'plant'],
    ['bat', 'golem', 'wisp'],
  ];
  let shape = $derived(SHAPES[theme]![index % 3]!);
</script>

<ellipse cx="60" cy="92" rx="34" ry="5" fill="#000" opacity="0.45" />
<g class="body" fill="var(--theme)" stroke="#0b1020" stroke-width="1.5" stroke-linejoin="round">
  {#if rank === 'boss'}
    <path d="M22 90 L30 46 L12 24 L40 36 L44 22 L76 22 L80 36 L108 24 L90 46 L98 90 L80 82 L70 92 L60 82 L50 92 L40 82 Z" />
    <path d="M42 24 L38 4 L50 14 L60 0 L70 14 L82 4 L78 24 Z" fill="var(--gold)" />
    <path d="M44 42 L56 48 L44 52 Z M76 42 L64 48 L76 52 Z" fill="#fff" stroke="none" />
    <path d="M46 66 L52 72 L56 66 L60 72 L64 66 L68 72 L74 66" fill="none" />
  {:else}
    {#if shape === 'plant'}
      <path d="M60 88 C36 88 32 66 40 54 L24 40 L44 44 L40 22 L56 38 L60 12 L64 38 L80 22 L76 44 L96 40 L80 54 C88 66 84 88 60 88 Z" />
    {:else if shape === 'beast'}
      <path d="M22 72 C22 52 40 46 58 48 L68 28 L76 42 L88 30 L90 48 C104 54 106 70 96 76 L86 76 L86 90 L76 90 L74 78 L46 78 L44 90 L34 90 L32 76 C26 76 22 76 22 72 Z" />
      <path d="M24 66 C8 62 10 46 18 40 C16 52 22 56 30 58" />
    {:else if shape === 'wisp'}
      <path d="M60 14 C86 26 90 56 76 70 C74 62 70 62 70 70 C70 82 60 80 56 92 C56 80 44 82 44 70 C30 60 34 30 60 14 Z" opacity="0.92" />
      <circle cx="30" cy="34" r="4" /><circle cx="94" cy="60" r="3" />
    {:else if shape === 'bug'}
      <path d="M36 62 L14 50 L8 68 M36 72 L14 72 L12 90 M84 62 L106 50 L112 68 M84 72 L106 72 L108 90" fill="none" stroke="var(--theme)" stroke-width="5" />
      <ellipse cx="60" cy="64" rx="30" ry="22" />
      <path d="M46 46 L34 24 M74 46 L86 24" fill="none" stroke="var(--theme)" stroke-width="4" />
    {:else if shape === 'grub'}
      <circle cx="26" cy="78" r="11" /><circle cx="42" cy="74" r="15" /><circle cx="62" cy="68" r="21" />
      <circle cx="86" cy="60" r="20" />
    {:else if shape === 'bat'}
      <path d="M50 52 C36 28 16 30 4 46 C16 44 20 52 20 60 C28 52 36 56 36 68 C42 60 48 62 52 68 Z" />
      <path d="M70 52 C84 28 104 30 116 46 C104 44 100 52 100 60 C92 52 84 56 84 68 C78 60 72 62 68 68 Z" />
      <path d="M46 46 L46 28 L54 38 L66 38 L74 28 L74 46 C82 66 70 78 60 78 C50 78 38 66 46 46 Z" />
    {:else if shape === 'crystal'}
      <path d="M60 8 L82 40 L72 90 L48 90 L38 40 Z" />
      <path d="M38 48 L16 40 L26 78 L48 90 Z M82 48 L104 40 L94 78 L72 90 Z" opacity="0.85" />
      <path d="M38 40 L60 52 L82 40 M60 52 L60 90" fill="none" opacity="0.5" />
    {:else if shape === 'blob'}
      <path d="M22 90 C14 62 30 30 60 30 C90 30 106 62 98 90 C88 82 82 94 72 88 C64 82 56 94 48 88 C40 82 32 94 22 90 Z" />
    {:else if shape === 'imp'}
      <path d="M40 46 L22 14 L52 34 L68 34 L98 14 L80 46 C86 62 76 70 70 72 L78 92 L66 84 L60 92 L54 84 L42 92 L50 72 C44 70 34 62 40 46 Z" />
      <path d="M78 76 C96 78 100 66 96 56 L108 60 L100 46 L90 58" fill="none" stroke="var(--theme)" stroke-width="3.500" />
    {:else if shape === 'knight'}
      <path d="M40 34 C40 8 80 8 80 34 L80 46 L92 52 L88 90 L32 90 L28 52 L40 46 Z" />
      <path d="M44 34 L76 34 L76 42 L44 42 Z" fill="#0b1020" />
      <path d="M100 18 L104 24 L104 72 L96 72 L96 24 Z M90 72 L110 72 M100 72 L100 86" />
    {:else if shape === 'serpent'}
      <path d="M22 90 C16 72 40 70 56 72 C72 74 74 62 62 58 C40 52 36 22 66 16 C86 12 100 26 98 40 L82 38 L92 46 C76 50 60 40 62 34 C60 46 92 46 90 68 C88 92 46 96 22 90 Z" />
    {:else}
      <path d="M36 24 L84 24 L84 48 L36 48 Z M30 50 L90 50 L84 80 L36 80 Z M10 52 L28 52 L26 86 L8 86 Z M92 52 L110 52 L112 86 L94 86 Z M38 80 L56 80 L56 92 L38 92 Z M64 80 L82 80 L82 92 L64 92 Z" />
      <path d="M64 54 L52 68 L62 68 L56 78" fill="none" stroke="#fff" stroke-width="2.500" />
    {/if}
    {#if shape === 'bug'}
      <g class="eyes"><circle cx="50" cy="60" r="4" /><circle cx="70" cy="60" r="4" /></g>
    {:else if shape === 'grub'}
      <g class="eyes"><circle cx="80" cy="55" r="3.500" /><circle cx="94" cy="55" r="3.500" /></g>
    {:else if shape === 'beast'}
      <g class="eyes"><circle cx="76" cy="56" r="3.500" /><circle cx="92" cy="58" r="3" /></g>
    {:else if shape === 'serpent'}
      <g class="eyes"><circle cx="80" cy="27" r="3.500" /></g>
    {:else if shape === 'knight'}
      <circle cx="52" cy="38" r="2.500" fill="#ff6b6b" stroke="none" /><circle cx="68" cy="38" r="2.500" fill="#ff6b6b" stroke="none" />
    {:else if shape !== 'golem'}
      <g class="eyes"><circle cx="51" cy="52" r="4" /><circle cx="69" cy="52" r="4" /></g>
    {:else}
      <g class="eyes"><circle cx="50" cy="36" r="4" /><circle cx="70" cy="36" r="4" /></g>
    {/if}
    {#if rank === 'elite'}
      <path d="M36 26 C20 22 18 10 22 2 C26 14 36 14 44 18 Z M84 26 C100 22 102 10 98 2 C94 14 84 14 76 18 Z" fill="var(--gold)" />
    {/if}
  {/if}
</g>

<style>
  .eyes { fill: #0b1020; stroke: none; }
  .body { animation: breathe 2.4s ease-in-out infinite; transform-origin: 60px 90px; }
  @keyframes breathe { 50% { transform: scale(1.02, 0.96); } }
  @media (prefers-reduced-motion: reduce) { .body { animation: none; } }
</style>
