// The Obol, coin of the raids: an old, unevenly struck piece of bronze with a skull, pierced to be strung on a cord and
// green where it lay with the dead. Run with `node scripts/pixel/obol.mjs`; give a folder to also get it enlarged.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { noise, png } from './lib.mjs';

const [look] = process.argv.slice(2);
const N = 32;
const px = new Uint8Array(N * N * 4);
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const METAL = ['#3a220a', '#62400f', '#8c6118', '#b98a2a', '#e0b64c', '#fbe292', '#fff6cf'].map(hex);
const GREEN = ['#1c3a2e', '#2f6650', '#4f9474'].map(hex);
const EDGE = hex('#120a04');
const put = (x, y, c) => px.set([...c, 255], (y * N + x) * 4);

// The skull of the stamp: # is raised metal, o a hollow.
const SKULL = [
  '...########...',
  '.############.',
  '##############',
  '##############',
  '##oooo##oooo##',
  '##oooo##oooo##',
  '##oooo##oooo##',
  '######oo######',
  '.####oooo####.',
  '..##########..',
  '..#o#o##o#o#..',
  '..#o#o##o#o#..',
  '...########...',
];
const SX = 9, SY = 11;
const skull = (x, y) => SKULL[y - SY]?.[x - SX] ?? '.';

// Struck by hand: not quite round.
const radius = (x, y) => {
  const a = Math.atan2(y - 15.5, x - 15.5);
  return 14.6 + 0.45 * Math.sin(a * 3 + 1) + 0.3 * Math.sin(a * 7);
};
const inside = (x, y) => Math.hypot(x - 15.5, y - 15.5) <= radius(x, y) && Math.hypot(x - 15.5, y - 6) > 1.9;

for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  if (!inside(x, y)) continue;
  if (![[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => inside(x + dx, y + dy))) { put(x, y, EDGE); continue; }
  const d = Math.hypot(x - 15.5, y - 15.5) / radius(x, y);
  // Lit from the upper left.
  const light = ((15.5 - x) + (15.5 - y)) / 22;
  let tone = 3 + light * 1.6;
  if (d > 0.76) tone = 3 + light * 3.4; // the raised rim
  else if (d > 0.68) tone = 2 - light * 1.6; // and the groove within it
  if (noise(x, y) > 0.86) tone -= 1;
  const mark = skull(x, y);
  if (mark === '#') tone = 4.6 + light * 2;
  else if (mark === 'o') tone = 0.4;
  else if (skull(x - 1, y - 1) === '#') tone = 1; // the shadow the stamp throws
  // The hole is worn bright on the side that catches the light.
  if (Math.hypot(x - 15.5, y - 6) <= 3) tone = y < 6 ? 1 : 5;
  tone = Math.max(0, Math.min(METAL.length - 1, Math.round(tone)));
  const rot = noise(x >> 2, (y >> 2) + 7) * 0.7 + noise(x, y + 3) * 0.3 + (x + y - 31) / 70;
  put(x, y, mark === '.' && rot > 0.72 ? GREEN[Math.min(2, Math.max(0, tone - 2))] : METAL[tone]);
}

writeFileSync(fileURLToPath(new URL('../../src/assets/raids/obol.png', import.meta.url)), png(N, N, px));
if (look) {
  const Z = 12, big = new Uint8Array(N * Z * N * Z * 4);
  for (let y = 0; y < N * Z; y++) for (let x = 0; x < N * Z; x++) {
    const s = (Math.floor(y / Z) * N + Math.floor(x / Z)) * 4, d = (y * N * Z + x) * 4;
    big.set(px[s + 3] ? px.subarray(s, s + 4) : [20, 14, 30, 255], d);
  }
  writeFileSync(`${look}/obol.png`, png(N * Z, N * Z, big));
}
