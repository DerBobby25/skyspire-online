<!--
  The hero as dressed right now, with what the equipped relics do to it. Every piece of gear shows, and changes its
  look at each milestone; face and hair are the player's choice. The rarest relic sets the aura, and each kind of bonus
  among the relics adds its own effect. Painted in pixels by pixel/heroArt.ts and auraArt.ts, put together by gfx/hero.
-->
<script lang="ts">
  import { GEAR, gearName, type GearId } from '../game/gear';
  import type { Look } from '../game/look';
  import type { Relic } from '../game/relics';
  import { heroScene, MARGIN, tinted, type Figure, type Hero } from './gfx/hero/scene';
  import { stage } from './gfx/stage';
  import { auraParts, heroDress, requestAura, requestHero, type Strips } from './pixel/painter';

  /** A `plain` one is painted without the graphics card, for a passing dialog. */
  let { gear, look, relics = [], plain = false }: { gear: Record<GearId, number>; look: Look; relics?: Relic[]; plain?: boolean } = $props();

  let worn = $derived(
    GEAR.filter((g) => gear[g.id] > 0 || g.id === 'blade' || g.id === 'coat').map((g) => `${g.slot}: ${gearName(g.id, gear[g.id])}`),
  );
  let best = $derived(relics.reduce((top, r) => Math.max(top, r.rarity), -1));
  let speed = $derived(relics.some((r) => r.effects.some((e) => e.stat === 'speed')));

  // The loops are only painted anew when these strings change. The outline follows the figure and what it wears.
  let dress = $derived(heroDress(gear, look));
  let parts = $derived(auraParts(gear, look, relics));
  let magic = $derived(parts.magic);
  let outlined = $derived(parts.dress);
  let relicless = $derived(relics.length === 0);

  async function unpack(url: string): Promise<HTMLImageElement | null> {
    if (!url) return null;
    const image = new Image();
    image.src = url;
    return image.decode().then(() => image, () => null);
  }

  /** Asks for strips and hands them on once unpacked; the newest that has arrived wins. */
  function follow(ask: (listener: (strips: Strips) => void) => () => void, take: (images: (HTMLImageElement | null)[], frames: number) => void) {
    let asked = 0, shown = 0, over = false;
    const stop = ask(async (strips) => {
      const turn = ++asked;
      const images = await Promise.all(strips.urls.map(unpack));
      if (over || turn < shown) return;
      shown = turn;
      take(images, strips.frames);
    });
    return () => {
      over = true;
      stop();
    };
  }

  // The picture on show stays until the next one is ready.
  let figure = $state.raw<Figure>();
  let aura = $state.raw<Hero['aura']>();
  $effect(() => {
    const wanted = dress;
    return follow((listener) => requestHero(wanted, listener), ([image], frames) => {
      if (image) figure = { image, frames };
    });
  });
  $effect(() => {
    if (relicless) {
      aura = undefined;
      return;
    }
    const wanted = [magic, outlined] as const;
    return follow((listener) => requestAura(...wanted, listener), ([behind, front]) => (aura = { behind: behind ?? null, front: front ?? null }));
  });

  let ready = $derived(figure && speed ? { ...figure, tinted: tinted(figure.image) } : figure);
  const scene = (time: number, width: number, height: number) => heroScene({ figure: ready, aura, best, speed }, time, width, height);
</script>

<div class="avatar" role="img" aria-label="Your hero. {worn.join(', ')}" title={worn.join('\n')}>
  <canvas
    aria-hidden="true"
    style:left="{-MARGIN.side * 100}%"
    style:top="{-MARGIN.top * 100}%"
    style:width="{(1 + MARGIN.side * 2) * 100}%"
    style:height="{(1 + MARGIN.top * 2) * 100}%"
    {@attach stage(scene, plain ? 'plain' : undefined)}
  ></canvas>
</div>

<style>
  .avatar { position: relative; width: 100%; height: 100%; }
  /* Larger than the box: its place and size come from the margins above. */
  canvas { position: absolute; max-width: none; pointer-events: none; }
</style>
