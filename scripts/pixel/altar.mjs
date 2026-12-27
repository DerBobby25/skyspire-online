// The shrine where the souls of the dungeon bosses are offered: the hall, the chalice and the flames, one strip of
// eight frames for each soul and a grey one for an empty place. Run with `node scripts/pixel/altar.mjs`; the pictures
// land in src/assets/altar. Give a folder as argument to also get them there enlarged, for looking at.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Canvas, noise, png, ramp } from './lib.mjs';
import { SOUL_COLOURS } from './soulColours.mjs';

const [look] = process.argv.slice(2);
mkdirSync(new URL('../../src/assets/altar/', import.meta.url), { recursive: true });

function save(name, c, zoom = 1) {
  writeFileSync(fileURLToPath(new URL(`../../src/assets/altar/${name}.png`, import.meta.url)), png(c.w, c.h, c.px));
  if (!look) return;
  const big = new Uint8Array(c.w * zoom * c.h * zoom * 4);
  for (let y = 0; y < c.h * zoom; y++) for (let x = 0; x < c.w * zoom; x++) { const s = (Math.floor(y / zoom) * c.w + Math.floor(x / zoom)) * 4; big.set(c.px.subarray(s, s + 4), (y * c.w * zoom + x) * 4); }
  writeFileSync(`${look}/${name}.png`, png(c.w * zoom, c.h * zoom, big));
}

