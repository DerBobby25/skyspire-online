// What the map of a raid is found in: the hand of one who came before, and the Shepherd's bag by the spring.
// Run with `node scripts/pixel/mapfinds.mjs`.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Fine, noise, png, ramp } from './lib.mjs';

const BONE = ramp('#3a3428', '#6a604a', '#a89c7c', '#d8ceac', '#f4eccc');
const PAPER = ramp('#4a3418', '#8a6a34', '#c29c58', '#e4c882', '#f6e4ac');
const CLOTH = ramp('#14100e', '#2a2018', '#42321f', '#5c4628');
const LEATHER = ramp('#1a0e08', '#3a2012', '#5e361c', '#84522a', '#a8743c');
const ROCK = ramp('#0a0c10', '#181c24', '#2a303c', '#3e4656');
const WATER = ramp('#0c2830', '#145058', '#2a8088', '#6ac8c0');
const RED = ramp('#3a0a0e', '#80141c', '#c02a30');

/** A tube through any two, three or four points: the curve wants four. */
const limb = (c, pts, r0, r1, colors, opts) => {
  const [a, b = a] = pts, z = pts.at(-1), mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  c.tube(pts.length === 4 ? pts : pts.length === 3 ? [a, mix(a, b, 2 / 3), mix(z, b, 2 / 3), z] : [a, mix(a, z, 1 / 3), mix(a, z, 2 / 3), z], r0, r1, colors, opts);
};
const keep = (land, c) => writeFileSync(fileURLToPath(new URL(`../../src/assets/raids/${land}/mapfind.png`, import.meta.url)), png(c.w, c.h, c.px));

/** A rolled sheet tied with a red cord, its ends showing their curl. */
function roll(c, x0, y0, x1, y1) {
  limb(c, [[x0, y0], [x1, y1]], 7, 7, PAPER, { tex: 0.7, grain: 2, seed: 3 });
  for (const [x, y] of [[x0, y0], [x1, y1]]) {
    c.ellipse(x, y, 4.5, 7, PAPER, { tex: 0.4 });
    c.ellipse(x, y, 2, 3.5, CLOTH, { edge: false });
  }
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  limb(c, [[mx - 1, my - 8], [mx + 1, my + 8]], 2, 2, RED);
  limb(c, [[mx, my + 6], [mx - 5, my + 14], [mx - 4, my + 19]], 1.2, 0.6, RED);
  limb(c, [[mx, my + 6], [mx + 4, my + 15]], 1.2, 0.6, RED);
}

{
  const c = new Fine(150, 100, 2);
  // The root they lean on and the ground.
  limb(c, [[-8, 40], [22, 58], [36, 90], [60, 104]], 15, 6, ramp('#0e0c0a', '#201a14', '#342a1e', '#4a3c2a'), { tex: 1.4, grain: 2, seed: 5 });
  for (let i = 0; i < 14; i++) c.ellipse(8 + i * 11, 92 + noise(i, 1) * 6, 12, 6, ROCK, { tex: 1, grain: 2, seed: i, edge: false });
  // A torn sleeve, the two bones of the arm, the hand.
  limb(c, [[6, 44], [28, 58], [46, 68]], 13, 9, CLOTH, { tex: 1.5, grain: 2, seed: 9 });
  for (let i = 0; i < 6; i++) c.poly([[36 + i * 3, 70 + i], [40 + i * 3, 74 + i], [35 + i * 3, 82 + i * 1.5]], CLOTH, { round: 1 });
  limb(c, [[42, 64], [70, 70]], 3, 2.4, BONE);
  limb(c, [[41, 72], [70, 76]], 2.4, 2, BONE);
  c.ellipse(73, 74, 6, 6, BONE);
  roll(c, 62, 62, 132, 42);
  // Fingers curled round the roll, joint by joint, and the thumb beneath.
  for (let i = 0; i < 4; i++) {
    const x = 76 + i * 9, y = 72 - i * 3;
    const joints = [[72, 73], [x + 2, y - 2], [x + 7, y - 13], [x + 2, y - 21 + i]];
    for (let j = 0; j < 3; j++) limb(c, [joints[j], joints[j + 1]], 2.8 - j * 0.5, 2.2 - j * 0.5, BONE, { tex: 0.5 });
    for (const [jx, jy] of joints.slice(1, 3)) c.ellipse(jx, jy, 2.4, 2.4, BONE);
  }
  limb(c, [[74, 78], [88, 80], [99, 72], [103, 63]], 3, 1.2, BONE);
  keep('ossuary', c);
}

{
  const c = new Fine(150, 100, 2);
  // The basin of the spring behind, clear water between stones.
  c.ellipse(108, 74, 40, 13, WATER, { edge: false });
  for (const [x, y, w] of [[88, 70, 12], [112, 76, 16], [100, 80, 8]]) c.line(x, y, x + w, y - 1, '#d0fff4');
  for (let i = 0; i < 17; i++) {
    const a = (i / 17) * Math.PI * 2;
    c.ellipse(108 + Math.cos(a) * 41, 74 + Math.sin(a) * 14, 8 + noise(i, 2) * 3, 5 + noise(i, 3) * 2, ROCK, { tex: 1, grain: 2, seed: i });
  }
  limb(c, [[126, 30], [124, 46], [125, 72]], 2.5, 3.5, WATER, { tex: 0.8, grain: 2 });
  c.glow(125, 72, 12, '#a8fff0', 0.6);
  // The satchel: strap, body, flap, buckle, a little bell hung from it.
  limb(c, [[20, 58], [6, 6], [70, 4], [66, 58]], 3, 3, LEATHER, { tex: 0.8 });
  c.poly([[16, 52], [70, 50], [76, 90], [10, 92]], LEATHER, { round: 10, tex: 1.2, grain: 3, seed: 4 });
  c.poly([[15, 50], [71, 48], [66, 70], [43, 78], [20, 71]], LEATHER, { round: 7, tex: 1, grain: 2, seed: 8 });
  for (let x = 20; x < 68; x += 5) c.dot(x, 67 + Math.sin(((x - 20) / 48) * Math.PI) * 7, '#e8c890');
  c.poly([[39, 70], [48, 70], [48, 81], [39, 81]], PAPER, { round: 2 });
  c.poly([[42, 73], [45, 73], [45, 78], [42, 78]], CLOTH, { edge: false });
  c.line(72, 56, 80, 66, '#c8a060');
  c.poly([[77, 66], [85, 66], [88, 76], [74, 76]], PAPER, { round: 3 });
  c.ellipse(81, 77, 2, 2, CLOTH);
  // The map slips out from under the flap.
  roll(c, 30, 48, 90, 30);
  c.glow(62, 40, 20, '#ffe8a0', 0.25);
  keep('festering', c);
}
