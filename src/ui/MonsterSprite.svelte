<!-- The figure of a monster, drawn inside a 120×100 svg owned by the parent. -->
<script lang="ts">
  import PixelMonster, { PIXELS } from './PixelMonster.svelte';

  let { theme, index, rank: given = 'monster' }: { theme: number; index: number; rank?: 'monster' | 'elite' | 'boss' | 'ancient' | 'summit' } = $props();

  /** The ancient boss of a dungeon: a tower boss with everything turned up once more. */
  let ancient = $derived(given === 'ancient' || given === 'summit');
  /** The boss of every hundredth floor: the ancient one and more. */
  let summit = $derived(given === 'summit');
  let rank = $derived(given === 'ancient' || given === 'summit' ? 'boss' : given);

  // Same order as the enemy names of each theme.
  const SHAPES = [
    ['plant', 'beast', 'wisp', 'mushroom', 'spider', 'snail'],
    ['bug', 'grub', 'bat', 'spider', 'toad', 'skull'],
    ['beast', 'crystal', 'blob', 'owl', 'jelly', 'turtle'],
    ['beast', 'bug', 'imp', 'snail', 'skull', 'scorpion'],
    ['knight', 'serpent', 'plant', 'jelly', 'turtle', 'toad'],
    ['bat', 'golem', 'wisp', 'eye', 'owl', 'mushroom'],
    ['mummy', 'cactus', 'scorpion', 'serpent', 'knight', 'skull'],
    ['ghost', 'mimic', 'bat', 'imp', 'knight', 'eye'],
    ['robot', 'spider', 'golem', 'bug', 'beast', 'eye'],
    ['seraph', 'ghost', 'eye', 'knight', 'serpent', 'golem'],
  ];
  let shape = $derived(SHAPES[theme]![index % SHAPES[theme]!.length]!);
  /** The last area of a cycle: everything there carries starlight. */
  let astral = $derived(theme === 9);
  /** The final boss has a figure of its own. */
  let final = $derived(astral && rank === 'boss');
  /** These hover, so their shadow is smaller and pulses with them. */
  let floating = $derived(rank !== 'boss' && ['wisp', 'bat', 'jelly', 'skull', 'eye', 'ghost', 'seraph'].includes(shape));
  /** The figures in pixels. Only the dungeons' ancient bosses are still the old vector ones. */
  let pixels = $derived(given === 'ancient' ? undefined : PIXELS[theme]);
</script>

