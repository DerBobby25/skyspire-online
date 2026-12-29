// The figures of the second raid, the Festering Deep: what became of the flock, and the Plague Shepherd who keeps it. Run with
// `node scripts/pixel/festering.mjs`; the strips land in src/assets/monsters/festering. With a file as argument, a
// contact sheet is written there for looking at.
import { mkdirSync } from 'node:fs';
import { build, motes, noise, ramp, shadow, spike, wave, weed } from './lib.mjs';

mkdirSync(new URL('../../src/assets/monsters/festering/', import.meta.url), { recursive: true });

const BARK = ramp('#140e14', '#342630', '#56444a', '#7e6a66', '#a8957e');
const PALE = ramp('#1c1814', '#4e463c', '#7a7060', '#a89c84', '#d4c8a8');
const CAP = ramp('#1a0620', '#380e40', '#5c1c5e', '#86307a', '#b85494');
const SICK = ramp('#101c04', '#2a4408', '#4e760c', '#86b01c', '#d8f050');
const FLESH = ramp('#14040a', '#2e0a14', '#52141e', '#7e2a2e', '#ac4a44');
const CHITIN = ramp('#08040c', '#1a0e22', '#2e1a38', '#482c52', '#6c4670');
const ROBE = ramp('#08080a', '#141a10', '#222c18', '#344022', '#4a5830');
const PUS = ramp('#2a2604', '#5a5408', '#94900e', '#ccd024', '#f4f880');
const BONE = ramp('#1c1814', '#6a604c', '#9c9074', '#cabf9c', '#f0e8c8');
const BRONZE = ramp('#1a1002', '#4a3408', '#785a14', '#a88424', '#dcb848');
const BLACK = ramp('#030304', '#0a060c', '#140c16', '#201420');
const GLOW = '#c8f040';

const sides = (draw) => [-1, 1].forEach(draw);

/** A small mushroom growing out of a body. */
function growth(c, x, y, s, lean = 0, cap = CAP) {
  c.tube([[x, y], [x, y - 4 * s], [x + lean * 0.6, y - 7 * s], [x + lean, y - 10 * s]], 2.2 * s, 1.4 * s, PALE);
  const hx = x + lean, hy = y - 10 * s;
  c.ellipse(hx, hy + s, 6 * s, 1.8 * s, SICK, { edge: false, flat: 0.6 });
  c.poly(Array.from({ length: 11 }, (_, i) => {
    const a = Math.PI + (i / 10) * Math.PI;
    return [hx + Math.cos(a) * 7.5 * s, hy + Math.sin(a) * 5.5 * s];
  }), cap, { round: 3 * s, tex: 0.7 });
  c.dot(hx - 3 * s, hy - 3 * s, '#d8f050');
  c.dot(hx + 2 * s, hy - 4 * s, '#d8f050');
}
/** A sore that glows. */
function sore(c, x, y, r, strength = 0.5) {
  c.ellipse(x, y, r + 1.6, r * 0.85 + 1.6, FLESH, { tex: 0.5 });
  c.ellipse(x, y, r, r * 0.85, PUS, { flat: 0.55, edge: false });
  c.dot(x - r * 0.4, y - r * 0.4, '#ffffff');
  c.glow(x, y, r * 2.6, GLOW, strength);
}
/** An eye with a slit. */
function eye(c, x, y, r) {
  c.ellipse(x, y, r, r * 0.85, PUS, { flat: 0.6 });
  c.ellipse(x, y, r * 0.2, r * 0.7, BLACK, { edge: false, flat: 0.1 });
  c.glow(x, y, r * 2.4, GLOW, 0.45);
  c.dot(x - r * 0.45, y - r * 0.4, '#ffffff');
}

