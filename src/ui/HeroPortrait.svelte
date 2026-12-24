<!-- The hero as dressed right now: every piece of gear shows, and changes its look at each milestone. Face and hair are the player's choice. -->
<script lang="ts">
  import { GEAR, MILESTONE, gearName, type GearId } from '../game/gear';
  import { HAIR_COLORS, SKINS, type Look } from '../game/look';

  let { gear, look }: { gear: Record<GearId, number>; look: Look } = $props();

  // Same order as HAIRSTYLES. `back` falls behind the body, `front` lies on the head.
  const HAIR: { back?: string; front: string }[] = [
    { front: 'M32 36q-4-26 20-26q22 0 17 27l-5-11q-8 4-18-2q-2 8-10 9l-1 9z' },
    { front: 'M33 40L28 24l8 1-3-13 11 6 5-13 7 12 10-8v12l9 1-6 9 1 11-6-14q-8 3-16-3q-4 8-12 8z' },
    { back: 'M33 26q-8 22-6 42q9 5 17-3L40 40h20l-4 25q8 8 17 3q2-20-6-42z', front: 'M32 40q-6-30 18-30q24 0 18 30l-4-15q-14 1-22-9q-3 9-9 11z' },
    { back: 'M60 17q22-1 21 20q-1 13 6 23q-19 2-19-19q0-12-12-17z', front: 'M33 36q-4-26 17-26q21 0 17 26q-3-16-17-16q-14 0-17 16z M62 13l7 6-5 5-6-6z' },
    { back: 'M32 28q-7 18-3 28q10 6 17-2l-2-14h12l-2 14q7 8 17 2q4-10-3-28z', front: 'M32 42q-7-33 18-33q25 0 18 33l-4-17q-14 4-28 0z' },
    { front: 'M35 29q0-14 15-14q15 0 15 14q-5-7-15-7q-10 0-15 7z' },
  ];
  let hair = $derived(HAIR[look.hair]!);
  let hairColor = $derived(HAIR_COLORS[look.hairColor]!);
  let skin = $derived(SKINS[look.skin]!);

  // One look per milestone, matching the five names of each piece.
  const tier = (level: number) => Math.min(4, Math.floor(level / MILESTONE));
  const METAL = ['#b9a58a', '#aab4c4', '#7fc4e8', '#b9a1ff', '#ffd166'];
  const COAT = ['#c9bfa6', '#8a5a36', '#2f6b52', '#6e2733', '#26356e'];
  const LEATHER = ['#8a6a48', '#6b4a2e', '#3d6b7a', '#5b4a9a', '#b98a2c'];
  const CAPE = ['#6d6458', '#33304a', '#2f7d86', '#7a5bc4', '#1a1030'];

  let t = $derived(Object.fromEntries(GEAR.map((g) => [g.id, tier(gear[g.id])])) as Record<GearId, number>);
  let worn = $derived(
    GEAR.filter((g) => gear[g.id] > 0 || g.id === 'blade' || g.id === 'coat').map((g) => `${g.slot}: ${gearName(g.id, gear[g.id])}`),
  );
  // Longer coats and blades at higher tiers.
  let hem = $derived([94, 98, 104, 110, 114][t.coat]!);
  let reach = $derived([34, 40, 46, 52, 58][t.blade]!);
</script>

