// What one sees who did not make it out of a raid: one picture for each land, over the whole screen. Run with
// `node scripts/pixel/raidOver.mjs`; an output folder as argument gets a copy of each to look at.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Fine, noise, png, ramp } from './lib.mjs';

const W = 480, H = 270, GROUND = 218;
function save(path, c) {
  const data = png(c.w, c.h, c.px);
  writeFileSync(fileURLToPath(new URL(`../../src/assets/raids/${path}.png`, import.meta.url)), data);
  if (process.argv[2]) writeFileSync(`${process.argv[2]}/${path.split('/')[1]}.png`, data);
}

const DARK = ramp('#020204', '#050508', '#09090f', '#101018');
const STEEL = ramp('#10121a', '#2a3040', '#4a5468', '#78849c', '#c4d0e4');
const BRASS = ramp('#2a1c04', '#5c4008', '#94701c', '#c8a438', '#f4dc78');
const LEATHER = ramp('#140c08', '#2c1a10', '#48281a', '#683c24', '#8a5432');
const STONE = ramp('#0c0b0e', '#1c1a20', '#2e2b33', '#454149', '#625d66');
const ASH = ramp('#08070a', '#141216', '#221f24', '#322e34', '#464048');
const ROCK = ramp('#07040c', '#100a18', '#1a1126', '#271a36', '#382648');
const SILK = ramp('#1c1a1c', '#3a3638', '#5e585a', '#8a8484', '#bcb6ae');
const CAP = ramp('#1a0620', '#380e40', '#5c1c5e', '#86307a', '#b85494');
const STEM = ramp('#1c1420', '#3a2c38', '#5c4a50', '#86736a', '#b4a488');
const SICK = ramp('#101c04', '#2a4408', '#4e760c', '#86b01c', '#d8f050');

function fade(c, y0, y1, colors) {
  const rgb = colors.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
  for (let y = Math.floor(y0 * c.s); y < Math.ceil(y1 * c.s) && y < c.h; y++) for (let x = 0; x < c.w; x++) {
    const t = Math.max(0, Math.min(0.999, (y / c.s - y0) / (y1 - y0))) * (rgb.length - 1), i = Math.floor(t);
    const next = t - i > noise(x, y) ? i + 1 : i;
    c.px.set([...rgb[next], 255], (y * c.w + x) * 4);
  }
}
const tube = (c, [a, b], r0, r1, colors, opts) => c.tube([a, [a[0] + (b[0] - a[0]) / 3, a[1] + (b[1] - a[1]) / 3], [a[0] + (b[0] - a[0]) * 2 / 3, a[1] + (b[1] - a[1]) * 2 / 3], b], r0, r1, colors, opts);

/** The hero's sword, driven into the ground and left, with their shield leaning on it. */
function grave(c, gleam) {
  for (let i = 1; i <= 8; i++) c.glow(240, 190, 9 * i, gleam, 0.035);
  c.poly([[235, 150], [245, 150], [244, GROUND + 2], [240, GROUND + 8], [236, GROUND + 2]], STEEL, { round: 3 });
  c.line(240, 154, 240, GROUND, '#c4d0e4');
  c.poly([[220, 145], [260, 145], [257, 152], [223, 152]], BRASS, { round: 3 });
  c.poly([[237, 124], [243, 124], [243, 146], [237, 146]], LEATHER, { round: 2 });
  for (let y = 127; y < 145; y += 4) c.line(237, y, 243, y + 2, '#140c08');
  c.ellipse(240, 120, 6, 6, BRASS);
  // The shield, cracked.
  c.poly([[251, 184], [287, 180], [288, 204], [272, 226], [256, 208]], STEEL, { round: 10, tex: 0.8, grain: 3 });
  c.poly([[260, 190], [279, 188], [279, 202], [271, 214], [263, 202]], ramp('#0a1838', '#143070', '#2050a8', '#3c74d0'), { round: 6 });
  c.line(284, 182, 274, 196, '#05060a'); c.line(274, 196, 278, 206, '#05060a'); c.line(278, 206, 268, 220, '#05060a');
  for (let i = 0; i < 16; i++) c.ellipse(212 + noise(i, 5) * 62, GROUND + 4 + noise(i, 6) * 8, 3 + noise(i, 7) * 5, 2 + noise(i, 8) * 2, ASH, { tex: 1, grain: 2, seed: i });
}

