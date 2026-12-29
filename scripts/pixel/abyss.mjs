// The figures of the third raid, the Chained Abyss: those the Jailer keeps, and those who keep them for him. Run with
// `node scripts/pixel/abyss.mjs`; the strips land in src/assets/monsters/abyss. With a file as argument, a contact sheet
// is written there for looking at.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Canvas, Fine, build, motes, noise, png, ramp, shadow, spike, wave } from './lib.mjs';

mkdirSync(new URL('../../src/assets/monsters/abyss/', import.meta.url), { recursive: true });

const IRON = ramp('#060609', '#16161e', '#2a2a38', '#46465a', '#74748c');
const HOT = ramp('#3a0802', '#8a1e04', '#d84c08', '#ff9420', '#ffe08a');
const VOID = ramp('#12022a', '#32086a', '#6a18c0', '#a850ff', '#e8c8ff');
const ROBE = ramp('#08060e', '#161028', '#261c42', '#3a2c60', '#544484');
const SKIN = ramp('#181a22', '#30343f', '#4a505e', '#6c7486', '#949cb0');
const RAG = ramp('#0e0a08', '#241a14', '#3a2c20', '#54422e', '#705a40');
const HIDE = ramp('#08060c', '#18101e', '#2a1c34', '#40304e', '#5a466a');
const BONE = ramp('#1c1814', '#6a604c', '#9c9074', '#cabf9c', '#f0e8c8');
const BRASS = ramp('#1a1002', '#4a3408', '#785a14', '#a88424', '#dcb848');
const BLACK = ramp('#030304', '#08060c', '#100c16', '#181220');

const sides = (draw) => [-1, 1].forEach(draw);

/** A chain along the points of a curve: links seen flat and on edge in turn. */
function chain(c, [p0, p1, p2], size, colors = IRON, hot = 0) {
  const at = (t) => [0, 1].map((k) => (1 - t) ** 2 * p0[k] + 2 * (1 - t) * t * p1[k] + t ** 2 * p2[k]);
  const long = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
  const n = Math.max(2, Math.round(long / (size * 1.6)));
  for (let i = 0; i < n; i++) {
    const [ax, ay] = at(i / n), [bx, by] = at(Math.min(1, (i + 1.25) / n)), heat = hot && noise(i, hot) > 0.55;
    const tone = heat ? HOT : colors;
    if (heat) c.glow((ax + bx) / 2, (ay + by) / 2, size * 3, '#ff7a14', 0.45);
    if (i % 2) c.tube([[ax, ay], [ax, ay], [bx, by], [bx, by]], size * 0.34, size * 0.34, tone);
    else {
      const dx = (bx - ax) / 2, dy = (by - ay) / 2, l = Math.hypot(dx, dy) || 1, px = (-dy / l) * size * 0.75, py = (dx / l) * size * 0.75;
      for (const d of [-1, 1]) c.tube([[ax, ay], [ax + dx + px * d, ay + dy + py * d], [ax + dx + px * d, ay + dy + py * d], [bx, by]], size * 0.27, size * 0.27, tone);
    }
  }
}
/** An iron band, riveted. */
function band(c, x0, y0, x1, y1, r) {
  c.tube([[x0, y0], [x0 + (x1 - x0) / 3, y0 + (y1 - y0) / 3 + r * 0.4], [x0 + ((x1 - x0) * 2) / 3, y0 + ((y1 - y0) * 2) / 3 + r * 0.4], [x1, y1]], r, r, IRON);
  for (const t of [0.15, 0.5, 0.85]) c.dot(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + r * 0.3, '#9a9ab4');
}
const ember = (c, x, y, r = 3) => { c.ellipse(x, y, r, r * 0.8, HOT, { edge: false, flat: 0.7 }); c.glow(x, y, r * 3, '#ff7a14', 0.6); c.dot(x - 1, y - 1, '#fff4c0'); };

// A prisoner who got as far as the end of their own chain, and swings it now.
function ghoul(c, f) {
  const CX = 100, G = 158, b = Math.round(wave(f) * 2), turn = (f / 4) * Math.PI * 2;
  shadow(c, CX, G, 60);
  c.glow(CX, 90 + b, 62, '#a850ff', 0.08);
  sides((d) => {
    c.tube([[CX + d * 12, 108 + b], [CX + d * 28, 122 + b], [CX + d * 18, 140], [CX + d * 24, G - 4]], 8, 4.5, SKIN, { tex: 0.6 });
    c.ellipse(CX + d * 27, G - 4, 11, 5, SKIN);
    band(c, CX + d * 14, 144, CX + d * 30, 144, 3);
  });
  chain(c, [[CX - 22, 146], [CX, 164 + wave(f, 1) * 2], [CX + 22, 146]], 4.4);
  // A back bent from too long in a cell.
  c.ellipse(CX, 88 + b, 26, 32, SKIN, { tex: 0.8, grain: 3 });
  for (let i = 0; i < 4; i++) sides((d) => c.tube([[CX + d * 3, 76 + i * 8 + b], [CX + d * 12, 74 + i * 8 + b], [CX + d * 19, 76 + i * 8 + b], [CX + d * 22, 80 + i * 8 + b]], 1.5, 0.8, ramp('#16181f', '#30343f', '#4a505e')));
  c.poly([[CX - 22, 106 + b], [CX + 22, 106 + b], [CX + 26, 132 + b], [CX + 12, 122 + b], [CX + 4, 140 + b], [CX - 8, 124 + b], [CX - 24, 134 + b]], RAG, { round: 5, tex: 0.9, grain: 3 });
  // Arms too long for it; one drags, one swings the weight overhead.
  const hx = CX + 56, hy = 66 + b + wave(f) * 3;
  c.tube([[CX + 22, 74 + b], [CX + 48, 90 + b], [CX + 60, 84 + b], [hx, hy]], 8, 5, SKIN, { tex: 0.5 });
  c.tube([[CX - 22, 74 + b], [CX - 52, 88 + b], [CX - 58, 112 + b], [CX - 54, 132 + b]], 8, 4.5, SKIN, { tex: 0.5 });
  c.ellipse(CX - 54, 136 + b, 7, 7, SKIN);
  for (let i = -1; i <= 1; i++) spike(c, CX - 54 + i * 4, 140 + b, 90 + i * 20, 9, 1.8, BONE);
  band(c, CX - 62, 122 + b, CX - 46, 122 + b, 3.4);
  chain(c, [[CX - 54, 124 + b], [CX - 80, 140], [CX - 72, G - 2]], 3.8);
  const wx = CX + 44 + Math.cos(turn) * 36, wy = 30 + Math.sin(turn) * 14;
  chain(c, [[hx, hy], [(hx + wx) / 2 + 12, (hy + wy) / 2], [wx, wy]], 4.6);
  c.ellipse(wx, wy, 12, 12, IRON, { tex: 0.7, grain: 3 });
  for (let a = 0; a < 6; a++) spike(c, wx + Math.cos(a * 1.047 + turn) * 10, wy + Math.sin(a * 1.047 + turn) * 10, a * 60 + (turn * 180) / Math.PI, 9, 3, IRON);
  c.ellipse(hx, hy, 6.5, 6.5, SKIN);
  band(c, hx - 9, hy + 8, hx + 6, hy + 12, 3);
  // The head, hung low, the mouth sewn shut with wire.
  c.ellipse(CX, 56 + b, 15, 17, SKIN, { tex: 0.5 });
  sides((d) => { c.ellipse(CX + d * 6, 54 + b, 4.4, 4, BLACK, { edge: false }); ember(c, CX + d * 6, 54 + b, 2); });
  c.line(CX - 8, 66 + b, CX + 8, 65 + b, '#030304');
  for (let i = -3; i <= 3; i++) c.line(CX + i * 2.6 - 1, 63 + b, CX + i * 2.6 + 1, 68 + b, '#74748c');
  for (let i = 0; i < 12; i++) { const x = CX - 14 + i * 2.5; c.line(x, 42 + b + Math.abs(i - 6), x + (noise(i, 3) - 0.5) * 12 + wave(f, i) * 1.5, 56 + b + noise(i, 4) * 24, '#181220'); }
  band(c, CX - 14, 71 + b, CX + 14, 71 + b, 4);
  motes(c, [[CX - 74, 60], [CX + 82, 108], [CX - 40, 26], [CX + 6, 18]], f, '#a850ff', '#e8c8ff');
}