<svg class="portrait" viewBox="0 0 100 140" role="img" aria-label="Your hero. {worn.join(', ')}">
  <title>{worn.join('\n')}</title>
  <ellipse cx="50" cy="133" rx="30" ry="5" fill="#000" opacity="0.4" />

  {#if gear.cloak > 0}
    <path d="M36 54Q14 {96 + t.cloak * 4} {20 - t.cloak * 3} {118 + t.cloak * 3}L34 {112 + t.cloak * 3}L50 {122 + t.cloak * 3}L66 {112 + t.cloak * 3}L{80 + t.cloak * 3} {118 + t.cloak * 3}Q86 {96 + t.cloak * 4} 64 54Z"
      fill={CAPE[t.cloak]} stroke="#0b1020" stroke-width="1.5" />
    {#if t.cloak >= 3}<path d="M30 100l2 2M70 108l2 2M26 112l2 2M74 94l2 2M50 114l2 2" stroke="#e4dcff" stroke-width="2" stroke-linecap="round" />{/if}
  {/if}

  <g stroke="#0b1020" stroke-width="1.5" stroke-linejoin="round">
    {#if hair.back}<path d={hair.back} fill={hairColor} />{/if}
    <!-- Legs, then boots or bare shoes. -->
    <path d="M40 88h9l-1 36h-9z M51 88h9l1 36h-9z" fill="#3a3f55" />
    {#if gear.boots > 0}
      {const top = $derived(118 - t.boots * 4)}
      <path d="M38 {top}h11v{126 - top}l1 6H34q0-5 5-6z M51 {top}h11l-1 {126 - top}q5 1 5 6H50l1-6z" fill={LEATHER[t.boots]} />
      {#if t.boots >= 2}<path d="M38 {top + 3}h11 M51 {top + 3}h11" stroke={METAL[t.boots]} stroke-width="2.5" />{/if}
      {#if t.boots >= 3}<path d="M37 {top + 6}l-7-4 3 7z M63 {top + 6}l7-4-3 7z" fill={METAL[t.boots]} />{/if}
    {:else}
      <path d="M39 124h9v8H35q0-6 4-8z M52 124h9q4 2 4 8H52z" fill="#5a4636" />
    {/if}

    <!-- Arms. -->
    <path d="M36 56L24 82l7 4 11-22z M64 56l12 26-7 4-11-22z" fill={COAT[t.coat]} />
    <!-- Coat. -->
    <path d="M36 53Q50 48 64 53L62 80L{66 + t.coat * 2} {hem}L52 {hem - 6}L50 86L48 {hem - 6}L{34 - t.coat * 2} {hem}L38 80Z" fill={COAT[t.coat]} />
    <path d="M45 52L50 66L55 52" fill="#e8e0cf" />
    <path d="M38 80h24v6H38z" fill="#2b2118" />
    <rect x="47" y="80" width="6" height="6" fill={METAL[t.coat]} />
    {#if t.coat >= 2}
      <path d="M32 60q-2-12 12-10l-2 8z M68 60q2-12-12-10l2 8z" fill={METAL[t.coat]} />
    {/if}
    {#if t.coat === 3}
      <path d="M41 68l4 4 5-4 5 4 4-4 M42 75l4 4 4-4 4 4 4-4" fill="none" stroke="#c4525f" />
    {:else if t.coat === 4}
      <path d="M38 80L{34 - t.coat * 2} {hem} M62 80L{66 + t.coat * 2} {hem} M50 66v14" fill="none" stroke="#ffd166" stroke-width="2.5" />
      <circle cx="50" cy="72" r="3.5" fill="#8fe8ff" />
    {/if}

    <!-- Hands, with gloves over them. -->
    <circle cx="27" cy="86" r="5.5" fill={gear.gloves > 0 ? LEATHER[t.gloves] : skin} />
    <circle cx="73" cy="86" r="5.5" fill={gear.gloves > 0 ? LEATHER[t.gloves] : skin} />
    {#if gear.gloves > 0 && t.gloves >= 1}
      <path d="M22 79l9 5 M78 79l-9 5" stroke={METAL[t.gloves]} stroke-width="3.5" />
    {/if}

    <!-- Head: face, then the hair over it. -->
    <circle cx="50" cy="34" r="16" fill={skin} />
    <g stroke-linecap="round" fill="none">
      {#if look.face === 2}
        <path d="M40 38q3-4 6 0 M54 38q3-4 6 0" stroke-width="2.2" />
        <path d="M43 43q7 10 14 0z" fill="#5a1f2a" />
      {:else if look.face === 3}
        <path d="M43 37v3 M57 37v3" stroke-width="3" />
        <path d="M39 31l9 3.5 M61 31l-9 3.5" stroke-width="2.2" />
        <path d="M45 47q5-4 10 0" />
      {:else}
        <path d="M43 36v4 M57 36v4" stroke-width="3" />
        {#if look.face === 1}
          <path d="M39 32h8 M53 32h8" stroke-width="2" />
          <path d="M46 46h8" />
        {:else}
          <path d="M46 45q4 2.5 8 0" />
        {/if}
      {/if}
      {#if look.face === 4}
        <path d="M61 29l-6 17 M57 34l5 2 M55 40l5 2" stroke="#a63d4a" />
      {:else if look.face === 5}
        <path d="M39 43h.1 M42 45h.1 M38 46h.1 M61 43h.1 M58 45h.1 M62 46h.1" stroke="#8a4b2a" stroke-width="1.8" />
      {/if}
    </g>
    <path d={hair.front} fill={hairColor} />
  </g>

  {#if gear.charm > 0}
    <path d="M44 53l6 9 6-9" fill="none" stroke={METAL[t.charm]} />
    <path d="M50 60l4 4-4 5-4-5z" fill={METAL[t.charm]} stroke="#0b1020" />
    {#if t.charm >= 3}<circle cx="50" cy="64" r="8" fill={METAL[t.charm]} opacity="0.3" />{/if}
  {/if}

  {#if gear.journal > 0}
    <g transform="translate(58 84) rotate(8)" stroke="#0b1020">
      <rect width="11" height="14" rx="1.5" fill={CAPE[Math.max(1, t.journal)]} />
      <path d="M2 4h7 M2 7h7" stroke={METAL[t.journal]} />
      {#if t.journal >= 3}<circle cx="5.5" cy="11" r="1.8" fill={METAL[t.journal]} />{/if}
    </g>
  {/if}

  <!-- The blade in the right hand. -->
  <g transform="translate(27 86) rotate(-24)" stroke="#0b1020" stroke-linejoin="round">
    {#if t.blade >= 3}<path d="M0 -6V{-reach - 8}" stroke={METAL[t.blade]} stroke-width="11" stroke-linecap="round" opacity="0.3" />{/if}
    <path d="M-3 -4V{-reach}L0 {-reach - 8}L3 {-reach}V-4Z" fill={t.blade === 0 ? '#b98d5e' : METAL[t.blade]} />
    <path d="M0 -8V{-reach}" stroke="#fff" stroke-width="0.8" opacity="0.6" />
    <path d="M{-7 - t.blade} -5h{14 + t.blade * 2}v4h{-14 - t.blade * 2}z" fill={LEATHER[t.blade]} />
    <path d="M-2 -1h4v11h-4z" fill="#2b2118" />
    <circle cy="11" r="2.5" fill={METAL[t.blade]} />
  </g>

  {#if gear.ring > 0}
    <circle cx="75" cy="88" r="2.2" fill={METAL[t.ring]} stroke="#0b1020" />
    {#if t.ring >= 2}<circle cx="75" cy="88" r="5" fill={METAL[t.ring]} opacity="0.35" />{/if}
  {/if}

  {#if gear.shield > 0}
    <g transform="translate(76 80) scale({1 + t.shield * 0.08})" stroke="#0b1020" stroke-width="1.5" stroke-linejoin="round">
      {#if t.shield <= 1}
        <circle r="13" fill={t.shield === 0 ? '#8a6a48' : METAL[1]} />
        <circle r="4" fill={LEATHER[t.shield]} />
        {#if t.shield === 0}<path d="M-5 -12v24 M5 -12v24" opacity="0.5" />{/if}
      {:else}
        <path d="M-13 -14H13V2Q11 14 0 19Q-11 14-13 2Z" fill={METAL[t.shield]} />
        <path d="M-9 -10H9V1Q7 10 0 14Q-7 10-9 1Z" fill={CAPE[t.shield]} />
        <path d="M0 -7v17 M-6 -1h12" stroke={METAL[t.shield]} stroke-width="3" />
      {/if}
    </g>
  {/if}
</svg>

<style>
  .portrait { display: block; width: 100%; height: 100%; }
</style>
