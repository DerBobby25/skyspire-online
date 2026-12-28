// The monsters of the Astral Throne (floors 91 to 100) and Aethon, who waits at the top.
// Run with `node scripts/pixel/astral.mjs [preview.png]`.
import { bolt, build, crystal, dome, gear, motes, plume, ramp, shadow, spike, wave, pose, Canvas, wing } from './lib.mjs';

const LIGHT = ramp('#3a2810', '#a8884c', '#d0b470', '#f0dc9c', '#fff4cc', '#ffffff');
const GOLD = ramp('#2a1800', '#7a5006', '#b88410', '#eab82c', '#ffe880', '#fffce0');
const VOID = ramp('#04020c', '#0e0828', '#1c1250', '#32207c', '#5438ac', '#8c70e0');
const NIGHT = ramp('#020106', '#08051a', '#120c30', '#1e1448');
const STAR = ramp('#0c2450', '#1c5cb0', '#38a0e8', '#80d8ff', '#d0f8ff', '#ffffff');
const ROSE = ramp('#28041c', '#7a1054', '#b82c80', '#ec5cb0', '#ffa8dc');
const STONE = ramp('#0e0c22', '#2a2850', '#444478', '#6668a0', '#9498c8', '#ccd0ec');
const PALE = ramp('#2c2840', '#8884a8', '#b4b0cc', '#dcd8ec', '#fbf9ff');

const stars = (c, spots, f) => spots.forEach(([x, y], i) => {
  const big = (f + i) % 4 < 2 ? 3 : 1;
  c.glow(x, y, 4, '#ffe9a0', 0.4);
  for (let d = -big; d <= big; d++) { c.dot(x + d, y, '#fff4cc'); c.dot(x, y + d, '#fff4cc'); }
  c.dot(x, y, '#ffffff');
});
const halo = (c, x, y, rx, ry, colors = GOLD) => {
  for (let a = 0; a < 360; a += 5) c.ellipse(x + Math.cos((a * Math.PI) / 180) * rx, y + Math.sin((a * Math.PI) / 180) * ry, 1.8, 1.8, colors, { edge: false });
};

/** A herald of the dawn: wings, a mask and no face behind it. */
function seraph(c, f) {
  const flap = pose([10, 2, -8, 2], f), y = 62 - Math.round(flap * 0.25);
  shadow(c, 64, 122, 24);
  c.glow(64, y, 58, '#ffe890', 0.28);
  for (const dir of [-1, 1]) {
    plume(c, 64 + dir * 8, y - 2, dir, 42, flap, LIGHT, PALE);
    plume(c, 64 + dir * 8, y + 16, dir, 28, -flap * 0.6, PALE, LIGHT);
  }
  c.poly([[55, y - 4], [73, y - 4], [82, y + 34], [72, y + 30], [68, y + 48 + wave(f) * 3], [64, y + 32], [58, y + 44 - wave(f) * 3], [54, y + 30], [46, y + 34]], LIGHT, { round: 9 });
  c.poly([[60, y + 2], [68, y + 2], [70, y + 30], [64, y + 38], [58, y + 30]], GOLD, { round: 4 });
  c.ellipse(64, y + 10, 4, 5, STAR); c.glow(64, y + 10, 11, '#80d8ff', 0.7);
  c.ellipse(64, y - 16, 12, 14, PALE, { bias: 0.1 });
  c.poly([[52, y - 20], [64, y - 24], [76, y - 20], [72, y - 11], [64, y - 9], [56, y - 11]], GOLD, { round: 4 });
  for (const x of [58, 70]) { c.glow(x, y - 16, 5, '#80d8ff', 0.8); c.ellipse(x, y - 16, 2.6, Math.floor(f) === 3 ? 0.7 : 1.8, STAR, { edge: false, bias: 0.3 }); }
  for (const a of [230, 250, 270, 290, 310]) spike(c, 64 + (a - 270) * 0.2, y - 27, a, a === 270 ? 14 : 9, 2.6, GOLD);
  halo(c, 64, y - 38, 17, 5);
  stars(c, [[14, 24], [112, 30], [22, 104], [108, 100]], f);
}

