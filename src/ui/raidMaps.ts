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
};
