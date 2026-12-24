/** A branching map in the style of roguelike climbers: pick one connected room per row. */

export type RoomKind = 'monster' | 'elite' | 'shop' | 'event' | 'campfire' | 'boss';

export interface Room {
  id: number;
  row: number;
  col: number;
  kind: RoomKind;
  /** Rooms of the next row that can be reached from here. */
  next: number[];
}

export const MAP_COLUMNS = 4;
/** Rows before the boss. */
export const MAP_ROWS = 12;
const PATHS = 4;

/** Rooms before this row are always normal fights. */
const SPECIAL_FROM = 3;
/** Shares of the rooms that are not normal fights. */
const SPECIAL: [RoomKind, number][] = [['elite', 0.14], ['shop', 0.08], ['event', 0.18]];
const CAMPFIRE_CHANCE = 0.2;
/** On any path, at least this many other rooms lie between two campfires, and between two shops. */
export const ROOM_GAP = 2;
const SPACED: RoomKind[] = ['campfire', 'shop'];
/** Every path to the boss has at least one of each; monsters, campfire and boss are there by design. */
const REQUIRED: RoomKind[] = ['elite', 'shop', 'event'];

/** All ways from a first-row room to the boss. */
export function paths(rooms: Room[]): Room[][] {
  const from = (room: Room): Room[][] =>
    room.next.length ? room.next.flatMap((id) => from(rooms[id]!).map((rest) => [room, ...rest])) : [[room]];
  return rooms.filter((r) => r.row === 0).flatMap(from);
}

/** Hands out the special rooms, once all connections exist. False if the rules could not all be met. */
function assignKinds(rooms: Room[]): boolean {
  const all = paths(rooms);
  const tooClose = (room: Room, kind: RoomKind) =>
    SPACED.includes(kind) &&
    all.some((path) => path.includes(room) && path.some((r) => r !== room && r.kind === kind && Math.abs(r.row - room.row) <= ROOM_GAP));
  for (const room of rooms) if (room.row === MAP_ROWS - 1) room.kind = 'campfire';
  // The last campfire is fixed, so only rows far enough below it can have another.
  for (const room of rooms) {
    if (room.row < SPECIAL_FROM || room.row >= MAP_ROWS - 1 - ROOM_GAP || Math.random() >= CAMPFIRE_CHANCE) continue;
    if (!tooClose(room, 'campfire')) room.kind = 'campfire';
  }
  const free = (r: Room) => r.kind === 'monster' && r.row >= SPECIAL_FROM;
  for (const room of rooms) {
    if (!free(room)) continue;
    let roll = Math.random();
    for (const [kind, chance] of SPECIAL) {
      if ((roll -= chance) >= 0) continue;
      if (!tooClose(room, kind)) room.kind = kind;
      break;
    }
  }

  for (const kind of REQUIRED) {
    for (;;) {
      const lacking = all.filter((path) => !path.some((r) => r.kind === kind));
      if (!lacking.length) break;
      // The room shared by most of these paths, so as few rooms as possible change.
      const shared = (room: Room) => lacking.filter((path) => path.includes(room)).length;
      const options = lacking[0]!.filter((r) => free(r) && !tooClose(r, kind));
      if (!options.length) return false;
      const most = Math.max(...options.map(shared));
      const best = options.filter((r) => shared(r) === most);
      best[Math.floor(Math.random() * best.length)]!.kind = kind;
    }
  }
  return true;
}

export function generateMap(): Room[] {
  const rooms: Room[] = [];
  const at = (row: number, col: number) => rooms.find((r) => r.row === row && r.col === col);
  const add = (row: number, col: number): Room => {
    let room = at(row, col);
    if (!room) {
      room = { id: rooms.length, row, col, kind: 'monster', next: [] };
      rooms.push(room);
    }
    return room;
  };

  for (let path = 0; path < PATHS; path++) {
    // The first two paths start apart, so there is always a choice.
    let col = path < 2 ? path * 2 + Math.floor(Math.random() * 2) : Math.floor(Math.random() * MAP_COLUMNS);
    let room = add(0, col);
    for (let row = 1; row < MAP_ROWS; row++) {
      const options = [col - 1, col, col + 1].filter((c) => {
        if (c < 0 || c >= MAP_COLUMNS) return false;
        // No crossing paths: the neighbor must not already lead the opposite way.
        const beside = at(row - 1, c);
        const above = at(row, col);
        return c === col || !(beside && above && beside.next.includes(above.id));
      });
      col = options[Math.floor(Math.random() * options.length)]!;
      const next = add(row, col);
      if (!room.next.includes(next.id)) room.next.push(next.id);
      room = next;
    }
  }

  const boss: Room = { id: rooms.length, row: MAP_ROWS, col: (MAP_COLUMNS - 1) / 2, kind: 'boss', next: [] };
  for (const room of rooms) if (room.row === MAP_ROWS - 1) room.next.push(boss.id);
  rooms.push(boss);
  // A path can end up with no normal room left to change; then the rooms are dealt again.
  while (!assignKinds(rooms)) {
    for (const room of rooms) if (room.kind !== 'boss') room.kind = 'monster';
  }
  return rooms;
}
