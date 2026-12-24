const THEMES = [
  { name: 'Verdant Reach', color: '#4fbf6b', enemies: ['Thornling', 'Meadow Boar', 'Moss Wisp', 'Toadstool', 'Vine Weaver', 'Bark Snail'], boss: 'Briar Warden' },
  { name: 'Hollow Caverns', color: '#a98a6a', enemies: ['Cave Skitter', 'Stone Grub', 'Gloom Bat', 'Tunnel Spider', 'Cave Toad', 'Bone Rattler'], boss: 'Deepmaw' },
  { name: 'Frostveil', color: '#74c7e8', enemies: ['Rime Fox', 'Ice Shard', 'Snow Lurker', 'Frost Owl', 'Shiver Jelly', 'Hoarshell'], boss: 'Glacier Matron' },
  { name: 'Ember Wastes', color: '#f08a4b', enemies: ['Cinder Hound', 'Ash Crawler', 'Flare Imp', 'Magma Snail', 'Ember Skull', 'Ash Stinger'], boss: 'Pyre Colossus' },
  { name: 'Sunken Ruins', color: '#4bb8a9', enemies: ['Drowned Sentry', 'Tide Eel', 'Coral Husk', 'Reef Jelly', 'Barnacle Turtle', 'Mire Toad'], boss: 'Abyss Regent' },
  { name: 'Storm Heights', color: '#a48cf2', enemies: ['Gale Harpy', 'Spark Golem', 'Cloud Stalker', 'Storm Eye', 'Roc Hatchling', 'Static Shroom'], boss: 'Tempest Sovereign' },
  { name: 'Sunscorch Dunes', color: '#d9a441', enemies: ['Tomb Wrapper', 'Needle Cactus', 'Dune Scorpion', 'Sand Viper', 'Grave Warden', 'Sunbleached Skull'], boss: 'Pharaoh of Glass' },
  { name: 'Crimson Court', color: '#d94f6a', enemies: ['Candle Shade', 'Hungry Chest', 'Court Bat', 'Blood Imp', 'Crimson Guard', 'Gazing Portrait'], boss: 'The Red Countess' },
  { name: 'Gearwork Foundry', color: '#93a9c4', enemies: ['Tin Sentinel', 'Cog Spider', 'Brass Golem', 'Steam Beetle', 'Clockwork Hound', 'Lens Drone'], boss: 'The Grand Engine' },
  { name: 'Astral Throne', color: '#ffe3a0', enemies: ['Seraph of Dawn', 'Star Wraith', 'Void Watcher', 'Fallen Paragon', 'Comet Wyrm', 'Rift Colossus'], boss: 'Aethon, Heart of the Spire' },
];

export const FLOORS_PER_THEME = 10;

/** Every hundredth floor is a summit: no monsters, only one far greater boss behind its own gate. */
export const SUMMIT_EVERY = 100;
export const isSummit = (floor: number): boolean => floor % SUMMIT_EVERY === 0;

function roman(n: number): string {
  if (n >= 4000) return String(n);
  const table: [number, string][] = [
    [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'],
    [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
  ];
  let out = '';
  for (const [value, symbol] of table) {
    while (n >= value) {
      out += symbol;
      n -= value;
    }
  }
  return out;
}

/** Endless floors: themes repeat every cycle with a higher tier numeral. */
export function floorInfo(floor: number) {
  const block = Math.floor((floor - 1) / FLOORS_PER_THEME);
  const theme = THEMES[block % THEMES.length]!;
  const tier = Math.floor(block / THEMES.length) + 1;
  const suffix = tier > 1 ? ` ${roman(tier)}` : '';
  return {
    /** Which of the themes this is, for artwork. */
    index: block % THEMES.length,
    theme: theme.name + suffix,
    color: theme.color,
    boss: theme.boss + suffix,
    enemy: (index: number) => theme.enemies[index % theme.enemies.length]! + suffix,
  };
}