// One who keeps watch: nobody is in the hood, and the keys never stop moving.
function warder(c, f) {
  const CX = 100, G = 158, b = Math.round(wave(f) * 4), s = wave(f, 1);
  shadow(c, CX, G, 40);
  c.glow(CX, 84 + b, 76, '#a850ff', 0.11);
  // The cloak ends in rags that never reach the ground.
  const hem = Array.from({ length: 9 }, (_, i) => [CX + 34 - i * 8.5 + wave(f, i) * 3, (i % 2 ? 126 : 146 - Math.abs(i - 4) * 4) + b]);
  c.poly([[CX - 16, 44 + b], [CX + 16, 44 + b], [CX + 30, 70 + b], [CX + 34, 110 + b], ...hem, [CX - 34, 110 + b], [CX - 30, 70 + b]], ROBE, { round: 12, tex: 0.9, grain: 4 });
  for (let i = -3; i <= 3; i++) c.line(CX + i * 6, 80 + b, CX + i * 9 + wave(f, i) * 2, 128 + b, '#08060e', 190);
  sides((d) => chain(c, [[CX + d * 24, 68 + b], [CX, 104 + b], [CX - d * 18, 112 + b]], 3.6));
  // A lantern on a staff in one hand.
  const lx = CX - 60, ly = 84 + b;
  c.tube([[CX - 24, 66 + b], [CX - 40, 80 + b], [CX - 46, 82 + b], [CX - 50, 76 + b]], 8, 6, ROBE, { tex: 0.6 });
  c.tube([[CX - 50, 30 + b], [CX - 50, 70 + b], [CX - 50, 110 + b], [CX - 50, 148 + b]], 2.4, 2.4, IRON);
  c.tube([[CX - 50, 32 + b], [CX - 52, 20 + b], [CX - 64, 20 + b], [CX - 64, 32 + b]], 1.8, 1.8, IRON);
  c.glow(lx - 4, 46 + b, 28 + s * 4, '#a850ff', 0.8);
  c.ellipse(lx - 4, 46 + b, 7, 9, VOID, { flat: 0.8, edge: false });
  for (const k of [-7, 0, 7]) c.line(lx - 4 + k, 36 + b, lx - 4 + k, 56 + b, '#16161e');
  for (const y of [36, 56]) band(c, lx - 13, y + b, lx + 5, y + b, 2.4);
  chain(c, [[lx - 4, 32 + b], [lx - 4, 33 + b], [lx - 4, 36 + b]], 3);
  c.ellipse(CX - 50, 78 + b, 6, 6, SKIN);
  // The ring of keys in the other, swinging.
  const kx = CX + 52, ky = 92 + b, sway = wave(f, 2) * 0.3;
  c.tube([[CX + 24, 66 + b], [CX + 42, 74 + b], [CX + 50, 76 + b], [kx, ky - 14]], 8, 5, ROBE, { tex: 0.6 });
  c.ellipse(kx, ky - 12, 5.5, 5.5, SKIN);
  for (let a = 0; a < 26; a++) c.dot(kx + Math.cos(a / 26 * 6.283) * 9, ky + Math.sin(a / 26 * 6.283) * 9, '#dcb848');
  for (let i = -2; i <= 2; i++) {
    const a = 1.5708 + i * 0.32 + sway, x0 = kx + Math.cos(a) * 9, y0 = ky + Math.sin(a) * 9, len = 26 - Math.abs(i) * 3;
    const x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len;
    c.tube([[x0, y0], [(x0 * 2 + x1) / 3, (y0 * 2 + y1) / 3], [(x0 + x1 * 2) / 3, (y0 + y1 * 2) / 3], [x1, y1]], 1.8, 1.8, BRASS);
    c.tube([[x1, y1], [x1 + 3, y1], [x1 + 5, y1], [x1 + 7, y1 - 1]], 1.5, 1.5, BRASS);
    c.ellipse(x0, y0, 3.4, 3.4, BRASS);
  }
  // The hood, and two lights far back in it.
  c.poly([[CX, 14 + b], [CX + 20, 24 + b], [CX + 26, 48 + b], [CX + 20, 68 + b], [CX, 60 + b], [CX - 20, 68 + b], [CX - 26, 48 + b], [CX - 20, 24 + b]], ROBE, { round: 10, tex: 0.6, grain: 3, bias: 0.15 });
  c.ellipse(CX, 45 + b, 15, 18, BLACK, { edge: false });
  sides((d) => { c.glow(CX + d * 6, 43 + b, 9, '#a850ff', 0.9); c.ellipse(CX + d * 6, 43 + b, 3, 2, VOID, { edge: false, bias: 0.6 }); });
  sides((d) => chain(c, [[CX + d * 30, 72 + b], [CX + d * 46, 108 + b], [CX + d * 40 + wave(f, d) * 6, 134 + b]], 2.8));
  motes(c, [[CX - 84, 96], [CX + 82, 50], [CX + 66, 20], [CX - 30, 12], [CX + 28, 146], [CX - 22, 150]], f, '#a850ff', '#e8c8ff');
}

