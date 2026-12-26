<!-- A monster drawn in pixels: a strip of frames, shown one after the other inside the monster's svg.
     The strips are made by scripts/pixel. -->
<script module lang="ts">
  const files = import.meta.glob<string>('../assets/monsters/*/*.png', { eager: true, query: '?url', import: 'default' });
  const sheet = (name: string) => files[`../assets/monsters/${name}.png`]!;

  /** The room scripts/pixel leaves around every figure. */
  const PAD = 12;
  const FRAMES = 8;
  /** Size a figure is drawn in, the row it stands on, and how large one of its pixels is in the svg. */
  const figure = (name: string, width = 128, height = 128, ground = 122, size = 0.8) =>
    ({ href: sheet(name), width: width + PAD * 2, height: height + PAD * 2, ground: ground + PAD, size });

  /** An area of the tower: the figures of its monsters, in the order of their names, and its boss. */
  const area = (folder: string, names: string[], boss: ReturnType<typeof figure>) => ({ monsters: names.map((name) => figure(`${folder}/${name}`)), boss });
  const boss = (path: string) => figure(path, 192, 184, 170, 0.66);

  /** Per theme. */
  export const PIXELS: Record<number, ReturnType<typeof area>> = {
    0: area('verdant', ['thornling', 'boar', 'wisp', 'toadstool', 'weaver', 'snail'], boss('verdant/warden')),
    1: area('caverns', ['skitter', 'grub', 'bat', 'spider', 'toad', 'rattler'], boss('caverns/deepmaw')),
    2: area('frost', ['fox', 'shard', 'lurker', 'owl', 'shiver', 'hoarshell'], boss('frost/matron')),
    3: area('ember', ['hound', 'crawler', 'imp', 'snail', 'skull', 'stinger'], boss('ember/colossus')),
    4: area('sunken', ['sentry', 'eel', 'husk', 'jelly', 'turtle', 'toad'], boss('sunken/regent')),
    5: area('storm', ['harpy', 'golem', 'stalker', 'eye', 'roc', 'shroom'], boss('storm/sovereign')),
    6: area('dunes', ['mummy', 'cactus', 'scorpion', 'viper', 'warden', 'skull'], boss('dunes/pharaoh')),
    7: area('crimson', ['shade', 'chest', 'bat', 'imp', 'guard', 'portrait'], boss('crimson/countess')),
    8: area('gearwork', ['sentinel', 'spider', 'golem', 'beetle', 'hound', 'drone'], boss('gearwork/engine')),
    // Aethon waits behind the summit gate and is far larger than any other boss.
    9: area('astral', ['seraph', 'wraith', 'watcher', 'paragon', 'comet', 'rift'], figure('astral/aethon', 256, 224, 216, 0.55)),
  };

  /** The ancient boss of each theme's dungeon, painted on top of its tower boss; the last one is Aethon. */
  export const ANCIENTS = Array.from({ length: 10 }, (_, theme) =>
    theme === 9 ? figure('ancient/9', 340, 244, 236, 0.52) : figure(`ancient/${theme}`, 296, 214, 200, 0.62));

  /** Where the summit's lord stands in a drawing's `view`, for showing its strip outside of any svg. */
  export function summitStrip(theme: number, [x, y, width, height]: readonly number[]) {
    const f = PIXELS[theme]!.boss;
    return {
      href: f.href,
      style: `left: ${((60 - (f.width * f.size) / 2 - x!) / width!) * 100}%; top: ${((92 - f.ground * f.size - y!) / height!) * 100}%; ` +
        `width: ${((f.width * f.size) / width!) * 100}%; height: ${((f.height * f.size) / height!) * 100}%`,
    };
  }

  /** The strips of an area's floors, for fetching them ahead of time. At a summit only the boss appears. */
  export const sheetsOf = (theme: number, summit: boolean): string[] =>
    [...(summit ? [] : PIXELS[theme]!.monsters), PIXELS[theme]!.boss].map((f) => f.href);
</script>

<script lang="ts">
  import { flipbook } from './flipbook';

  let { figure: f }: { figure: ReturnType<typeof figure> } = $props();
</script>

<svg x={60 - (f.width * f.size) / 2} y={92 - f.ground * f.size} width={f.width * f.size} height={f.height * f.size} viewBox="0 0 {f.width} {f.height}" overflow="hidden">
  <image href={f.href} width={f.width * FRAMES} height={f.height} {@attach flipbook(FRAMES, 0.9, f.width)} />
</svg>

<style>
  image { image-rendering: pixelated; }
</style>
