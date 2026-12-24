<!-- Backdrop of a fight: the inside of the tower, with a window onto the floor's landscape. -->
<script lang="ts">
  let { theme }: { theme: number } = $props();
</script>

<svg viewBox="0 0 200 160" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <defs>
    <pattern id="bricks" width="40" height="20" patternUnits="userSpaceOnUse">
      <path d="M0 0H40 M0 10H40 M10 0V10 M30 10V20" fill="none" stroke="#8fa3d6" stroke-opacity="0.13" />
    </pattern>
    <clipPath id="window"><path d="M52 122V62a48 48 0 0 1 96 0v60z" /></clipPath>
  </defs>
  <rect width="200" height="160" fill="url(#bricks)" />
  <g clip-path="url(#window)">
    <rect x="52" y="14" width="96" height="108" fill="var(--theme)" opacity="0.13" />
    <g fill="var(--theme)" opacity="0.2">
      {#if theme === 0}
        <path d="M52 122V96l12-24 10 20 12-32 12 30 10-18 12 28 14-34 14 40v16z" />
      {:else if theme === 1}
        <path d="M52 14h96v26l-8 24-8-26-10 40-9-36-10 22-10-30-12 34-9-28-10 24-10-32z M52 122V104l20-10 24 14 22-18 30 16v16z" />
      {:else if theme === 2}
        <path d="M52 122V98l26-38 18 26 20-36 32 52v20z" />
        <path d="M70 30h3v3h-3z M112 26h3v3h-3z M96 50h3v3h-3z M132 44h3v3h-3z M62 62h3v3h-3z" />
      {:else if theme === 3}
        <path d="M52 122v-18l24-6 22-38h14l20 40 16 6v16z M102 54c-6-12 8-14 2-26 14 8 12 18 4 26z" />
      {:else if theme === 4}
        <path d="M60 122V60h-4v-6h20v6h-4v62z M92 122V82h-4v-6h20v6h-4v40z M124 122V68l6-8 4 10 6-6v58z M52 112q12-8 24 0t24 0t24 0t24 0v10H52z" />
      {:else}
        <path d="M58 46q-2-14 14-14 6-12 20-6 16-6 20 8 16-2 14 12z M92 46l-10 26h10l-8 28 24-36h-11l8-18z M52 122v-10q20-10 40 0t56-2v12z" />
      {/if}
    </g>
  </g>
  <path d="M52 122V62a48 48 0 0 1 96 0v60" fill="none" stroke="#8fa3d6" stroke-opacity="0.3" stroke-width="3" />
  <path d="M46 123H154" stroke="#8fa3d6" stroke-opacity="0.35" stroke-width="4" />
  <!-- Floor slabs and pillars -->
  <path d="M0 140H200 M40 140L20 160 M100 140V160 M160 140L180 160" stroke="#8fa3d6" stroke-opacity="0.2" />
  <path d="M8 18h16v122H8z M176 18h16v122h-16z M4 12h24v7H4z M172 12h24v7h-24z" fill="#8fa3d6" opacity="0.09" />
</svg>

<style>
  svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
</style>