// Something that lives in the cracks between the rocks, all shoulders, claws and the light it came out of.
function stalker(c, f) {
  const CX = 100, G = 158, b = Math.round(wave(f) * 2), crouch = Math.max(0, wave(f, 1)) * 3;
  shadow(c, CX, G, 86);
  // The rift it stands in.
  c.glow(CX, G - 4, 60, '#a850ff', 0.35);
  c.poly([[CX - 76, G - 2], [CX - 30, G - 8], [CX + 6, G - 3], [CX + 40, G - 9], [CX + 78, G - 2], [CX + 30, G + 4], [CX - 28, G + 3]], VOID, { round: 3, flat: 0.6, edge: false });
  // Its hind quarters rise behind, with the tail lashing over them.
  c.ellipse(CX, 70 + b, 30, 28, HIDE, { tex: 0.9, grain: 4, bias: -0.15 });
  const tip = [CX + 46 + wave(f, 2) * 14, 22 + wave(f) * 4];
  c.tube([[CX + 8, 58 + b], [CX + 58, 46], [CX + 66, 14], tip], 8, 2.4, HIDE, { tex: 0.6 });
  spike(c, tip[0], tip[1], 200 + wave(f, 2) * 20, 18, 6, BONE);
  sides((d) => {
    c.tube([[CX + d * 20, 70 + b], [CX + d * 60, 62], [CX + d * 70, 112], [CX + d * 58, G - 16]], 9, 4, HIDE, { tex: 0.6, bias: -0.2 });
    for (let i = -1; i <= 1; i++) spike(c, CX + d * 58 + i * 4, G - 16, 90 + i * 24, 10, 2, BONE);
  });
  // Spines of the rift along its back.
  for (let i = -3; i <= 3; i++) {
    const x = CX + i * 11, y = 66 + Math.abs(i) * 7 + b;
    c.glow(x, y - 16, 9, '#a850ff', 0.5);
    spike(c, x, y, 270 + i * 14, 28 - Math.abs(i) * 3 + wave(f, i) * 2, 5, VOID);
  }
  c.ellipse(CX, 96 + b, 44, 32, HIDE, { tex: 0.9, grain: 4 });
  // The forelegs, planted wide, and claws as long as knives.
  sides((d) => {
    c.tube([[CX + d * 30, 88 + b], [CX + d * 62, 92 + b], [CX + d * 52, 128], [CX + d * 46, G - 14]], 17, 8, HIDE, { tex: 0.8, grain: 3 });
    c.ellipse(CX + d * 47, G - 10, 16, 9, HIDE, { tex: 0.7 });
    for (let i = -2; i <= 2; i++) spike(c, CX + d * 47 + i * 6, G - 8, 90 - i * 14, 13, 2.6, BONE);
    c.ellipse(CX + d * 38, 86 + b, 18, 16, HIDE, { tex: 0.8, seed: d + 9 });
    for (let i = 0; i < 3; i++) c.line(CX + d * (32 + i * 6), 80 + i * 4 + b, CX + d * (42 + i * 6), 92 + i * 4 + b, '#a850ff', 220);
    // The broken collar it tore itself out of.
    chain(c, [[CX + d * 22, 118 + b], [CX + d * 24, 138], [CX + d * (16 + wave(f, d) * 4), 148]], 3.4);
  });
  // The head, low to the ground, three eyes to a side.
  const hy = 108 + b + crouch;
  c.ellipse(CX, hy, 26, 22, HIDE, { tex: 0.6, bias: 0.1 });
  sides((d) => spike(c, CX + d * 20, hy - 10, d > 0 ? 320 : 220, 26, 7, HIDE));
  c.poly([[CX - 16, hy + 8], [CX + 16, hy + 8], [CX + 12, hy + 24 + crouch * 2], [CX - 12, hy + 24 + crouch * 2]], BLACK, { round: 4 });
  c.glow(CX, hy + 16, 12, '#a850ff', 0.8);
  for (let i = -3; i <= 3; i++) spike(c, CX + i * 4.6, hy + 8, 90, i % 2 ? 6 : 10, 1.8, BONE);
  for (let i = -2; i <= 2; i++) spike(c, CX + i * 4.6, hy + 24 + crouch * 2, 270, 7, 1.8, BONE);
  band(c, CX - 24, hy - 14, CX + 24, hy - 14, 3.6);
  sides((d) => { for (const [x, y, r] of [[8, -4, 3.4], [15, -7, 2.4], [17, 1, 2]]) { c.glow(CX + d * x, hy + y, r * 3, '#e8c8ff', 0.6); c.ellipse(CX + d * x, hy + y, r, r * 0.7, VOID, { edge: false, bias: 0.7 }); } });
  motes(c, [[CX - 88, 92], [CX + 90, 76], [CX - 66, 40], [CX - 16, 18], [CX + 76, 134]], f, '#a850ff', '#e8c8ff');
}

// A giant who asked to be punished, and was welded into his own cage.
function penitent(c, f) {
  const CX = 100, G = 158, b = Math.round(wave(f) * 1.6), heat = 0.5 + wave(f, 1) * 0.3;
  shadow(c, CX, G, 78);
  c.glow(CX, 90 + b, 78, '#ff7a14', 0.07);
  sides((d) => {
    c.tube([[CX + d * 18, 112 + b], [CX + d * 30, 126], [CX + d * 30, 140], [CX + d * 32, G - 6]], 14, 11, SKIN, { tex: 0.8, grain: 3 });
    c.poly([[CX + d * 16, G - 10], [CX + d * 48, G - 10], [CX + d * 52, G], [CX + d * 14, G]], IRON, { round: 4, tex: 0.6 });
    band(c, CX + d * 18, 134, CX + d * 44, 134, 4);
  });
  chain(c, [[CX - 34, 140], [CX, 164], [CX + 34, 140]], 6);
  c.ellipse(CX, 88 + b, 42, 36, SKIN, { tex: 1, grain: 4 });
  c.poly([[CX - 34, 108 + b], [CX + 34, 108 + b], [CX + 28, 128 + b], [CX + 10, 120 + b], [CX, 134 + b], [CX - 12, 120 + b], [CX - 30, 128 + b]], RAG, { round: 5, tex: 0.9 });
  band(c, CX - 36, 110 + b, CX + 36, 110 + b, 5);
  // Arms in irons, ending in the weights he was given to carry.
  sides((d) => {
    const lift = Math.round(wave(f, d) * 3);
    c.tube([[CX + d * 36, 72 + b], [CX + d * 66, 74 + b], [CX + d * 74, 96 + lift], [CX + d * 68, 114 + lift]], 14, 10, SKIN, { tex: 0.9, grain: 3 });
    c.ellipse(CX + d * 36, 68 + b, 18, 16, SKIN, { tex: 0.8, seed: d + 2 });
    for (const [x, y] of [[62, 84], [72, 108]]) band(c, CX + d * (x - 11), y + lift, CX + d * (x + 10), y - 4 + lift, 4.5);
    chain(c, [[CX + d * 68, 116 + lift], [CX + d * 76, 126 + lift], [CX + d * 72, 134 + lift]], 5.5);
    c.ellipse(CX + d * 72, 144 + lift * 0.5, 17, 15, IRON, { tex: 0.9, grain: 3 });
    for (let a = 0; a < 5; a++) spike(c, CX + d * 72 + Math.cos(a * 1.26) * 14, 144 + lift * 0.5 + Math.sin(a * 1.26) * 12, a * 72, 8, 3.4, IRON);
    // Nails driven through the shoulder.
    for (let i = 0; i < 3; i++) spike(c, CX + d * (30 + i * 9), 58 + i * 3 + b, 270 + d * (10 + i * 18), 20, 2.6, IRON);
  });
  // The cage about head and breast, glowing where it was welded.
  c.ellipse(CX, 50 + b, 17, 18, SKIN, { tex: 0.6 });
  c.poly([[CX - 12, 46 + b], [CX + 12, 46 + b], [CX + 10, 52 + b], [CX - 10, 52 + b]], BLACK, { round: 2 });
  sides((d) => ember(c, CX + d * 5, 49 + b, 2.2));
  c.line(CX - 7, 61 + b, CX + 7, 61 + b, '#030304');
  for (let i = -3; i <= 3; i++) c.tube([[CX + i * 7, 26 + b + Math.abs(i) * 3], [CX + i * 9.6, 50 + b], [CX + i * 10, 80 + b], [CX + i * 8, 104 + b]], 2, 2, IRON);
  for (const [y, wide] of [[30, 20], [64, 31], [100, 28]]) band(c, CX - wide, y + b, CX + wide, y + b, 3.4);
  c.poly([[CX - 9, 16 + b], [CX + 9, 16 + b], [CX + 14, 28 + b], [CX - 14, 28 + b]], IRON, { round: 4, tex: 0.5 });
  chain(c, [[CX, 0], [CX, 8 + b], [CX, 18 + b]], 4);
  for (const [x, y] of [[-21, 66], [21, 66], [-7, 101], [14, 101], [0, 30]]) { c.glow(CX + x, y + b, 9, '#ff7a14', heat); c.ellipse(CX + x, y + b, 3, 2.4, HOT, { edge: false, flat: heat }); }
  // The lock on his breast.
  c.tube([[CX - 6, 82 + b], [CX - 6, 72 + b], [CX + 6, 72 + b], [CX + 6, 82 + b]], 2.2, 2.2, BRASS);
  c.poly([[CX - 11, 81 + b], [CX + 11, 81 + b], [CX + 12, 95 + b], [CX, 99 + b], [CX - 12, 95 + b]], BRASS, { round: 4, tex: 0.5 });
  c.ellipse(CX, 87 + b, 2.4, 2.4, HOT, { edge: false }); c.line(CX, 88 + b, CX, 93 + b, '#ff9420');
  motes(c, [[CX - 88, 66], [CX + 86, 50], [CX - 62, 24], [CX + 54, 18]], f, '#ff7a14', '#ffe08a');
}