/** Among the graves, under a red sky: the Bellwarden stands over it all, and grins. */
function ossuary() {
  const c = new Fine(W, H, 2);
  fade(c, 0, H, ['#050102', '#1a0406', '#3c0c0a', '#200808', '#0a0405', '#030203']);
  for (let i = 1; i <= 14; i++) c.glow(240, 92, 12 * i, '#ff4018', 0.03);
  c.poly([[150, 232], [168, 140], [196, 88], [220, 68], [260, 68], [284, 88], [312, 140], [330, 232]], DARK, { round: 30, edge: false });
  c.ellipse(240, 84, 27, 30, DARK, { edge: false });
  for (const d of [-1, 1]) {
    tube(c, [[240 + d * 22, 66], [240 + d * 58, 36]], 7, 1, DARK, { edge: false });
    c.glow(240 + d * 11, 80, 13, '#ff5020', 0.9); c.ellipse(240 + d * 11, 80, 4, 2.2, ramp('#ff8020', '#ffc060'), { flat: 0.9, edge: false });
  }
  for (let i = 0; i < 11; i++) { const x = 221 + i * 3.8, y = 96 + Math.sin((i / 10) * Math.PI) * 5; c.line(x, y, x + 1.6, y + 3.5, '#ff9038'); }
  // Far graves, leaning.
  for (let i = 0; i < 26; i++) {
    const x = noise(i, 11) * W, h = 14 + noise(i, 12) * 22, lean = (noise(i, 13) - 0.5) * 8, y = 204 + noise(i, 14) * 12;
    if (Math.abs(x - 240) < 70) continue;
    c.poly([[x - 7, y], [x - 7 + lean, y - h], [x + lean, y - h - 6], [x + 7 + lean, y - h], [x + 7, y]], STONE, { round: 4, tex: 1.2, grain: 3, seed: i, bias: -0.25 });
    if (i % 3 === 0) { c.line(x + lean, y - h, x + lean * 0.5, y - h + 12, '#09090c'); c.line(x + lean - 4, y - h + 4, x + lean + 4, y - h + 4, '#09090c'); }
  }
  fade(c, 214, H, ['#1a1012', '#0a0708', '#030203']);
  for (let i = 0; i < 240; i++) c.ellipse(noise(i, 15) * W, 216 + noise(i, 16) * 54, 1.5 + noise(i, 17) * 4, 1.3, ASH, { edge: false });
  grave(c, '#ff7030');
  // Embers and ash.
  for (let i = 0; i < 110; i++) { const x = noise(i, 18) * W, y = noise(i, 19) * H; if (i % 3) c.glow(x, y, 3, '#ff6020', 0.6); else c.dot(x, y, '#8a8288'); }
  return c;
}

