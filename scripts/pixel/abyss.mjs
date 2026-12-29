// The figures of the third raid, the Chained Abyss: those the Jailer keeps, and those who keep them for him. Run with
// `node scripts/pixel/abyss.mjs`; the strips land in src/assets/monsters/abyss. With a file as argument, a contact sheet
// is written there for looking at.
import { mkdirSync } from 'node:fs';
import { build, motes, noise, ramp, shadow, spike, wave } from './lib.mjs';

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

/**
 * The Jailer, as wide as the whole field, in his four shapes: hooded with his chains drawn taut; a lantern lost and the
 * mask split; the chains torn from their anchors and swung as whips; and last with his breast burst open, the portal
 * burning in it and the powers of the two keepers before him circling.
 */
function jailer(c, f, phase) {
  const CX = 240, s = wave(f, 1), b = Math.round(wave(f) * (2 + phase * 0.6)), turn = (f / 4) * Math.PI * 2;
  const loose = phase >= 2, burst = phase === 3;
  c.glow(CX, 120 + b, 170, '#a850ff', 0.1 + phase * 0.03);
  // The chains: to the four ends of the world, until he tears them off.
  for (const d of [-1, 1]) {
    const hx = CX + d * 154, hy = 140 + b;
    for (const [i, ey, sag] of [[0, 8, 14], [1, 118, 10]]) {
      const edge = CX + d * 244;
      if (!loose) run(c, hx, hy, edge, ey, 7, sag + wave(f, i * 2 + d) * 2.5, phase ? 11 + i + d : 0);
      else {
        // Each lashes about on its own.
        const lash = wave(f, i * 2 + d * 1.5);
        chain(c, [[hx, hy], [CX + d * (206 + wave(f, i + d) * 14), hy + (i ? 70 : -96) + lash * 16], [CX + d * (226 - i * 26) + lash * 10, (i ? 236 : 22) + wave(f, i + 2) * 12]], 7, IRON, 20 + i * 3 + d);
      }
    }
  }
  // The cloak.
  const hem = [[392, 262], [334, 240], [316, 268], [278, 236], [240, 266], [202, 236], [164, 268], [146, 240], [88, 262]].map(([x, y], i) => [x + wave(f, i) * (3 + phase), y + (i % 2 ? wave(f, i + 1) * 2 : 0)]);
  c.poly([[132, 96 + b], [348, 96 + b], [372, 150], [356, 200], ...hem, [124, 200], [108, 150]], ROBE, { round: 18, tex: 0.9, grain: 7, seed: 2 });
  for (let i = 0; i < 12; i++) c.line(150 + i * 16, 150 + noise(i, 4) * 20, 140 + i * 18 + noise(i, 5) * 8 + wave(f, i) * 2, 236 + noise(i, 6) * 18, '#08060e', 200);
  for (const d of [-1, 1]) {
    const hx = CX + d * 154, y = b;
    c.tube([[CX + d * 92, 112 + y], [CX + d * 142, 100 + y], [CX + d * 172, 122 + y], [hx, 140 + y]], 23, 15, SKIN, { tex: 0.7, grain: 4 });
    for (const [px, py] of [[CX + d * 130, 108], [CX + d * 156, 122]]) c.tube([[px - 6, py - 14 + y], [px - 2, py - 6 + y], [px + 2, py + 8 + y], [px + 6, py + 16 + y]], 4.5, 4.5, IRON);
    c.ellipse(hx, 142 + y, 19, 17, SKIN, { tex: 0.6 });
    for (let i = 0; i < 4; i++) c.tube([[hx - 14, 132 + i * 7 + y], [hx - 4, 130 + i * 7 + y], [hx + 6, 131 + i * 7 + y], [hx + 14, 134 + i * 7 + y]], 3.6, 3, SKIN, { bias: 0.1 });
    c.tube([[hx - d * 20, 130 + y], [hx - d * 16, 138 + y], [hx - d * 16, 148 + y], [hx - d * 20, 156 + y]], 5, 5, IRON);
    // A lantern with a soul in it under each shoulder; the right one is lost after the first shape.
    const lx = CX + d * 122 + wave(f, d) * 4;
    if (d < 0 || phase === 0) {
      run(c, CX + d * 122, 116 + y, lx, 168 + y, 3.4);
      glow(c, lx, 180 + y, 26, '#a850ff', 0.1 + s * 0.02);
      c.ellipse(lx, 180 + y, 8, 11, VOID, { flat: 0.8, edge: false });
      for (const k of [-8, -3, 3, 8]) c.tube([[lx + k * 0.7, 168 + y], [lx + k * 1.1, 175 + y], [lx + k * 1.1, 185 + y], [lx + k * 0.7, 192 + y]], 0.8, 0.8, IRON);
      for (const py of [167, 192]) c.poly([[lx - 9, py + y], [lx + 9, py + y], [lx + 7, py + 4 + y], [lx - 7, py + 4 + y]], IRON, { round: 1.5, bias: 0.2 });
    } else run(c, CX + d * 122, 116 + y, CX + d * 122 + wave(f, 2) * 9, 146 + y, 3.4);
    // Shoulders of three plates lapping, a face of iron set into each.
    const at = (u, v) => [CX + d * u, v + y];
    for (let i = 0; i < 4; i++) spike(c, ...at(70 + i * 20, 76 + i * 5), 270 + d * (8 + i * 12), 30 - i * 3 + phase * 3, 7, IRON, { bias: 0.1 });
    for (const [lift, out, bias] of [[24, 16, -0.08], [12, 8, 0.04], [0, 0, 0.16]]) {
      c.poly([at(52, 88 + lift), at(74, 68 + lift), at(108 + out, 66 + lift), at(138 + out, 84 + lift), at(150 + out, 108 + lift), at(128 + out, 102 + lift), at(104, 106 + lift), at(76, 100 + lift), at(54, 108 + lift)], IRON, { round: 9, tex: 0.6, grain: 4, seed: d + 3 + lift, bias });
      c.line(...at(75, 70 + lift), ...at(108 + out, 68 + lift), '#9a9ab4');
      c.line(...at(108 + out, 68 + lift), ...at(137 + out, 85 + lift), '#9a9ab4');
      for (const u of [66, 92, 118]) c.ellipse(...at(u, 97 + lift), 2, 2, BRASS, { bias: 0.3 });
    }
    c.ellipse(...at(96, 84), 9, 10, IRON, { tex: 0.5, bias: 0.25 });
    for (const e of [-3.5, 3.5]) c.glow(CX + d * 96 + e, 82 + y, 3.5 + s, burst ? '#a850ff' : '#ff7a14', 0.9);
    c.line(CX + d * 96 - 4, 89 + y, CX + d * 96 + 4, 89 + y, '#050508');
  }
  // The breast: a cage of ribs in iron, and behind it a lock for a heart.
  const Y = 138 + b;
  c.ellipse(CX, Y + 2, 50, 56, ROBE, { tex: 0.6, bias: -0.1 });
  if (burst) {
    glow(c, CX, Y, 100 + s * 8, '#a850ff', 0.1);
    c.ellipse(CX, Y, 36 + s * 2, 42 + s * 2, VOID, { edge: false, flat: 0.85, tex: 1.2, grain: 7 });
    for (let arm = 0; arm < 4; arm++) for (let i = 0; i < 20; i++) {
      const t = i / 20, a = arm * 1.5708 + t * 3 + turn / 4, d = t * 34;
      c.glow(CX + Math.cos(a) * d, Y + Math.sin(a) * d * 1.15, 3 + t * 3, '#ffffff', 0.16 * (1 - t * 0.6));
    }
    c.ellipse(CX, Y, 11 + s * 2, 13 + s * 2, ramp('#e8c8ff', '#f4e8ff', '#ffffff'), { edge: false });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.2832 + turn / 16, far = 60 + noise(i, 8) * 40 + wave(f, i) * 8;
      c.line(CX + Math.cos(a) * 30, Y + Math.sin(a) * 36, CX + Math.cos(a) * far, Y + Math.sin(a) * far, '#e8c8ff', 150);
    }
    for (const d of [-1, 1]) for (let i = 0; i < 4; i++) c.tube([[CX + d * 46, Y - 30 + i * 20], [CX + d * 58, Y - 34 + i * 21], [CX + d * 70, Y - 30 + i * 24], [CX + d * (74 + wave(f, i)), Y - 40 + i * 27]], 4.6, 1.4, IRON, { bias: 0.15 });
  } else {
    // From the third shape on the ribs stand open down the middle.
    const gap = loose ? 12 : 3;
    if (loose) { glow(c, CX, Y, 46, '#a850ff', 0.12 + s * 0.03); c.ellipse(CX, Y, 13, 44, VOID, { edge: false, flat: 0.8, tex: 1 }); }
    for (let i = 0; i < 5; i++) for (const d of [-1, 1]) c.tube([[CX + d * 46, Y - 34 + i * 18], [CX + d * 34, Y - 20 + i * 18], [CX + d * (16 + gap), Y - 18 + i * 18], [CX + d * gap, Y - 24 + i * 18]], 4.6, 3, IRON, { bias: 0.12 });
    if (!loose) c.tube([[CX, Y - 38], [CX, Y - 8], [CX, Y + 22], [CX, Y + 58]], 4.4, 4.4, IRON);
    glow(c, CX, Y, 34, '#ff7a14', 0.09 + phase * 0.03 + s * 0.02);
    c.tube([[CX - 9, Y - 2], [CX - 9, Y - 20], [CX + 9, Y - 20], [CX + 9, Y - 2]], 3, 3, BRASS);
    c.poly([[CX - 14, Y - 4], [CX + 14, Y - 4], [CX + 16, Y + 16], [CX, Y + 22], [CX - 16, Y + 16]], BRASS, { round: 6, tex: 0.5 });
    c.ellipse(CX, Y + 5, 3.4, 3.4, HOT, { edge: false });
    c.poly([[CX - 1.4, Y + 6], [CX + 1.4, Y + 6], [CX + 3, Y + 15], [CX - 3, Y + 15]], HOT, { edge: false, round: 1 });
    if (phase) for (const [x0, y0, x1, y1] of [[-13, -2, -4, 6], [-4, 6, -9, 14], [6, 18, 3, 10], [3, 10, 12, 4]]) { c.line(CX + x0, Y + y0, CX + x1, Y + y1, '#fff4c0'); c.line(CX + x0 + 1, Y + y0, CX + x1 + 1, Y + y1, '#ff9420'); }
  }
  // The belt, and a great ring of keys at each hip.
  run(c, 180, 190 + b, 300, 190 + b, 6, 14);
  for (const d of [-1, 1]) {
    const sway = wave(f, d * 1.3), x = CX + d * 44 + sway * 5, y = 214 + b;
    run(c, CX + d * 44, 196 + b, x, y - 10, 4);
    const ring = Array.from({ length: 25 }, (_, a) => [x + Math.cos((a / 24) * 6.2832) * 11, y + Math.sin((a / 24) * 6.2832) * 11]);
    for (let a = 0; a < 24; a++) c.tube([ring[a], ring[a], ring[a + 1], ring[a + 1]], 1.8, 1.8, BRASS);
    for (let i = -1; i <= 1; i++) key(c, x + i * 11, y + 14 - Math.abs(i) * 4, 32 - Math.abs(i) * 5, 1.5708 - i * 0.34 - sway * 0.12);
  }
  // The hood, and in it a face of iron.
  const h = b * 1.3;
  c.poly([[240, 18 + h], [268, 34 + h], [282, 68 + h], [278, 104 + h], [258, 96 + h], [240, 106 + h], [222, 96 + h], [202, 104 + h], [198, 68 + h], [212, 34 + h]], ROBE, { round: 14, tex: 0.6, grain: 5, seed: 6, bias: 0.15 });
  c.ellipse(CX, 66 + h, 25, 32, BLACK, { edge: false });
  c.poly([[223, 54 + h], [240, 46 + h], [257, 54 + h], [255, 80 + h], [240, 94 + h], [225, 80 + h]], IRON, { round: 7, tex: 0.6 });
  c.line(CX, 48 + h, CX, 92 + h, '#050508');
  for (const d of [-1, 1]) {
    glow(c, CX + d * 9, 63 + h, (burst ? 20 : 11 + phase) + s * 2, burst ? '#a850ff' : '#ff7a14', 0.18);
    c.poly([[CX + d * 3, 63 + h], [CX + d * 14, 58 + h - phase], [CX + d * 13, 65 + h], [CX + d * 5, 67 + h]], burst ? VOID : HOT, { edge: false, round: 1, bias: 0.4 });
  }
  for (let i = -2; i <= 2; i++) c.line(CX + i * 4.6, 76 + h, CX + i * 4, 86 + h, '#050508');
  if (phase) for (const [x0, y0, x1, y1] of [[252, 50, 246, 62], [246, 62, 252, 72], [246, 62, 240, 66]]) { c.line(x0, y0 + h, x1, y1 + h, burst ? '#e8c8ff' : '#ffc040'); }
  // The crown is keys that stand upright; at the last they glow.
  for (let i = -3; i <= 3; i++) key(c, CX + i * 10, 32 + Math.abs(i) * 3 + h - (burst ? 4 + wave(f, i) * 3 : 0), 30 - Math.abs(i) * 3, -1.5708 + i * 0.17, burst ? HOT : BRASS);
  if (burst) {
    // Lengths of burst chain, adrift about him.
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.2832 + 0.2 + wave(f, i) * 0.04, far = 160 + noise(i, 70) * 60 + wave(f, i + 1) * 8, long = 16 + noise(i, 71) * 18;
      const x = CX + Math.cos(a) * far, y = 130 + Math.sin(a) * far * 0.55;
      run(c, x, y, x + Math.cos(a + 0.5) * long, y + Math.sin(a + 0.5) * long, 3.6 + noise(i, 72) * 2, 3, i + 3);
    }
    // The bell of the first keeper and the spores of the second, called back.
    for (const [d, color, core] of [[-1, '#4ae892', '#e8fff0'], [1, '#c8f02a', '#fcffd0']]) {
      const x = CX + d * 112, y = 40 + wave(f, d * 2) * 7;
      glow(c, x, y, 34, color, 0.14);
      if (d < 0) {
        c.poly([[x - 7, y - 10], [x + 7, y - 10], [x + 10, y + 6], [x + 15, y + 11], [x - 15, y + 11], [x - 10, y + 6]], BRASS, { round: 6, tex: 0.5 });
        c.ellipse(x, y + 14, 3, 3, BRASS);
      } else for (let i = 0; i < 9; i++) {
        const a = turn / 3 + i * 0.7, r = i ? 6 + (i % 3) * 5 : 0;
        c.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r, i ? 3 : 8, i ? 3 : 8, ramp('#2a4408', '#4e760c', '#86b01c', '#d8f050'), { flat: 0.5 });
      }
      c.glow(x, y, 9, core, 0.5);
    }
  }
  for (let i = 0; i < 14 + phase * 12; i++) {
    const x = 20 + noise(i, 90) * 440 + wave(f, i) * 3, y = 240 - ((noise(i, 91) * 220 + f * 14) % 220), hot = i % 3 === 0;
    c.glow(x, y, 3, hot ? '#ff7a14' : '#a850ff', 0.55);
    c.dot(x, y, hot ? '#ffe08a' : '#e8c8ff');
  }
}

build('abyss', [['ghoul', ghoul, 200, 168], ['warder', warder, 200, 168], ['stalker', stalker, 200, 168], ['penitent', penitent, 200, 168]], 4 / 3);
build('abyss', ['', '2', '3', '4'].map((n, phase) => [`jailer${n}`, (c, f) => jailer(c, f, phase), 480, 270]), 4 / 3);