/** A key of the Jailer's: its bow at (x, y), pointing towards `angle`. */
function key(c, x, y, len, angle, colors = BRASS) {
  const dx = Math.cos(angle), dy = Math.sin(angle), at = (l, w = 0) => [x + dx * len * l - dy * w, y + dy * len * l + dx * w];
  c.ellipse(...at(0), len * 0.18, len * 0.18, colors, { tex: 0.4 });
  c.ellipse(...at(0), len * 0.08, len * 0.08, IRON, { edge: false });
  c.tube([at(0.16), at(0.4), at(0.7), at(1)], len * 0.06, len * 0.06, colors);
  for (const l of [0.78, 0.94]) c.tube([at(l), at(l, len * 0.1), at(l, len * 0.14), at(l, len * 0.2)], len * 0.045, len * 0.045, colors);
}
const glow = (c, x, y, r, color, strength) => { for (let i = 1; i <= 6; i++) c.glow(x, y, (r * i) / 6, color, strength); };
/** A straight run of chain that hangs through by `sag`. */
const run = (c, x0, y0, x1, y1, size, sag = 0, hot = 0) => chain(c, [[x0, y0], [(x0 + x1) / 2, (y0 + y1) / 2 + sag * 2], [x1, y1]], size, IRON, hot);

const CX = 240
const HORN = ramp('#0c0808', '#241a1c', '#44343a', '#76646a', '#b8a8a4')
const HELL = ramp('#14040a', '#2e0a16', '#4e1424', '#762034', '#a83848')
const WHITE = ramp('#8a5ac0', '#c090f0', '#e8c8ff', '#f8ecff', '#ffffff')
const curve = (c, pts, r0, r1, colors, opts) => c.tube(pts, r0, r1, colors, opts)
const eye = (c, x, y, r, hot, look = 0) => {
  glow(c, x, y, r * 3.2, hot ? '#ff7a14' : '#a850ff', 0.2)
  c.ellipse(x, y, r, r * 0.55, hot ? HOT : WHITE, { edge: false, flat: 0.6 })
  c.ellipse(x + look, y, r * 0.16, r * 0.5, BLACK, { edge: false })
}
const ring = (c, x, y, rx, ry, thick, colors, from = 0, to = 6.2832, opts = {}) => {
  const n = Math.max(6, Math.round((to - from) * 9))
  for (let i = 0; i < n; i++) {
    const a = from + ((to - from) * i) / n, b = from + ((to - from) * (i + 1.2)) / n
    const p = [x + Math.cos(a) * rx, y + Math.sin(a) * ry], q = [x + Math.cos(b) * rx, y + Math.sin(b) * ry]
    c.tube([p, p, q, q], thick, thick, colors, opts)
  }
}
const sparks = (c, f, n, seed) => {
  for (let i = 0; i < Math.round(n / 4); i++) for (let j = 0; j < 4; j++) {
    const t = (j + f / 4) / 4, x = 10 + noise(i, seed) * 460 + Math.sin(t * 12.566 + i) * 4, y = 262 - ((t + noise(i, seed + 1)) % 1) * 254, hot = i % 3 === 0
    c.glow(x, y, 3, hot ? '#ff7a14' : '#a850ff', 0.6)
    c.dot(x, y, hot ? '#ffe08a' : '#e8c8ff')
  }
}
const skull = (c, x, y, s) => {
  c.ellipse(x, y, 7 * s, 6.5 * s, BONE, { tex: 0.4 })
  c.poly([[x - 4 * s, y + 4 * s], [x + 4 * s, y + 4 * s], [x + 3 * s, y + 9 * s], [x - 3 * s, y + 9 * s]], BONE, { round: 2 })
  for (const d of [-1, 1]) c.ellipse(x + d * 2.8 * s, y, 1.9 * s, 2 * s, BLACK, { edge: false })
}

/**
 * The Jailer in his first three shapes: a chained angel with a single eye, wrapped in his six wings; then spread, his
 * hands on the floor and a cage of souls for a breast; then burst open and alight. `o` draws him between two shapes.
 */