/** A wraith full of night sky. */
function wraith(c, f) {
  const lift = Math.round(wave(f) * 4), y = 56 + lift, s = wave(f, 1);
  shadow(c, 64, 122, 26);
  c.glow(64, y + 8, 58, '#7050e0', 0.25);
  c.poly([[64, y - 30], [84, y - 18], [90, y + 14], [104 + s * 4, y + 44], [88, y + 38], [86 - s * 5, y + 62], [72, y + 44], [64 + s * 6, y + 64], [56, y + 44], [42 + s * 5, y + 60], [40, y + 38], [24 - s * 4, y + 44], [38, y + 14], [44, y - 18]], VOID, { round: 20, tex: 0.8, grain: 7 });
  for (let i = 0; i < 24; i++) {
    const x = 44 + ((i * 29) % 40), yy = y - 6 + ((i * 17) % 46);
    if ((i + Math.floor(f)) % 4) c.dot(x, yy, i % 5 ? '#d0f8ff' : '#ffe880');
  }
  c.ellipse(64, y - 6, 17, 19, NIGHT, { flat: 0.3 });
  for (const x of [57, 71]) { c.glow(x, y - 8, 8, '#80d8ff', 0.8); c.eye(x, y - 8, 4, '#d0f8ff', { pupil: false, shut: Math.floor(f) === 3 }); }
  for (const [x, a] of [[44, 225], [84, 315]]) spike(c, x, y - 16, a, 18, 5, VOID, { bias: 0.15 });
  for (const dir of [-1, 1]) {
    const hy = y + 20 + wave(f, dir * 1.7) * 5;
    c.tube([[64 + dir * 20, y + 8], [64 + dir * 38, y + 8], [64 + dir * 40, y + 20], [64 + dir * 48, hy]], 7.5, 3, VOID, { tex: 0.6 });
    for (const a of [10, 40, 70]) spike(c, 64 + dir * 48, hy, dir > 0 ? a : 180 - a, 14, 2.2, PALE);
  }
  c.ellipse(64, y + 20, 5, 6, ROSE); c.glow(64, y + 20, 13, '#ff60c0', 0.6);
  halo(c, 64, y - 38, 15, 4, STONE);
  stars(c, [[16, 30], [110, 22], [14, 96], [114, 92], [96, 56]], f);
}

/** An eye from between the stars, ringed by lesser ones. */
function watcher(c, f) {
  const lift = Math.round(wave(f) * 3), y = 60 + lift, look = pose([-3, 0, 3, 0], f);
  shadow(c, 64, 122, 28);
  c.glow(64, y, 60, '#b060ff', 0.25);
  for (let i = 0; i < 6; i++) {
    const a = 0.5 + (i / 6) * 6.283, k = wave(f, i * 1.3) * 6;
    c.tube([[64 + Math.cos(a) * 22, y + Math.sin(a) * 20], [64 + Math.cos(a) * 40 - Math.sin(a) * k, y + Math.sin(a) * 38 + Math.cos(a) * k], [64 + Math.cos(a) * 46 + Math.sin(a) * k, y + Math.sin(a) * 44 - Math.cos(a) * k], [64 + Math.cos(a) * 56, y + Math.sin(a) * 52]], 8, 0.8, VOID, { tex: 0.6 });
  }
  c.ellipse(64, y, 34, 32, VOID, { tex: 0.7, grain: 5 });
  c.ellipse(64, y, 25, 23, PALE);
  c.ellipse(64 + look, y, 16, 16, ROSE);
  c.ellipse(64 + look, y, 11, 11, GOLD, { edge: false });
  c.ellipse(64 + look, y, 3.2, 10, NIGHT, { edge: false });
  c.ellipse(58 + look, y - 7, 3.6, 2.8, LIGHT, { edge: false, flat: 1 });
  c.tube([[40, y - 6], [48, y - 30], [80, y - 30], [88, y - 6]], 5, 5, VOID, { bias: 0.15 });
  c.tube([[42, y + 12], [52, y + 28], [76, y + 28], [86, y + 12]], 4, 4, VOID);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * 6.283 + (f / 4) * (6.283 / 4);
    const x = 64 + Math.cos(a) * 50, yy = y + Math.sin(a) * 34;
    c.ellipse(x, yy, 7, 7, PALE); c.ellipse(x, yy, 3.4, 3.4, ROSE, { edge: false }); c.dot(x, yy, '#020106');
  }
  stars(c, [[18, 14], [108, 16], [12, 104], [116, 100]], f);
}

