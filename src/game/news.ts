/** What each version brought, newest first. A new minor version needs an entry here for players to hear of it. */
export interface Release {
  version: string;
  title: string;
  sections: { heading: string; items: string[] }[];
}

export const RELEASES: Release[] = [
  {
    version: '0.2.0',
    title: 'The pixel art update',
    sections: [
      {
        heading: 'A new look',
        items: [
          'Every monster and boss has been redrawn in pixel art, the tower bosses and their ancient forms included.',
          'Their animations have eight frames each, so wings, jaws and gears move smoothly.',
          'All ten areas have new, far more detailed scenery, and the dungeons and raids stand in a great hall.',
          'Your hero is new, larger and finer: they breathe and blink, and every piece of gear shows.',
          'Relics, their drop animations and what they do to your hero are pixel art too.',
          'The whole game uses a pixel font, and damage numbers are calmer. Critical hits land in gold with a punch.',
          'Panels, buttons, bars and dialogs have painted pixel frames to match.',
          'A loading screen fetches all pictures at the start, so that floors and tabs no longer pop in.',
        ],
      },
      {
        heading: 'Dungeons and raids',
        items: [
          'The dungeon list fills the screen, each dungeon with its own scenery and boss. A gravestone marks beaten ones.',
          'A Raids tab has appeared. It is still sealed.',
        ],
      },
      {
        heading: 'Sound',
        items: [
          'Each kind of sound has its own volume slider.',
          'Critical hits sound much gentler.',
          'Sound and save now share one settings window behind the gear button.',
        ],
      },
      {
        heading: 'Performance',
        items: [
          'A new setting for animations, full, reduced or minimal, helps slower computers.',
          'Fights take much less work to draw, and look the same.',
          'The scenery and monsters of the neighbouring floors are loaded ahead of time.',
          'The settings can show the frame rate.',
        ],
      },
      {
        heading: 'Also',
        items: [
          'A walkthrough lights up each part of the page. The ? button brings it back.',
          'The fight against the Summit Lord runs far more smoothly.',
          'The Raids page has been repainted in pixel art.',
          'The skill tree hangs in a hall of its own: books on one side, weapons on the other.',
          'Beaten monsters now fall before the next one appears.',
        ],
      },
    ],
  },
];

const parts = (v: string) => (/^\d+\.\d+\.\d+$/.test(v) ? v.split('.').map(Number) : [0, 0, 0]);
/** Below zero if `a` is the older one. */
const compare = (a: string, b: string): number => {
  const [x, y] = [parts(a), parts(b)];
  const i = x.findIndex((n, k) => n !== y[k]);
  return i < 0 ? 0 : x[i]! - y[i]!;
};

/** What the button shows: the current minor version and the patches that followed it. */
export function currentNews(now: string, releases: Release[] = RELEASES): Release[] {
  const out = releases.filter((r) => compare(r.version, now) <= 0);
  const [major, minor] = out.length ? parts(out[0]!.version) : [];
  return out.filter((r) => parts(r.version)[0] === major && parts(r.version)[1] === minor);
}

/**
 * What a player who last heard of `seen` should be told on reaching `now`: every release since, but only if
 * at least the middle number has risen. Patches alone are not worth a dialog.
 */
export function newsSince(seen: string, now: string, releases: Release[] = RELEASES): Release[] {
  const [was, is] = [parts(seen), parts(now)];
  if (!(is[0]! > was[0]! || (is[0] === was[0] && is[1]! > was[1]!))) return [];
  return releases.filter((r) => compare(r.version, seen) > 0 && compare(r.version, now) <= 0);
}