function angel(c, f, phase = 2, o = {}) {
  const wild = phase === 2
  const b = Math.round(wave(f) * 3), s = wave(f, 1), turn = (f / 4) * Math.PI * 2, HY = 66 + b
  glow(c, CX, 110, 210, '#a850ff', 0.07)
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * 6.2832, far = 130 + noise(i, 3) * 120 + wave(f, i) * 10
    c.line(CX + Math.cos(a) * 46, HY + Math.sin(a) * 46, CX + Math.cos(a) * far, HY + Math.sin(a) * far, '#c090ff', 80)
  }
  // Six wings: raised, spread and hanging, each feather a blade, an eye on every wing.
  if (o.open !== undefined && o.open >= 0.5) unfolding(c, f, o.open)
  if (phase > 0 && o.open === undefined) for (const d of [-1, 1]) for (const [w, ang, long, lag] of [[0, -30, 196, 0], [1, -3, 232, 0.7], [2, 30, 206, 1.4]]) {
    const beat = wave(f, lag) * 4, a = ((d > 0 ? ang - beat : 180 - ang + beat) * Math.PI) / 180
    const root = [CX + d * 58, 100 + w * 14 + b]
    const at = (t, drop = 0) => [root[0] + Math.cos(a) * long * t, root[1] + Math.sin(a) * long * t + drop]
    const down = d > 0 ? 66 + ang * 0.3 : 114 - ang * 0.3
    for (const [row, size, shift] of [[0, 1, 0], [1, 0.58, 4]]) for (let i = 9; i >= 1; i--) {
      const t = i / 9 - row * 0.05, len = (24 + 30 * Math.sin(t * 2.5)) * size
      const [x, y] = at(t, shift)
      spike(c, x, y, down + (noise(i, w) - 0.5) * 8, len, 9 - row * 2.5, row ? ROBE : (wild && o.lit === undefined) || i <= (o.lit ?? -1) ? (w === 1 ? HOT : HELL) : w === 1 ? IRON : VOID, { bias: row ? 0.22 : 0.02, tex: 0.5 })
      if (!row) c.line(x, y, x + Math.cos((down * Math.PI) / 180) * len * 0.8, y + Math.sin((down * Math.PI) / 180) * len * 0.8, '#e8c8ff', 100)
    }
    curve(c, [root, at(0.35, -18), at(0.7, -12), at(1)], 9, 2, wild ? HORN : BRASS, { tex: 0.4 })
    spike(c, ...at(1), (a * 180) / Math.PI, 16, 4, HORN)
    const [ex, ey] = at(0.6, -8)
    c.ellipse(ex, ey, 11, 8, IRON, { tex: 0.4 })
    eye(c, ex, ey, 7.5, w === 1, d)
  }
  // The halo: rings of iron and brass behind their head, turning against one another.
  for (let k = 0; k < 4; k++) ring(c, CX, HY, 54, 54, 4, IRON, -turn / 4 + k * 1.5708, -turn / 4 + k * 1.5708 + 1.2)
  for (let k = 0; k < 3; k++) ring(c, CX, HY, 66, 66, 2.4, BRASS, turn / 3 + k * 2.09, turn / 3 + k * 2.09 + 1.4)
  // The robe, and in the breast the cage with those who are in it.
  const Y = 158 + b
  c.poly([[178, 98 + b], [302, 98 + b], [316, 138], [296, 190], [322, 264], [290, 240], [270, 268], [240, 244], [210, 268], [190, 240], [158, 264], [184, 190], [164, 138]], ROBE, { round: 18, tex: 1, grain: 7, seed: 4, bias: 0.08 })
  c.ellipse(CX, Y, 46, 56, BLACK, { edge: false })
  glow(c, CX, Y + 8, 60 + s * 6, '#a850ff', 0.17)
  for (const [x, y, k] of [[-19, 8, 1.1], [17, -10, 1], [4, 28, 1.2], [-10, -28, 0.85], [24, 22, 0.85]]) {
    const xx = CX + x + wave(f, y) * 2, yy = Y + y + wave(f, x) * 4
    glow(c, xx, yy, 16, '#e8c8ff', 0.2)
    c.tube([[xx, yy + 17 * k], [xx - 6, yy + 11 * k], [xx + 5, yy + 5], [xx, yy]], 0.6, 6.5 * k, WHITE, { edge: false, alpha: 225 })
    for (const d of [-1, 1]) c.ellipse(xx + d * 2.6 * k, yy - k, 1.5 * k, 2.1 * k, BLACK, { edge: false })
    c.ellipse(xx, yy + 3.5 * k, 1.4 * k, 2.4 * k, BLACK, { edge: false })
  }
  // Ribs that are bars, bowed about them.
  for (const i of [-3, -2, -1, 1, 2, 3]) {
    const bent = Math.abs(i) === 3 ? 0 : (o.bent ?? 0) * (4 - Math.abs(i)) * 7 * Math.sign(i)
    if (!wild || Math.abs(i) === 3) c.tube([[CX + i * 5, Y - 60], [CX + i * 17.5 + bent, Y - 38], [CX + i * 17.5 + bent, Y + 36], [CX + i * 7, Y + 60]], 3.2, 3.2, IRON, { bias: 0.18 })
    else for (const v of [-1, 1]) c.tube([[CX + i * 6, Y + v * 60], [CX + i * 18, Y + v * 40], [CX + i * 34, Y + v * 26], [CX + i * 40, Y + v * (8 + Math.abs(i) * 8)]], 3.2, 1.4, IRON, { bias: 0.25 })
  }
  if (!wild) for (const dy of [-38, 40]) band(c, CX - 48, Y + dy, CX + 48, Y + dy, 4.5)
  c.poly([[CX - 8, Y + 50], [CX + 8, Y + 50], [CX + 10, Y + 64], [CX, Y + 70], [CX - 10, Y + 64]], BRASS, { round: 4, tex: 0.4 })
  c.ellipse(CX, Y + 58, 2.4, 2.4, HOT, { edge: false })
  for (const d of [-1, 1]) {
    const at = (u, v) => [CX + d * u, v + b]
    // Shoulders of lapping plate.
    for (let i = 0; i < 3; i++) spike(c, ...at(76 + i * 17, 88 + i * 8), 270 + d * (16 + i * 18), 34 - i * 6, 6.5, HORN)
    c.poly([at(44, 100), at(66, 80), at(106, 82), at(130, 108), at(124, 130), at(98, 114), at(58, 120)], IRON, { round: 10, tex: 0.6, grain: 4, seed: d + 14, bias: 0.14 })
    c.line(...at(66, 82), ...at(106, 84), '#9a9ab4')
    skull(c, CX + d * 88, 104 + b, 1.25)
    // The arm: upper arm, elbow of iron, forearm in a bracer, and the hand on the floor.
    curve(c, [at(108, 112), at(140, 124), at(164, 140), at(172, 164)], 15, 12, SKIN, { tex: 0.8, grain: 4 })
    curve(c, [at(172, 164), at(172, 188), [CX + d * 160, 204], [CX + d * 152, 224]], 12, 17, SKIN, { tex: 0.8, grain: 4 })
    c.ellipse(...at(172, 164), 14, 14, IRON, { tex: 0.5, bias: 0.15 })
    spike(c, ...at(180, 160), 270 + d * 70, 30, 7, HORN)
    curve(c, [[CX + d * 167, 190], [CX + d * 164, 198], [CX + d * 158, 208], [CX + d * 154, 218]], 17, 19, IRON, { tex: 0.6 })
    for (const [x, y] of [[166, 192], [154, 217]]) band(c, CX + d * (x + 17), y + 2, CX + d * (x - 17), y - 2, 4)
    const hx = CX + d * 148, hy = 232
    c.ellipse(hx, hy, 25, 16, SKIN, { tex: 0.8, grain: 4 })
    for (let i = 0; i < 4; i++) {
      const fx = hx + d * (24 - i * 17), tap = Math.max(0, wave(f, i * 0.9 + d)) * 4
      curve(c, [[hx + d * (14 - i * 10), hy - 5], [fx + d * 2, hy - 20 - tap], [fx + d * 8, hy + 6], [fx + d * 4, 258 - tap]], 8, 4, SKIN, { tex: 0.5 })
      spike(c, fx + d * 4, 255 - tap, 90 - d * 8, 15, 4, HORN)
      c.ellipse(fx + d * 3, hy - 9 - tap, 3, 2.4, BRASS)
    }
    // Chains from their wrists into the portal's ends.
    run(c, CX + d * 165, 194, CX + d * 326, 104 + wave(f, d) * 6, 7, 24, 7 + d)
  }
  if (wild && !o.still) for (const side of [-1, 1]) for (let j = 0; j < 4; j++) {
    const t = (j + f / 4) / 4, fade = Math.max(0, Math.min(1, t * 5, (1 - t) * 3.5)), k = 0.45 + 0.55 * fade
    if (fade < 0.02) continue
    const along = (u) => [CX + side * (8 + u * 165) + Math.sin(u * 11 + side) * 5, Y - 4 - Math.sin(u * 2.5) * 108 + Math.sin(u * 14) * 7]
    const [x, y] = along(t)
    glow(c, x, y, 20 * k, '#e8c8ff', 0.2 * fade)
    c.tube([along(t - 0.13), along(t - 0.09), along(t - 0.04), [x, y]], 0.5, 8 * k, WHITE, { edge: false, alpha: Math.round(215 * fade) })
    for (const d of [-1, 1]) c.ellipse(x + d * 3 * k, y - k, 2 * k, 2.8 * k, BLACK, { edge: false, alpha: Math.round(255 * fade) })
    c.ellipse(x, y + 5 * k, 2 * k, 3.4 * k, BLACK, { edge: false, alpha: Math.round(255 * fade) })
  }
  // The head: one eye under iron lids, a crown of keys above it.
  c.ellipse(CX, HY, 35, 34, IRON, { tex: 0.8, grain: 6 })
  c.ellipse(CX, HY, 28, 21 + s, BLACK, { edge: false })
  glow(c, CX, HY, 46 + s * 5, '#a850ff', 0.14)
  c.ellipse(CX, HY, 26, 18 + s, WHITE, { flat: 0.55, edge: false, tex: 0.6, grain: 8 })
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.2832; c.line(CX + Math.cos(a) * 12, HY + Math.sin(a) * 12, CX + Math.cos(a + 0.15) * 25, HY + Math.sin(a + 0.15) * 17, '#8a1e04', 150) }
  const look = wave(f, 0.3) * 2
  c.ellipse(CX + look, HY, 13, 16 + s, HOT, { flat: 0.4, tex: 0.8 })
  c.ellipse(CX + look, HY, 3.6 + s * 0.6, 15 + s, BLACK, { edge: false })
  c.ellipse(CX - 5 + look, HY - 6, 2.6, 2.6, WHITE, { edge: false, flat: 1 })
  for (const d of [-1, 1]) {
    c.poly([[CX - 33, HY], [CX - 22, HY + d * 22], [CX, HY + d * 30], [CX + 22, HY + d * 22], [CX + 33, HY], [CX + 18, HY + d * (14 + s)], [CX, HY + d * (18 + s)], [CX - 18, HY + d * (14 + s)]], IRON, { round: 5, tex: 0.5, bias: 0.2 })
    for (let i = -2; i <= 2; i++) spike(c, CX + i * 10, HY + d * (28 - Math.abs(i) * 4), d * 90 + i * 12 * d, 9, 3, HORN)
  }
  for (let i = -3; i <= 3; i++) key(c, CX + i * 11, 34 + Math.abs(i) * 5 + b, 24 - Math.abs(i) * 2, -1.5708 + i * 0.22, i ? BRASS : HOT)
  if (wild) {
    for (const [x0, y0, x1, y1] of [[240, 40, 232, 56], [232, 56, 246, 72], [246, 72, 236, 94], [232, 56, 214, 62]]) { c.line(x0, y0 + b, x1, y1 + b, '#fff4c0'); c.line(x0 + 1, y0 + b, x1 + 1, y1 + b, '#ff9420') }
    for (const d of [-1, 1]) for (const [x, y] of [[124, 112], [150, 168], [42, 150]]) eye(c, CX + d * x, y + b, 6, x !== 150, -d)
  }
  // Still wrapped in their own wings: only the eye looks out, half shut, and the souls glow through the gap.
  if (o.open !== undefined && o.open < 0.5) unfolding(c, f, o.open)
  if (o.bent) { c.line(240, 44 + b, 236, 44 + 26 * o.bent + b, '#fff4c0') }
  if (o.split !== undefined) splitting(c, o.split)
  if (phase === 0 && o.open === undefined) {
    for (const d of [-1, 1]) {
      const sway = wave(f, d) * 2
      for (const [out, lift, col, bias] of [[132, 0, VOID, -0.05], [96, 14, IRON, 0.06], [58, 28, VOID, 0.14]]) {
        const top = [CX + d * (out * 0.72), 40 + lift + b], end = [CX + d * (out * 0.12 + 6), 262]
        const bend = [[CX + d * 34, 96 + lift + b], top, [CX + d * (out + 34) + sway, 120 + lift], end]
        const at = (t) => [0, 1].map((k) => (1 - t) ** 3 * bend[0][k] + 3 * (1 - t) ** 2 * t * bend[1][k] + 3 * (1 - t) * t * t * bend[2][k] + t ** 3 * bend[3][k])
        for (let i = 13; i >= 1; i--) {
          const [x, y] = at(i / 14), down = 90 + d * (26 - i * 2.6), len = 30 + 22 * Math.sin((i / 14) * 2.8)
          spike(c, x, y, down, Math.min(len, 264 - y), 10, col, { bias, tex: 0.5 })
          c.line(x, y, x + Math.cos((down * Math.PI) / 180) * len * 0.7, y + Math.min(264 - y, Math.sin((down * Math.PI) / 180) * len * 0.7), '#e8c8ff', 90)
        }
        curve(c, bend, 8, 2, BRASS, { tex: 0.4 })
        const [ex, ey] = at(0.34)
        c.ellipse(ex, ey, 9, 6, IRON, { tex: 0.4 })
        c.line(ex - 7, ey, ex + 7, ey, '#e8c8ff')
      }
    }
    run(c, CX - 96, 176 + b, CX + 96, 204 + b, 7, 10)
    run(c, CX - 96, 204 + b, CX + 96, 176 + b, 7, 10)
    c.poly([[CX - 16, 180 + b], [CX + 16, 180 + b], [CX + 18, 204 + b], [CX, 214 + b], [CX - 18, 204 + b]], BRASS, { round: 6, tex: 0.5 })
    c.ellipse(CX, 194 + b, 3.4, 3.4, HOT, { edge: false })
    // The upper lid hangs low.
    c.poly([[CX - 34, HY], [CX - 22, HY - 24], [CX, HY - 32], [CX + 22, HY - 24], [CX + 34, HY], [CX + 18, HY + 2], [CX, HY + 4], [CX - 18, HY + 2]], IRON, { round: 5, tex: 0.5, bias: 0.2 })
  }
  sparks(c, f, 52, 200)
}

