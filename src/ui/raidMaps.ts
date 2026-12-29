/**
 * What is drawn on the map of each raid beside its way: landmarks of the area, in ink on a 24 by 24 sheet. Every raid
 * needs a design of its own; one without yet shows its way alone.
 */
const TREE = 'M12 23V9 M12 17L7 12V8 M7 12L4 11 M12 14l5-4 1-5 M17 10l4-1 M12 9L9 5V2 M12 9l2-5 M9 23h6';
const TREES = 'M7 22v-9 M7 17l-4-4 M7 15l4-3 M7 13l-2-5 M17 22V8 M17 16l-4-4V9 M17 13l4-4 M17 8l-2-4 M17 10l3-6 M3 22h19';
const SKULLS = 'M5 14a5 5 0 1 1 10 0q0 3-2 4v3H7v-3q-2-1-2-4z M8 14h0 M12 14h0 M9 21v-2 M11 21v-2 M16 21q0-5 3-5t3 3q0 2-2 3 M19 19h0 M2 22h21';
const GRAVES = 'M3 22V12q0-4 4-4t4 4v10 M7 12v6 M5 14h4 M14 22l2-9q1-3 4-2t2 4l-2 7 M2 22h21';
const RIBS = 'M2 21q0-15 10-15 M22 21q0-15-10-15 M6 21q0-10 6-10 M18 21q0-10-6-10 M12 4v18';
const BELL = 'M12 3v3 M6 18q2-2 2-7t4-5 4 5 2 7z M10 21a2 2 0 0 0 4 0 M3 8l-2-2 M21 8l2-2 M3 13H1 M21 13h2';
const BLADE = 'M12 2v15 M10 3l2-2 2 2 M8 17h8 M12 17v4 M4 22q8-5 16 0';
const GATE = 'M3 23V11q0-6 9-8 9 2 9 8v12 M8 23V13q4-6 8 0v10 M12 9v14 M5 7Q0 4 2 0 M19 7q5-3 3-7 M9 7h0 M15 7h0';

const SHROOMS = 'M2 11q6-10 12 0z M8 11v11 M13 15q4-7 9 0z M17.500 15v7 M2 22h21';
const SPUN = 'M12 1v5 M8 14a4 8 0 1 0 8 0a4 8 0 1 0-8 0z M8 11l8 3 M8 16l8 2';
const TENT = 'M3 21L12 5l9 16z M9 21l3-7 3 7 M12 5V2 M1 21h22';
const CROOK = 'M15 23V7q0-5-5-5T5 7q0 3 3 3 M5 12l-2 5h6l-2-5 M6 19v0';

const STAIR = 'M2 21h5v-4h5v-4h5V9h5 M4 23h0 M12 21h0 M20 16h0';
const LINKS = 'M4 6a3 3 0 0 1 6 0v3a3 3 0 0 1-6 0z M7 9v5 M7 14a3 3 0 0 0 0 6h3a3 3 0 0 0 0-6z M13 17h4 M17 14a3 3 0 0 1 0 6';
const CAGE = 'M12 1v5 M5 11q7-9 14 0 M5 11v10h14V11 M9 8v13 M12 7v14 M15 8v13';
const RING = 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0z M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0z M3 3l18 18 M21 3L3 21';

export interface Landmark {
  /** How high up it is drawn, in percent of the sheet; its side follows from the way. */
  y: number;
  /** Its size in rem. */
  size: number;
  d: string;
  name?: string;
}

export const MAPS: Partial<Record<number, Landmark[]>> = {
  // The Ashen Ossuary, from the foot up: the dead wood, then the bone fields, and the gate with what stands behind it.
  0: [
    { y: 91, size: 2.4, d: TREES, name: 'The Dead Wood' },
    { y: 84, size: 2.1, d: TREE },
    { y: 74, size: 2.2, d: TREE },
    { y: 65, size: 2.4, d: TREES },
    { y: 55, size: 2.3, d: GRAVES },
    { y: 49, size: 2.1, d: BLADE },
    { y: 31, size: 2.6, d: RIBS, name: 'The Bone Fields' },
    { y: 17, size: 2.3, d: SKULLS },
    { y: 43, size: 2.2, d: BELL },
    { y: 8, size: 2.8, d: GATE, name: "Warden's Gate" },
  ],
  // The deep, in the Shepherd's own words: the way down, his pastures, where they sleep and the fold.
  1: [
    { y: 91, size: 2.4, d: TENT, name: 'The Way Down' },
    { y: 83, size: 1.8, d: SHROOMS },
    { y: 72, size: 2.2, d: GRAVES },
    { y: 62, size: 2.4, d: SHROOMS, name: 'The Warm Pasture' },
    { y: 53, size: 2.2, d: SHROOMS },
    { y: 44, size: 2.3, d: SPUN },
    { y: 34, size: 2.5, d: SPUN, name: 'Where They Sleep' },
    { y: 22, size: 2.4, d: RIBS },
    { y: 14, size: 2.2, d: SKULLS },
    { y: 8, size: 2.8, d: CROOK, name: 'The Fold' },
  ],
  // The abyss: the stair that breaks off, the cells that hang over nothing, and the ring that is locked.
  2: [
    { y: 91, size: 2.4, d: STAIR, name: 'The Broken Stair' },
    { y: 82, size: 2.1, d: LINKS },
    { y: 72, size: 2.2, d: STAIR },
    { y: 62, size: 2.4, d: CAGE, name: 'The Hanging Cells' },
    { y: 53, size: 2.1, d: CAGE },
    { y: 44, size: 2.2, d: LINKS },
    { y: 34, size: 2.5, d: CAGE },
    { y: 24, size: 2.3, d: SKULLS },
    { y: 16, size: 2.1, d: LINKS },
    { y: 8, size: 2.8, d: RING, name: 'The Portal' },
  ],
};