/** In the cave: the Shepherd bends over what is left, their lantern lit, and one more cocoon hangs. */
function deep() {
  const c = new Fine(W, H, 2);
  fade(c, 0, H, ['#020104', '#0a0712', '#141e14', '#22340e', '#0c0a12', '#030205']);
  for (let i = 1; i <= 14; i++) c.glow(240, 96, 12 * i, '#c8f02a', 0.025);
  c.poly([[150, 232], [172, 138], [206, 98], [274, 98], [308, 138], [330, 232]], DARK, { round: 30, edge: false });
  c.ellipse(240, 92, 21, 25, DARK, { edge: false });
  c.poly([[190, 84], [290, 84], [270, 74], [210, 74]], DARK, { round: 4, edge: false });
  c.poly([[216, 76], [222, 44], [258, 44], [264, 76]], DARK, { round: 10, edge: false });
  for (const d of [-1, 1]) { c.glow(240 + d * 9, 93, 11, '#c8f02a', 1); c.ellipse(240 + d * 9, 93, 3, 2.4, SICK, { flat: 0.9, edge: false }); }
  // The crook with its bell, and the lantern held out over the sword.
  c.tube([[162, 232], [150, 90], [148, 30], [186, 44]], 4.5, 3.5, DARK, { edge: false });
  c.line(185, 46, 185, 62, '#101018');
  c.poly([[180, 62], [190, 62], [195, 76], [175, 76]], BRASS, { round: 3 });
  c.glow(185, 72, 15, '#f4dc78', 0.5);
  c.tube([[284, 120], [320, 108], [318, 122], [318, 134]], 9, 5, DARK, { edge: false });
  c.line(318, 132, 318, 142, '#c8a438');
  c.glow(318, 156, 36, '#d8f050', 0.55);
  c.poly([[310, 144], [326, 144], [328, 168], [308, 168]], BRASS, { round: 4 });
  c.ellipse(318, 156, 5, 9, ramp('#86b01c', '#f0ffa8'), { flat: 0.9, edge: false });
  // Cocoons hang, the nearest one new.
  for (const [x, y, rx, ry] of [[70, 92, 13, 34], [112, 58, 9, 24], [398, 78, 12, 30], [438, 118, 15, 38], [356, 52, 8, 20]]) {
    c.line(x, 0, x, y - ry, '#5e585a');
    c.ellipse(x, y, rx, ry, SILK, { tex: 1, grain: 2, seed: x });
    for (let k = -ry + 6; k < ry; k += 7) c.line(x - rx * 0.85, y + k, x + rx * 0.85, y + k + 4, '#8a8484');
    c.glow(x, y, rx * 2, '#c8f02a', 0.12);
  }
  for (let i = 0; i < 44; i++) c.ellipse(240 + (i % 2 ? 1 : -1) * (178 + noise(i, 21) * 100), noise(i, 22) * H, 28 + noise(i, 23) * 30, 22 + noise(i, 24) * 24, ROCK, { tex: 1.2, grain: 4, seed: i });
  for (let i = 0; i < 24; i++) { const x = noise(i, 25) * W, len = 8 + noise(i, 26) ** 2 * 44; tube(c, [[x, -4], [x + 2, len]], 2 + len * 0.1, 0.5, ROCK, { tex: 1, grain: 2, seed: i }); }
  fade(c, 218, H, ['#181222', '#0a0710', '#030205']);
  for (let i = 0; i < 160; i++) c.ellipse(noise(i, 27) * W, 221 + noise(i, 28) * 49, 1.5 + noise(i, 29) * 4, 1.3, ROCK, { edge: false });
  grave(c, '#c8f02a');
  // Already something grows on what was left.
  for (const [x, base, h, w] of [[222, 232, 14, 18], [230, 234, 8, 10], [256, 150, 6, 9], [44, 262, 46, 40], [446, 262, 58, 48], [96, 250, 20, 20], [386, 252, 24, 24]]) {
    tube(c, [[x, base], [x + 1, base - h]], w * 0.14, w * 0.1, STEM);
    c.glow(x, base - h, w * 0.7, '#c8f02a', 0.3);
    c.poly([...Array.from({ length: 11 }, (_, i) => [x + Math.cos(Math.PI + (i / 10) * Math.PI) * w / 2, base - h + Math.sin(Math.PI + (i / 10) * Math.PI) * w * 0.36]), [x, base - h + 2]], CAP, { round: w * 0.14, tex: 0.8, grain: 2 });
  }
  for (let i = 0; i < 120; i++) c.glow(noise(i, 31) * W, noise(i, 32) * H, 3, '#c8f02a', 0.6);
  return c;
}

save('ossuary/gameover', ossuary());
save('festering/deepgameover', deep());