/** The last shape: no angel any more. The face splits, and what was inside comes at the screen. */
function horror(c, f) {
  const s = wave(f, 1), b = Math.round(wave(f, 0.5) * 3), Y = 138 + b, gape = 1 + Math.max(0, s) * 0.14
  const FLESH = ramp('#12000a', '#360418', '#6a0a2a', '#a81c40', '#e0506a')
  const MASK = ramp('#3a3440', '#6c6478', '#a49cb0', '#d8d0e0', '#ffffff')
  glow(c, CX, Y, 230, '#c01030', 0.09)
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * 6.2832 + noise(i, 5) * 0.1, far = 190 + noise(i, 6) * 120
    c.line(CX + Math.cos(a) * 120, Y + Math.sin(a) * 90, CX + Math.cos(a) * far * 1.3, Y + Math.sin(a) * far * 0.8, i % 3 ? '#a850ff' : '#ff3050', 170)
  }
  // Tendrils of chain whip out of the dark behind it.
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 6.2832 + 0.3, lash = wave(f, i * 1.3) * 26
    chain(c, [[CX + Math.cos(a) * 80, Y + Math.sin(a) * 70], [CX + Math.cos(a + 0.4) * 180 + lash, Y + Math.sin(a + 0.4) * 130], [CX + Math.cos(a) * 280, Y + Math.sin(a) * 180 + lash]], 8, IRON, 30 + i)
  }
  // The gullet, and the souls screaming up out of it.
  c.ellipse(CX, Y + 8, 96 * gape, 112 * gape, FLESH, { tex: 1.1, grain: 8 })
  c.ellipse(CX, Y + 12, 72 * gape, 88 * gape, ramp('#000000', '#0c0006', '#20020c'), { edge: false, flat: 0.5 })
  for (const k of [1, 0.74, 0.5]) for (let i = 0; i < Math.round(30 * k); i++) {
    const a = (i / Math.round(30 * k)) * 6.2832 + k, rx = 84 * k * gape, ry = 100 * k * gape
    const x = CX + Math.cos(a) * rx, y = Y + 10 + Math.sin(a) * ry
    spike(c, x, y, (Math.atan2(Y + 10 - y, CX - x) * 180) / Math.PI, (20 + noise(i, k * 9) * 16) * k, 5.5 * k, BONE, { bias: k - 0.7 })
  }
  glow(c, CX, Y + 14, 44 + s * 8, '#e8c8ff', 0.2)
  for (const [x, y, k] of [[0, 14, 2], [-24, -8, 1], [22, 34, 1.1], [18, -22, 0.8]]) {
    const xx = CX + x + wave(f, y) * 3, yy = Y + y
    c.ellipse(xx, yy, 9 * k, 11 * k, WHITE, { edge: false, alpha: 220 })
    for (const d of [-1, 1]) c.ellipse(xx + d * 3.4 * k, yy - 3 * k, 2.6 * k, 3 * k, BLACK, { edge: false })
    c.ellipse(xx, yy + 5 * k, 2.8 * k, (4.5 + Math.max(0, s) * 2) * k, BLACK, { edge: false })
  }
  // The mask of iron and bone, split down the middle and flung apart.
  for (const d of [-1, 1]) {
    const at = (u, v) => [CX + d * (u + (gape - 1) * 60), Y + v]
    c.poly([at(52, -126), at(112, -112), at(156, -60), at(150, 14), at(122, 62), at(84, 104), at(48, 132), at(72, 84), at(58, 70), at(92, 38), at(74, 22), at(98, -10), at(70, -34), at(88, -62), at(58, -86)], MASK, { round: 16, tex: 0.9, grain: 6, seed: d + 2 })
    for (const [x0, y0, x1, y1] of [[96, -104, 112, -74], [112, -74, 100, -62], [134, 8, 112, 30], [112, 30, 118, 52], [108, -40, 140, -48]]) c.line(...at(x0, y0), ...at(x1, y1), '#1c1620')
    // Eyes, too many of them, every one on you.
    eye(c, ...at(112, -44), 24, true, -d * 3)
    eye(c, ...at(118, 14), 13, false, -d * 2)
    eye(c, ...at(92, -88), 10, false, -d)
    eye(c, ...at(102, 56), 8, true, -d)
    eye(c, ...at(136, -20), 7, false, -d)
    for (const [x, y] of [[112, -44], [118, 14]]) c.tube([at(x - 6, y + 14), at(x - 2, y + 34), at(x - 10, y + 52), at(x - 8, y + 72)], 3.4, 0.6, FLESH, { edge: false })
    curve(c, [at(70, -112), at(96, -170), at(170, -150), at(196, -104)], 15, 1.5, HORN, { tex: 0.5 })
    curve(c, [at(142, -64), at(196, -76), at(224, -44), at(214, 4)], 9, 1, HORN)
    // Strings of flesh still hold the halves together.
    for (let i = 0; i < 3; i++) c.tube([at(60 + i * 6, -80 + i * 70), at(30, -70 + i * 72), at(-6, -92 + i * 78), at(-52, -76 + i * 70)], 2.6, 1.2, FLESH, { edge: false })
    // A hand larger than the face, reaching out of the screen.
    const hx = CX + d * (188 - Math.max(0, s) * 10), hy = 232 + wave(f, d) * 4
    curve(c, [[CX + d * 262, 130], [CX + d * 268, 190], [CX + d * 236, 232], [hx, hy]], 22, 36, SKIN, { tex: 0.9 })
    c.ellipse(hx, hy, 42, 34, SKIN, { tex: 0.9, grain: 5 })
    for (const [kx, ky, tx, ty] of [[-20, -74, -62, -82], [-56, -48, -94, -30], [-64, -6, -98, 24], [-44, 30, -66, 66], [20, -66, 8, -104]]) {
      curve(c, [[hx + d * kx * 0.35, hy + ky * 0.3], [hx + d * kx, hy + ky], [hx + d * (kx + tx) * 0.55, hy + (ky + ty) * 0.55], [hx + d * tx, hy + ty + wave(f, kx) * 3]], 15, 6, SKIN, { tex: 0.6 })
      spike(c, hx + d * tx, hy + ty + wave(f, kx) * 3, (Math.atan2(ty - ky, d * (tx - kx)) * 180) / Math.PI, 30, 7, HORN)
    }
    run(c, hx + d * 20, hy - 20, CX + d * 250, 60, 11, 12, 9 + d)
  }
  for (let i = -3; i <= 3; i++) key(c, CX + i * 17, 26 - Math.abs(i) * 1 + Math.abs(wave(f, i)) * 6, 34 - Math.abs(i) * 3, -1.5708 + i * 0.3, HOT)
  sparks(c, f, 70, 220)
}