const rgb = (color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
const hex = (values) => `#${values.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;
const mix = (a, b, t) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t));
const flat = (c, x0, y0, x1, y1, color, alpha = 255) => { const v = rgb(color); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) c.set(x, y, v, alpha); };
const box = (c, x0, y0, x1, y1, colors, opts = {}) => c.poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], colors, { round: 3, ...opts });

// ------------------------------------------------------------------------------------------------------- the hall

const W = 960, H = 540, FLOOR = 392;
const hall = new Canvas(W, H);
const STONE = ramp('#06050c', '#131022', '#1d1932', '#2a2546', '#3b3560');
const DARK = ramp('#030207', '#0a0813', '#120f20', '#1b1730', '#262140');
const PILLAR = ramp('#08060f', '#1b1730', '#2b2548', '#403868', '#5a5090');
const GOLD = ramp('#1c1004', '#4e3608', '#7a5610', '#ae8222', '#e8c25a');
const IRON = ramp('#05050a', '#161724', '#26283a', '#3e4158', '#646a88');
const VIOLET = ramp('#12082a', '#2a1458', '#42208a', '#6236bc', '#9a6cf0');

flat(hall, 0, 0, W, H, '#0b0916');
// Masonry.
for (let row = 0; row * 28 < FLOOR; row++) {
  for (let x = -noise(row, 3) * 50, i = 0; x < W; i++) {
    const w = 44 + noise(i, row) * 34, y = row * 28;
    box(hall, x + 1, y + 1, x + w - 1, Math.min(FLOOR, y + 27), STONE, { tex: 0.55, grain: 5, seed: row * 31 + i, bias: (noise(row, i, 5) - 0.5) * 0.2 - 0.14 - Math.abs((x + w / 2) / W - 0.5) * 0.25 });
    x += w;
  }
}
// The tall arch behind the chalice, with night and light in it.
const arch = (cx, top, half, foot) => [[cx - half, foot], [cx - half, top + half], ...Array.from({ length: 19 }, (_, i) => { const a = Math.PI + (i / 18) * Math.PI; return [cx + Math.cos(a) * half, top + half + Math.sin(a) * half]; }), [cx + half, foot]];
hall.poly(arch(480, 36, 150, FLOOR), PILLAR, { round: 9, tex: 0.4, seed: 5 });
hall.poly(arch(480, 56, 128, FLOOR), DARK, { round: 4, bias: -0.2 });
for (let r = 150; r > 0; r -= 6) hall.glow(480, 250, r, '#4a22a0', 0.045);
for (let i = 0; i < 90; i++) { const x = 366 + noise(i, 1) * 228, y = 90 + noise(1, i) * 190; hall.set(x, y, rgb(noise(i, 7) < 0.3 ? '#e8dcff' : '#8a72d0'), 220); }
// Keystones around the arch.
for (let i = 1; i < 12; i++) { const a = Math.PI + (i / 12) * Math.PI, x = 480 + Math.cos(a) * 140, y = 186 + Math.sin(a) * 140; hall.ellipse(x, y, 6, 6, i === 6 ? GOLD : VIOLET); }

/** A pillar with its base and capital. */
function pillar(x, half) {
  box(hall, x - half, 30, x + half, FLOOR, PILLAR, { round: half * 0.9, tex: 0.3, grain: 9, seed: x });
  for (const dx of [-half * 0.45, half * 0.45]) flat(hall, Math.round(x + dx), 46, Math.round(x + dx) + 2, FLOOR - 16, '#100d20', 150);
  for (const [y0, y1, more] of [[14, 30, 10], [30, 42, 5], [FLOOR - 18, FLOOR - 6, 5], [FLOOR - 6, FLOOR + 12, 11]]) box(hall, x - half - more, y0, x + half + more, y1, PILLAR, { round: 4, bias: 0.08 });
  flat(hall, x - half - 4, 30, x + half + 4, 33, '#000000', 120);
}
for (const x of [44, 290, 670, 916]) pillar(x, x === 290 || x === 670 ? 20 : 24);

/** A banner with the sign of a flame. */
function banner(x, y) {
  box(hall, x - 36, y - 6, x + 36, y, GOLD, { round: 2 });
  hall.poly([[x - 30, y], [x + 30, y], [x + 30, y + 150], [x, y + 132], [x - 30, y + 150]], VIOLET, { round: 7, tex: 0.3, bias: -0.22, seed: x });
  hall.poly([[x - 24, y + 4], [x + 24, y + 4], [x + 24, y + 136], [x, y + 122], [x - 24, y + 136]], DARK, { round: 3 });
  hall.poly([[x, y + 30], [x + 12, y + 56], [x + 15, y + 72], [x + 7, y + 84], [x - 7, y + 84], [x - 15, y + 72], [x - 12, y + 56], [x - 5, y + 64]], GOLD, { round: 4 });
}
banner(167, 60);
banner(793, 60);

// The floor: flags that widen towards the viewer.
for (let row = 0, y = FLOOR; y < H; row++) {
  const high = 14 + row * 5, wide = 56 + row * 22;
  for (let x = 480 - Math.ceil(520 / wide) * wide + (row % 2 ? wide / 2 : 0), i = 0; x < W; x += wide, i++) box(hall, x + 1, y + 1, x + wide - 1, Math.min(H + 4, y + high - 1), STONE, { tex: 0.5, grain: 6, seed: row * 17 + i, bias: (noise(i, row, 9) - 0.5) * 0.18 - 0.12 });
  y += high;
}
flat(hall, 0, FLOOR, W, FLOOR + 3, '#000000', 160);
// The ritual circle the chalice stands in.
const ring = (rx, ry, color, alpha) => { for (let i = 0; i < 1400; i++) { const a = (i / 1400) * Math.PI * 2; for (let t = 0; t < 2; t++) hall.set(480 + Math.cos(a) * (rx + t), 482 + Math.sin(a) * (ry + t * 0.5), rgb(color), alpha); } };
ring(236, 46, '#8a5ce8', 235); ring(212, 40, '#5a34b0', 200); ring(150, 28, '#8a5ce8', 160);
for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, x = 480 + Math.cos(a) * 224, y = 482 + Math.sin(a) * 43; hall.line(x - 2, y - 3, x + 2, y + 3, '#c8a8ff'); if (i % 2) hall.line(x + 2, y - 3, x - 2, y + 3, '#c8a8ff'); else hall.line(x - 3, y, x + 3, y, '#c8a8ff'); }

// Candles by the pillars, and what others left behind.
const FIRE = ramp('#7a1c04', '#d8480f', '#ff8a1f', '#ffc44a', '#fff2b8');
function candle(x, y, h) {
  hall.glow(x, y - h - 6, 30, '#ffb04a', 0.13);
  box(hall, x - 2.5, y - h, x + 2.5, y, ramp('#3a2e1a', '#a89468', '#c8b684', '#e4d4a4', '#fbf0c8'), { round: 2 });
  hall.ellipse(x, y - h - 5, 2.6, 5, FIRE, { edge: false, flat: 0.9 });
}
for (const side of [-1, 1]) {
  const base = 480 + side * 318;
  for (const [dx, h, dy] of [[0, 30, 30], [13, 20, 34], [-12, 14, 36], [25, 12, 40], [-24, 24, 28]]) candle(base + dx * side, FLOOR + dy, h);
  const x = 480 + side * 396;
  hall.ellipse(x, FLOOR + 62, 9, 8, ramp('#2a2620', '#6a6250', '#8a8268', '#aca488', '#d4ccb0'));
  flat(hall, x - 5, FLOOR + 60, x - 2, FLOOR + 63, '#0a0806'); flat(hall, x + 2, FLOOR + 60, x + 5, FLOOR + 63, '#0a0806');
  for (let y = 14, i = 0; y < 150; y += 6, i++) hall.ellipse(480 + side * 232, y, i % 2 ? 1.4 : 3, 4, IRON);
  box(hall, 480 + side * 232 - 9, 150, 480 + side * 232 + 9, 176, IRON, { round: 4 });
  hall.glow(480 + side * 232, 163, 46, '#9a6cf0', 0.22);
  box(hall, 480 + side * 232 - 4, 154, 480 + side * 232 + 4, 172, VIOLET, { round: 3, bias: 0.35 });
}
save('hall', hall, 2);

// ---------------------------------------------------------------------------------------------------- the chalice

const chalice = new Canvas(200, 150);
const METAL = ramp('#08060c', '#1c1826', '#322c42', '#4e4664', '#7a6e96');
const RIM = ramp('#241604', '#5e4008', '#946c14', '#cc9c2c', '#ffdc78');
// Foot and stem.
chalice.poly([[46, 146], [58, 132], [142, 132], [154, 146]], METAL, { round: 6 });
box(chalice, 40, 142, 160, 149, RIM, { round: 3 });
chalice.poly([[80, 134], [90, 112], [86, 96], [114, 96], [110, 112], [120, 134]], METAL, { round: 8 });
chalice.ellipse(100, 112, 19, 9, RIM);
chalice.ellipse(100, 112, 5, 5, VIOLET);
// The bowl.
chalice.poly([[6, 22], [194, 22], [186, 48], [168, 72], [138, 92], [100, 100], [62, 92], [32, 72], [14, 48]], METAL, { round: 22, tex: 0.25, grain: 7, seed: 3 });
for (const [x, y] of [[36, 52], [66, 68], [100, 74], [134, 68], [164, 52]]) { chalice.ellipse(x, y, 9, 11, RIM); chalice.ellipse(x, y, 5, 7, VIOLET, { bias: 0.2 }); chalice.dot(x - 2, y - 3, '#ffffff'); }
chalice.tube([[18, 44], [56, 64], [144, 64], [182, 44]], 2.2, 2.2, RIM);
// The rim, and the dark mouth behind it.
box(chalice, 2, 16, 198, 28, RIM, { round: 5, tex: 0.2 });
for (let x = 12; x < 196; x += 16) chalice.ellipse(x, 22, 2.6, 2.6, METAL);
save('chalice', chalice, 4);

// ------------------------------------------------------------------------------------------------------ the flames

const FW = 32, FH = 48, FRAMES = 8;
const colours = [...SOUL_COLOURS, '#4a4f6a'];
const flames = new Canvas(FW * FRAMES, FH * colours.length);
colours.forEach((colour, row) => {
  const dormant = row === colours.length - 1;
  const layers = [mix(colour, '#05020c', 0.62), mix(colour, '#05020c', 0.22), colour, mix(colour, '#ffffff', 0.5), mix(colour, '#ffffff', 0.88)].map(rgb);
  for (let f = 0; f < FRAMES; f++) {
    const phase = (f / FRAMES) * Math.PI * 2, tall = dormant ? 0.55 : 1;
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
      /** 0 at the foot, 1 at the tip. */
      const up = (FH - 3 - y) / ((FH - 8) * tall);
      if (up < -0.06 || up > 1.12) continue;
      // Round below, drawn out to a licking tip above; it sways more the higher it goes.
      const sway = (Math.sin(phase + up * 5 + row) * 3.6 + Math.sin(phase * 2 - up * 9 + row * 2) * 1.6) * up * up;
      const half = 12.5 * tall * Math.sqrt(Math.max(0, up < 0.28 ? 1 - ((0.28 - up) / 0.34) ** 2 : 1 - (up - 0.28) / 0.74));
      const lick = Math.sin(phase * 2 + up * 14 + (x < FW / 2 ? 0 : 2)) * 1.7 * up;
      const d = (x + 0.5 - FW / 2 - sway) / Math.max(0.01, half + lick);
      const depth = 1 - Math.abs(d) - Math.max(0, up - 0.75) * 0.6;
      if (Math.abs(d) > 1 || half <= 0) continue;
      const heat = depth * (1.15 - up * 0.75) + (noise(x, y, f) - 0.5) * 0.09;
      const band = Math.abs(d) > 0.8 ? 0 : heat < 0.26 ? 1 : heat < 0.52 ? 2 : heat < 0.74 ? 3 : 4;
      flames.set(f * FW + x, row * FH + y, layers[band], dormant ? 190 : band === 0 ? 220 : 255);
    }
    // A spark or two torn off the tip.
    if (!dormant) for (let i = 0; i < 2; i++) {
      const t = ((f + i * 4 + row) % FRAMES) / FRAMES;
      flames.set(f * FW + FW / 2 + Math.sin(i * 3 + row + t * 5) * 8, row * FH + 12 - t * 11, layers[3 - i], Math.round(255 * (1 - t)));
    }
  }
});
save('flames', flames, 4);
