// How each of the floor themes looks behind the stage. Same order as the themes in floors.ts.

export type Point = [number, number];

/** A pseudo-random number between 0 and 1 that is the same every time, so scenery never jumps. */
export const noise = (a: number, b = 0) => Math.abs(Math.sin(a * 127.1 + b * 311.7) * 43758.5453) % 1;

// Every gate runs from the floor at (70, 370) over its top to (430, 370).
const arc = (cx: number, cy: number, radius: number, from: number, to: number, steps: number): Point[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const angle = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius];
  });

const ROUND: Point[] = [[70, 370], ...arc(250, 220, 180, 180, 360, 24), [430, 370]];
/** A rough hole broken into rock. */
const CAVE: Point[] = [
  [70, 370], [82, 318], [66, 262], [88, 214], [78, 176], [118, 138], [124, 102], [168, 92], [196, 54], [238, 62], [268, 40], [304, 70],
  [348, 66], [366, 108], [406, 122], [402, 168], [434, 204], [414, 256], [436, 306], [420, 344], [430, 370],
];
/** A tall pointed arch. */
const POINTED: Point[] = [[70, 370], ...arc(294.4, 260, 224.4, 180, 258.6, 12), ...arc(205.6, 260, 224.4, 281.4, 360, 12).slice(1), [430, 370]];
/** Hard angles, like cut obsidian. */
const ANGULAR: Point[] = [[70, 370], [82, 190], [132, 112], [186, 96], [250, 38], [314, 96], [368, 112], [418, 190], [430, 370]];
/** The stepped doorway of a temple. */
const TEMPLE: Point[] = [[70, 370], [96, 130], [120, 130], [124, 92], [172, 92], [176, 56], [324, 56], [328, 92], [376, 92], [380, 130], [404, 130], [430, 370]];
/** An almost closed ring. */
const RING: Point[] = [[70, 370], [112, 338], ...arc(250, 215, 180, 140, 400, 30), [388, 338], [430, 370]];

/** A tomb entrance with a heavy, flat lintel under a low pyramid. */
const TOMB: Point[] = [[70, 370], [104, 150], [88, 138], [96, 108], [172, 100], [250, 40], [328, 100], [404, 108], [412, 138], [396, 150], [430, 370]];
/** Two gothic points with a dip between them. */
const GOTHIC: Point[] = [[70, 370], [74, 200], ...arc(190, 205, 114, 195, 290, 8), [250, 132], ...arc(310, 205, 114, 250, 345, 8), [426, 200], [430, 370]];
/** A riveted hatch with cut corners. */
const HATCH: Point[] = [[70, 370], [70, 150], [140, 70], [200, 70], [214, 48], [286, 48], [300, 70], [360, 70], [430, 150], [430, 370]];
/** A tall, wide ring crowned by points. */
const THRONE: Point[] = [[70, 370], ...arc(250, 235, 180, 180, 250, 8), [214, 62], [232, 66], [250, 30], [268, 66], [286, 62], ...arc(250, 235, 180, 290, 360, 8), [430, 370]];

/** The gate of a summit: taller and wider than any other, the same in every area. */
export const SUMMIT_GATE: Point[] = [
  [70, 370], [44, 356], [44, 176], [66, 160], [58, 108], [110, 100], [126, 56], [188, 58], [214, 24], [250, -14],
  [286, 24], [312, 58], [374, 56], [390, 100], [442, 108], [434, 160], [456, 176], [456, 356], [430, 370],
];

export interface Biome {
  gate: Point[];
  /** Wall colour, and the colour of the joints or patterns on it. */
  wall: string;
  joint: string;
  /** Floor: hue, saturation and lightness of the slabs, and what shows between them. */
  floor: [number, number, number];
  gap: string;
  /** Frame of the gate and its shadow line. */
  trim: string;
  shade: string;
  sky: [string, string];
}

export const BIOMES: Biome[] = [
  // Verdant Reach
  { gate: ROUND, wall: '#14281e', joint: '#6fae7a', floor: [105, 24, 15], gap: '#0a170d', trim: '#6b7f4c', shade: '#1d2a14', sky: ['#1d4a44', '#8ac47a'] },
  // Hollow Caverns
  { gate: CAVE, wall: '#241c17', joint: '#8a6e56', floor: [25, 22, 14], gap: '#0d0907', trim: '#7a604a', shade: '#1a120c', sky: ['#0c0806', '#3d2b1d'] },
  // Frostveil
  { gate: POINTED, wall: '#1a3350', joint: '#a8ddf5', floor: [203, 42, 23], gap: '#0d2036', trim: '#a9d8ee', shade: '#3d6f94', sky: ['#14305a', '#8fd0ea'] },
  // Ember Wastes
  { gate: ANGULAR, wall: '#1d0f10', joint: '#ff6a2a', floor: [8, 14, 11], gap: '#d24a18', trim: '#63302a', shade: '#1c0907', sky: ['#2a0a10', '#d9601f'] },
  // Sunken Ruins
  { gate: TEMPLE, wall: '#0f2e30', joint: '#57b9a8', floor: [176, 32, 15], gap: '#061719', trim: '#5d958a', shade: '#123b39', sky: ['#031c2c', '#1f8f86'] },
  // Storm Heights
  { gate: RING, wall: '#1c1840', joint: '#b6a8ff', floor: [255, 20, 21], gap: '#120e2c', trim: '#9787d4', shade: '#3a2f6e', sky: ['#120c30', '#6a57b8'] },
  // Sunscorch Dunes
  { gate: TOMB, wall: '#3a2a17', joint: '#e6bd6a', floor: [36, 40, 24], gap: '#1c1207', trim: '#c9a05a', shade: '#6b4a1f', sky: ['#4a2350', '#f4a94a'] },
  // Crimson Court
  { gate: GOTHIC, wall: '#1e0b14', joint: '#b0455c', floor: [345, 30, 13], gap: '#0a0306', trim: '#6e2f42', shade: '#250a14', sky: ['#14040f', '#8e1f3a'] },
  // Gearwork Foundry
  { gate: HATCH, wall: '#1b2129', joint: '#93a9c4', floor: [213, 14, 19], gap: '#0a0d12', trim: '#8b7355', shade: '#3a2f22', sky: ['#10151d', '#6d5a44'] },
  // Astral Throne
  { gate: THRONE, wall: '#0b0618', joint: '#ffe3a0', floor: [262, 34, 11], gap: '#c99b3b', trim: '#e8c56a', shade: '#4a3670', sky: ['#05020f', '#3b1d6e'] },
];

export const pathOf = (points: Point[]) => `M${points.map(([x, y]) => `${x} ${y}`).join('L')}`;

/** `count` places spread along the gate, each with the direction pointing out of it. */
export function along(points: Point[], count: number) {
  const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i]![0], y - points[i]![1]));
  const total = lengths.reduce((a, b) => a + b, 0);
  return Array.from({ length: count }, (_, n) => {
    let left = (total * (n + 0.5)) / count;
    let i = 0;
    while (i < lengths.length - 1 && left > lengths[i]!) left -= lengths[i++]!;
    const [x1, y1] = points[i]!;
    const [x2, y2] = points[i + 1]!;
    const dx = (x2 - x1) / lengths[i]!;
    const dy = (y2 - y1) / lengths[i]!;
    // Walking the gate clockwise, out is to the left of the direction of travel.
    return { x: x1 + dx * left, y: y1 + dy * left, nx: dy, ny: -dx };
  });
}