/** The wings on their way from wrapped about the body (o = 0) to spread (o = 1). */
function unfolding(c, f, o) {
  const b = Math.round(wave(f) * 3), mix = (p, q) => p.map((v, k) => v + (q[k] - v) * o)
  const spread = [[0, -30, 196], [1, -3, 232], [2, 30, 206]], wrapped = [[132, 0, VOID], [96, 14, IRON], [58, 28, VOID]]
  for (const d of [-1, 1]) spread.forEach(([w, ang, long], n) => {
    const a = ((d > 0 ? ang : 180 - ang) * Math.PI) / 180, root = [CX + d * 58, 100 + w * 14 + b]
    const open = (t, drop = 0) => [root[0] + Math.cos(a) * long * t, root[1] + Math.sin(a) * long * t + drop]
    const [out, lift, col] = wrapped[n]
    const shut = [[CX + d * 34, 96 + lift + b], [CX + d * (out * 0.72), 40 + lift + b], [CX + d * (out + 34), 120 + lift], [CX + d * (out * 0.12 + 6), 262]]
    const bend = shut.map((p, k) => mix(p, [root, open(0.35, -18), open(0.7, -12), open(1)][k]))
    const at = (t) => [0, 1].map((k) => (1 - t) ** 3 * bend[0][k] + 3 * (1 - t) ** 2 * t * bend[1][k] + 3 * (1 - t) * t * t * bend[2][k] + t ** 3 * bend[3][k])
    const downOpen = d > 0 ? 66 + ang * 0.3 : 114 - ang * 0.3
    for (let i = 11; i >= 1; i--) {
      const t = i / 12, [x, y] = at(t), from = 90 + d * (26 - i * 2.2), down = from + (downOpen - from) * o
      const len = Math.min(30 + 22 * Math.sin(t * 2.8) + 8 * o, Math.max(6, 264 - y))
      spike(c, x, y, down, len, 9.5, w === 1 ? IRON : VOID, { bias: 0.04, tex: 0.5 })
      c.line(x, y, x + Math.cos((down * Math.PI) / 180) * len * 0.75, y + Math.sin((down * Math.PI) / 180) * len * 0.75, '#e8c8ff', 100)
    }
    curve(c, bend, 9, 2, BRASS, { tex: 0.4 })
    const [ex, ey] = at(0.34 + 0.26 * o)
    c.ellipse(ex, ey, 10, 7 + o, IRON, { tex: 0.4 })
    if (o > 0.72) eye(c, ex, ey, 7.5 * Math.min(1, (o - 0.72) * 4), w === 1, d)
    else c.line(ex - 7, ey, ex + 7, ey, '#e8c8ff')
  })
}
/** Jagged light breaking out of the figure; `k` from 0 to 1 is how far it has spread. */
function splitting(c, k) {
  const paths = [[[240, 44], [234, 58], [246, 70], [236, 84], [244, 98]], [[236, 84], [222, 112], [232, 134], [216, 166], [226, 196]], [[244, 98], [262, 124], [252, 150], [272, 180], [262, 214]],
    [[234, 58], [214, 62], [204, 50]], [[246, 70], [266, 68], [278, 82]], [[216, 166], [190, 172], [176, 196]], [[272, 180], [298, 184], [306, 212]], [[232, 134], [244, 160], [238, 190], [248, 228]]]
  paths.forEach((p, n) => {
    const own = Math.max(0, Math.min(1, k * 2 - n * 0.12)) * (p.length - 1)
    for (let i = 0; i < own; i++) {
      const u = Math.min(1, own - i), [x0, y0] = p[i], x1 = x0 + (p[i + 1][0] - x0) * u, y1 = y0 + (p[i + 1][1] - y0) * u
      glow(c, x1, y1, 10 + 10 * k, '#ff3050', 0.1 * k)
      // A wound that is red at its lips and white only at the bottom of it, and ragged.
      const mx = (x0 + x1) / 2 + (noise(i, n) - 0.5) * 9, my = (y0 + y1) / 2 + (noise(n, i) - 0.5) * 6
      c.tube([[x0, y0], [mx, my], [mx, my], [x1, y1]], 1 + 2.2 * k, 0.6 + 1.4 * k, ramp('#3a0008', '#8a0a1c', '#e0283c'), { edge: false, flat: 0.6 })
      c.line(x0, y0, mx, my, '#ffd8e0'); c.line(mx, my, x1, y1, '#ffd8e0')
    }
  })
}