{#if !pixels}<ellipse class={['shadow', { floating }]} cx="60" cy="92" rx="34" ry="5" fill="#000" opacity="0.45" />{/if}

{#if astral}
  <g aria-hidden="true">
    <g class="astral-ring"><ellipse cx="60" cy="46" rx={final ? 72 : 54} ry={final ? 70 : 44} /></g>
    <g class="astral-ring reverse"><ellipse cx="60" cy="46" rx={final ? 62 : 46} ry={final ? 60 : 37} /></g>
    {#each [[6, 20, 0], [112, 26, 0.4], [16, 72, 0.9], [104, 76, 1.3], [40, 2, 0.6], [86, 4, 1.6], [60, -6, 0.2]] as [x, y, delay]}
      <path class="star" style:animation-delay="{delay}s" d="M{x} {y! - 5}L{x! + 1.4} {y! - 1.4}L{x! + 5} {y}L{x! + 1.4} {y! + 1.4}L{x} {y! + 5}L{x! - 1.4} {y! + 1.4}L{x! - 5} {y}L{x! - 1.4} {y! - 1.4}Z" />
    {/each}
  </g>
{/if}

{#if rank === 'elite'}
  <!-- Elites stand in a ring of rising embers. -->
  <ellipse class="aura" cx="60" cy="90" rx="44" ry="9" />
  {#each [[20, 84, 0], [34, 90, 0.7], [88, 90, 0.3], [102, 82, 1.1], [60, 94, 1.5]] as [x, y, delay]}
    <circle class="ember" style:animation-delay="{delay}s" cx={x} cy={y} r="1.8" />
  {/each}
{/if}

  {#if summit}
    <g aria-hidden="true">
      <!-- Pillars of light, a turning sunburst and a second, far larger pair of wings. -->
      <g class="beams">
        {#each [-26, 4, 116, 146] as x, i}
          <path style:animation-delay="{-i * 0.6}s" d="M{x - 6} -60H{x + 6}L{x + 12} 94H{x - 12}Z" />
        {/each}
      </g>
      <g class="burst">
        {#each Array.from({ length: 24 }, (_, i) => i * 15) as angle, i}
          <path d="M60 40L{i % 2 ? 56 : 58} {i % 2 ? -62 : -84}L{i % 2 ? 64 : 62} {i % 2 ? -62 : -84}Z" transform="rotate({angle} 60 40)" />
        {/each}
      </g>
      {#if !pixels}
        <path class="titan left" d="M50 38 C30 -14 -12 -44 -68 -40 C-48 -28 -48 -18 -56 -10 C-36 -16 -32 -6 -40 8 C-22 -2 -14 8 -22 24 C-6 14 4 24 -2 40 C14 30 24 40 20 56 C32 46 44 52 52 58 Z" />
        <path class="titan right" d="M70 38 C90 -14 132 -44 188 -40 C168 -28 168 -18 176 -10 C156 -16 152 -6 160 8 C142 -2 134 8 142 24 C126 14 116 24 122 40 C106 30 96 40 100 56 C88 46 76 52 68 58 Z" />
      {/if}
    </g>
  {/if}

  {#if ancient && !pixels}
    <g aria-hidden="true">
      <!-- A dark sun with a rune wheel. -->
      <circle class="abyss" cx="60" cy="40" r="66" />
      <g class="wheel"><circle cx="60" cy="40" r="68" /><circle class="teeth" cx="60" cy="40" r="74" /></g>
      <g class="wheel back"><circle cx="60" cy="40" r="56" /></g>
      <!-- Great torn wings. -->
      <path class="great left" d="M48 44 C30 8 2 -12 -40 -10 C-26 2 -26 10 -32 16 C-18 14 -14 22 -20 32 C-6 26 0 34 -6 46 C8 38 16 44 12 58 C24 48 36 54 46 62 Z" />
      <path class="great right" d="M72 44 C90 8 118 -12 160 -10 C146 2 146 10 152 16 C138 14 134 22 140 32 C126 26 120 34 126 46 C112 38 104 44 108 58 C96 48 84 54 74 62 Z" />
      <path class="bones left" d="M48 44 C30 12 2 -8 -38 -9 M30 24 L-31 15 M32 30 L-19 31 M36 38 L-5 45" />
      <path class="bones right" d="M72 44 C90 12 118 -8 158 -9 M90 24 L151 15 M88 30 L139 31 M84 38 L125 45" />
    </g>
  {/if}

{#if pixels}
  <PixelMonster figure={rank === 'boss' ? pixels.boss : pixels.monsters[index % pixels.monsters.length]!} />
{:else}
  {#if rank === 'boss'}
    <g aria-hidden="true">
      <ellipse class="halo" cx="60" cy="52" rx="54" ry="46" />
      <g class="rays">
        {#each Array.from({ length: 12 }, (_, i) => i * 30) as angle}
          <path d="M60 52 L55 -12 L65 -12 Z" transform="rotate({angle} 60 52)" />
        {/each}
      </g>
      <path class="blaze" d="M14 92 C0 66 14 56 12 36 C22 46 20 56 26 60 C18 36 34 28 32 8 C44 22 40 36 46 40 C44 20 56 14 60 -4 C66 14 78 22 74 40 C82 36 76 22 90 8 C86 28 102 38 94 60 C102 56 98 46 108 36 C106 56 120 66 106 92 Z" />
      <path class="blaze inner" d="M26 92 C14 72 28 62 26 48 C36 58 34 66 40 68 C34 48 50 40 50 22 C62 36 56 46 62 50 C62 38 72 32 72 24 C78 42 88 52 82 68 C88 66 88 58 94 48 C94 66 106 74 94 92 Z" />
      <ellipse class="shock" cx="60" cy="90" rx="40" ry="8" />
      <ellipse class="shock late" cx="60" cy="90" rx="40" ry="8" />
      <ellipse class="circle" cx="60" cy="91" rx="52" ry="10" />
      <ellipse class="circle inner" cx="60" cy="91" rx="42" ry="7" />
    </g>
  {/if}

  <g class={['body', { mighty: rank === 'boss' }, floating ? 'hover' : shape === 'blob' && rank !== 'boss' ? 'wobble' : 'breathe']} fill="var(--theme)" stroke="#0b1020" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">
    {#if final}
      <!-- Blades circling the throne. -->
      {#each [0, 1, 2, 3, 4, 5] as i}
        <path class="blade" style:animation-delay="{-i * 1.5}s" d="M0 -11L3 4H-3Z M-5 4H5 M0 4V9" />
      {/each}
      <!-- Six wings of light. -->
      {#each [[-34, 1], [0, 1.12], [34, 0.9]] as [turn, size], i}
        <g transform="rotate({turn} 46 48)">
          <path class="seraph-wing left" style:animation-delay="{-i * 0.3}s" transform="translate(46 48) scale({size}) translate(-46 -48)" d="M46 48 C28 30 4 30 -18 40 C-4 42 -6 48 -14 52 C0 50 0 56 -6 62 C8 58 10 62 8 68 C22 60 36 62 46 56 Z" />
        </g>
        <g transform="rotate({-turn!} 74 48)">
          <path class="seraph-wing right" style:animation-delay="{-i * 0.3}s" transform="translate(74 48) scale({size}) translate(-74 -48)" d="M74 48 C92 30 116 30 138 40 C124 42 126 48 134 52 C120 50 120 56 126 62 C112 58 110 62 112 68 C98 60 84 62 74 56 Z" />
        </g>
      {/each}
      <!-- Robes that end in the void. -->
      <path class="void" d="M36 44 C30 66 20 78 14 92 L32 84 L38 94 L50 84 L60 96 L70 84 L82 94 L88 84 L106 92 C100 78 90 66 84 44 Z" />
      <path fill="none" stroke="var(--gold)" d="M46 50 C44 68 40 78 36 84 M74 50 C76 68 80 78 84 84 M60 66 V90" />
      <path class="bone" d="M36 30 C26 34 22 46 26 54 L44 48 L40 34 Z M84 30 C94 34 98 46 94 54 L76 48 L80 34 Z" />
      <path fill="var(--gold)" d="M44 40 L60 34 L76 40 L72 66 L60 74 L48 66 Z" />
      <path class="bone" d="M44 14 C44 2 76 2 76 14 L74 30 L60 40 L46 30 Z" />
      <path fill="#0b1020" stroke="none" d="M48 17 L58 21 L50 26 Z M72 17 L62 21 L70 26 Z" />
      <path class="glow-eyes" d="M50 19 L56 21.5 L51 23.5 Z M70 19 L64 21.5 L69 23.5 Z" />
      <!-- The heart of the spire. -->
      <circle class="core-glow" cx="60" cy="52" r="13" />
      <ellipse fill="#fff" cx="60" cy="52" rx="10" ry="8" />
      <circle class="heart" cx="60" cy="52" r="5" />
      <!-- A crown that floats over the head. -->
      <g class="crown">
        <path fill="var(--gold)" d="M38 2 L34 -18 L46 -8 L52 -22 L60 -8 L68 -22 L74 -8 L86 -18 L82 2 C70 -3 50 -3 38 2 Z" />
        <circle class="gem" cx="60" cy="-4" r="3" />
        <circle class="core" cx="34" cy="-20" r="2.5" /><circle class="core" cx="86" cy="-20" r="2.5" /><circle class="core" cx="52" cy="-25" r="2" /><circle class="core" cx="68" cy="-25" r="2" />
      </g>
    {:else if rank === 'boss'}
      <!-- Cloak -->
      <path class="dark flap-slow" d="M36 44 C14 52 8 76 4 92 L18 84 L24 92 L32 82 L40 90 Z" />
      <path class="dark flap-slow other" d="M84 44 C106 52 112 76 116 92 L102 84 L96 92 L88 82 L80 90 Z" />
      {#if theme === 5}
        <path class="dark wing-l" d="M36 46 C22 20 8 20 0 34 C12 34 12 44 14 50 C20 42 28 46 28 56 Z" />
        <path class="dark wing-r" d="M84 46 C98 20 112 20 120 34 C108 34 108 44 106 50 C100 42 92 46 92 56 Z" />
      {/if}
      <path d="M30 90 L34 48 L22 34 L44 36 L46 26 L74 26 L76 36 L98 34 L86 48 L90 90 L76 82 L68 91 L60 82 L52 91 L44 82 Z" />
      <path class="shade" d="M68 28 L76 36 L96 35 L86 48 L90 89 L76 82 L68 90 Z" />
      <!-- Shoulder armour -->
      <path class="light" d="M12 34 C16 22 34 22 42 38 L30 48 Z" />
      <path class="light" d="M108 34 C104 22 86 22 78 38 L90 48 Z" />
      <path class="bone" d="M18 28 L10 12 L28 24 Z M102 28 L110 12 L92 24 Z" />
      <!-- Head -->
      <path class="light" d="M42 30 C42 20 78 20 78 30 L76 52 L68 60 L52 60 L44 52 Z" />
      <path fill="var(--gold)" d="M42 26 L38 6 L50 16 L60 1 L70 16 L82 6 L78 26 Z" />
      <circle class="gem" cx="60" cy="18" r="3" />
      <path class="dark" d="M46 38 L57 43 L48 49 Z M74 38 L63 43 L72 49 Z" />
      <path class="glow-eyes" d="M47 40 L55 43.5 L49 46 Z M73 40 L65 43.5 L71 46 Z" />
      <path class="bone" d="M50 53 L53 58 L56 53 L60 58 L64 53 L67 58 L70 53 Z" />
      <!-- The core in the chest beats. -->
      <circle class="core-glow" cx="60" cy="72" r="11" />
      <path class="core" d="M60 63 L68 72 L60 81 L52 72 Z" />
      {#if theme === 0}
        <path class="leaf sway" d="M34 62 C20 62 16 52 18 46 C28 46 34 52 34 62 Z M86 62 C100 62 104 52 102 46 C92 46 86 52 86 62 Z" />
      {:else if theme === 1}
        <path class="twitch" fill="none" d="M48 24 C40 6 28 6 24 12 M72 24 C80 6 92 6 96 12" />
      {:else if theme === 2}
        <path class="light glint" d="M26 40 L22 18 L34 34 Z M94 40 L98 18 L86 34 Z M60 92 L54 82 L60 76 L66 82 Z" />
      {:else if theme === 3}
        <path class="flame" d="M20 30 C14 20 22 16 20 8 C28 14 30 20 28 28 Z M100 30 C106 20 98 16 100 8 C92 14 90 20 92 28 Z" />
      {:else if theme === 6}
        <path fill="var(--gold)" d="M40 28 L30 66 L44 56 L44 30 Z M80 28 L90 66 L76 56 L76 30 Z" />
        <path fill="none" stroke="#1d5f8a" stroke-width="2.5" d="M38 36 L44 34 M35 46 L44 43 M33 56 L44 51 M82 36 L76 34 M85 46 L76 43 M87 56 L76 51" />
      {:else if theme === 7}
        <path class="dark" d="M40 46 L18 8 L38 24 L44 6 L50 30 Z M80 46 L102 8 L82 24 L76 6 L70 30 Z" />
        <path class="bone" d="M50 55 L53 66 L56 55 Z M64 55 L67 66 L70 55 Z" />
      {:else if theme === 8}
        {#each [[22, 26, 11], [99, 30, 9]] as [x, y, r]}
          <g class="cog" style:transform-origin="{x}px {y}px">
            <circle class="metal" cx={x} cy={y} {r} />
            {#each [0, 45, 90, 135, 180, 225, 270, 315] as angle}
              <path class="metal" d="M{x! - 2.5} {y! - r! - 4}h5v5h-5z" transform="rotate({angle} {x} {y})" />
            {/each}
            <circle class="dark" cx={x} cy={y} r={r! / 3} />
          </g>
        {/each}
      {:else if theme === 4}
        <path class="metal" d="M104 14 L110 22 L108 70 L100 70 L98 22 Z M96 70 H112 M104 70 V82" />
      {/if}
    {:else if shape === 'plant'}
      <path class="dark sway" d="M44 76 C22 80 10 66 8 54 C24 52 40 60 46 72 Z" />
      <path class="dark sway other" d="M76 76 C98 80 110 66 112 54 C96 52 80 60 74 72 Z" />
      <g class="sway-top">
        <path d="M60 86 C38 86 32 68 40 54 L24 34 L46 42 L42 18 L57 36 L60 8 L63 36 L78 18 L74 42 L96 34 L80 54 C88 68 82 86 60 86 Z" />
        <path class="light" stroke="none" d="M42 56 C42 46 50 42 56 42 C46 52 44 66 48 78 C40 74 40 66 42 56 Z" />
        <path class="vein" d="M60 40 V14 M52 44 L44 24 M68 44 L76 24" />
        <g class="eyes"><ellipse cx="50" cy="55" rx="5" ry="6" /><ellipse cx="70" cy="55" rx="5" ry="6" /></g>
        <g class="shine"><circle cx="52" cy="53" r="1.6" /><circle cx="72" cy="53" r="1.6" /></g>
        <path class="dark" d="M44 68 C52 64 68 64 76 68 C70 82 50 82 44 68 Z" />
        <path class="bone" d="M48 68 L52 73 L55 68 L60 74 L65 68 L68 73 L72 68 Z" />
      </g>
      <path class="root" d="M48 84 L38 92 M58 86 L56 93 M72 84 L84 92" />
    {:else if shape === 'beast'}
      <path class="tail" d="M26 66 C6 66 4 46 18 34 C16 48 22 56 34 58 Z" />
      <path class="dark" d="M40 72 L40 91 L50 91 L52 74 Z M72 72 L68 91 L78 91 L84 74 Z" />
      <path d="M24 70 C22 52 40 46 58 48 L66 40 L90 40 C104 48 110 66 98 76 L86 78 L84 91 L74 91 L72 80 L46 80 L42 91 L32 91 L30 76 C26 76 24 74 24 70 Z" />
      <path class="light" stroke="none" d="M34 58 C40 52 52 52 60 54 C50 56 40 60 34 68 Z" />
      <path class="shade" d="M36 74 C52 82 80 80 98 72 L86 78 L84 90 L75 90 L72 80 L46 80 L42 90 L33 90 Z" />
      <path class="dark" d="M38 50 L42 40 L48 48 L52 37 L58 47 Z" />
      <g class="twitch-ears">
        <path d="M66 44 L66 20 L78 40 Z M84 40 L98 22 L96 46 Z" />
        <path class="dark" stroke="none" d="M69 39 L69 29 L75 39 Z M87 40 L94 30 L93 43 Z" />
      </g>
      <path class="light" d="M84 62 C96 58 110 62 108 72 C100 80 88 78 84 72 Z" />
      <circle cx="107" cy="65" r="3" fill="#0b1020" />
      <path class="bone" d="M90 76 L92 82 L95 76 Z M99 75 L101 80 L104 73 Z" />
      <g class="eyes"><ellipse cx="78" cy="54" rx="4" ry="4.5" /><ellipse cx="93" cy="55" rx="3" ry="4" /></g>
      <g class="shine"><circle cx="79.5" cy="52.5" r="1.3" /><circle cx="94" cy="53.5" r="1" /></g>
      <path fill="none" d="M71 47 L83 50 M89 50 L98 48" />
    {:else if shape === 'wisp'}
      <path class="ghost flame" d="M60 12 C90 30 100 56 82 74 C78 66 74 70 76 78 C72 86 66 80 62 90 C58 80 50 86 46 76 C28 66 26 38 46 24 C46 32 50 34 54 30 C58 28 58 20 60 12 Z" />
      <path class="light flame other" stroke="none" d="M60 24 C78 38 82 56 70 68 C66 62 62 66 60 74 C56 66 50 68 48 62 C40 50 46 40 60 24 Z" />
      <ellipse class="core" cx="60" cy="52" rx="17" ry="15" />
      <g class="eyes"><ellipse cx="53" cy="50" rx="3.5" ry="5" /><ellipse cx="67" cy="50" rx="3.5" ry="5" /></g>
      <path fill="none" d="M54 61 Q60 65 66 61" />
      <g class="orbit"><circle class="light" cx="22" cy="46" r="4" /><circle class="light" cx="98" cy="46" r="3" /></g>
      <g class="orbit reverse"><circle class="light" cx="60" cy="14" r="2.5" /><circle class="light" cx="60" cy="86" r="2" /></g>
    {:else if shape === 'bug'}
      <g class="legs" fill="none">
        <path class="limb" d="M36 62 L16 50 L8 68 M36 72 L14 74 L10 90 M42 80 L28 84 L28 93" />
      </g>
      <g class="legs other" fill="none">
        <path class="limb" d="M84 62 L104 50 L112 68 M84 72 L106 74 L110 90 M78 80 L92 84 L92 93" />
      </g>
      <ellipse cx="60" cy="62" rx="31" ry="24" />
      <path class="light" stroke="none" d="M34 58 C38 44 50 40 58 40 C46 46 40 56 40 66 Z" />
      <path class="shade" d="M60 38 C80 40 92 52 91 64 C90 78 76 86 60 86 Z" />
      <path fill="none" d="M60 38 V86" />
      <circle class="dark" cx="47" cy="74" r="4" /><circle class="dark" cx="73" cy="74" r="4" /><circle class="dark" cx="78" cy="55" r="3" /><circle class="dark" cx="42" cy="55" r="3" />
      <g class="twitch" fill="none">
        <path class="antenna" d="M48 46 C44 30 34 24 28 26 M72 46 C76 30 86 24 92 26" />
        <circle class="light" cx="28" cy="26" r="3" /><circle class="light" cx="92" cy="26" r="3" />
      </g>
      <g class="eyes"><ellipse cx="50" cy="58" rx="6" ry="7" /><ellipse cx="70" cy="58" rx="6" ry="7" /></g>
      <g class="shine"><circle cx="52" cy="55" r="2" /><circle cx="72" cy="55" r="2" /></g>
      <path class="bone snap" d="M50 72 L46 82 L56 74 Z M70 72 L74 82 L64 74 Z" />
    {:else if shape === 'grub'}
      {#each [[22, 80, 11], [38, 76, 15], [58, 70, 20]] as [x, y, r], i}
        <g class="segment" style:animation-delay="{-i * 0.25}s">
          <circle cx={x} cy={y} {r} />
          <path class="light" stroke="none" d="M{x! - r! * 0.6} {y! - r! * 0.35}a{r! * 0.7} {r! * 0.7} 0 0 1 {r} {-r! * 0.4}l{-r! * 0.2} {r! * 0.25}z" />
          <path fill="none" opacity="0.5" d="M{x} {y! - r!}q{r! * 0.55} {r} 0 {r! * 2}" />
          <path class="root" d="M{x! - 4} {y! + r! - 1}l-3 5 M{x! + 5} {y! + r! - 1}l3 5" />
        </g>
      {/each}
      <g class="segment" style:animation-delay="-0.75s">
        <circle cx="86" cy="60" r="22" />
        <path class="light" stroke="none" d="M70 54 C72 44 80 40 88 40 C80 44 76 50 75 58 Z" />
        <g class="twitch" fill="none"><path class="antenna" d="M80 40 C76 26 68 24 64 28 M94 40 C98 26 108 24 112 28" /></g>
        <g class="eyes"><ellipse cx="82" cy="55" rx="5" ry="6" /><ellipse cx="98" cy="55" rx="4" ry="6" /></g>
        <g class="shine"><circle cx="84" cy="52.5" r="1.6" /><circle cx="99.5" cy="52.5" r="1.4" /></g>
        <path class="dark" d="M80 68 Q90 78 102 68 Q90 72 80 68 Z" />
        <path class="bone snap" d="M82 69 L84 76 L88 71 Z M96 71 L100 76 L101 68 Z" />
      </g>
    {:else if shape === 'bat'}
      <g class="wing-l">
        <path d="M50 50 C36 24 14 24 2 46 C14 44 20 52 20 62 C28 54 36 58 36 70 C42 62 48 64 52 68 Z" />
        <path class="vein" d="M48 52 L20 36 M46 56 L22 56 M48 60 L37 66" />
      </g>
      <g class="wing-r">
        <path d="M70 50 C84 24 106 24 118 46 C106 44 100 52 100 62 C92 54 84 58 84 70 C78 62 72 64 68 68 Z" />
        <path class="vein" d="M72 52 L100 36 M74 56 L98 56 M72 60 L83 66" />
      </g>
      <path d="M46 46 L40 20 L54 36 L66 36 L80 20 L74 46 C82 66 70 80 60 80 C50 80 38 66 46 46 Z" />
      <path class="dark" stroke="none" d="M46 40 L43 27 L52 37 Z M74 40 L77 27 L68 37 Z" />
      <path class="light" stroke="none" d="M50 62 C52 54 68 54 70 62 C70 72 64 76 60 76 C56 76 50 72 50 62 Z" />
      <g class="eyes"><ellipse cx="52" cy="50" rx="4.5" ry="5" /><ellipse cx="68" cy="50" rx="4.5" ry="5" /></g>
      <g class="shine"><circle cx="53.5" cy="48" r="1.5" /><circle cx="69.5" cy="48" r="1.5" /></g>
      <path class="dark" d="M52 60 Q60 68 68 60 Z" />
      <path class="bone" d="M54 61 L56 67 L58 62 Z M62 62 L64 67 L66 61 Z" />
      <path class="root" d="M54 79 L52 86 M66 79 L68 86" />
    {:else if shape === 'crystal'}
      <g class="drift"><path class="light" d="M18 22 L24 32 L18 46 L12 32 Z" /></g>
      <g class="drift other"><path class="light" d="M102 18 L108 28 L102 40 L96 28 Z" /></g>
      <path class="dark" d="M38 48 L14 36 L24 78 L48 90 Z M82 48 L106 36 L96 78 L72 90 Z" />
      <path d="M60 4 L84 40 L74 90 L46 90 L36 40 Z" />
      <path class="light" stroke="none" d="M60 6 L38 40 L48 88 L60 52 Z" />
      <path class="shade" d="M60 52 L82 40 L73 89 L60 89 Z" />
      <path fill="none" opacity="0.6" d="M36 40 L60 52 L84 40 M60 52 V90 M60 4 V52" />
      <path class="glint" fill="#fff" stroke="none" d="M48 24 l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2z" />
      <g class="eyes"><path d="M46 58 L56 62 L47 66 Z M74 58 L64 62 L73 66 Z" /></g>
      <path class="glow-eyes" d="M48 60 L53 62 L49 63.5 Z M72 60 L67 62 L71 63.5 Z" />
      <path fill="none" d="M52 74 L56 71 L60 75 L64 71 L68 74" />
    {:else if shape === 'blob'}
      <path d="M20 90 C10 66 30 28 60 28 C92 28 110 66 100 90 C90 82 84 95 74 89 C66 83 58 95 49 89 C40 83 30 96 20 90 Z" />
      <path class="light" stroke="none" d="M30 62 C32 46 44 36 58 34 C44 42 38 54 37 68 Z" />
      <ellipse class="shine-soft" cx="44" cy="44" rx="6" ry="4" />
      <circle class="bubble" cx="78" cy="76" r="4" /><circle class="bubble" style:animation-delay="-1.1s" cx="40" cy="78" r="3" /><circle class="bubble" style:animation-delay="-2s" cx="62" cy="80" r="2.5" />
      <g class="eyes"><ellipse cx="49" cy="56" rx="6" ry="8" /><ellipse cx="72" cy="56" rx="6" ry="8" /></g>
      <g class="shine"><circle cx="51" cy="52.5" r="2.2" /><circle cx="74" cy="52.5" r="2.2" /></g>
      <path class="dark" d="M50 69 Q60 82 72 69 Q60 74 50 69 Z" />
    {:else if shape === 'imp'}
      <path class="dark wing-l" d="M44 58 C30 40 16 40 8 52 C18 52 20 58 20 64 C28 60 34 62 36 70 Z" />
      <path class="dark wing-r" d="M76 58 C90 40 104 40 112 52 C102 52 100 58 100 64 C92 60 86 62 84 70 Z" />
      <path class="tail" fill="none" stroke-width="3.5" d="M72 78 C94 84 104 70 98 58" />
      <path class="tail" d="M92 60 L96 46 L106 60 Z" />
      <path d="M48 64 L42 80 L32 92 L46 90 L54 80 L60 92 L66 80 L74 90 L88 92 L78 80 L72 64 Z" />
      <path d="M40 44 L20 10 L50 30 L70 30 L100 10 L80 44 C86 60 74 70 60 70 C46 70 34 60 40 44 Z" />
      <path class="bone" d="M20 10 L34 20 L30 26 Z M100 10 L86 20 L90 26 Z" />
      <path class="light" stroke="none" d="M42 46 C44 36 52 33 58 33 C50 38 46 44 45 54 Z" />
      <g class="eyes"><path d="M44 42 L57 49 C52 55 45 52 44 42 Z M76 42 L63 49 C68 55 75 52 76 42 Z" /></g>
      <path class="glow-eyes" d="M48 46 L54 49 L49 50 Z M72 46 L66 49 L71 50 Z" />
      <path class="dark" d="M46 58 Q60 72 74 58 Q60 62 46 58 Z" />
      <path class="bone" d="M50 59 L53 65 L56 61 Z M64 61 L67 65 L70 59 Z" />
    {:else if shape === 'knight'}
      <path class="dark flap-slow" d="M38 48 C24 62 22 80 18 92 L40 86 Z" />
      <path class="flame" fill="#ff6b6b" d="M60 14 C54 6 62 4 58 0 C70 2 72 8 68 16 Z" />
      <path class="dark" d="M42 76 L40 92 H56 L57 76 Z M63 76 L64 92 H80 L78 76 Z" />
      <path d="M40 46 L80 46 L86 62 L78 80 L42 80 L34 62 Z" />
      <path class="light" stroke="none" d="M42 50 H58 L52 76 H46 L38 62 Z" />
      <path fill="none" d="M60 48 V78 M42 70 H78" />
      <circle class="core" cx="60" cy="58" r="4" />
      <path class="light" d="M24 56 C24 42 44 40 46 52 L36 62 Z M96 56 C96 42 76 40 74 52 L84 62 Z" />
      <path d="M42 30 C42 8 78 8 78 30 L76 48 H44 Z" />
      <path class="light" stroke="none" d="M46 26 C48 16 54 13 58 13 C52 18 50 24 50 32 Z" />
      <path fill="#0b1020" d="M45 28 H75 L72 37 H62 V46 H58 V37 H48 Z" />
      <g class="visor"><circle cx="53" cy="32.5" r="2.5" /><circle cx="67" cy="32.5" r="2.5" /></g>
      <g class="guard">
        <path class="metal" d="M100 8 L106 18 L104 68 H96 L94 18 Z" />
        <path fill="none" d="M100 16 V64" />
        <path fill="var(--gold)" d="M88 68 H112 V74 H88 Z M97 74 H103 V86 H97 Z" />
        <circle class="light" cx="93" cy="66" r="7" />
      </g>
    {:else if shape === 'serpent'}
      <path d="M18 90 C10 70 38 66 58 70 C80 74 92 90 70 92 C52 94 24 96 18 90 Z" />
      <path class="tail" d="M24 84 C8 82 6 68 14 60 C14 72 22 76 32 76 Z" />
      <path class="belly" stroke="none" d="M26 86 C40 80 60 82 76 88 C62 93 36 93 26 86 Z" />
      <g class="rear">
        <path d="M48 80 C34 58 42 38 62 34 C64 22 80 12 94 20 C108 28 104 44 90 44 L78 44 C66 46 62 54 70 66 C76 76 74 84 64 84 Z" />
        <path class="belly" stroke="none" d="M72 42 C58 46 56 58 66 74 C68 62 62 52 80 44 Z" />
        <path fill="none" opacity="0.5" d="M46 56 q8 2 14 -2 M46 66 q8 2 16 -2 M52 76 q6 2 14 -2" />
        <path class="dark" d="M62 34 L52 24 L66 26 L66 14 L76 20 Z" />
        <g class="eyes"><ellipse cx="84" cy="26" rx="4.5" ry="3.5" /></g>
        <circle class="glow-eyes" cx="85.5" cy="25.5" r="1.3" />
        <path fill="none" d="M78 21 L92 23" />
        <path class="dark" d="M80 36 L102 34 L90 44 L78 44 Z" />
        <path class="bone" d="M88 36 L90 42 L93 36 Z M95 35 L97 39 L99 35 Z" />
        <path class="tongue" fill="none" stroke="#ff4d6d" d="M98 37 L110 40 L116 36 M110 40 L115 45" />
      </g>
    {:else if shape === 'mushroom'}
      <path class="belly" d="M46 58 C44 74 38 86 40 90 H80 C82 86 76 74 74 58 Z" />
      <path class="root" d="M42 90 L36 93 M78 90 L84 93" />
      <g class="sway-top">
        <path d="M14 58 C14 26 40 10 60 10 C80 10 106 26 106 58 C94 66 80 60 60 60 C40 60 26 66 14 58 Z" />
        <path class="light" stroke="none" d="M22 48 C26 28 42 17 56 15 C40 22 32 34 30 50 Z" />
        <g class="belly" stroke="none"><circle cx="44" cy="28" r="6" /><circle cx="74" cy="24" r="8" /><circle cx="88" cy="46" r="5" /><circle cx="32" cy="48" r="4" /><circle cx="60" cy="44" r="4" /></g>
      </g>
      <g class="eyes"><ellipse cx="51" cy="68" rx="4" ry="5" /><ellipse cx="69" cy="68" rx="4" ry="5" /></g>
      <g class="shine"><circle cx="52.5" cy="66" r="1.4" /><circle cx="70.5" cy="66" r="1.4" /></g>
      <path fill="none" d="M46 61 L55 64 M74 61 L65 64 M53 80 Q60 75 67 80" />
      <circle class="bubble" cx="24" cy="70" r="2.5" /><circle class="bubble" style:animation-delay="-1.5s" cx="96" cy="74" r="2" />
    {:else if shape === 'spider'}
      <path class="vein" d="M60 0 V34" />
      <g class="legs" fill="none">
        <path class="limb" d="M44 54 L24 34 L10 56 M42 62 L18 54 L6 80 M44 70 L22 72 L16 92 M50 76 L38 82 L36 93" />
      </g>
      <g class="legs other" fill="none">
        <path class="limb" d="M76 54 L96 34 L110 56 M78 62 L102 54 L114 80 M76 70 L98 72 L104 92 M70 76 L82 82 L84 93" />
      </g>
      <ellipse class="dark" cx="60" cy="46" rx="24" ry="20" />
      <path class="belly" stroke="none" d="M60 34 L67 46 L60 58 L53 46 Z" />
      <ellipse cx="60" cy="68" rx="21" ry="17" />
      <path class="light" stroke="none" d="M43 64 C46 56 52 53 58 53 C50 58 47 63 46 70 Z" />
      <g class="eyes"><ellipse cx="52" cy="66" rx="5" ry="6" /><ellipse cx="68" cy="66" rx="5" ry="6" /><circle cx="42" cy="62" r="2.2" /><circle cx="78" cy="62" r="2.2" /></g>
      <g class="shine"><circle cx="54" cy="63" r="1.6" /><circle cx="70" cy="63" r="1.6" /></g>
      <path class="bone snap" d="M51 78 L53 90 L58 80 Z M69 78 L67 90 L62 80 Z" />
    {:else if shape === 'snail'}
      <path class="belly" d="M10 90 C20 84 40 86 60 84 C74 82 78 70 80 56 C84 44 104 46 106 60 C108 76 102 90 86 91 Z" />
      <circle cx="46" cy="58" r="32" />
      <path class="light" stroke="none" d="M20 52 C22 38 34 29 48 29 C36 35 28 44 27 58 Z" />
      <path class="dark" d="M46 40 C58 40 66 48 66 59 C66 68 58 76 48 76 C38 76 32 69 32 60 C32 53 38 47 46 47 C53 47 58 52 58 59 C58 65 53 68 48 68 C43 68 40 65 40 60 C40 56 43 54 46 54" />
      <path class="bone" d="M22 34 L16 18 L34 28 Z M46 26 L50 10 L58 28 Z" />
      <g class="twitch" fill="none"><path class="root" d="M86 50 L82 30 M98 50 L106 32" /></g>
      <g class="eyes"><circle cx="82" cy="28" r="5" /><circle cx="106" cy="30" r="5" /></g>
      <g class="shine"><circle cx="83.5" cy="26" r="1.6" /><circle cx="107.5" cy="28" r="1.6" /></g>
      <path fill="none" d="M88 70 Q95 76 102 68" />
    {:else if shape === 'toad'}
      <path class="dark" d="M30 66 C10 66 8 86 16 92 H38 Z M90 66 C110 66 112 86 104 92 H82 Z" />
      <path d="M22 80 C16 52 34 38 60 38 C86 38 104 52 98 80 C94 92 78 92 60 92 C42 92 26 92 22 80 Z" />
      <circle cx="40" cy="36" r="14" /><circle cx="80" cy="36" r="14" />
      <path class="belly throat" d="M38 72 C44 62 76 62 82 72 C84 86 72 91 60 91 C48 91 36 86 38 72 Z" />
      <g class="eyes"><ellipse cx="40" cy="36" rx="6" ry="8" /><ellipse cx="80" cy="36" rx="6" ry="8" /></g>
      <g class="shine"><circle cx="42.5" cy="32.5" r="2.2" /><circle cx="82.5" cy="32.5" r="2.2" /></g>
      <path fill="none" d="M34 60 Q60 72 86 60" />
      <path class="tongue" fill="none" stroke="#ff4d6d" stroke-width="4" d="M60 67 Q74 84 92 78" />
      <circle class="dark" cx="28" cy="62" r="3" /><circle class="dark" cx="92" cy="58" r="4" /><circle class="dark" cx="86" cy="50" r="2" />
      <path class="root" d="M38 90 l-6 3 M38 90 v4 M82 90 l6 3 M82 90 v4" />
    {:else if shape === 'skull'}
      <g transform="translate(0 6)">
        <path class="flame" d="M34 40 C24 24 36 18 34 6 C46 16 46 22 50 24 C52 14 62 10 60 0 C74 12 72 20 76 24 C80 18 86 16 86 8 C96 22 92 32 86 40 Z" />
        <path class="bone" stroke-width="1.5" d="M30 46 C30 24 44 16 60 16 C76 16 90 24 90 46 C90 56 84 60 80 62 L78 72 H42 L40 62 C36 60 30 56 30 46 Z" />
        <path fill="#0b1020" stroke="none" d="M38 40 C44 36 54 40 54 48 C52 56 40 56 38 48 Z M82 40 C76 36 66 40 66 48 C68 56 80 56 82 48 Z M60 54 L55 64 H65 Z" />
        <circle class="core" cx="47" cy="47" r="3.5" /><circle class="core" cx="73" cy="47" r="3.5" />
        <g class="chatter"><path class="bone" stroke-width="1.5" d="M42 76 H78 L74 86 C68 90 52 90 46 86 Z" /><path fill="none" d="M50 76 v7 M57 76 v8 M64 76 v8 M71 76 v7" /></g>
        <path fill="none" opacity="0.6" d="M64 18 L58 28 L64 32 L60 38" />
        <g class="orbit"><path class="bone" d="M12 46 l10 -3 2 6 -10 3z" /><path class="bone" d="M98 54 l10 3 -3 6 -10 -3z" /></g>
      </g>
    {:else if shape === 'owl'}
      <path class="dark wing-l" d="M38 46 C18 46 8 62 8 82 C18 76 22 80 26 82 C28 74 34 74 38 78 Z" />
      <path class="dark wing-r" d="M82 46 C102 46 112 62 112 82 C102 76 98 80 94 82 C92 74 86 74 82 78 Z" />
      <path d="M34 34 L30 10 L48 24 C54 21 66 21 72 24 L90 10 L86 34 C94 54 90 80 76 88 C68 92 52 92 44 88 C30 80 26 54 34 34 Z" />
      <path class="belly" d="M42 62 C46 54 74 54 78 62 C80 78 72 88 60 88 C48 88 40 78 42 62 Z" />
      <path fill="none" opacity="0.5" d="M48 68 l4 4 4 -4 4 4 4 -4 4 4 4 -4 M52 78 l4 4 4 -4 4 4 4 -4" />
      <circle class="light" cx="47" cy="42" r="13" /><circle class="light" cx="73" cy="42" r="13" />
      <g class="eyes"><circle cx="48" cy="43" r="7" /><circle cx="72" cy="43" r="7" /></g>
      <g class="shine"><circle cx="50.5" cy="40" r="2.4" /><circle cx="74.5" cy="40" r="2.4" /></g>
      <path fill="var(--gold)" d="M54 50 H66 L60 60 Z" />
      <path fill="var(--gold)" d="M46 89 l-4 5 6 -2 2 3 2 -5z M74 89 l4 5 -6 -2 -2 3 -2 -5z" />
    {:else if shape === 'jelly'}
      <g fill="none">
        <path class="antenna tentacle" d="M38 56 C30 68 44 74 36 90" />
        <path class="antenna tentacle other" d="M52 58 C60 70 44 78 52 93" />
        <path class="antenna tentacle" d="M68 58 C60 70 76 78 68 93" />
        <path class="antenna tentacle other" d="M82 56 C90 68 76 74 84 90" />
      </g>
      <g class="pump">
        <path class="ghost" d="M24 54 C22 24 42 12 60 12 C78 12 98 24 96 54 C90 62 84 52 78 58 C72 64 66 52 60 58 C54 64 48 52 42 58 C36 64 30 46 24 54 Z" />
        <path class="light" stroke="none" d="M32 40 C34 26 46 18 56 17 C46 23 40 32 40 44 Z" />
        <ellipse class="core-glow" cx="60" cy="30" rx="11" ry="8" />
        <g class="eyes"><ellipse cx="49" cy="42" rx="4.5" ry="6" /><ellipse cx="71" cy="42" rx="4.5" ry="6" /></g>
        <g class="shine"><circle cx="50.5" cy="39.5" r="1.6" /><circle cx="72.5" cy="39.5" r="1.6" /></g>
        <path fill="none" d="M55 50 Q60 54 65 50" />
      </g>
    {:else if shape === 'turtle'}
      <path class="belly" d="M82 62 C96 50 114 56 112 68 C110 80 94 82 84 78 Z" />
      <path class="belly" d="M26 76 L22 92 H36 L40 78 Z M68 78 L72 92 H86 L82 76 Z M18 72 L6 80 L20 82 Z" />
      <path d="M16 76 C16 46 34 30 54 30 C74 30 92 46 92 76 C76 84 32 84 16 76 Z" />
      <path class="dark" d="M40 42 L54 36 L68 42 L68 58 L54 64 L40 58 Z M22 60 L34 52 L36 66 L24 74 Z M86 60 L74 52 L72 66 L84 74 Z" />
      <path class="light" d="M14 74 C32 82 76 82 94 74 L92 82 C74 90 34 90 16 82 Z" />
      <path class="bone" d="M32 38 L28 22 L42 32 Z M54 30 L56 14 L64 31 Z M76 38 L86 24 L84 46 Z" />
      <g class="eyes"><circle cx="100" cy="64" r="3.5" /></g>
      <g class="shine"><circle cx="101" cy="62.5" r="1.2" /></g>
      <path fill="none" d="M94 58 L105 61 M96 73 Q104 76 110 70" />
    {:else if shape === 'scorpion'}
      <g class="stinger">
        <path d="M34 72 C8 68 4 40 18 24 C28 12 48 12 56 24 L46 30 C40 22 30 22 26 30 C18 42 24 58 42 60 Z" />
        <path fill="none" opacity="0.5" d="M12 50 l12 -4 M14 34 l11 5 M30 16 l3 11" />
        <path class="bone" d="M52 20 C64 24 68 36 62 46 C62 36 56 32 46 32 Z" />
      </g>
      <g class="legs" fill="none"><path class="limb" d="M38 76 L26 82 L24 93 M52 80 L44 86 L44 93" /></g>
      <g class="legs other" fill="none"><path class="limb" d="M66 80 L72 86 L72 93 M78 76 L86 84 L86 93" /></g>
      <ellipse cx="58" cy="72" rx="30" ry="16" />
      <path fill="none" opacity="0.5" d="M46 58 q-6 14 0 28 M60 56 q-4 16 0 32" />
      <path class="light" stroke="none" d="M36 68 C40 61 48 58 56 58 C46 62 41 66 39 74 Z" />
      <g class="claw"><path d="M80 66 C88 54 104 46 114 54 L100 60 L116 62 C112 74 96 76 86 74 Z" /></g>
      <g class="eyes"><ellipse cx="68" cy="68" rx="3.5" ry="4.5" /><ellipse cx="79" cy="68" rx="3" ry="4" /></g>
      <g class="shine"><circle cx="69" cy="66.5" r="1.2" /><circle cx="80" cy="66.5" r="1" /></g>
      <path class="bone" d="M68 78 L70 84 L73 79 Z M76 78 L79 83 L81 77 Z" />
    {:else if shape === 'eye'}
      <g fill="none">
        <path class="antenna tentacle" d="M40 66 C28 74 36 82 26 90" />
        <path class="antenna tentacle other" d="M60 74 C68 82 54 86 60 93" />
        <path class="antenna tentacle" d="M80 66 C92 74 84 82 94 90" />
      </g>
      <path class="dark wing-l" d="M34 36 C20 16 8 20 2 32 C12 32 14 40 14 46 C20 40 28 42 30 50 Z" />
      <path class="dark wing-r" d="M86 36 C100 16 112 20 118 32 C108 32 106 40 106 46 C100 40 92 42 90 50 Z" />
      <circle cx="60" cy="44" r="32" />
      <circle fill="#f4ecd8" cx="60" cy="46" r="22" />
      <g class="gaze"><circle cx="60" cy="46" r="11" /><circle fill="#0b1020" stroke="none" cx="60" cy="46" r="5.5" /><circle class="shine" cx="64" cy="42" r="3" /></g>
      <path class="dark lid" d="M36 40 C40 20 80 20 84 40 C70 32 50 32 36 40 Z" />
      <path fill="none" stroke="#c23b4a" stroke-width="0.9" d="M40 50 l8 -1 M42 58 l7 -5 M80 52 l-8 -3 M76 61 l-5 -6" />
    {:else if shape === 'mummy'}
      <path d="M40 92 L42 70 C30 66 30 52 40 46 C36 24 46 12 60 12 C74 12 84 24 80 46 C90 52 90 66 78 70 L80 92 H66 L60 78 L54 92 Z" />
      <path class="light" stroke="none" d="M46 24 C48 18 54 15 58 15 C52 20 49 26 48 34 Z" />
      <path fill="#0b1020" stroke="none" d="M44 30 H76 V41 H44 Z" />
      <circle class="core" cx="52" cy="35.5" r="3" /><circle class="core" cx="68" cy="35.5" r="3" />
      <path fill="none" opacity="0.6" d="M43 24 L78 20 M42 46 L80 52 M41 56 L79 46 M44 64 L76 68 M44 78 L56 74 M66 74 L78 82" />
      <g class="arm"><path d="M38 52 L12 50 L10 60 L36 64 Z" /><path fill="none" opacity="0.6" d="M20 50 L24 62" /></g>
      <g class="arm other"><path d="M82 52 L108 50 L110 60 L84 64 Z" /><path fill="none" opacity="0.6" d="M96 50 L92 62" /></g>
      <path class="sway" d="M46 66 C38 72 42 80 34 84 L38 74 Z" />
    {:else if shape === 'cactus'}
      <path class="dark" d="M34 92 L38 80 H82 L86 92 Z" />
      <g class="sway-top">
        <path d="M46 82 V30 C46 8 74 8 74 30 V82 Z" />
        <path d="M46 62 C26 64 18 54 20 34 C20 26 32 26 32 34 C31 46 36 50 46 48 Z M74 54 C90 56 90 46 88 30 C88 22 100 22 100 30 C102 56 94 68 74 68 Z" />
        <path class="light" stroke="none" d="M50 28 C51 20 56 16 60 16 C55 22 54 28 54 40 V70 H50 Z" />
        <path fill="none" stroke="#f4ecd8" d="M46 26 l-7 -3 M46 40 l-7 0 M46 74 l-7 3 M74 24 l7 -3 M74 44 l8 -1 M74 76 l7 3 M20 40 l-7 -2 M100 40 l7 -2 M60 13 v-7" />
        <path fill="#ff6fa8" d="M60 14 C52 6 56 0 60 6 C64 0 68 6 60 14 Z" />
        <g class="eyes"><ellipse cx="53" cy="40" rx="4" ry="5" /><ellipse cx="68" cy="40" rx="4" ry="5" /></g>
        <g class="shine"><circle cx="54.5" cy="38" r="1.4" /><circle cx="69.5" cy="38" r="1.4" /></g>
        <path class="dark" d="M50 54 Q60 66 71 54 Q60 58 50 54 Z" />
        <path class="bone" d="M54 55 L56 60 L59 56 Z M63 56 L66 60 L68 55 Z" />
      </g>
    {:else if shape === 'ghost'}
      <path class="flame" d="M60 2 C66 8 68 14 60 20 C52 14 54 8 60 2 Z" fill="#ffd166" />
      <path class="bone" d="M56 19 H64 V30 H56 Z" />
      <g class="pump">
        <path class="ghost" d="M32 56 C30 34 44 24 60 24 C76 24 90 34 88 56 L92 88 C84 80 80 90 74 86 C68 80 66 92 60 90 C52 84 50 94 44 86 C38 80 34 90 28 88 Z" />
        <path class="light" stroke="none" d="M38 50 C40 38 46 31 56 29 C48 36 45 44 44 58 Z" />
        <g class="eyes"><ellipse cx="50" cy="48" rx="5" ry="8" /><ellipse cx="71" cy="48" rx="5" ry="8" /></g>
        <g class="shine"><circle cx="51.5" cy="44.5" r="1.8" /><circle cx="72.5" cy="44.5" r="1.8" /></g>
        <ellipse fill="#0b1020" cx="60" cy="66" rx="6" ry="9" />
        <path class="ghost arm" d="M34 56 C18 54 14 66 18 74 C22 68 28 66 36 68 Z" />
        <path class="ghost arm other" d="M86 56 C102 54 106 66 102 74 C98 68 92 66 84 68 Z" />
      </g>
    {:else if shape === 'mimic'}
      <path d="M22 62 H98 L94 90 H26 Z" />
      <path class="shade" d="M70 62 H98 L94 90 H70 Z" />
      <path fill="#0b1020" d="M22 62 C30 52 90 52 98 62 L94 70 C76 64 44 64 26 70 Z" />
      <g class="lid-jaw">
        <path d="M20 52 C20 26 40 18 60 18 C80 18 100 26 100 52 C76 42 44 42 20 52 Z" />
        <path class="light" stroke="none" d="M28 42 C30 30 40 24 52 23 C40 28 35 34 34 42 Z" />
        <path fill="var(--gold)" d="M36 24 H44 V45 L36 47 Z M76 24 H84 V47 L76 45 Z M20 46 C44 36 76 36 100 46 V52 C76 42 44 42 20 52 Z" />
        <path class="bone" d="M28 49 L33 59 L38 47 Z M44 45 L49 57 L54 44 Z M66 44 L71 57 L76 45 Z M82 47 L87 59 L92 49 Z" />
        <g class="eyes"><ellipse cx="48" cy="32" rx="5" ry="6" /><ellipse cx="72" cy="32" rx="5" ry="6" /></g>
        <circle class="glow-eyes" cx="49" cy="32" r="2" /><circle class="glow-eyes" cx="71" cy="32" r="2" />
      </g>
      <path class="bone" d="M30 68 L35 58 L40 66 Z M48 66 L53 55 L58 65 Z M66 65 L71 55 L76 66 Z M84 68 L88 58 L93 68 Z" />
      <path class="tongue-out sway" fill="#ff5b7a" d="M50 62 C52 76 62 86 74 82 C80 78 74 72 68 76 C62 78 60 70 62 62 Z" />
      <path fill="var(--gold)" d="M22 72 H98 L97 78 H23 Z M54 72 H66 V84 H54 Z" />
    {:else if shape === 'robot'}
      <g class="antenna-spin"><path class="metal" d="M58 6 H62 V20 H58 Z" /><circle class="core" cx="60" cy="5" r="4" /></g>
      <path class="dark" d="M42 78 H54 V88 H58 V92 H38 V88 H42 Z M66 78 H78 V88 H82 V92 H62 V88 H66 Z" />
      <path d="M36 48 H84 L80 80 H40 Z" />
      <path class="shade" d="M66 48 H84 L80 80 H66 Z" />
      <path d="M40 18 H80 L84 44 H36 Z" />
      <path class="light" stroke="none" d="M43 21 H60 L50 25 L42 38 Z" />
      <path fill="#0b1020" d="M45 27 H75 V37 H45 Z" />
      <circle class="scan" cx="52" cy="32" r="3.5" />
      <circle class="metal" cx="60" cy="63" r="10" />
      <g class="cog" style:transform-origin="60px 63px"><path fill="none" stroke-width="2.5" d="M60 54 V72 M51 63 H69 M54 57 L66 69 M66 57 L54 69" /></g>
      <g class="arm"><path class="metal" d="M24 50 H36 V56 H30 V72 H24 Z" /><path d="M20 70 H34 L32 82 L28 76 L24 82 Z" /></g>
      <g class="arm other"><path class="metal" d="M96 50 H84 V56 H90 V72 H96 Z" /><path d="M86 70 H100 L98 82 L94 76 L90 82 Z" /></g>
      <circle class="bubble" cx="86" cy="22" r="3" /><circle class="bubble" style:animation-delay="-1.5s" cx="34" cy="20" r="2.5" />
    {:else if shape === 'seraph'}
      <path class="seraph-wing left" d="M48 46 C34 22 14 20 2 30 C14 32 12 40 6 44 C18 42 18 50 14 56 C26 50 30 54 30 62 C36 54 44 56 50 56 Z" />
      <path class="seraph-wing right" d="M72 46 C86 22 106 20 118 30 C106 32 108 40 114 44 C102 42 102 50 106 56 C94 50 90 54 90 62 C84 54 76 56 70 56 Z" />
      <ellipse fill="none" stroke="var(--gold)" stroke-width="3" cx="60" cy="10" rx="17" ry="5" class="crown" />
      <path d="M48 48 C44 66 38 76 34 86 L48 80 L52 90 L60 80 L68 90 L72 80 L86 86 C82 76 76 66 72 48 Z" />
      <path class="light" stroke="none" d="M50 50 C48 62 45 70 42 78 L50 74 L56 58 Z" />
      <path class="bone" d="M46 30 C46 14 74 14 74 30 C74 42 68 48 60 48 C52 48 46 42 46 30 Z" />
      <path fill="none" stroke-width="2" d="M50 30 q4 4 8 0 M62 30 q4 4 8 0" />
      <path fill="var(--gold)" d="M54 54 L60 50 L66 54 L60 66 Z" />
      <circle class="core-glow" cx="60" cy="57" r="9" />
    {:else}
      <g class="arm"><path d="M8 50 H30 L28 88 H6 Z" /><path class="dark" d="M6 76 H28 V88 H6 Z" /></g>
      <g class="arm other"><path d="M90 50 H112 L114 88 H92 Z" /><path class="dark" d="M92 76 H114 V88 H92 Z" /></g>
      <path class="dark" d="M38 78 H56 V92 H38 Z M64 78 H82 V92 H64 Z" />
      <path d="M28 46 L44 40 H76 L92 46 L86 80 H34 Z" />
      <path class="light" stroke="none" d="M32 48 L46 43 H58 L40 54 L36 66 Z" />
      <path class="shade" d="M76 41 L91 46 L85 79 H66 L74 62 Z" />
      <path d="M40 24 H80 L84 42 L76 48 H44 L36 42 Z" />
      <path class="light" stroke="none" d="M42 27 H60 L50 31 L42 40 Z" />
      <path fill="none" opacity="0.7" d="M34 58 L44 62 L42 72 M84 56 L76 60" />
      <circle class="core-glow" cx="60" cy="63" r="12" />
      <path class="core" d="M60 54 L69 63 L60 72 L51 63 Z" />
      <g class="visor"><path d="M46 33 H55 V38 H46 Z M65 33 H74 V38 H65 Z" /></g>
      {#if theme < 6}
        <path class="leaf" stroke="none" d="M40 24 q6 -8 14 -2 q-6 6 -14 2z M88 48 q10 0 10 10 q-10 0 -10 -10z" />
      {/if}
    {/if}
    {#if rank === 'elite'}
      <path fill="var(--gold)" d="M36 26 C20 22 18 10 22 2 C26 14 36 14 44 18 Z M84 26 C100 22 102 10 98 2 C94 14 84 14 76 18 Z" />
    {/if}
  </g>

{#if rank === 'boss'}
  <g aria-hidden="true">
    <path class="bolt" d="M8 20 L18 36 L11 38 L22 58" />
    <path class="bolt late" d="M114 14 L102 32 L110 34 L98 56" />
    {#each [0, 1, 2, 3] as i}
      <path class="shard" style:animation-delay="{-i * 1.5}s" d="M0 -5 L3 0 L0 5 L-3 0 Z" />
    {/each}
    {#each [[10, 88, 0], [24, 94, 0.9], [38, 90, 1.7], [80, 94, 0.4], [96, 90, 1.3], [112, 86, 2.1], [4, 70, 1.1], [116, 66, 0.2]] as [x, y, delay]}
      <circle class="spark" style:animation-delay="{delay}s" cx={x} cy={y} r="1.7" />
    {/each}
  </g>
{/if}
{/if}

{#if summit}
  <g aria-hidden="true">
    <!-- A ring of swords, falling stars, rising fire and waves through the floor. -->
    {#each [0, 1, 2, 3, 4, 5, 6, 7] as i}
      <path class="sword" style:animation-delay="{-i * 2}s" d="M0 -16L3.5 6H-3.5Z M-8 6H8V9H-8Z M-1.5 9H1.5V15H-1.5Z" />
    {/each}
    {#each [[-40, 0], [10, 1.1], [132, 0.5], [164, 1.7], [-12, 2.3], [96, 2.8]] as [x, delay]}
      <path class="meteor" style:animation-delay="{delay}s" d="M{x} -56l-10 -18 6 14Z M{x} -56a2.5 2.5 0 1 0 .1 0Z" />
    {/each}
    {#each [-30, -8, 16, 40, 80, 104, 128, 150] as x, i}
      <circle class="cinder" style:animation-delay="{i * 0.37}s" cx={x} cy="94" r={i % 2 ? 2 : 3} />
    {/each}
    {#each [0, 1, 2] as i}
      <ellipse class="quake" style:animation-delay="{i * 0.8}s" cx="60" cy="92" rx="52" ry="9" />
    {/each}
  </g>
{/if}

{#if ancient && !pixels}
  <g aria-hidden="true">
    <!-- Horns that float above the head, and a third eye between them. -->
    <g class="horns">
      <path class="horn" d="M38 4 C18 0 8 -14 10 -30 C16 -16 30 -12 46 -8 Z M82 4 C102 0 112 -14 110 -30 C104 -16 90 -12 74 -8 Z" />
      <path class="third" d="M48 -16 Q60 -28 72 -16 Q60 -4 48 -16 Z" />
      <ellipse class="pupil" cx="60" cy="-16" rx="2.5" ry="6" />
    </g>
    <!-- Crystals circling the whole figure. -->
    {#each [0, 1, 2, 3, 4, 5] as i}
      <path class="shard" style:animation-delay="{-i * 2}s" d="M0 -9L4.5 0L0 9L-4.5 0Z" />
    {/each}
    <path class="arc" d="M2 6 L14 22 L6 28 L22 50 M118 6 L106 22 L114 28 L98 50" />
  </g>
{/if}

<style>
  .dark { fill: color-mix(in srgb, var(--theme) 55%, #0b1020); }
  .light { fill: color-mix(in srgb, var(--theme) 68%, #fff); }
  .belly { fill: color-mix(in srgb, var(--theme) 45%, #fff3d6); }
  .bone { fill: #f4ecd8; stroke-width: 1; }
  .metal { fill: #c5cede; }
  .leaf { fill: #6fbf5a; }
  .shade { fill: #000; fill-opacity: 0.22; stroke: none; }
  .ghost { opacity: 0.85; }
  .vein { fill: none; opacity: 0.45; }
  .limb { stroke: var(--theme); stroke-width: 5; }
  .antenna { stroke: var(--theme); stroke-width: 3.5; }
  .root { fill: none; stroke: color-mix(in srgb, var(--theme) 55%, #0b1020); stroke-width: 3.5; }
  .eyes { fill: #0b1020; stroke: none; }
  .shine { fill: #fff; stroke: none; }
  .shine-soft { fill: #fff; fill-opacity: 0.55; stroke: none; }
  .glow-eyes { fill: #ffe36b; stroke: none; animation: glimmer 1.6s ease-in-out infinite alternate; }
  .visor { fill: #ff6b6b; stroke: none; animation: glimmer 1.6s ease-in-out infinite alternate; }
  .gem { fill: #ff4d6d; }
  .core { fill: color-mix(in srgb, var(--theme) 30%, #fff); animation: glimmer 1.1s ease-in-out infinite alternate; }
  .core-glow { fill: #fff; fill-opacity: 0.25; stroke: none; animation: throb 1.1s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
  .aura { fill: none; stroke: var(--gold); stroke-width: 1.5; stroke-dasharray: 10 6; animation: march 1.6s linear infinite; }
  .ember { fill: var(--gold); opacity: 0; animation: ember 2s ease-out infinite; }

  /* A boss's presence. */
  /* The summit boss. */
  .beams path { fill: #ffe9a8; opacity: 0.1; animation: beam 2.6s ease-in-out infinite alternate; }
  .burst { fill: #ffcf4d; opacity: 0.28; transform-origin: 60px 40px; animation: spin 40s linear infinite; }
  .titan { fill: #1a0b2e; stroke: #ffd35a; stroke-width: 2; stroke-linejoin: round; filter: drop-shadow(0 0 6px #ffb52e); }
  .titan.left { transform-origin: 50px 46px; animation: beat-l 3.2s ease-in-out infinite alternate; }
  .titan.right { transform-origin: 70px 46px; animation: beat-r 3.2s ease-in-out infinite alternate; }
  .sword { fill: #fff3c4; stroke: #b37a12; stroke-width: 0.9; filter: drop-shadow(0 0 4px #ffd35a); offset-path: path('M-60 30 C-60 110 180 110 180 30 C180 -50 -60 -50 -60 30'); animation: orbit 16s linear infinite; }
  .meteor { fill: #fff3c4; opacity: 0; animation: fall 3s ease-in infinite; }
  .cinder { fill: #ffb52e; opacity: 0; animation: rise-high 3s ease-out infinite; }
  .quake { fill: none; stroke: #ffd35a; stroke-width: 1.5; opacity: 0; transform-origin: 60px 92px; animation: quake 2.4s ease-out infinite; }
  @keyframes beam { to { opacity: 0.28; } }
  @keyframes fall { 0% { opacity: 0; transform: translate(0, 0); } 15% { opacity: 1; } 100% { opacity: 0; transform: translate(34px, 140px); } }
  @keyframes rise-high { 0% { opacity: 0; transform: translateY(0); } 20% { opacity: 1; } 100% { opacity: 0; transform: translateY(-110px); } }
  @keyframes quake { 0% { opacity: 0.9; transform: scale(0.5); } 100% { opacity: 0; transform: scale(2.4); } }

  /* The ancient boss of a dungeon. */
  .abyss { fill: #07020f; opacity: 0.75; stroke: #ff2d55; stroke-width: 1.5; filter: drop-shadow(0 0 8px #ff2d55); }
  .wheel { transform-origin: 60px 40px; animation: spin 26s linear infinite; }
  .wheel.back { animation-duration: 17s; animation-direction: reverse; }
  .wheel circle { fill: none; stroke: #ff5470; stroke-width: 1.2; stroke-dasharray: 18 5 3 5; opacity: 0.85; }
  .wheel .teeth { stroke: var(--theme); stroke-width: 6; stroke-dasharray: 2 13; }
  .great { fill: color-mix(in srgb, var(--theme) 30%, #12061f); stroke: #ff2d55; stroke-width: 1.4; stroke-linejoin: round; }
  .bones { fill: none; stroke: var(--theme); stroke-width: 1.6; stroke-linecap: round; }
  .great.left, .bones.left { transform-origin: 48px 46px; animation: beat-l 2.4s ease-in-out infinite alternate; }
  .great.right, .bones.right { transform-origin: 72px 46px; animation: beat-r 2.4s ease-in-out infinite alternate; }
  .horns { animation: levitate 2.8s ease-in-out infinite alternate; }
  .horn { fill: #1a0a14; stroke: #ff2d55; stroke-width: 1.4; stroke-linejoin: round; }
  .third { fill: #fff0d0; stroke: #ff2d55; stroke-width: 1.6; filter: drop-shadow(0 0 5px #ff2d55); }
  .pupil { fill: #b3002d; animation: peer 4s ease-in-out infinite; }
  .shard { fill: #ff5470; stroke: #fff0d0; stroke-width: 0.8; offset-path: path('M-28 40 C-28 96 148 96 148 40 C148 -10 -28 -10 -28 40'); offset-rotate: 0deg; animation: orbit 12s linear infinite; }
  .arc { fill: none; stroke: #ffd0dc; stroke-width: 1.6; opacity: 0; filter: drop-shadow(0 0 4px #ff2d55); animation: strike 3.1s steps(1) infinite; }
  @keyframes beat-l { from { transform: rotate(-6deg); } to { transform: rotate(7deg); } }
  @keyframes beat-r { from { transform: rotate(6deg); } to { transform: rotate(-7deg); } }
  @keyframes levitate { to { transform: translateY(-4px); } }
  @keyframes peer { 0%, 30%, 100% { transform: translateX(0); } 40%, 55% { transform: translateX(-5px); } 70%, 85% { transform: translateX(5px); } }
  @keyframes strike { 0%, 100% { opacity: 0; } 62% { opacity: 1; } 66% { opacity: 0; } 70% { opacity: 0.8; } 74% { opacity: 0; } }

  .mighty { filter: drop-shadow(0 0 3px var(--theme)) drop-shadow(0 0 7px var(--theme)); }
  .halo { fill: var(--theme); opacity: 0.35; filter: blur(9px); animation: menace 1.4s ease-in-out infinite alternate; transform-origin: 60px 52px; }
  .rays { fill: var(--theme); opacity: 0.16; transform-origin: 60px 52px; animation: spin 18s linear infinite; }
  .blaze { fill: var(--theme); opacity: 0.3; transform-origin: 60px 92px; animation: flame 0.55s ease-in-out infinite alternate; }
  .blaze.inner { fill: color-mix(in srgb, var(--theme) 45%, #fff); opacity: 0.28; animation-delay: -0.35s; }
  .shock { fill: none; stroke: var(--theme); stroke-width: 2; transform-origin: 60px 90px; animation: shock 2s ease-out infinite; }
  .shock.late { animation-delay: -1s; }
  .circle { fill: none; stroke: var(--gold); stroke-width: 1.4; stroke-dasharray: 14 5 3 5; animation: march 1.8s linear infinite; }
  .circle.inner { stroke: #fff; stroke-width: 0.8; stroke-dasharray: 3 7; animation-direction: reverse; }
  .bolt { fill: none; stroke: #fff; stroke-width: 1.8; stroke-linejoin: round; filter: drop-shadow(0 0 3px var(--theme)); opacity: 0; animation: zap 2.3s linear infinite; }
  .bolt.late { animation-delay: -1.2s; }
  .shard { fill: color-mix(in srgb, var(--theme) 50%, #fff); stroke: #0b1020; stroke-width: 0.8; offset-path: path('M2 48 C2 74 118 74 118 48 C118 22 2 22 2 48'); animation: orbit 6s linear infinite; }
  .spark { fill: color-mix(in srgb, var(--gold) 70%, var(--theme)); opacity: 0; animation: ember 2.4s ease-out infinite; }

  /* The last area. */
  .astral-ring { transform-origin: 60px 46px; animation: spin 24s linear infinite; }
  .astral-ring.reverse { animation-duration: 17s; animation-direction: reverse; }
  .astral-ring ellipse { fill: none; stroke: #ffe3a0; stroke-width: 0.8; stroke-opacity: 0.6; stroke-dasharray: 22 6 3 6; }
  .astral-ring.reverse ellipse { stroke: #c9a6ff; stroke-dasharray: 2 9; stroke-width: 1.6; }
  .star { fill: #fff6d8; transform-box: fill-box; transform-origin: center; animation: glint 2.4s ease-in-out infinite; }
  .seraph-wing { fill: color-mix(in srgb, var(--theme) 40%, #fff); }
  .seraph-wing.left { animation: wing-light-l 2.2s ease-in-out infinite alternate; transform-box: fill-box; transform-origin: 100% 60%; }
  .seraph-wing.right { animation: wing-light-r 2.2s ease-in-out infinite alternate; transform-box: fill-box; transform-origin: 0% 60%; }
  .void { fill: #1a0f36; }
  .heart { fill: #ff4fd0; animation: glimmer 0.7s ease-in-out infinite alternate; }
  .crown { animation: hover 2.8s ease-in-out infinite; }
  .blade { fill: #fff6d8; stroke: #7a5a10; stroke-width: 1; offset-path: path('M-20 46 C-20 92 140 92 140 46 C140 0 -20 0 -20 46'); offset-rotate: 0deg; animation: orbit 9s linear infinite; }
  .cog { animation: spin 5s linear infinite; }
  .scan { fill: #6ff0ff; animation: scan 2s ease-in-out infinite alternate; }
  .antenna-spin { transform-origin: 60px 20px; animation: swing 1.3s ease-in-out infinite alternate; }
  .lid-jaw { transform-origin: 98px 52px; animation: chomp 2.2s ease-in-out infinite; }
  @keyframes wing-light-l { from { transform: rotate(-7deg); } to { transform: rotate(10deg); } }
  @keyframes wing-light-r { from { transform: rotate(7deg); } to { transform: rotate(-10deg); } }
  @keyframes scan { to { transform: translateX(16px); } }
  @keyframes chomp { 0%, 55%, 100% { transform: rotate(0); } 70% { transform: rotate(9deg); } 80% { transform: rotate(-2deg); } }

  /* Idle movement. Origins are in the drawing's own coordinates. */
  .body { transform-origin: 60px 90px; }
  .breathe { animation: breathe 2.4s ease-in-out infinite; }
  .wobble { animation: wobble 1.6s ease-in-out infinite; }
  .hover { animation: hover 2.2s ease-in-out infinite; }
  .shadow { transform-origin: 60px 92px; }
  .shadow.floating { animation: shadow 2.2s ease-in-out infinite; }
  /* The eyes of everything that has them blink. */
  .eyes, .shine { transform-box: fill-box; transform-origin: center; animation: blink 3.8s infinite; }
  .wing-l { transform-origin: 50px 56px; animation: flap-l 0.55s ease-in-out infinite alternate; }
  .wing-r { transform-origin: 70px 56px; animation: flap-r 0.55s ease-in-out infinite alternate; }
  .flap-slow { transform-origin: 40px 46px; animation: swing 2.6s ease-in-out infinite alternate; }
  .flap-slow.other { transform-origin: 80px 46px; animation-delay: -2.6s; }
  .tail { transform-origin: 30px 66px; animation: wag 0.9s ease-in-out infinite alternate; }
  .twitch-ears { transform-origin: 82px 44px; animation: ears 3.1s ease-in-out infinite; }
  .sway { transform-origin: 46px 74px; animation: swing 1.8s ease-in-out infinite alternate; }
  .sway.other { transform-origin: 74px 74px; animation-delay: -1.8s; }
  .sway-top { transform-origin: 60px 86px; animation: sway 3s ease-in-out infinite; }
  .legs { animation: step 0.5s ease-in-out infinite alternate; }
  .legs.other { animation-delay: -0.5s; }
  .twitch { transform-origin: 60px 46px; animation: twitch 2.3s ease-in-out infinite; }
  .snap { transform-box: fill-box; transform-origin: center top; animation: snap 1.7s ease-in-out infinite; }
  .segment { animation: crawl 1.2s ease-in-out infinite; }
  .drift { animation: drift 2.8s ease-in-out infinite alternate; }
  .drift.other { animation-delay: -1.7s; }
  .glint { transform-box: fill-box; transform-origin: center; animation: glint 2.6s ease-in-out infinite; }
  .orbit { transform-origin: 60px 50px; animation: spin 5s linear infinite; }
  .orbit.reverse { animation-duration: 7s; animation-direction: reverse; }
  .flame { transform-box: fill-box; transform-origin: center bottom; animation: flame 0.6s ease-in-out infinite alternate; }
  .flame.other { animation-delay: -0.3s; }
  .bubble { fill: #fff; fill-opacity: 0.4; stroke: none; animation: bubble 3s ease-in infinite; }
  .rear { transform-origin: 62px 82px; animation: sway 2.4s ease-in-out infinite; }
  .tongue { animation: tongue 2.2s infinite; }
  .arm { animation: hover 2.4s ease-in-out infinite; }
  .arm.other { animation-delay: -1.2s; }
  .guard { transform-origin: 93px 66px; animation: swing 2.2s ease-in-out infinite alternate; }

  @keyframes menace { to { opacity: 0.6; transform: scale(1.1); } }
  @keyframes shock { from { opacity: 0.9; transform: scale(0.4); } to { opacity: 0; transform: scale(1.7); } }
  @keyframes zap { 0%, 80%, 88%, 100% { opacity: 0; } 83%, 92% { opacity: 1; } }
  @keyframes orbit { to { offset-distance: 100%; } }
  .tentacle { transform-box: fill-box; transform-origin: center top; animation: swing 1.4s ease-in-out infinite alternate; }
  .tentacle.other { animation-delay: -1.4s; }
  .pump { transform-origin: 60px 40px; animation: pump 1.6s ease-in-out infinite; }
  .throat { transform-origin: 60px 91px; animation: throat 1.5s ease-in-out infinite; }
  .chatter { animation: chatter 2.4s ease-in-out infinite; }
  .stinger { transform-origin: 38px 68px; animation: stinger 2.6s ease-in-out infinite; }
  .claw { transform-origin: 84px 70px; animation: swing 1.1s ease-in-out infinite alternate; }
  .gaze { animation: gaze 4s ease-in-out infinite; }
  .lid { transform-origin: 60px 26px; animation: lid 3.8s infinite; }
  @keyframes pump { 50% { transform: scale(1.08, 0.9); } }
  @keyframes throat { 50% { transform: scale(1.12, 1.2); } }
  @keyframes chatter { 0%, 60%, 100% { transform: translateY(0); } 66%, 78% { transform: translateY(4px); } 72%, 84% { transform: translateY(0); } }
  @keyframes stinger { 0%, 70%, 100% { transform: rotate(0); } 80% { transform: rotate(-9deg); } 88% { transform: rotate(12deg); } }
  @keyframes gaze { 0%, 20%, 100% { transform: translate(0, 0); } 30%, 45% { transform: translate(-7px, 1px); } 55%, 70% { transform: translate(7px, 2px); } }
  @keyframes lid { 0%, 90%, 100% { transform: scaleY(1); } 95% { transform: scaleY(2.6); } }
  @keyframes breathe { 50% { transform: scale(1.025, 0.955); } }
  @keyframes wobble { 30% { transform: scale(1.07, 0.9); } 65% { transform: scale(0.94, 1.08); } }
  @keyframes hover { 50% { transform: translateY(-6px); } }
  @keyframes shadow { 50% { transform: scale(0.72); } }
  @keyframes blink { 0%, 92%, 100% { transform: scaleY(1); } 95% { transform: scaleY(0.1); } }
  @keyframes flap-l { from { transform: rotate(16deg) scaleY(0.92); } to { transform: rotate(-18deg); } }
  @keyframes flap-r { from { transform: rotate(-16deg) scaleY(0.92); } to { transform: rotate(18deg); } }
  @keyframes swing { from { transform: rotate(-5deg); } to { transform: rotate(6deg); } }
  @keyframes wag { from { transform: rotate(-10deg); } to { transform: rotate(14deg); } }
  @keyframes ears { 0%, 80%, 100% { transform: rotate(0); } 85% { transform: rotate(-6deg); } 90% { transform: rotate(4deg); } }
  @keyframes sway { 25% { transform: rotate(-4deg); } 75% { transform: rotate(4deg); } }
  @keyframes step { to { transform: translateY(-3px); } }
  @keyframes twitch { 0%, 60%, 100% { transform: rotate(0); } 70% { transform: rotate(5deg); } 80% { transform: rotate(-4deg); } }
  @keyframes snap { 0%, 70%, 100% { transform: scaleY(1); } 80% { transform: scaleY(1.4); } }
  @keyframes crawl { 50% { transform: translateY(-4px); } }
  @keyframes drift { to { transform: translate(3px, -8px); } }
  @keyframes glint { 0%, 60%, 100% { opacity: 0; transform: scale(0.3); } 80% { opacity: 1; transform: scale(1.2) rotate(45deg); } }
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes flame { to { transform: scale(0.94, 1.08) skewX(3deg); } }
  @keyframes bubble { 0% { transform: translateY(6px); opacity: 0; } 30% { opacity: 1; } 100% { transform: translateY(-20px); opacity: 0; } }
  @keyframes tongue { 0%, 70%, 100% { opacity: 0; } 75%, 88% { opacity: 1; } }
  @keyframes glimmer { from { opacity: 0.55; } }
  @keyframes throb { 50% { transform: scale(1.5); opacity: 0.2; } }
  @keyframes march { to { stroke-dashoffset: -32; } }
  @keyframes ember { 0% { opacity: 0; transform: translateY(0); } 25% { opacity: 1; } 100% { opacity: 0; transform: translateY(-48px); } }

  @media (prefers-reduced-motion: reduce) {
    .body, .body *, .shadow, .aura, .ember, .halo, .rays, .blaze, .circle { animation: none; }
    .astral-ring, .star, .seraph-wing, .crown, .blade, .cog, .scan, .antenna-spin, .lid-jaw { animation: none; }
    .beams path, .burst, .titan, .sword, .meteor, .cinder, .quake, .wheel, .great, .bones, .horns, .pupil, .shard, .arc { animation: none; }
    .tongue, .glint, .shock, .bolt, .shard, .spark { display: none; }
  }
</style>