/** A knight who once climbed this high, and stayed. */
function paragon(c, f) {
  const b = Math.round(wave(f)), s = wave(f, 1);
  shadow(c, 64, 122, 42);
  c.poly([[44, 52 + b], [84, 52 + b], [104 + s * 4, 114], [90, 104], [84, 120], [72, 108], [56, 108], [44, 120], [38, 104], [24 - s * 4, 114]], VOID, { round: 10, tex: 0.6, grain: 6 });
  for (const x of [54, 76]) {
    c.tube([[x, 86 + b], [x, 98], [x, 106], [x, 116]], 8, 6, PALE);
    c.ellipse(x, 99, 7, 6, GOLD);
    c.poly([[x - 10, 123], [x - 6, 112], [x + 6, 112], [x + 9, 123]], PALE, { round: 4 });
  }
  c.poly([[44, 52 + b], [84, 52 + b], [78, 76 + b], [72, 90 + b], [56, 90 + b], [50, 76 + b]], PALE, { round: 14 });
  c.poly([[64, 60 + b], [72, 70 + b], [64, 84 + b], [56, 70 + b]], GOLD, { round: 4 });
  c.ellipse(64, 70 + b, 3, 4, STAR, { edge: false, bias: 0.3 }); c.glow(64, 70 + b, 12, '#80d8ff', 0.7);
  c.line(48, 58 + b, 56, 78 + b, '#2c2840'); c.line(56, 78 + b, 53, 84 + b, '#2c2840');
  c.poly([[52, 86 + b], [76, 86 + b], [80, 97 + b], [64, 92 + b], [48, 97 + b]], GOLD, { round: 3 });
  // Helm, broken halo and a blade of starlight.
  c.poly([[51, 30 + b], [58, 20 + b], [70, 20 + b], [77, 30 + b], [76, 48 + b], [64, 56 + b], [52, 48 + b]], PALE, { round: 12 });
  c.poly([[55, 34 + b], [73, 34 + b], [67, 39 + b], [66, 50 + b], [62, 50 + b], [61, 39 + b]], NIGHT, { flat: 0.2 });
  for (const x of [59, 69]) { c.glow(x, 36 + b, 5, '#80d8ff', 0.8); c.ellipse(x, 36 + b, 2, Math.floor(f) === 3 ? 0.6 : 1.4, STAR, { edge: false, bias: 0.4 }); }
  for (const dir of [-1, 1]) spike(c, 64 + dir * 11, 26 + b, 270 + dir * 40, 20, 4, GOLD);
  for (let a = -20; a < 230; a += 6) c.ellipse(64 + Math.cos((a * Math.PI) / 180) * 26, 30 + b + Math.sin((-a * Math.PI) / 180) * 24, 1.6, 1.6, GOLD, { edge: false });
  for (const dir of [-1, 1]) {
    c.ellipse(64 + dir * 24, 55 + b, 13, 11, GOLD, { angle: dir * 24 });
    spike(c, 64 + dir * 29, 49 + b, 270 + dir * 40, 14, 4.5, PALE);
  }
  c.tube([[86, 58 + b], [98, 68], [90, 76], [102, 76 + b]], 6, 4.5, PALE);
  c.glow(102, 40 + b, 22, '#80d8ff', 0.45);
  c.poly([[98, 72 + b], [97, 16 + b], [102, 6 + b], [107, 16 + b], [106, 72 + b]], STAR, { round: 4 });
  c.line(102, 12 + b, 102, 70 + b, '#ffffff');
  c.poly([[90, 70 + b], [114, 70 + b], [111, 76 + b], [93, 76 + b]], GOLD, { round: 3 });
  c.tube([[102, 76 + b], [102, 80], [102, 84], [102, 90 + b]], 2.6, 2.6, VOID);
  c.ellipse(102, 92 + b, 4, 4, GOLD);
  c.ellipse(102, 79 + b, 5.5, 5.5, PALE);
  c.tube([[42, 58 + b], [30, 68], [28, 76], [30, 84 + b]], 6, 4.5, PALE);
  c.ellipse(30, 87 + b, 6, 6, PALE);
  stars(c, [[14, 30], [30, 16], [116, 100], [12, 106]], f);
}