build('abyss', [['ghoul', ghoul, 200, 168], ['warder', warder, 200, 168], ['stalker', stalker, 200, 168], ['penitent', penitent, 200, 168]], 4 / 3);
// The angel reaches past both edges of the screen, so its pictures are wider than the field, with it in the middle.
const WIDTH = 640, spread = (c) => { c.dx = (WIDTH - 480) / 2; return c; };
const SHAPES = [0, 1, 2].map((phase) => [`jailer${phase ? phase + 1 : ''}`, (c, f) => angel(spread(c), f, phase), WIDTH, 270]);
build('abyss', [...SHAPES, ['jailer4', horror, 480, 270]], 4 / 3);

/** The steps of a change from one shape to the next, side by side; unlike a figure's strip, as many as it takes. */
function series(name, count, draw) {
  const blank = () => spread(new Fine(WIDTH, 270, 4 / 3, 12)), { w, h } = blank(), sheet = new Canvas(w * count, h);
  for (let i = 0; i < count; i++) {
    const c = blank();
    draw(c, i);
    for (let y = 0; y < h; y++) sheet.px.set(c.px.subarray(y * w * 4, (y + 1) * w * 4), (y * w * count + i * w) * 4);
  }
  writeFileSync(fileURLToPath(new URL(`../../src/assets/monsters/abyss/${name}.png`, import.meta.url)), png(sheet.w, sheet.h, sheet.px));
}
series('jailer-unfold', 9, (c, i) => angel(c, 0, 0, { open: i / 8 }));
series('jailer-crack', 3, (c, i) => angel(c, i, 1, { bent: (i + 1) / 3 }));
series('jailer-ignite', 4, (c, i) => angel(c, i, 2, { still: true, lit: i * 3 }));
series('jailer-split', 4, (c, i) => angel(c, i, 2, { still: true, split: (i + 1) / 4 }));
