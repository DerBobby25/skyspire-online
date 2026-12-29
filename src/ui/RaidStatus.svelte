<!-- What works on the hero in a raid, good and ill, as small signs: framed green with an arrow up, or red with one down. -->
<script lang="ts">
  import { RAID, raidToll, type RaidRun } from '../game/raid';
  import { BOON_POWER, POTIONS, type PotionId } from '../game/raidContent';
  import { buffDef } from '../game/dungeonBuffs';
  import { curseDef } from '../game/dungeonEvents';
  import Icon, { type IconName } from './Icon.svelte';

  let { run, tolling }: { run: RaidRun; /** Whether the Bellwarden's toll is at work. */ tolling: boolean } = $props();

  interface Status { key: string; good: boolean; icon: IconName; name: string; text: string; badge: string }

  const ICONS: Record<string, IconName> = {
    edge: 'sword', heart: 'heart', quick: 'speed', instinct: 'crit', savage: 'burst', skin: 'shield',
    dull: 'broken', frail: 'drop', slow: 'chain', exposed: 'crack', blunt: 'hammer',
    strength: 'axe', regen: 'plus', dodge: 'wind', guard: 'gate',
  };
  /** Equal ones are one sign that counts them. */
  const counted = (ids: string[]) => [...new Set(ids)].map((id) => ({ id, count: ids.filter((other) => other === id).length }));

  let list = $derived.by((): Status[] => {
    const boons = counted(run.boons).map(({ id, count }) => ({ key: id, good: true, icon: ICONS[id]!, name: buffDef(id)!.name, text: buffDef(id)!.text(BOON_POWER * count), badge: count > 1 ? `×${count}` : '' }));
    const potions = (Object.entries(run.effects) as [PotionId, number][]).filter(([, left]) => left > 0).map(([id, left]) => ({ key: id, good: true, icon: ICONS[id]!, name: POTIONS[id].name, text: POTIONS[id].text, badge: `${Math.ceil(left)}s` }));
    const curses = counted(run.curses).map(({ id, count }) => ({ key: id, good: false, icon: ICONS[id]!, name: curseDef(id)!.name, text: count > 1 ? `${curseDef(id)!.text}, ${count} times over` : curseDef(id)!.text, badge: count > 1 ? `×${count}` : '' }));
    const share = Math.round(raidToll(run) * 100);
    const toll = tolling ? [{ key: 'toll', good: share < 100, icon: 'skull' as IconName, name: 'Toll of the Living', text: `The Bellwarden strikes harder the more life you hold. Damage from them: ${share}%`, badge: `${share}%` }] : [];
    const spores = run.spores ? [{ key: 'spores', good: false, icon: 'spore' as IconName, name: 'Spores', text: `Every harm is ${Math.round(run.spores * RAID.spores.harm * 100)}% worse. The spring at a camp washes them off.`, badge: `×${run.spores}` }] : [];
    const poisoned = run.poison > 0 ? [{ key: 'poison', good: false, icon: 'poison' as IconName, name: 'Poison', text: `Takes ${Math.round(RAID.poison.perSecond * 100)}% of your max HP each second of a fight.`, badge: `${Math.ceil(run.poison)}s` }] : [];
    return [...boons, ...potions, ...toll, ...curses, ...spores, ...poisoned];
  });
</script>

<div class="status">
  {#each list as status (status.key)}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (focusable so the keyboard reaches the tooltip) -->
    <div class={['sign', status.good ? 'good' : 'bad']} tabindex="0" role="img" aria-label="{status.name}: {status.text}">
      <Icon name={status.icon} size="1.5rem" />
      <svg class="arrow" viewBox="0 0 10 10" aria-hidden="true"><path d={status.good ? 'M5 0L10 6H7v4H3V6H0z' : 'M5 10L0 4h3V0h4v4h3z'} /></svg>
      {#if status.badge}<small>{status.badge}</small>{/if}
      <span class="tip" aria-hidden="true"><b>{status.name}</b>{status.text}</span>
    </div>
  {/each}
</div>

<style>
  .status { display: flex; flex-wrap: wrap; gap: 0.55rem; margin-bottom: 0.45rem; }
  .sign { --tone: #4fd07a; position: relative; display: grid; place-items: center; width: 2.4rem; height: 2.4rem; box-sizing: border-box; border: 2px solid var(--tone); border-radius: 6px; background: color-mix(in srgb, var(--tone) 18%, #0a0810f0); color: #fff; cursor: help; box-shadow: 0 2px 5px #000a; }
  .bad { --tone: #e04a5c; }
  .arrow { position: absolute; top: -0.35rem; right: -0.35rem; width: 0.85rem; height: 0.85rem; fill: var(--tone); stroke: #0a0810; stroke-width: 1.2; paint-order: stroke; overflow: visible; }
  small { position: absolute; bottom: -0.35rem; left: 50%; translate: -50% 0; padding: 0 0.2rem; background: #0a0810; border-radius: 3px; font-size: 0.7rem; font-weight: 700; line-height: 1.2; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .tip { position: absolute; bottom: calc(100% + 8px); left: 0; z-index: 30; width: max-content; max-width: 16rem; padding: 0.45rem 0.7rem; background: #0a0810f5; border: 2px solid var(--tone); text-align: left; font-size: 0.85rem; line-height: 1.35; pointer-events: none; visibility: hidden; opacity: 0; transition: opacity 0.12s, visibility 0.12s; }
  .tip b { display: block; color: var(--tone); font-size: 0.95rem; }
  .sign:hover .tip, .sign:focus-visible .tip { visibility: visible; opacity: 1; }
</style>