/** A serpent of fire and ice that fell out of a comet. */
function comet(c, f) {
  const s = wave(f), b = Math.round(wave(f, 1.5) * 3);
  shadow(c, 64, 122, 46);
  c.glow(58, 66 + b, 58, '#50a0ff', 0.22);
  const body = [[112, 26 + s * 6], [120, 58], [110, 92 - s * 4], [88, 98], [66, 104 + s * 4], [46, 96], [46, 80], [46, 66 - s * 3], [62, 66], [56, 52 + b]];
  c.tube([[body[0][0], body[0][1]], [96, 8], [124, 6], [118, 4 + s * 4]], 5, 0.5, STAR, { edge: false, alpha: 190 });
  body.forEach(([x, y], i) => {
    const r = 4 + i * 1.35;
    if (i > 1 && i < 9) crystal(c, x, y - r * 0.6, i < 4 ? 340 : i < 6 ? 90 : 190, r * 1.6, r * 0.35, STAR);
  });
  c.tube([body[0], body[1], body[2], body[3]], 4, 9, VOID, { tex: 0.5 });
  c.tube([body[3], body[4], body[5], body[6]], 9, 12, VOID, { tex: 0.5, seed: 3 });
  c.tube([body[6], body[7], body[8], body[9]], 12, 11, VOID, { tex: 0.5, seed: 5 });
  for (const [x, y] of [[114, 54], [108, 86], [88, 99], [68, 101], [52, 92], [47, 76], [54, 66]]) { c.ellipse(x, y, 2.6, 2.6, STAR, { edge: false, bias: 0.3 }); c.glow(x, y, 6, '#80d8ff', 0.4); }
  c.ellipse(52, 46 + b, 19, 16, VOID, { tex: 0.4 });
  c.poly([[40, 42 + b], [14, 54 + b], [16, 60 + b], [42, 60 + b], [56, 52 + b]], VOID, { round: 6 });
  const jaw = Math.floor(f) % 2 ? 6 : 2;
  c.poly([[20, 64 + b + jaw], [46, 62 + b], [44, 72 + b + jaw / 2], [26, 71 + b + jaw]], VOID, { round: 5 });
  c.poly([[17, 61 + b], [44, 61 + b], [42, 65 + b], [21, 64 + b + jaw]], STAR, { edge: false, flat: 0.9 });
  for (const x of [20, 28, 36]) { spike(c, x, 60 + b, 90, 6, 1.8, PALE); spike(c, x + 4, 66 + b + jaw, 270, 5, 1.6, PALE); }
  c.eye(46, 45 + b, 5, '#ffe880', { shut: Math.floor(f) === 3 });
  c.tube([[38, 40 + b], [45, 37], [53, 38], [58, 43 + b]], 2.6, 1.4, GOLD);
  for (const [x, y, ex, ey] of [[56, 34, 80, 14], [66, 40, 96, 34]]) c.tube([[x, y + b], [x + 6, y - 10], [ex - 8, ey], [ex, ey + b]], 4.5, 0.6, GOLD);
  c.tube([[20, 52 + b], [6, 46], [4, 58], [8 + s * 3, 68]], 1.2, 0.6, STAR);
  if (f % 2) c.glow(10, 68 + b, 10, '#d0f8ff', 0.7);
  stars(c, [[20, 20], [84, 66], [110, 116], [14, 94]], f);
}

/** A giant of broken stone with a rift through its middle. */
function rift(c, f) {
  const b = Math.round(wave(f) * 2), drift = (at) => Math.round(wave(f, at) * 3);
  shadow(c, 64, 122, 46);
  c.glow(64, 66 + b, 58, '#d040ff', 0.22);
  const rock = (pts, dx, dy, seed) => c.poly(pts.map(([x, y]) => [x + dx, y + dy]), STONE, { round: 8, tex: 0.9, grain: 4, seed });
  for (const [x, dir] of [[46, -1], [82, 1]]) {
    rock([[x - 9, 90], [x + 9, 90], [x + 7, 104], [x - 7, 104]], 0, b, x);
    rock([[x - 8, 106], [x + 8, 106], [x + 13 + dir, 123], [x - 13 + dir, 123]], 0, 0, x + 1);
  }
  // The rift.
  c.poly([[64, 34 + b], [76, 58 + b], [70, 66 + b], [80, 84 + b], [64, 100 + b], [48, 84 + b], [58, 66 + b], [52, 58 + b]], ROSE, { round: 10, bias: 0.15 });
  c.poly([[64, 44 + b], [70, 62 + b], [66, 68 + b], [72, 82 + b], [64, 92 + b], [56, 82 + b], [62, 68 + b], [58, 62 + b]], NIGHT, { flat: 0.2, edge: false });
  for (const [x, y] of [[64, 62], [68, 78], [60, 74], [63, 86]]) c.dot(x, y + b, '#ffffff');
  c.glow(64, 70 + b, 20 + wave(f, 1) * 3, '#ff70e0', 0.45);
  rock([[34, 50], [56, 40], [52, 60], [58, 68], [48, 86], [40, 80]], -drift(0), b, 3);
  rock([[94, 50], [72, 40], [76, 60], [70, 68], [80, 86], [88, 80]], drift(0), b, 5);
  for (const dir of [-1, 1]) {
    const x = 64 + dir * 42, k = drift(dir * 2);
    rock([[x - 13, 46], [x + 10 * dir, 38], [x + 15, 54], [x + 6, 64], [x - 12, 60]], dir * 2, k, dir + 8);
    rock([[x - 6 + dir * 6, 70], [x + 8 + dir * 6, 70], [x + 10 + dir * 6, 82], [x - 6 + dir * 6, 82]], 0, -k, dir + 11);
    rock([[x - 11 + dir * 8, 88], [x + 11 + dir * 8, 86], [x + 14 + dir * 8, 104], [x + dir * 8, 110], [x - 13 + dir * 8, 102]], 0, k, dir + 14);
    crystal(c, x + dir * 4, 42 + k, dir > 0 ? 305 : 235, 20, 5, ROSE);
    c.line(x - 6, 50 + k, x + 6, 56 + k, '#ec5cb0');
  }
  rock([[50, 20], [58, 12], [72, 12], [78, 22], [74, 36], [54, 36]], 0, b + drift(1), 20);
  c.poly([[55, 22 + b + drift(1)], [73, 22 + b + drift(1)], [70, 29 + b + drift(1)], [58, 29 + b + drift(1)]], NIGHT, { flat: 0.2 });
  for (const x of [60, 68]) { c.glow(x, 25 + b + drift(1), 6, '#ff80e0', 0.8); c.ellipse(x, 25 + b + drift(1), 2.2, Math.floor(f) === 3 ? 0.7 : 1.8, LIGHT, { edge: false, bias: 0.4 }); }
  for (const [x, y, r, at] of [[18, 30, 5, 0], [110, 26, 4, 2], [14, 84, 3, 4], [114, 72, 5, 1]]) rock([[x - r, y], [x, y - r], [x + r, y + 1], [x - 1, y + r]], 0, drift(at), x);
}