// A man the cave has grown over: all shoulders and fists, the head sunk under a cap of fungus.
function brute(c, f) {
  const CX = 100, G = 158, b = Math.round(wave(f) * 2), s = wave(f, 1), puff = Math.max(0, wave(f, 2));
  shadow(c, CX, G, 66);
  c.glow(CX, 86 + b, 74, GLOW, 0.09);
  // Sacs on its back that swell and burst into spores.
  for (const [x, y, r] of [[-46, 56, 17], [42, 46, 20], [-16, 34, 14], [60, 72, 12]]) {
    c.ellipse(CX + x, y + b, r + puff * 2, r + puff * 2, FLESH, { tex: 0.9, grain: 3 });
    sore(c, CX + x, y - r * 0.35 + b, r * 0.38 + puff, 0.35 + puff * 0.3);
  }
  sides((d) => {
    c.tube([[CX + d * 14, 112 + b], [CX + d * 26, 126], [CX + d * 22, 142], [CX + d * 27, G - 5]], 12, 9, BARK, { tex: 1, grain: 3 });
    c.ellipse(CX + d * 29, G - 5, 15, 7, BARK, { tex: 0.8 });
    for (let i = -1; i <= 1; i++) spike(c, CX + d * 29 + i * 8, G - 3, 90 - i * 25, 6, 2.4, BONE);
  });
  // The trunk of it, split down the middle.
  c.ellipse(CX, 84 + b, 40, 36, BARK, { tex: 1.1, grain: 4 });
  c.ellipse(CX, 108 + b, 26, 16, BARK, { tex: 1, grain: 3, bias: -0.15 });
  c.poly([[CX - 3, 62 + b], [CX + 6, 76 + b], [CX - 1, 88 + b], [CX + 5, 104 + b], [CX - 7, 92 + b], [CX - 4, 78 + b], [CX - 8, 70 + b]], FLESH, { round: 3, tex: 0.5 });
  c.glow(CX - 1, 82 + b, 13 + s * 3, GLOW, 0.75);
  for (let i = 0; i < 5; i++) { c.line(CX - 9, 68 + i * 7 + b, CX - 3, 70 + i * 7 + b, '#d4c8a8'); c.line(CX + 8, 72 + i * 7 + b, CX + 2, 74 + i * 7 + b, '#d4c8a8'); }
  // Arms like roots, down to fists that drag.
  sides((d) => {
    const lift = Math.round(wave(f, d) * 3);
    c.tube([[CX + d * 32, 68 + b], [CX + d * 64, 70 + b], [CX + d * 70, 102 + lift], [CX + d * 66, 124 + lift]], 14, 10, BARK, { tex: 1.1, grain: 3 });
    c.ellipse(CX + d * 67, 136 + lift, 17, 15, BARK, { tex: 1, grain: 3 });
    for (let i = 0; i < 4; i++) c.tube([[CX + d * (56 + i * 7), 140 + lift], [CX + d * (58 + i * 8), 148 + lift], [CX + d * (60 + i * 8), 152 + lift], [CX + d * (58 + i * 8), G - 1]], 3.6, 1, BARK);
    c.ellipse(CX + d * 34, 64 + b, 17, 14, BARK, { tex: 0.9, seed: d + 4 });
    growth(c, CX + d * 40, 54 + b, 1.15, d * 4);
    growth(c, CX + d * 28, 53 + b, 0.7, d * 2);
    growth(c, CX + d * 70, 100 + lift, 0.65, d * 4);
    for (let i = 0; i < 3; i++) weed(c, CX + d * (48 + i * 9), 80 + i * 6 + b, 16 + noise(i, d + 3) * 14, f, i + d, SICK);
  });
  // The head, low between the shoulders, under its cap.
  c.ellipse(CX, 58 + b, 15, 14, PALE, { tex: 0.5 });
  sides((d) => eye(c, CX + d * 6, 57 + b, 3.4));
  c.poly([[CX - 9, 65 + b], [CX + 9, 65 + b], [CX + 6, 73 + b + Math.max(0, s) * 3], [CX - 6, 73 + b + Math.max(0, s) * 3]], BLACK, { round: 3 });
  for (let i = -2; i <= 2; i++) spike(c, CX + i * 3.4, 65 + b, 90, 4.5, 1.3, BONE);
  c.ellipse(CX, 48 + b, 30, 6, SICK, { flat: 0.55 });
  for (let i = -6; i <= 6; i++) c.line(CX, 43 + b, CX + i * 4.6, 50 + b, '#2a4408');
  c.poly(Array.from({ length: 17 }, (_, i) => {
    const a = Math.PI + (i / 16) * Math.PI;
    return [CX + Math.cos(a) * 33, 47 + b + Math.sin(a) * 23];
  }), CAP, { round: 10, tex: 0.9, grain: 4 });
  for (const [x, y, r] of [[-20, 37, 4], [-6, 29, 3], [12, 33, 5], [24, 42, 2.6], [-2, 40, 2]]) c.ellipse(CX + x, y + b, r, r * 0.7, SICK, { bias: 0.3 });
  for (const [x, len] of [[-28, 14], [-14, 9], [16, 12], [29, 17]]) { c.line(CX + x, 48 + b, CX + x, 48 + b + len, '#5c1c5e'); c.dot(CX + x, 49 + b + len, '#d8f050'); }
  motes(c, [[CX - 70, 62], [CX + 74, 56], [CX - 52, 26], [CX + 56, 20], [CX + 8, 16], [CX - 84, 108]], f, GLOW, '#f0ffa8');
}

