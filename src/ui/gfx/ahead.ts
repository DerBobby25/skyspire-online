// The small pictures that the scenes paint for themselves (lights, sparks, rings and rays) are made on first use. Behind
// the loading screen every scene is therefore worked out once for a few moments, which paints all of them. The pictures
// they are made of must have arrived by then, or a scene leaves out what stands on them.
import { unlockedTiers } from '../../game/dungeon';
import { floorInfo } from '../../game/floors';
import { SOULS } from '../../game/souls';
import type { GameState } from '../../game/state';
import { weather } from './hall/weather';
import { monsterScene } from './monster/scene';
import { gatePlace, gateScene } from './rooms/lobby';
import { DEED_MS, EVENT_ROOMS, OPEN_MS, roomScene, type RoomKind, type Tone } from './rooms/scene';
import { shopScene } from './shop/scene';
import { soulScene } from './souls/scene';

/**
 * The glow around the bosses still waiting in the dungeon overview, for each frame of their movement. It is painted
 * for the size they will have there: the scene takes the window less what lies around it (see DungeonLobby.svelte).
 */
function paintBosses(save: GameState): void {
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const { scale } = gatePlace(window.innerWidth - 34, window.innerHeight - 15 * rem);
  for (const tier of unlockedTiers(save.highestFloor)) {
    if (save.dungeon.cleared.includes(tier)) continue;
    const boss = { theme: floorInfo(tier).index, index: 0, rank: 'ancient', view: [-4, -20, 128, 116], shadow: { colour: '#ffd166', drop: 0 } } as const;
    // MonsterStage fits the boss into 440 by 290 of the scene's units and gives its canvas room around that.
    for (let frame = 0; frame < 8; frame++) monsterScene(boss, frame * 100, 512 * scale);
  }
}

export function paintScenes(save: GameState): void {
  paintBosses(save);
  const width = window.innerWidth, height = window.innerHeight;
  const rooms: RoomKind[] = ['treasure', 'hoard', 'shop', 'camp', 'victory', 'defeat', ...Object.values(EVENT_ROOMS)];
  const tones: Tone[] = ['buff', 'heal', 'hurt', 'curse', 'glint', 'none'];
  const now = 100_000;
  for (const kind of rooms) {
    // On entering, as a chest flies open, and settled.
    for (const since of [100, OPEN_MS + 100, 5000]) roomScene(kind, now - since, null, now, width, height);
    for (const tone of tones) roomScene(kind, 0, { at: now - DEED_MS / 2, tone }, now, width, height);
  }
  const gate = gateScene();
  // Past the last soul, at 150, a gate takes the colour of its area instead.
  for (const tier of [...SOULS.map((soul) => soul.tier), 150]) {
    const { index, color } = floorInfo(tier);
    for (const [locked, cleared] of [[false, false], [false, true], [true, false]] as const) {
      gate({ tier, theme: index, colour: color, locked, cleared }, now, width, height);
    }
  }
  // Lightning and shooting stars show only at certain moments of their round.
  weather(5, 8280, width, height);
  weather(9, 210, width, height);
  const owned = SOULS.map((soul) => soul.tier);
  for (const tier of owned) soulScene({ offered: [tier], owned, places: 1, arrived: new Map() }, now, width, height);
  shopScene(now - 100, now, width, height);
}