/** Aethon, Heart of the Spire: six wings, a crown of suns and the heart itself. */
function aethon(c, f) {
  const b = Math.round(wave(f) * 2), s = wave(f, 1), cx = 128;
  c.glow(cx, 96 + b, 126, '#ffe080', 0.22);
  // The wheel of the heavens.
  halo(c, cx, 78 + b, 70, 70);
  halo(c, cx, 78 + b, 60, 60, LIGHT);
  for (let i = 0; i < 24; i++) {
    const a = i * 15 + f * 3.75, r = (a * Math.PI) / 180;
    spike(c, cx + Math.cos(r) * 71, 78 + b + Math.sin(r) * 71, a, i % 2 ? 9 : 17, 3, GOLD);
  }
  // Six wings.
  for (const dir of [-1, 1]) {
    plume(c, cx + dir * 24, 86 + b, dir, 80, 10 + wave(f) * 12, LIGHT, PALE);
    plume(c, cx + dir * 26, 114 + b, dir, 68, -12 + wave(f, 1.2) * 9, GOLD, LIGHT);
    plume(c, cx + dir * 22, 140 + b, dir, 52, -30 + wave(f, 2.4) * 6, VOID, STAR);
  }
  // Robes that end in the void.
  c.poly([[cx - 30, 118 + b], [cx + 30, 118 + b], [cx + 46, 170], [cx + 62, 208 + s * 4], [cx + 36, 196], [cx + 22, 216], [cx + 8, 198], [cx, 220 - s * 3], [cx - 8, 198], [cx - 22, 216], [cx - 36, 196], [cx - 62, 208 - s * 4], [cx - 46, 170]], VOID, { round: 22, tex: 0.8, grain: 8 });
  for (let i = 0; i < 40; i++) {
    const x = cx - 34 + ((i * 41) % 68), y = 140 + ((i * 23) % 56);
    if ((i + Math.floor(f)) % 4) c.dot(x, y, i % 4 ? '#d0f8ff' : '#ffe880');
  }
  c.poly([[cx - 14, 118 + b], [cx + 14, 118 + b], [cx + 18, 170], [cx, 190], [cx - 18, 170]], LIGHT, { round: 9 });
  for (const y of [138, 154, 170]) c.poly([[cx, y - 6], [cx + 7, y], [cx, y + 6], [cx - 7, y]], GOLD, { round: 3 });
  // Breastplate and the heart of the spire.
  c.poly([[cx - 36, 82 + b], [cx - 18, 74 + b], [cx + 18, 74 + b], [cx + 36, 82 + b], [cx + 26, 112 + b], [cx + 16, 124 + b], [cx - 16, 124 + b], [cx - 26, 112 + b]], GOLD, { round: 16, tex: 0.2 });
  c.ellipse(cx, 98 + b, 17, 19, NIGHT, { flat: 0.3 });
  c.glow(cx, 98 + b, 34 + s * 4, '#80d8ff', 0.6);
  crystal(c, cx, 114 + b, 270, 32, 11, STAR);
  c.glow(cx, 96 + b, 12, '#ffffff', 0.85);
  for (const x of [-20, -10, 10, 20]) c.tube([[cx + x * 1.3, 80 + b], [cx + x, 92], [cx + x, 108], [cx + x * 0.6, 120 + b]], 1.6, 1.6, LIGHT);
  c.poly([[cx - 20, 118 + b], [cx + 20, 118 + b], [cx + 17, 126 + b], [cx - 17, 126 + b]], LIGHT, { round: 3 });
  // Shoulders and two pairs of arms: a sword, a sceptre, a world and an open hand.
  for (const dir of [-1, 1]) {
    c.ellipse(cx + dir * 40, 84 + b, 20, 15, LIGHT, { angle: dir * 24 });
    for (const [a, l] of [[-50, 22], [-85, 28], [-118, 20]]) spike(c, cx + dir * 42, 76 + b, dir > 0 ? a : -180 - a, l, 6, GOLD);
    c.ellipse(cx + dir * 40, 84 + b, 5, 5, ROSE, { bias: 0.2 });
  }
  c.tube([[cx + 42, 90 + b], [cx + 70, 100], [cx + 60, 118], [cx + 78, 110 + b]], 9, 6, PALE);
  c.tube([[cx - 42, 90 + b], [cx - 70, 100], [cx - 60, 118], [cx - 78, 110 + b]], 9, 6, PALE);
  c.tube([[cx + 30, 100 + b], [cx + 48, 122], [cx + 40, 136], [cx + 54, 144 + b]], 7, 5, PALE);
  c.tube([[cx - 30, 100 + b], [cx - 48, 122], [cx - 40, 136], [cx - 54, 144 + b]], 7, 5, PALE);
  c.glow(cx + 80, 66 + b, 32, '#80d8ff', 0.4);
  c.poly([[cx + 74, 106 + b], [cx + 72, 34 + b], [cx + 80, 18 + b], [cx + 88, 34 + b], [cx + 86, 106 + b]], STAR, { round: 6 });
  c.line(cx + 80, 28 + b, cx + 80, 102 + b, '#ffffff');
  c.poly([[cx + 64, 104 + b], [cx + 96, 104 + b], [cx + 92, 112 + b], [cx + 68, 112 + b]], GOLD, { round: 4 });
  c.ellipse(cx + 80, 114 + b, 7, 7, PALE);
  c.ellipse(cx + 80, 127 + b, 4.5, 4.5, GOLD);
  c.tube([[cx - 80, 176 + b], [cx - 80, 140], [cx - 80, 80], [cx - 80, 46 + b]], 3, 3, GOLD);
  gear(c, cx - 80, 36 + b, 16, 8, f * 11.25, GOLD);
  c.ellipse(cx - 80, 36 + b, 7, 7, ROSE, { bias: 0.25 }); c.glow(cx - 80, 36 + b, 20, '#ff80d0', 0.55);
  c.ellipse(cx - 80, 111 + b, 7, 7, PALE);
  c.ellipse(cx + 57, 148 + b, 6, 5.5, PALE);
  c.glow(cx + 62, 162 + b, 18, '#80d8ff', 0.6);
  c.ellipse(cx + 62, 163 + b, 10, 10, STAR);
  halo(c, cx + 62, 163 + b, 15, 4);
  c.ellipse(cx - 57, 148 + b, 6, 5.5, PALE);
  for (const a of [60, 90, 120, 150]) spike(c, cx - 58, 150 + b, a, 12, 2.2, PALE);
  c.glow(cx - 62, 170 + b, 14, '#ffe880', 0.8);
  c.ellipse(cx - 62, 170 + b, 5 + s, 5 + s, LIGHT, { bias: 0.25 });
  // Head: a mask of gold, three eyes, horns and a crown of suns.
  for (const dir of [-1, 1]) c.tube([[cx + dir * 14, 56 + b], [cx + dir * 40, 52], [cx + dir * 46, 30], [cx + dir * 32, 14 + b]], 8, 1, LIGHT);
  c.poly([[cx - 18, 46 + b], [cx - 8, 38 + b], [cx + 8, 38 + b], [cx + 18, 46 + b], [cx + 15, 70 + b], [cx, 84 + b], [cx - 15, 70 + b]], PALE, { round: 14 });
  c.poly([[cx - 18, 46 + b], [cx, 40 + b], [cx + 18, 46 + b], [cx + 12, 54 + b], [cx, 50 + b], [cx - 12, 54 + b]], GOLD, { round: 5 });
  for (const dir of [-1, 1]) {
    c.glow(cx + dir * 8, 59 + b, 9, '#80d8ff', 0.85);
    c.poly([[cx + dir * 3, 61 + b], [cx + dir * 13, 56 + b], [cx + dir * 11, 62 + b]], STAR, { edge: false, bias: 0.3, flat: 1 });
    c.line(cx + dir * 9, 65 + b, cx + dir * 7, 76 + b, '#b88410');
  }
  c.glow(cx, 47 + b, 9, '#ff80d0', 0.9);
  c.ellipse(cx, 47 + b, 2.6, Math.floor(f) === 3 ? 1.2 : 5, ROSE, { bias: 0.3 });
  c.line(cx, 62 + b, cx, 70 + b, '#8884a8');
  c.line(cx - 4, 76 + b, cx + 4, 76 + b, '#2c2840');
  for (const [a, l] of [[222, 20], [246, 28], [270, 38], [294, 28], [318, 20]]) spike(c, cx + Math.cos((a * Math.PI) / 180) * 16, 46 + b + Math.sin((a * Math.PI) / 180) * 9, a, l, 5, GOLD);
  for (const [x, y] of [[0, 3], [-24, 17], [24, 17]]) { c.ellipse(cx + x, y + 2 + b, 4, 4, LIGHT, { bias: 0.25 }); c.glow(cx + x, y + 2 + b, 11, '#ffe880', 0.7); }
  halo(c, cx, 30 + b, 30, 9);
  // Blades that circle the throne.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.283 + (f / 4) * (6.283 / 6), x = cx + Math.cos(a) * 112, y = 128 + Math.sin(a) * 62;
    c.glow(x, y, 11, '#80d8ff', 0.45);
    crystal(c, x, y + 10, 270, 24, 4.5, STAR);
    c.poly([[x - 7, y + 9], [x + 7, y + 9], [x + 6, y + 12], [x - 6, y + 12]], GOLD, { round: 2 });
  }
  const strike = Math.floor(f);
  if (strike % 2) { bolt(c, cx - 66, 38 + b, cx - 34, 16 + b, strike, '#80d8ff'); } else { bolt(c, cx + 34, 16 + b, cx + 72, 34 + b, strike, '#80d8ff'); }
  stars(c, [[20, 24], [236, 30], [40, 60], [214, 56], [14, 150], [244, 146], [60, 212], [198, 214], [92, 10], [166, 12]], f);
}