// Low and long, on too many legs: most of it is mouth.
function crawler(c, f) {
  const CX = 100, G = 158, b = Math.round(wave(f) * 2), gape = 1 + wave(f, 1) * 0.16;
  shadow(c, CX, G, 84);
  // The segments of its back, rearing up behind the mouth.
  for (const [x, y, rx] of [[52, 56, 17], [32, 44, 22], [6, 42, 28], [-24, 50, 24], [-46, 64, 20]]) {
    const up = Math.round(wave(f, x / 20) * 2);
    c.ellipse(CX + x, y + up + 8, rx, rx * 0.86, CHITIN, { tex: 0.7, grain: 4 });
    c.tube([[CX + x - rx * 0.8, y + up + 6], [CX + x - rx * 0.3, y + up - rx * 0.55], [CX + x + rx * 0.3, y + up - rx * 0.55], [CX + x + rx * 0.8, y + up + 6]], 2, 2, FLESH);
    spike(c, CX + x, y + up - rx * 0.62, 270 + x * 0.6, rx * 0.8, 3.6, BONE);
    sore(c, CX + x + rx * 0.35, y + up + 6, 2.8, 0.35);
  }
  // Legs, three to a side, planted wide.
  sides((d) => {
    for (const [i, hip, knee, foot] of [[0, 34, 64, 74], [1, 30, 76, 90], [2, 20, 56, 56]]) {
      const step = Math.round(wave(f, i * 2 + d) * 3);
      const x = CX + d * knee, y = 70 + i * 14 + step;
      c.tube([[CX + d * hip, 98 + i * 6 + b], [CX + d * (hip + knee) / 2, y], [x, y], [x, y + 4]], 7, 4.5, CHITIN, { tex: 0.5 });
      c.ellipse(x, y + 4, 5.5, 5.5, FLESH);
      c.tube([[x, y + 4], [CX + d * (knee + foot) / 2 + d * 3, y + 30], [CX + d * foot, G - 16], [CX + d * foot, G]], 4.5, 1, CHITIN);
      spike(c, x + d * 2, y + 2, d > 0 ? 300 : 240, 10, 2.6, BONE);
    }
  });
  // The head: a ring of jaws.
  c.ellipse(CX, 104 + b, 42, 40, CHITIN, { tex: 0.9, grain: 4 });
  c.ellipse(CX, 108 + b, 33, 32 * gape, FLESH, { tex: 0.6 });
  c.ellipse(CX, 110 + b, 24, 23 * gape, BLACK);
  c.glow(CX, 112 + b, 16, GLOW, 0.55);
  c.ellipse(CX, 114 + b, 9, 7 * gape, PUS, { flat: 0.35, edge: false, alpha: 190 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, deg = (a * 180) / Math.PI;
    spike(c, CX + Math.cos(a) * 28, 109 + b + Math.sin(a) * 27 * gape, deg + 180, i % 2 ? 9 : 13, 3.2, BONE);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.2, deg = (a * 180) / Math.PI;
    spike(c, CX + Math.cos(a) * 17, 111 + b + Math.sin(a) * 16 * gape, deg + 180, 6, 1.8, BONE, { bias: -0.2 });
  }
  // The tongue, and what drools from the jaw.
  c.tube([[CX - 2, 122 + b], [CX + 4, 134 + b], [CX + 16 + wave(f) * 5, 138 + b], [CX + 20 + wave(f, 1) * 8, 150]], 6, 1.6, FLESH, { tex: 0.5 });
  for (const [x, len] of [[-22, 20], [-8, 12], [14, 24], [26, 14]]) { c.line(CX + x, 134 + b, CX + x, 134 + b + len * (0.6 + 0.4 * wave(f, x)), '#ccd024', 170); c.dot(CX + x, 135 + b + len * (0.6 + 0.4 * wave(f, x)), '#f4f880'); }
  // Two great pincers.
  sides((d) => {
    const snap = wave(f, 1) * 5;
    c.tube([[CX + d * 34, 118 + b], [CX + d * 56, 126 + b], [CX + d * 50, 144], [CX + d * (24 + snap), 147]], 7, 1, BONE, { tex: 0.5 });
    for (let i = 0; i < 3; i++) spike(c, CX + d * (46 - i * 7), 135 + i * 4, d > 0 ? 200 : 340, 6, 1.8, BONE);
  });
  // A cluster of eyes above.
  for (const [x, y, r] of [[-18, 72, 5], [-6, 66, 3.4], [8, 68, 6.4], [21, 75, 3.6], [-28, 82, 2.8]]) eye(c, CX + x, y + b, r);
  motes(c, [[CX - 88, 70], [CX + 90, 64], [CX - 70, 30], [CX + 78, 26], [CX, 14]], f, GLOW, '#f0ffa8');
}

// The one who prayed over the sick and stayed: tall, hooded, swinging a censer that breathes spores.
function priest(c, f) {
  const CX = 100, G = 158, b = Math.round(wave(f) * 2), s = wave(f, 1), swing = wave(f) * 12;
  shadow(c, CX, G, 50);
  c.glow(CX, 70 + b, 66, GLOW, 0.09);
  // The crook at its side, hung with a little bell.
  c.tube([[CX - 42, G], [CX - 46, 110], [CX - 40, 56 + b], [CX - 46, 22 + b]], 2.8, 2.4, BARK, { tex: 0.8 });
  c.tube([[CX - 46, 22 + b], [CX - 52, 2 + b], [CX - 70, 8 + b], [CX - 64, 26 + b]], 2.4, 1.6, BARK, { tex: 0.8 });
  c.line(CX - 64, 26 + b, CX - 64 + swing * 0.3, 34 + b, '#6a604c');
  c.poly([[CX - 68 + swing * 0.3, 34 + b], [CX - 60 + swing * 0.3, 34 + b], [CX - 57 + swing * 0.4, 46 + b], [CX - 71 + swing * 0.4, 46 + b]], BRONZE, { round: 4 });
  // The robe, torn at the hem and grown through.
  c.poly([[CX - 22, 48 + b], [CX + 22, 48 + b], [CX + 30, 90], [CX + 40, G - 6], [CX + 26, G - 14], [CX + 18, G], [CX + 6, G - 12], [CX - 6, G - 1], [CX - 18, G - 13], [CX - 28, G - 2], [CX - 40, G - 8], [CX - 29, 90]], ROBE, { round: 12, tex: 0.9, grain: 4 });
  for (const [x0, x1] of [[-14, -24], [-2, -6], [12, 18], [20, 32]]) c.line(CX + x0, 62 + b, CX + x1, G - 12, '#0a0e06', 220);
  // The ribs where the cloth has rotted away.
  c.poly([[CX - 12, 60 + b], [CX + 14, 60 + b], [CX + 9, 98 + b], [CX - 8, 96 + b]], BLACK, { round: 5 });
  for (let i = 0; i < 5; i++) sides((d) => c.tube([[CX, 66 + i * 6 + b], [CX + d * 7, 63 + i * 6 + b], [CX + d * 12, 68 + i * 6 + b], [CX + d * 8, 72 + i * 6 + b]], 1.6, 0.9, BONE));
  c.glow(CX + 1, 78 + b, 10 + s * 2, GLOW, 0.7);
  sore(c, CX + 1, 78 + b, 4, 0.4);
  // The stole, once white.
  sides((d) => {
    c.poly([[CX + d * 12, 50 + b], [CX + d * 19, 52 + b], [CX + d * 23, 124], [CX + d * 15, 128]], PALE, { round: 3, tex: 1, grain: 3, bias: -0.15 });
    for (let y = 68; y < 118; y += 14) { c.line(CX + d * 16, y, CX + d * 20, y + 1, '#5c1c5e'); c.line(CX + d * 18, y - 3, CX + d * 18, y + 4, '#5c1c5e'); }
    for (let i = 0; i < 3; i++) c.line(CX + d * (16 + i * 3), 127 - i, CX + d * (16 + i * 3), 134 + i * 2, '#7a7060');
  });
  // The hood, and under it no face: only gills and two lights.
  c.poly([[CX, 4 + b], [CX + 22, 18 + b], [CX + 28, 42 + b], [CX + 20, 58 + b], [CX - 20, 58 + b], [CX - 28, 42 + b], [CX - 22, 18 + b]], ROBE, { round: 12, tex: 0.8 });
  c.ellipse(CX, 36 + b, 16, 19, BLACK);
  for (let i = -5; i <= 5; i++) c.tube([[CX + i * 2.4, 40 + b], [CX + i * 2.8, 48 + b], [CX + i * 3 + wave(f, i), 56 + b], [CX + i * 3.2 + wave(f, i) * 2, 62 + b + (i % 2) * 4]], 1.4, 0.7, PALE);
  sides((d) => eye(c, CX + d * 6, 32 + b, 3.2));
  growth(c, CX + 16, 16 + b, 1.2, 6);
  growth(c, CX + 24, 30 + b, 0.8, 7);
  growth(c, CX - 14, 12 + b, 0.7, -4, SICK);
  growth(c, CX + 24, 60 + b, 0.9, 8);
  // Arms: one on the crook, the other swinging the censer.
  c.tube([[CX - 20, 56 + b], [CX - 34, 68 + b], [CX - 38, 82], [CX - 42, 88]], 7, 4, ROBE, { tex: 0.7 });
  c.ellipse(CX - 43, 89, 5, 5.5, PALE);
  for (let i = 0; i < 3; i++) c.line(CX - 47, 86 + i * 4, CX - 39, 87 + i * 4, '#1c1814');
  c.tube([[CX + 20, 56 + b], [CX + 40, 62 + b], [CX + 48, 76 + b], [CX + 52, 70 + b]], 7, 4, ROBE, { tex: 0.7 });
  c.ellipse(CX + 53, 68 + b, 5, 5, PALE);
  for (const a of [20, 55, 90]) spike(c, CX + 55, 69 + b, a, 9, 1.6, PALE);
  const bx = CX + 56 + swing, by = 116 - Math.abs(swing) * 0.3;
  for (const off of [-4, 4]) c.line(CX + 54, 72 + b, bx + off, by - 8, '#9c9074');
  c.ellipse(bx, by, 11, 10, BRONZE, { tex: 0.5 });
  c.poly([[bx - 9, by - 7], [bx + 9, by - 7], [bx + 4, by - 15], [bx - 4, by - 15]], BRONZE, { round: 3 });
  for (const off of [-5, 0, 5]) { c.ellipse(bx + off, by + 1, 1.6, 2.4, BLACK, { edge: false }); c.dot(bx + off, by + 1, '#f4f880'); }
  c.glow(bx, by, 18, GLOW, 0.5);
  // Its breath rises in coils.
  for (let i = 0; i < 9; i++) {
    const t = i / 9, x = bx + Math.sin(t * 7 + f * 1.6) * (4 + t * 10) - swing * t, y = by - 14 - t * 62;
    c.ellipse(x, y, 3 + t * 5, 2.4 + t * 4, SICK, { edge: false, alpha: Math.round(150 * (1 - t)) });
  }
  motes(c, [[CX - 24, 130], [CX + 30, 126], [CX - 72, 76], [CX + 78, 40], [CX + 24, 2], [CX - 30, 6]], f, GLOW, '#f0ffa8');
}

// What the others are born from: a swollen sac full of young, and above it the rest of a woman.
function mother(c, f) {
  const CX = 100, G = 158, b = Math.round(wave(f) * 2), s = wave(f, 1), swell = wave(f) * 1.6;
  shadow(c, CX, G, 82);
  c.glow(CX, 112, 80, GLOW, 0.1);
  // Thin wings, too small to lift her.
  sides((d) => {
    const flap = Math.round(wave(f * 2, d) * 4);
    for (const [ex, ey, k] of [[86, 14, 1], [74, 56, 0.8]]) {
      c.poly([[CX + d * 14, 56 + b], [CX + d * ex * 0.55, ey - 8 + flap], [CX + d * ex, ey + flap], [CX + d * ex * 0.8, ey + 20 * k + flap], [CX + d * ex * 0.4, ey + 30 * k + flap]], PALE, { round: 4, tex: 0.6, alpha: 110 });
      for (const [tx, ty] of [[ex, ey], [ex * 0.8, ey + 18 * k], [ex * 0.55, ey - 6]]) c.line(CX + d * 14, 56 + b, CX + d * tx, ty + flap, '#56444a', 210);
    }
  });
  // Her legs, spread around the weight.
  sides((d) => {
    for (const [i, knee, foot] of [[0, 62, 78], [1, 80, 92]]) {
      const step = Math.round(wave(f, i * 3 + d) * 2), x = CX + d * knee, y = 68 + i * 30 + step;
      c.tube([[CX + d * 24, 92 + i * 14 + b], [CX + d * (24 + knee) / 2, y - 4], [x, y], [x, y + 3]], 6, 4, CHITIN, { tex: 0.5 });
      c.ellipse(x, y + 3, 5, 5, FLESH);
      c.tube([[x, y + 3], [x + d * 10, y + 24], [CX + d * foot, G - 14], [CX + d * foot, G]], 4, 0.9, CHITIN);
      spike(c, x, y, d > 0 ? 305 : 235, 12, 2.4, BONE);
    }
  });
  // The sac.
  c.ellipse(CX, 120, 58 + swell, 37 - swell * 0.5, FLESH, { tex: 1, grain: 6 });
  c.ellipse(CX, 122, 50 + swell, 30, ramp('#2a0a14', '#5a1e22', '#8a3a30', '#b86a42', '#e0a868'), { tex: 0.9, grain: 7, edge: false, alpha: 200 });
  for (const [x, y, r, at] of [[-34, 116, 10, 0], [-10, 134, 9, 2], [16, 122, 12, 4], [38, 134, 8, 1], [-4, 108, 7, 3], [34, 108, 8, 5], [-36, 138, 7, 6]]) {
    const turn = wave(f, at) * 2;
    c.ellipse(CX + x, y, r, r, PUS, { tex: 0.4, alpha: 210 });
    c.tube([[CX + x - r * 0.4 + turn, y - r * 0.4], [CX + x + r * 0.4, y - r * 0.2], [CX + x + r * 0.3, y + r * 0.4], [CX + x - r * 0.2 - turn, y + r * 0.45]], r * 0.28, r * 0.1, BLACK);
    c.dot(CX + x - r * 0.5, y - r * 0.55, '#ffffff');
    c.glow(CX + x, y, r * 1.7, GLOW, 0.28);
  }
  for (const [a, m, z] of [[[-52, 108], [-30, 96], [-6, 100]], [[50, 106], [30, 94], [8, 98]], [[-48, 134], [-24, 148], [2, 154]], [[52, 130], [30, 146], [10, 152]]]) c.tube([[CX + a[0], a[1]], [CX + m[0], m[1]], [CX + m[0] * 0.6, m[1]], [CX + z[0], z[1]]], 2.2, 0.8, CAP);
  // Young that have got out already.
  for (const [x, y, d] of [[-66, 152, -1], [70, 154, 1], [-44, 156, 1]]) {
    const hop = Math.round(Math.max(0, wave(f * 2, x)) * 3);
    c.ellipse(CX + x, y - hop, 6, 4, PUS, { tex: 0.5 });
    c.ellipse(CX + x + d * 5, y - 2 - hop, 3, 2.8, CHITIN);
    c.dot(CX + x + d * 6, y - 3 - hop, '#ff5040');
    for (const off of [-3, 0, 3]) c.line(CX + x + off, y + 2 - hop, CX + x + off * 1.7, y + 6 - hop, '#2e1a38');
  }
  // The torso that rises from it.
  c.tube([[CX, 98], [CX - 2, 84 + b], [CX + 2, 70 + b], [CX, 58 + b]], 13, 10, CHITIN, { tex: 0.6 });
  for (let i = 0; i < 4; i++) c.tube([[CX - 11, 70 + i * 8 + b], [CX - 5, 74 + i * 8 + b], [CX + 5, 74 + i * 8 + b], [CX + 11, 70 + i * 8 + b]], 1.6, 1.6, FLESH);
  sides((d) => {
    c.tube([[CX + d * 9, 62 + b], [CX + d * 32, 66 + b], [CX + d * 40, 86 + b], [CX + d * 30, 94 + b + s * 2]], 5, 3, PALE, { tex: 0.5 });
    for (const a of [60, 95, 130]) spike(c, CX + d * 30, 94 + b + s * 2, d > 0 ? a : 180 - a, 10, 1.7, BONE);
  });
  // Her head: the hair still on it, the jaws no longer hers.
  for (let i = 0; i < 11; i++) weed(c, CX - 15 + i * 3, 34 + b, 26 + noise(i, 7) * 20, f, i, BARK);
  c.ellipse(CX, 40 + b, 13, 15, PALE, { tex: 0.4 });
  sides((d) => {
    eye(c, CX + d * 5.5, 38 + b, 3.6);
    eye(c, CX + d * 9, 31 + b, 2);
    c.tube([[CX + d * 7, 49 + b], [CX + d * 13, 56 + b], [CX + d * 10, 63 + b], [CX + d * (3 + Math.max(0, s) * 3), 62 + b]], 2.8, 0.7, CHITIN);
    c.tube([[CX + d * 5, 27 + b], [CX + d * 14, 12 + b], [CX + d * 26, 8 + b], [CX + d * 30, 18 + b + wave(f, d) * 3]], 1.8, 0.6, CHITIN);
  });
  c.ellipse(CX, 50 + b, 4.6, 3 + Math.max(0, s) * 2, BLACK);
  // A crown of what grows on her.
  growth(c, CX, 27 + b, 0.9, 1);
  growth(c, CX - 9, 29 + b, 0.6, -4);
  growth(c, CX + 9, 29 + b, 0.6, 4);
  motes(c, [[CX - 86, 90], [CX + 90, 96], [CX - 46, 20], [CX + 50, 16], [CX - 20, 78], [CX + 24, 74]], f, GLOW, '#f0ffa8');
}

// The Plague Shepherd, who promised to lose none of them. Three shapes: the keeper in hat and coat; then the cave
// breaks out of his back; at last there is more of the cave than of him. The light in him changes with each.
const LIGHTS = [
  { glow: '#c8f040', body: SICK },
  { glow: '#e050c8', body: ramp('#2a0420', '#5c0c46', '#9c1c74', '#e050b0', '#ffc0ec') },
  { glow: '#ff7a28', body: ramp('#3a0e02', '#7a2604', '#c8500c', '#ff9a30', '#ffe8b0') },
];
const COAT = ramp('#0a0806', '#1c160f', '#322818', '#4c3e26', '#6c5a3a');
const HAT = ramp('#050403', '#110d09', '#201a12', '#33291c', '#4a3c2a');
const HORN = ramp('#140e08', '#3a2c18', '#66502c', '#968050', '#c8b888');

/** `mood` is what he does besides standing: 'sing' his lullaby, or 'hush' whom his blow has found. */
function shepherd(c, f, rage = 0, mood = null) {
  const sing = mood === 'sing', hush = mood === 'hush';
  const { glow, body } = LIGHTS[rage];
  // It is measured in 300 by 212 and reaches beyond: the frame is that much larger.
  c.dx = 20;
  c.dy = 36;
  const CX = 150, G = 200, s = wave(f, 1), swing = wave(f) * (5 + rage * 5);
  // Singing and hushing, he holds almost still and only sways.
  const b = mood ? Math.round(wave(f)) : Math.round(wave(f) * (2 + rage));
  const tilt = sing ? 0.2 * wave(f) + (rage === 1 ? 0.22 : 0) : hush ? 0.24 : 0;
  const light = (x, y, r, k = 0.5) => c.glow(x, y, r, glow, k);
  const pustule = (x, y, r) => {
    c.ellipse(x, y, r + 1.6, r * 0.85 + 1.6, FLESH, { tex: 0.5 });
    c.ellipse(x, y, r, r * 0.85, body, { flat: 0.55, edge: false });
    c.dot(x - r * 0.4, y - r * 0.4, '#ffffff');
    light(x, y, r * 2.4, 0.4);
  };
  const look = (x, y, r) => {
    c.ellipse(x, y, r, r * 0.85, body, { flat: 0.65 });
    c.ellipse(x, y, r * 0.2, r * 0.7, BLACK, { edge: false, flat: 0.1 });
    light(x, y, r * 2.6, 0.5);
  };
  shadow(c, CX, G, 70 + rage * 30);
  for (let i = 1; i <= 8; i++) light(CX, 104 + b, i * (11 + rage * 2), 0.028 + rage * 0.008);

  if (rage === 2) {
    // Wings of fungus, veined like lungs.
    sides((d) => {
      const up = wave(f, d) * 5;
      const edge = [[18, 70], [52, 20], [96, -8], [146, -18], [132, 12], [152, 40], [120, 44], [134, 84], [96, 74], [100, 118], [56, 100], [26, 120]];
      c.poly(edge.map(([x, y]) => [CX + d * x, y + b + (x / 150) * up]), CAP, { round: 12, tex: 1.1, grain: 6, bias: -0.1 });
      for (const [x, y] of [[146, -18], [152, 40], [134, 84], [100, 118]]) c.tube([[CX + d * 18, 76 + b], [CX + d * x * 0.4, y * 0.4 + 30 + b], [CX + d * x * 0.7, y * 0.7 + 14 + b], [CX + d * x, y + b + (x / 150) * up]], 4.5, 0.8, FLESH, { tex: 0.6 });
      for (const [x, y, r] of [[78, 26, 5], [112, 6, 4], [108, 54, 4.5], [70, 76, 3.5], [128, 30, 3]]) pustule(CX + d * x, y + b + (x / 150) * up, r);
    });
  }
  if (rage > 0) {
    // What grows from his back.
    for (const [x, y, rx, lean] of [[-58, 52, 26, -14], [62, 40, 30, 16], [-34, 22, 17, -8], [38, 16, 14, 8]]) {
      const hx = CX + x + wave(f, x) * 2, hy = y + b - rage * 4;
      c.tube([[CX + x * 0.3, 100 + b], [CX + x * 0.6, 80 + b], [hx - lean, hy + 26], [hx, hy]], rx * 0.3, rx * 0.16, PALE, { tex: 0.8 });
      c.ellipse(hx, hy + 2, rx * 0.86, rx * 0.2, body, { edge: false, flat: 0.55 });
      c.poly(Array.from({ length: 15 }, (_, i) => {
        const a = Math.PI + (i / 14) * Math.PI;
        return [hx + Math.cos(a) * rx, hy + Math.sin(a) * rx * 0.66];
      }), CAP, { round: rx * 0.3, tex: 0.9, grain: 4 });
      for (let i = 0; i < 4; i++) c.ellipse(hx + (noise(i, x) - 0.5) * rx * 1.4, hy - rx * (0.15 + noise(i, y) * 0.35), 1.8 + noise(i, 3) * 2, 1.4 + noise(i, 3), body, { bias: 0.3 });
      for (const k of [-0.7, 0.2, 0.8]) { c.line(hx + k * rx, hy + 2, hx + k * rx, hy + 12 + noise(k, x) * 8, '#5c1c5e'); c.dot(hx + k * rx, hy + 13 + noise(k, x) * 8, '#f4f880'); }
      light(hx, hy + 4, rx * 0.8, 0.25);
    }
  }

  // Legs, or what the coat leaves of them.
  if (rage < 2) sides((d) => {
    c.tube([[CX + d * 10, 140 + b], [CX + d * 16, 162], [CX + d * 14, 178], [CX + d * 18, G - 6]], 8, 6, BARK, { tex: 0.8 });
    c.ellipse(CX + d * 22, G - 4, 13, 5.5, HAT, { tex: 0.6 });
  });
  else for (const [x, k] of [[-84, 1], [-54, 2], [-26, 3], [20, 4], [50, 5], [88, 6]]) {
    c.tube([[CX + x * 0.24, 132 + b], [CX + x * 0.6, 150], [CX + x * 0.8 + wave(f, k) * 6, 184], [CX + x + wave(f, k) * 4, G]], 11, 2.6, k % 2 ? FLESH : CAP, { tex: 0.8 });
    pustule(CX + x * 0.66, 162 + (k % 3) * 8, 3);
  }

  // The long coat, torn further with each shape.
  const hem = rage < 2 ? 184 : 160;
  c.poly([[CX - 30, 68 + b], [CX + 30, 68 + b], [CX + 36, 112], [CX + 54, hem], [CX + 40, hem - 14], [CX + 30, hem + 6], [CX + 16, hem - 10], [CX + 4, hem + 3], [CX - 10, hem - 13], [CX - 24, hem + 5], [CX - 38, hem - 11], [CX - 52, hem - 2], [CX - 36, 112]], COAT, { round: 14, tex: 1, grain: 5 });
  for (const [x0, x1] of [[-18, -34], [-6, -12], [14, 22], [26, 42]]) c.line(CX + x0, 92 + b, CX + x1, hem - 14, '#0a0806', 230);
  for (const [x, y] of [[-30, 140], [28, 126], [-14, 166]]) {
    if (y > hem - 8) continue;
    c.poly([[CX + x - 7, y - 6], [CX + x + 8, y - 7], [CX + x + 7, y + 6], [CX + x - 6, y + 7]], ramp('#1a140c', '#3a2c1a', '#5a4628'), { round: 3, tex: 0.9 });
    for (let i = -6; i <= 6; i += 4) c.line(CX + x + i, y - 9, CX + x + i + 1, y - 5, '#a89c84');
  }
  // The chest: buttoned, then burst, then a hollow with something asleep in it.
  if (rage === 0) {
    for (let y = 82; y < 140; y += 11) c.ellipse(CX, y + b, 2, 2, HORN, { bias: 0.2 });
    c.glow(CX, 90 + b, 9, glow, 0.35);
  } else {
    const wide = 12 + rage * 7;
    c.ellipse(CX, 106 + b, wide + 3, wide * 1.45 + 3, FLESH, { tex: 0.8 });
    c.ellipse(CX, 106 + b, wide, wide * 1.45, BLACK);
    c.ellipse(CX, 108 + b + s * 1.5, wide * 0.6, wide * 0.82, body, { tex: 0.7, flat: 0.4 });
    c.ellipse(CX + 2, 111 + b + s * 1.5, wide * 0.24, wide * 0.42, BLACK, { edge: false, alpha: 170 });
    light(CX, 108 + b, wide * 2.2, 0.45);
    sides((d) => { for (let i = 0; i < 4; i++) c.tube([[CX + d * (wide + 4), 88 + i * 12 + b], [CX + d * wide * 0.9, 84 + i * 12 + b], [CX + d * wide * 0.5, 90 + i * 12 + b], [CX + d * 3, 96 + i * 11 + b]], 3, 0.8, BONE); });
  }
  // A rope for a belt, and on it the things of those he lost.
  c.tube([[CX - 36, 132 + b], [CX - 14, 140 + b], [CX + 14, 140 + b], [CX + 36, 132 + b]], 2.6, 2.6, HORN, { tex: 0.9 });
  for (const [x, k] of [[-28, 0], [-18, 1], [19, 2], [29, 3]]) {
    const y = 148 + b + (k % 2) * 6, sway = wave(f, k) * 2;
    c.line(CX + x, 136 + b, CX + x + sway, y, '#6a604c');
    c.poly([[CX + x - 3 + sway, y], [CX + x + 3 + sway, y], [CX + x + 5 + sway, y + 8], [CX + x - 5 + sway, y + 8]], BRONZE, { round: 2 });
  }
  // A mantle of fleece, matted and grey.
  for (let i = 0; i <= 14; i++) {
    const x = -46 + i * 6.6;
    c.ellipse(CX + x, 72 + b + Math.abs(x) * 0.24, 9, 8 + noise(i, 9) * 3, PALE, { tex: 1.2, grain: 2, seed: i, bias: -0.14 });
  }

  // The arm with the crook.
  // While he sings, the crook rings its bell.
  const lift = sing ? Math.round(wave(f * 2) * 4) : Math.round(wave(f) * 3);
  c.tube([[CX - 36, 76 + b], [CX - 60, 84 + b], [CX - 74, 108], [CX - 82, 112 + lift]], 10, 6, COAT, { tex: 0.9 });
  c.tube([[CX - 76, G], [CX - 92, 140], [CX - 78, 84 + lift], [CX - 90, 24 + lift]], 4, 3.4, HORN, { tex: 0.9 });
  c.tube([[CX - 90, 24 + lift], [CX - 98, -6 + lift], [CX - 134, 0 + lift], [CX - 124, 32 + lift]], 3.4, 2.2, HORN, { tex: 0.9 });
  c.tube([[CX - 124, 32 + lift], [CX - 118, 42 + lift], [CX - 108, 36 + lift], [CX - 111, 28 + lift]], 2.2, 1.2, HORN);
  c.line(CX - 124, 34 + lift, CX - 124 + swing, 52 + lift, '#6a604c');
  const bx = CX - 124 + swing * (sing ? 1.8 : 1);
  c.poly([[bx - 7, 52 + lift], [bx + 7, 52 + lift], [bx + 10, 64 + lift], [bx + 14, 72 + lift], [bx - 14, 72 + lift], [bx - 10, 64 + lift]], BRONZE, { round: 6, tex: 0.5 });
  c.ellipse(bx, 73 + lift, 9, 2, BLACK);
  c.ellipse(bx + swing * 0.3, 76 + lift, 2.6, 3, HORN);
  light(bx, 70 + lift, 14, 0.4);
  c.ellipse(CX - 82, 112 + lift, 8, 8, PALE, { tex: 0.5 });
  for (let i = 0; i < 4; i++) c.tube([[CX - 90, 106 + i * 4 + lift], [CX - 84, 105 + i * 4 + lift], [CX - 78, 106 + i * 4 + lift], [CX - 73, 108 + i * 4 + lift]], 2.2, 1.6, PALE);
  // The other arm: a lantern at first, then claws.
  /** His hand held out to whoever stands before him, palm up: come home. */
  const offered = (colors) => {
    const up = wave(f) * 4;
    c.tube([[CX + 34, 76 + b], [CX + 62, 100 + b], [CX + 58, 122 + up], [CX + 46, 124 + up]], 10, 6, colors, { tex: 0.9 });
    c.ellipse(CX + 40, 126 + up, 11, 7, PALE, { tex: 0.5 });
    for (let i = 0; i < 4; i++) c.tube([[CX + 36 + i * 4, 128 + up], [CX + 28 + i * 6, 134 + up], [CX + 24 + i * 7, 133 + up], [CX + 22 + i * 8, 127 + up - (i % 2) * 2]], 2.6, 1.1, PALE);
    light(CX + 36, 116 + up, 16, 0.4);
    c.ellipse(CX + 36, 116 + up, 3, 3, body, { flat: 0.8, edge: false });
  };
  if (hush) {
    // Drawn after the head: it lies before the face.
  } else if (sing && rage < 2) {
    offered(rage === 0 ? COAT : BARK);
  } else if (rage === 0) {
    c.tube([[CX + 36, 76 + b], [CX + 58, 88 + b], [CX + 66, 106], [CX + 70, 108 + b]], 10, 6, COAT, { tex: 0.9 });
    c.ellipse(CX + 71, 110 + b, 7, 7, PALE);
    const lx = CX + 71 + swing * 0.8;
    c.line(CX + 71, 114 + b, lx, 128 + b, '#9c9074');
    c.poly([[lx - 11, 130 + b], [lx + 11, 130 + b], [lx + 9, 158 + b], [lx - 9, 158 + b]], BRONZE, { round: 4, tex: 0.4 });
    c.ellipse(lx, 144 + b, 6.5, 11, body, { flat: 0.6, edge: false });
    c.poly([[lx - 8, 130 + b], [lx + 8, 130 + b], [lx, 120 + b]], BRONZE, { round: 3 });
    for (const off of [-4, 4]) c.line(lx + off, 132 + b, lx + off, 156 + b, '#1a1002');
    light(lx, 144 + b, 34, 0.45);
  } else {
    sides((d) => {
      if (d < 0 && rage === 1) return;
      // Singing with all his voices, he spreads both arms wide.
      const up = Math.round(wave(f, d + 2) * 4), y = rage === 2 ? (sing ? -44 : -10) : 0;
      c.tube([[CX + d * 34, 82 + b], [CX + d * 70, 70 + b + y], [CX + d * 90, 98 + up + y], [CX + d * 98, 112 + up + y]], 10, 5, BARK, { tex: 1 });
      c.ellipse(CX + d * 99, 115 + up + y, 9, 8, BARK, { tex: 0.8 });
      for (const [a, len] of [[20, 26], [50, 34], [82, 36], [115, 28]]) spike(c, CX + d * 99, 117 + up + y, d > 0 ? a : 180 - a, len, 3.4, BONE);
      pustule(CX + d * 74, 80 + b + y, 5);
      for (let i = 0; i < 3; i++) weed(c, CX + d * (58 + i * 12), 84 + i * 5 + b + y, 18 + noise(i, d + 5) * 18, f, i + d, SICK);
    });
  }

  // The head: a pale long face like a ewe's skull under a wide hat.
  if (mood) c.turn = [CX, 78 + b, tilt];
  if (rage > 0) sides((d) => {
    // Horns curl out from under the brim.
    const k = rage === 2 ? 1.3 : 1;
    c.tube([[CX + d * 14, 46 + b], [CX + d * 48 * k, 30 + b], [CX + d * 58 * k, 70 + b], [CX + d * 34 * k, 70 + b]], 7 * k, 1.6, HORN, { tex: 1.1, grain: 2 });
    for (let i = 1; i < 6; i++) c.line(CX + d * (16 + i * 6 * k), 40 + b - i, CX + d * (18 + i * 6 * k), 48 + b + i, '#140e08', 170);
  });
  const jaw = sing ? 5 + Math.abs(wave(f * 2)) * 6 : hush ? 0 : Math.max(0, s) * (rage * 2.5);
  c.poly([[CX - 14, 40 + b], [CX + 14, 40 + b], [CX + 12, 62 + b], [CX + 7, 76 + b], [CX - 7, 76 + b], [CX - 12, 62 + b]], BONE, { round: 7, tex: 0.5, grain: 3 });
  c.poly([[CX - 7, 74 + b], [CX + 7, 74 + b], [CX + 5, 82 + b + jaw], [CX - 5, 82 + b + jaw]], BONE, { round: 3, bias: -0.14 });
  if (jaw > 3) {
    c.poly([[CX - 6, 73 + b], [CX + 6, 73 + b], [CX + 4, 76 + b + jaw * 0.85], [CX - 4, 76 + b + jaw * 0.85]], BLACK, { round: 2 });
    light(CX, 75 + b + jaw * 0.45, 5 + jaw * 0.4, 0.8);
  }
  for (let i = -2; i <= 2; i++) spike(c, CX + i * 2.6, 74 + b, 90, 4, 1.1, BONE);
  sides((d) => {
    c.ellipse(CX + d * 7, 52 + b, 4.8, 4, BLACK);
    // Lost in his song he closes them, until there is nothing left of him that could.
    if (sing && rage < 2) c.tube([[CX + d * 3, 51 + b], [CX + d * 5, 54 + b], [CX + d * 9, 54 + b], [CX + d * 11, 51 + b]], 0.9, 0.9, PALE);
    else {
      c.ellipse(CX + d * 7, 52 + b, 2, 2, body, { flat: 0.9, edge: false });
      light(CX + d * 7, 52 + b, 8 + rage * 2, 0.75);
    }
    c.line(CX + d * 2, 66 + b, CX + d * 3.5, 70 + b, '#1c1814');
  });
  c.line(CX + 4, 42 + b, CX + 7, 47 + b, '#1c1814'); c.line(CX + 7, 47 + b, CX + 5, 50 + b, '#1c1814');
  if (rage === 2) { look(CX, 43 + b, 4.6); for (const [x, y] of [[-22, 90], [24, 86], [-44, 104], [46, 100], [0, 148]]) look(CX + x, y + b, 3.4); }
  // Thin hair and the hat: whole, then torn, then only a ring of it.
  sides((d) => { for (let i = 0; i < 4; i++) weed(c, CX + d * (13 + i * 2.6), 40 + b, 30 + noise(i, d + 2) * 20, f, i * d, PALE); });
  const tip = rage === 0 ? 0 : -3;
  // The brim as a shape of corners, so that it tilts with the head.
  c.poly(Array.from({ length: 24 }, (_, i) => [CX + Math.cos((i / 24) * Math.PI * 2) * (42 - rage * 3), 39 + b + tip + Math.sin((i / 24) * Math.PI * 2) * 7]), HAT, { round: 5, tex: 0.8 });
  c.poly([[CX - 19, 38 + b + tip], [CX - 14, 16 + b + tip], [CX - 3, 9 + b + tip], [CX + 13, 14 + b + tip], [CX + 19, 38 + b + tip]], HAT, { round: 8, tex: 0.8 });
  c.tube([[CX - 18, 34 + b + tip], [CX - 6, 37 + b + tip], [CX + 6, 37 + b + tip], [CX + 18, 34 + b + tip]], 2.4, 2.4, HORN);
  if (rage > 0) {
    c.poly([[CX + 4, 12 + b + tip], [CX + 10, 22 + b + tip], [CX + 3, 27 + b + tip], [CX + 8, 33 + b + tip], [CX - 2, 24 + b + tip]], BLACK, { round: 2 });
    for (const x of [-30, 28]) c.poly([[CX + x - 5, 40 + b + tip], [CX + x + 5, 41 + b + tip], [CX + x + 1, 50 + b + tip]], HAT, { round: 2 });
  }
  if (rage === 2) sides((d) => { for (const [x, y, a] of [[10, 14, 290], [20, 26, 320]]) spike(c, CX + d * x, y + b, d > 0 ? a : 180 - a + 360, 22, 3.6, HORN); });

  c.turn = null;
  if (hush) {
    // One long finger laid to where his lips would be.
    c.tube([[CX + 36, 76 + b], [CX + 62, 98 + b], [CX + 46, 118], [CX + 24, 104 + b]], 10, 6, rage ? BARK : COAT, { tex: 0.9 });
    c.ellipse(CX + 16, 94 + b, 9, 9, PALE, { tex: 0.5 });
    for (let i = 0; i < 3; i++) c.tube([[CX + 12, 92 + i * 4 + b], [CX + 6, 93 + i * 4 + b], [CX + 6, 97 + i * 4 + b], [CX + 12, 98 + i * 4 + b]], 2.2, 1.4, PALE);
    c.tube([[CX + 14, 90 + b], [CX + 8, 82 + b], [CX + 3, 74 + b], [CX + 1, 60 + b]], 3.4, 1.8, PALE, { tex: 0.4 });
  }
  if (sing) {
    // The notes of it drift up, more of them the more of him sings.
    for (let i = 0; i < 4 + rage * 3; i++) {
      const t = (f / 4 + noise(i, 12)) % 1, d = i % 2 ? 1 : -1;
      const x = CX + d * (26 + t * 66 + noise(i, 13) * 30), y = 74 - t * 74 + Math.sin(t * 9 + i) * 5;
      light(x, y, 7, 0.5 * (1 - t));
      c.ellipse(x, y, 3, 2.2, body, { flat: 0.7, edge: false });
      c.line(x + 2.4, y, x + 2.4, y - 9, '#fff6c8', Math.round(255 * (1 - t * 0.6)));
      c.line(x + 2.4, y - 9, x + 6, y - 6, '#fff6c8', Math.round(255 * (1 - t * 0.6)));
    }
  }
  // His flock: little ones spun in, which he keeps close.
  for (const [x, y, k] of rage < 2 ? [[-44, G - 9, 1], [96, G - 12, 1.3], [118, G - 7, 0.8]] : [[-112, G - 10, 1.1], [112, G - 12, 1.3]]) {
    const wriggle = Math.max(0, wave(f * 2, x)) * 1.5;
    c.ellipse(CX + x, y - wriggle, 7 * k, 11 * k, PALE, { tex: 0.9, grain: 2, seed: x });
    for (let i = -2; i <= 2; i++) c.line(CX + x - 7 * k, y + i * 4 * k - wriggle, CX + x + 7 * k, y + i * 4 * k - 3 - wriggle, '#d4c8a8', 130);
    light(CX + x, y - wriggle, 12 * k, 0.22);
  }
  motes(c, [[CX - 132, 96], [CX + 136, 92], [CX - 110, 150], [CX - 56, 6], [CX + 62, 2], [CX + 128, 24], [CX - 140, 40], [CX + 70, 150], [CX - 20, -14], [CX + 106, 66]], f, glow, '#fff6c8');
}

build('festering', [['brute', brute, 200, 168], ['crawler', crawler, 200, 168], ['priest', priest, 200, 168], ['mother', mother, 200, 168],
  ...['', '2', '3'].map((n, rage) => [`shepherd${n}`, (c, f) => shepherd(c, f, rage), 340, 248]),
  ...['sing', 'hush'].flatMap((mood) => ['', '2', '3'].map((n, rage) => [`shepherd${n}${mood}`, (c, f) => shepherd(c, f, rage, mood), 340, 248]))], 4 / 3);
