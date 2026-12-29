/** What each version brought, newest first. A version with an entry here is told to players when they reach it. */
export interface Release {
  version: string;
  title: string;
  sections: { heading: string; items: string[] }[];
}

export const RELEASES: Release[] = [
  {
    version: '0.5.2',
    title: 'Key Change',
    sections: [{ heading: 'Raids', items: ['Fixed the Locksmith in Raid 3 sometimes leaving you stuck.'] }],
  },
  {
    version: '0.5.1',
    title: 'It\'s Fixing Men, Hallelujah...',
    sections: [{ heading: 'Raids', items: ['Fixes in Raid 3'] }],
  },
  {
    version: '0.5.0',
    title: 'It\'s Raiding Men, Hallelujah!',
    sections: [
      { heading: 'Raids', items: ['Raids are finally out. No spoilers here, just check them out'] },
      {
        heading: 'Also new',
        items: [
          'Raid effects, combat and music have volume controls of their own, and the settings have a close button at the top.',
          'The Chronicle now keeps track of your raid victories.',
        ],
      },
    ],
  },
  {
    version: '0.4.1',
    title: 'The Lords of the Spire Update',
    sections: [
      {
        heading: 'A lord on every tenth floor',
        items: [
          'The last floor of every area now has a lord of its own, with a new name, a new figure and a dark aura: from Elderthorn to the Prime Architect.',
          'They are announced by their own horns, behind a gate crowned with thorns and fire.',
          'At the summit, Aethon now sits enthroned as king of the tower.',
        ],
      },
      {
        heading: 'Boss fights without a clock',
        items: [
          'The boss timer is gone. Instead, bosses start a little weaker and hit harder and harder the longer a fight lasts. Dungeon monsters do the same, in place of their rage.',
          'So HP, regeneration and block now decide how long you have. Watch the enemy\'s attack: it flashes as it rises.',
          'Forced March and World Walker now slow that growth.',
        ],
      },
      {
        heading: 'A tougher, slower climb',
        items: [
          'Bosses hit harder, the lords most of all, healing is weaker against them and evasion cannot dodge them as often.',
          'Levels take longer and overkill carries you up fewer floors, so dungeons and souls matter more. Dungeons grant fewer level-ups.',
          'Crescent Cleave is far weaker against bosses.',
          'New relic effects: HP regeneration and boss resistance.',
          'Reloading no longer heals you, resets cooldowns or ends a boss fight, and dungeons cannot be entered during one.',
        ],
      },
      {
        heading: 'A new name and a clearer view',
        items: [
          'The game is now called Skyspire, with a new sign to match.',
          'Boss names glow, dungeon fights show the enemy\'s numbers, and bosses are announced by a sound.',
          'The boxes of the tower let you see more of the hall.',
          'The system log made way for the Chronicle: your time played and when you cleared which floors and dungeons. The record stays in your save.',
        ],
      },
    ],
  },
  {
    version: '0.4.0',
    title: 'The Dungeoneering Update',
    sections: [
      {
        heading: 'Dungeons, repainted from gate to grave',
        items: [
          'Pick your dungeon at its gate: it fills the screen, with the boss waiting behind it, the strength it asks for and what you stand to win.',
          'All gates stand in a row below. Scroll through them with your mouse wheel.',
          'Every room is a place of its own now: chests open on your spoils, the peddler tips their hat, the campfire crackles and each event has its own painted scene.',
          'Victory and defeat end a run with a scene of their own, too.',
        ],
      },
      {
        heading: 'Boss Souls: take their power',
        items: [
          'Every dungeon boss up to floor 100 now leaves behind a soul with a unique power: strike back with Thorns, freeze foes with Frostbite, set them ablaze with Wildfire and more.',
          'Offer souls in the new Soul Offering tab to use their powers. You start with one place, get a second with four souls and a third with eight.',
          'Already cleared some dungeons? Their souls are waiting for you.',
        ],
      },
      {
        heading: 'Aether and the new Shop',
        items: [
          'The first clear of every dungeon pays out Aether: the deeper the dungeon, the more you get. Past clears count too.',
          'Reforge your favourite relics: reroll an effect, lift them to your current level or make them rarer, up to Legendary.',
          'Buy comforts that play for you: Auto-advance, automatic sword arts, Auto-sell and Auto-buy for your equipment. Or make room with a bigger inventory and save your soul sets.',
          'Heads up: Auto-advance, automatic sword arts and Auto-sell are now bought in the Shop, also in older saves.',
        ],
      },
      {
        heading: 'Sword arts',
        items: [
          'Every sword art now hits at full strength, whether you click it or it fires on its own.',
          'Automatic arts fire the moment they are ready. Second Wind waits until none of its healing would be wasted.',
          'An art\'s button lights up when it goes off, so you see it happen.',
        ],
      },
      {
        heading: 'A new way into the game',
        items: [
          'A new loading screen shows the road to the Spire, and the dungeon entrance beside it.',
          'News, save notices and creating your hero now happen there, before the game starts. Nothing fights while you read.',
          'The sparkle button now holds the notes of every update, newest first.',
        ],
      },
      {
        heading: 'Easier to use',
        items: [
          'Relic tiles are larger again on small windows, and the inventory scrolls on its own.',
          'The field for selling relics in the tower is now called Sell, so it is not mistaken for the Shop.',
        ],
      },
    ],
  },
  {
    version: '0.3.0',
    title: 'The performance update',
    sections: [
      {
        heading: 'Much smoother',
        items: [
          'Monsters, heroes, backgrounds and effects are now drawn by your graphics card. Fights run far smoother, especially the Summit Lord.',
          'Deaths, level-ups and a full relic inventory no longer cost as many frames.',
        ],
      },
      {
        heading: 'Settings',
        items: [
          'New frame limit: 30, 60, 120, 240 or unlimited.',
          'The FPS counter is a little larger and follows the frame limit.',
          'If your browser\'s hardware acceleration is off, the game now tells you and switches to minimal animations.',
        ],
      },
    ],
  },
  {
    version: '0.2.0',
    title: 'The pixel art update',
    sections: [
      {
        heading: 'Pixel art everywhere',
        items: [
          'All monsters and bosses are redrawn in pixel art, with smoother movement in their wings, jaws and gears.',
          'All ten areas of the tower have new, far more detailed scenery.',
          'Your hero is redrawn larger and finer. They breathe and blink, and every piece of equipment shows on them.',
          'Relics, their drops and the effects they give your hero are drawn in pixels, as are the dungeon gravestones.',
          'Buttons, panels, bars, dialogs and the logo have new pixel frames, and the whole game uses a pixel font.',
          'The skill tree has its own backdrop: a library on one side and a training hall on the other.',
          'The Raids page is repainted: a horned giant behind a gate chained to two pylons. Raids are still sealed.',
        ],
      },
      {
        heading: 'Fights',
        items: [
          'A beaten monster now flashes, collapses and shatters before the next one appears, and its health bar shows zero.',
          'Damage numbers are smaller and calmer and no longer line up in a row. Critical hits land large and in gold.',
          'Several critical hits in a row no longer shake the monster as wildly.',
          'The boss timer bar now runs down from the very start, even with bonus time.',
          'Gate and monsters stand lower on tall screens, closer to the middle.',
        ],
      },
      {
        heading: 'Easier to read and use',
        items: [
          'The open tab is marked, all four tabs have the same width, and free skill points are easy to read.',
          'The floor list on the right now reaches as far down as the panels on the left.',
          'Labels on the boss timer and exploration bars are larger and clearer.',
          'The enemy\'s stats sit together on one plate under its name.',
          'Large numbers have a narrow space before their unit, so 40.8 Sx instead of 40.8Sx.',
          'This "What\'s new" window is new. The sparkle button at the top opens it again.',
        ],
      },
      {
        heading: 'Sound and settings',
        items: [
          'Each kind of sound has its own volume slider instead of just an on and off switch.',
          'Critical hits sound much softer.',
          'Sound and save options now share one settings window behind the gear button.',
        ],
      },
      {
        heading: 'Performance',
        items: [
          'New setting for animations: full, reduced or minimal. Lower it if the game stutters.',
          'Ordinary fights need much less computing power.',
          'The fight against the Summit Lord runs far better. To get there, its star sky no longer turns and the meteors are gone.',
          'A loading screen fetches all pictures at the start, so floors and tabs no longer pop in.',
          'The settings can show a frame rate counter.',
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

/** What the button shows: every release up to this one, newest first. */
export const allNews = (now: string, releases: Release[] = RELEASES): Release[] =>
  releases.filter((r) => compare(r.version, now) <= 0);

/**
 * What a player who last heard of `seen` should be told on reaching `now`: every release since, patches included. A
 * version without a note of its own says nothing.
 */
export function newsSince(seen: string, now: string, releases: Release[] = RELEASES): Release[] {
  return releases.filter((r) => compare(r.version, seen) > 0 && compare(r.version, now) <= 0);
}