/** Aethon as the king of the tower: enthroned among pinnacles, with a second, vast pair of wings and a great crown. */
function king(c, f) {
  const b = Math.round(wave(f) * 2), s = wave(f, 1), cx = 180, ground = 244;
  const CLOAK = ramp('#10020c', '#300824', '#58103c', '#881c54', '#c0386c');
  c.glow(cx, 116, 124, '#8a40ff', 0.2);
  // The pinnacles of the spire, his throne.
  for (const [dx, top, w] of [[-150, 112, 11], [-122, 68, 14], [-92, 34, 15], [92, 34, 15], [122, 68, 14], [150, 112, 11]]) {
    c.poly([[cx + dx - w, ground], [cx + dx - w * 0.7, top + 30], [cx + dx, top], [cx + dx + w * 0.7, top + 30], [cx + dx + w, ground]], NIGHT, { round: w * 0.7, tex: 0.5, grain: 4 });
    for (const [x0, y0, x1, y1] of [[dx - w, ground, dx - w * 0.7, top + 30], [dx - w * 0.7, top + 30, dx, top], [dx, top, dx + w * 0.7, top + 30], [dx + w * 0.7, top + 30, dx + w, ground]]) c.line(cx + x0, y0, cx + x1, y1, '#c99b3b');
    for (let y = top + 40; y < ground - 20; y += 22) crystal(c, cx + dx, y + 6, 270, 11, 3, STAR);
    c.glow(cx + dx, top - 2, 14, '#ffe880', 0.8);
    c.ellipse(cx + dx, top - 2, 4, 4, GOLD, { bias: 0.25 });
  }
  // The great wings.
  for (const dir of [-1, 1]) wing(c, cx + dir * 34, 118 + b, dir, 134, wave(f) * 12, VOID, GOLD);
  // The great wheel behind everything of him.
  for (let a = 0; a < 360; a += 2) {
    const r = (a * Math.PI) / 180;
    c.ellipse(cx + Math.cos(r) * 96, 104 + b + Math.sin(r) * 96, 2.2, 2.2, GOLD, { edge: false });
    if ((a + Math.floor(f) * 4) % 12 < 6) c.dot(cx + Math.cos(r) * 89, 104 + b + Math.sin(r) * 89, '#ffe880');
  }
  for (let i = 0; i < 16; i++) { const a = i * 22.5 - f * 5.6, r = (a * Math.PI) / 180; spike(c, cx + Math.cos(r) * 97, 104 + b + Math.sin(r) * 97, a, i % 2 ? 11 : 20, 4, GOLD); }
  // His mantle, spread to the floor.
  for (const dir of [-1, 1]) {
    c.poly([[cx + dir * 30, 102 + b], [cx + dir * 62, 114 + b], [cx + dir * 92, 188], [cx + dir * 118 + s * 3 * dir, ground - 4], [cx + dir * 84, ground - 14], [cx + dir * 64, ground], [cx + dir * 36, ground - 12], [cx + dir * 14, 200]], CLOAK, { round: 16, tex: 0.6, grain: 6 });
    c.tube([[cx + dir * 62, 114 + b], [cx + dir * 74, 146], [cx + dir * 92, 188], [cx + dir * 118 + s * 3 * dir, ground - 4]], 3.4, 3, GOLD);
    for (let i = 0; i < 5; i++) c.ellipse(cx + dir * (66 + i * 10), 138 + i * 22, 2.6, 2.6, ROSE, { bias: 0.25 });
  }
  // Aethon himself.
  const self = new Canvas(256, 224, 12);
  aethon(self, f);
  for (let y = 0; y < self.h; y++) for (let x = 0; x < self.w; x++) {
    const i = (y * self.w + x) * 4;
    if (self.px[i + 3]) c.set(cx - 128 + x - 12, 28 + y - 12, [self.px[i], self.px[i + 1], self.px[i + 2]], self.px[i + 3]);
  }
  // The crown of the tower, floating over him.
  const y = 16 + b + Math.round(s * 2);
  c.glow(cx, y + 2, 34, '#ffe880', 0.75);
  c.poly([[cx - 30, y + 16], [cx - 36, y - 8], [cx - 22, y + 2], [cx - 16, y - 16], [cx - 7, y], [cx, y - 22], [cx + 7, y], [cx + 16, y - 16], [cx + 22, y + 2], [cx + 36, y - 8], [cx + 30, y + 16]], GOLD, { round: 6, tex: 0.2 });
  c.poly([[cx - 31, y + 11], [cx + 31, y + 11], [cx + 29, y + 19], [cx - 29, y + 19]], GOLD, { round: 3, bias: -0.12 });
  for (const [dx, dy, r] of [[-36, -10, 3], [-16, -18, 3.4], [0, -24, 4.4], [16, -18, 3.4], [36, -10, 3]]) { c.ellipse(cx + dx, y + dy, r, r, STAR); c.glow(cx + dx, y + dy, r * 3, '#80d8ff', 0.6); }
  for (const [dx, color] of [[-18, ROSE], [0, STAR], [18, ROSE]]) c.ellipse(cx + dx, y + 8, 4, 4.5, color, { bias: 0.2 });
  // One light for every area he rules, circling.
  ['#6ee870', '#c89060', '#90e0ff', '#ff8c3a', '#40e0c8', '#b49cff', '#ffcc40', '#ff4060', '#a8c4e0'].forEach((color, i) => {
    const a = Math.PI * (0.06 + (i / 8) * 0.88) + Math.PI, x = cx + Math.cos(a) * 160, yy = 150 + Math.sin(a) * 134 + wave(f, i * 0.8) * 3;
    c.glow(x, yy, 13, color, 0.75);
    c.ellipse(x, yy, 5, 5, ramp('#06030c', color, color, '#ffffff'));
    c.dot(x - 2, yy - 2, '#ffffff');
  });
  // The blades of those who came before, at his feet.
  for (const [dx, lean, len] of [[-134, -12, 30], [-100, 8, 22], [-46, -6, 18], [50, 10, 20], [104, -8, 24], [138, 14, 28]]) {
    const r = ((270 + lean) * Math.PI) / 180, x = cx + dx, tx = x + Math.cos(r) * len, ty = ground + 4 + Math.sin(r) * len;
    c.tube([[x, ground + 4], [x + Math.cos(r) * len * 0.3, ground + 4 + Math.sin(r) * len * 0.3], [x + Math.cos(r) * len * 0.7, ground + 4 + Math.sin(r) * len * 0.7], [tx, ty]], 2.4, 2.4, STONE);
    c.tube([[tx - 7, ty - lean * 0.2], [tx - 3, ty], [tx + 3, ty], [tx + 7, ty + lean * 0.2]], 1.8, 1.8, GOLD);
    c.tube([[tx, ty], [tx + Math.cos(r) * 4, ty + Math.sin(r) * 4], [tx + Math.cos(r) * 6, ty + Math.sin(r) * 6], [tx + Math.cos(r) * 9, ty + Math.sin(r) * 9]], 1.8, 1.8, CLOAK);
  }
}

build('astral', [
  ['seraph', seraph, 128, 128],
  ['wraith', wraith, 128, 128],
  ['watcher', watcher, 128, 128],
  ['paragon', paragon, 128, 128],
  ['comet', comet, 128, 128],
  ['rift', rift, 128, 128],
  ['aethon', aethon, 256, 224],
  ['king', king, 360, 252],
]);
