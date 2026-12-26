// The monsters of the Gearwork Foundry (floors 81 to 90). Run with `node scripts/pixel/gearwork.mjs [preview.png]`.
import { bolt, build, dome, flame, gear, ramp, shadow, spike, wave, pose } from './lib.mjs';

const TIN = ramp('#10161e', '#2c3a4c', '#48607a', '#6a86a2', '#98b2c8', '#d0e2ee');
const IRON = ramp('#08090c', '#181c24', '#2a3040', '#404a5e', '#5c6880');
const BRASS = ramp('#241604', '#62420a', '#946812', '#c29422', '#ecc24a', '#ffeca0');
const COPPER = ramp('#20090a', '#5c2416', '#8a3c20', '#b85c30', '#e08850', '#ffc090');
const GLASS = ramp('#041c24', '#0c6478', '#18a4b4', '#54dce0', '#b8fcf4', '#ffffff');
const EMBER = ramp('#5a0e02', '#c43806', '#ff8c1a', '#ffc238', '#fff09a');
const STEAM = ramp('#3c4450', '#8c98a8', '#b4c0cc', '#d8e0e8', '#f4f8fc');
const DARK = ramp('#030406', '#08090e', '#141820');

const steam = (c, x, y, f, at, lean = 0) => [0, 1, 2].forEach((i) => {
  const k = (f + at + i * 1.4) % 4;
  c.ellipse(x + lean * k * 3 + wave(f, i) * 1.5, y - k * 6, 2.5 + k * 1.4, 2.2 + k * 1.2, STEAM, { alpha: 200 - k * 36, edge: false });
});
const rivets = (c, pts) => pts.forEach(([x, y]) => { c.dot(x, y, '#08090c'); c.dot(x + 1, y, '#08090c'); c.dot(x, y - 1, '#ffffff'); });
const lens = (c, x, y, r, f, color = GLASS, glow = '#40f0ff') => {
  c.ellipse(x, y, r + 3, r + 3, BRASS);
  c.ellipse(x, y, r, r, DARK, { flat: 0.2 });
  c.glow(x, y, r + 4 + wave(f), glow, 0.7);
  c.ellipse(x, y, r * 0.65, r * 0.65, color, { bias: 0.2 });
  c.dot(x - r * 0.25, y - r * 0.25, '#ffffff'); c.dot(x - r * 0.25 - 1, y - r * 0.25, '#ffffff');
};

/** A clockwork soldier of tin with a key in its back. */
function sentinel(c, f) {
  const b = Math.round(wave(f));
  shadow(c, 64, 122, 40);
  // The winding key.
  const k = pose([14, 8, 3, 8], f);
  c.tube([[82, 70 + b], [94, 70], [100, 70], [106, 70 + b]], 3, 3, BRASS);
  for (const dir of [-1, 1]) c.ellipse(108, 70 + b + dir * (k * 0.6 + 2), 7, k * 0.6 + 2, BRASS);
  for (const x of [54, 76]) {
    c.tube([[x, 90], [x, 98], [x, 108], [x, 116]], 5, 5, IRON);
    c.ellipse(x, 102, 6.5, 6.5, BRASS);
    c.poly([[x - 11, 123], [x - 8, 112], [x + 8, 112], [x + 11, 123]], TIN, { round: 4 });
  }
  c.poly([[42, 54 + b], [86, 54 + b], [80, 92 + b], [48, 92 + b]], TIN, { round: 10, tex: 0.2 });
  rivets(c, [[46, 58 + b], [82, 58 + b], [51, 88 + b], [76, 88 + b]]);
  c.ellipse(64, 70 + b, 10, 10, BRASS); c.ellipse(64, 70 + b, 7, 7, STEAM);
  const a = (f / 4) * 6.283;
  c.line(64, 70 + b, 64 + Math.cos(a) * 6, 70 + b + Math.sin(a) * 6, '#08090c'); c.line(64, 70 + b, 64, 66 + b, '#8a3c20');
  for (const x of [54, 64, 74]) c.line(x, 83 + b, x, 89 + b, '#10161e');
  for (const dir of [-1, 1]) {
    const lift = wave(f, dir * 1.6) * 3;
    c.ellipse(64 + dir * 26, 58 + b, 9, 9, BRASS);
    c.tube([[64 + dir * 28, 62 + b], [64 + dir * 34, 72], [64 + dir * 34, 78], [64 + dir * 34, 84 + lift]], 5, 4.5, IRON);
    c.ellipse(64 + dir * 34, 90 + lift, 8, 8, TIN);
    for (const dx of [-4, 4]) c.tube([[64 + dir * 34 + dx, 94 + lift], [64 + dir * 34 + dx * 1.6, 98], [64 + dir * 34 + dx * 1.4, 102], [64 + dir * 34 + dx * 0.5, 103 + lift]], 2.4, 1.2, TIN);
  }
  c.poly(dome(64, 40 + b, 20, 22).concat([[84, 50 + b], [44, 50 + b]]), TIN, { round: 12, tex: 0.2 });
  c.poly([[42, 34 + b], [86, 34 + b], [86, 39 + b], [42, 39 + b]], BRASS, { round: 2 });
  c.poly([[50, 40 + b], [78, 40 + b], [76, 47 + b], [52, 47 + b]], DARK, { flat: 0.2 });
  for (const x of [57, 71]) { c.glow(x, 43 + b, 6, '#ff5030', 0.8); c.ellipse(x, 43 + b, 2.6, Math.floor(f) === 3 ? 0.8 : 2.4, EMBER, { edge: false, bias: 0.2 }); }
  c.tube([[64, 19 + b], [64, 14], [64, 12], [64, 8 + b]], 1.6, 1.6, IRON);
  c.ellipse(64, 7 + b, 4, 4, EMBER); c.glow(64, 7 + b, 9, '#ff8020', Math.floor(f) % 2 ? 0.8 : 0.35);
  rivets(c, [[50, 30 + b], [78, 30 + b]]);
}

/** A spider built from cogs. */
function cogspider(c, f) {
  const b = Math.round(wave(f)), cy = 76 + b;
  shadow(c, 64, 122, 54);
  [[24, 46, 46], [36, 58, 68], [36, 56, 92], [24, 36, 112]].forEach(([kx, fx, ky], i) => {
    for (const dir of [-1, 1]) {
      const k = wave(f, i * 1.6 + (dir > 0 ? 2 : 0)) * 3;
      const knee = [64 + dir * (kx + 14), ky + k];
      c.tube([[64 + dir * 16, cy + 8], [64 + dir * 24, cy], [64 + dir * kx, ky + 6 + k], knee], 3.6, 3, IRON);
      c.tube([knee, [knee[0] + dir * 8, ky + 8], [64 + dir * fx, 104], [64 + dir * fx, 122 - (k > 2 ? 4 : 0)]], 3.4, 0.8, TIN);
      c.ellipse(knee[0], knee[1], 5, 5, BRASS); c.ellipse(knee[0], knee[1], 1.6, 1.6, DARK, { edge: false });
    }
  });
  gear(c, 46, cy - 24, 17, 9, f * 10, COPPER);
  gear(c, 82, cy - 22, 14, 8, -f * 11.25, BRASS);
  gear(c, 64, cy - 34, 12, 8, f * 11.25, TIN);
  c.ellipse(64, cy - 8, 27, 23, IRON, { tex: 0.2 });
  c.poly(dome(64, cy - 8, 27, 23), TIN, { round: 16 });
  c.poly([[36, cy - 11], [92, cy - 11], [92, cy - 6], [36, cy - 6]], BRASS, { round: 2 });
  rivets(c, [[46, cy - 20], [82, cy - 20], [64, cy - 27]]);
  c.ellipse(64, cy + 14, 20, 16, TIN);
  lens(c, 64, cy + 11, 8, f, EMBER, '#ff5020');
  for (const dir of [-1, 1]) {
    for (const [x, y] of [[14, 6], [12, 17]]) { c.ellipse(64 + dir * x, cy + y, 3, 3, DARK); c.ellipse(64 + dir * x, cy + y, 1.6, 1.6, EMBER, { edge: false, bias: 0.2 }); }
    const open = wave(f, 2) * 2;
    c.tube([[64 + dir * 7, cy + 26], [64 + dir * (15 + open), cy + 32], [64 + dir * (12 + open), cy + 38], [64 + dir * 4, cy + 40]], 3.6, 0.8, BRASS);
  }
  if (f % 2) bolt(c, 58, cy + 36, 70, cy + 36, f, '#80f0ff');
}

/** A golem of brass with a furnace and two smoke stacks. */
function brassgolem(c, f) {
  const b = Math.round(wave(f));
  shadow(c, 64, 122, 52);
  for (const [x, at] of [[38, 0], [90, 2]]) {
    c.poly([[x - 6, 26 + b], [x + 6, 26 + b], [x + 6, 52 + b], [x - 6, 52 + b]], IRON, { round: 5 });
    c.poly([[x - 8, 22 + b], [x + 8, 22 + b], [x + 8, 28 + b], [x - 8, 28 + b]], COPPER, { round: 3 });
    steam(c, x, 18 + b, f, at, x < 64 ? -1 : 1);
  }
  for (const x of [46, 82]) {
    c.tube([[x, 94], [x, 100], [x, 108], [x, 116]], 8, 8, COPPER);
    c.poly([[x - 14, 123], [x - 10, 110], [x + 10, 110], [x + 14, 123]], BRASS, { round: 5 });
    rivets(c, [[x - 6, 118], [x + 5, 118]]);
  }
  c.ellipse(64, 72 + b, 31, 30, BRASS, { tex: 0.25, grain: 6 });
  c.ellipse(64, 76 + b, 16, 16, IRON);
  c.ellipse(64, 76 + b, 12, 12, DARK, { flat: 0.2 });
  c.glow(64, 76 + b, 20 + wave(f, 1) * 2, '#ff8010', 0.7);
  flame(c, 60, 85 + b, 6, 16, f, 0, EMBER); flame(c, 68, 85 + b, 6, 18, f, 2, EMBER);
  for (const x of [56, 64, 72]) c.tube([[x, 64 + b], [x, 70], [x, 82], [x, 88 + b]], 1.6, 1.6, IRON);
  rivets(c, [[40, 60 + b], [88, 60 + b], [42, 90 + b], [85, 90 + b], [64, 46 + b]]);
  for (const dir of [-1, 1]) {
    const lift = wave(f, dir * 1.4) * 3;
    c.ellipse(64 + dir * 34, 58 + b, 14, 13, COPPER);
    c.tube([[64 + dir * 38, 64 + b], [64 + dir * 50, 72], [64 + dir * 46, 80], [64 + dir * 49, 88 + lift]], 6.5, 6.5, IRON);
    gear(c, 64 + dir * 49, 80 + lift / 2, 8, 8, f * 11 * dir, BRASS);
    c.ellipse(64 + dir * 50, 98 + lift, 13, 14, BRASS, { tex: 0.2 });
    for (const dx of [-6, 0, 6]) c.line(64 + dir * 50 + dx, 102 + lift, 64 + dir * 50 + dx, 111 + lift, '#241604');
  }
  c.poly(dome(64, 46 + b, 15, 17), COPPER, { round: 10 });
  lens(c, 64, 37 + b, 6, f, EMBER, '#ffb020');
}

/** A beetle that runs on steam. */
function steambeetle(c, f) {
  const b = Math.round(wave(f));
  shadow(c, 66, 122, 52);
  for (const [i, x] of [40, 66, 92].entries()) {
    const k = wave(f, i * 2.1) * 3;
    c.tube([[x + 8, 96], [x + 16, 92 + k], [x + 18, 108], [x + 16, 118]], 3.4, 1.6, IRON);
    c.tube([[x, 98 + b], [x - 10, 94 + k], [x - 14, 106], [x - 12 + k, 121]], 5, 2.4, TIN);
    c.ellipse(x - 10, 99 + k / 2, 4.5, 4.5, BRASS);
  }
  c.poly([[86, 56], [96, 54], [100, 32], [90, 32]], IRON, { round: 5 });
  c.poly([[87, 30 + b], [103, 30 + b], [103, 36 + b], [87, 36 + b]], BRASS, { round: 3 });
  steam(c, 96, 24, f, 0, 1);
  c.poly(dome(70, 98 + b, 44, 48), COPPER, { round: 26, tex: 0.3, grain: 7 });
  for (const x of [52, 76, 98]) c.tube([[x - 8, 98 + b], [x - 10, 76], [x - 6, 62], [x + 2, 56 + b]], 1.4, 1.4, IRON, { edge: false });
  c.poly([[26, 94 + b], [114, 94 + b], [112, 102 + b], [28, 102 + b]], BRASS, { round: 4 });
  rivets(c, [[36, 98 + b], [50, 98 + b], [64, 98 + b], [78, 98 + b], [92, 98 + b], [104, 98 + b], [44, 76 + b], [68, 62 + b], [90, 68 + b]]);
  c.ellipse(72, 76 + b, 9, 9, BRASS); c.ellipse(72, 76 + b, 6.5, 6.5, STEAM);
  const a = -2.4 + wave(f, 1) * 0.7;
  c.line(72, 76 + b, 72 + Math.cos(a) * 6, 76 + b + Math.sin(a) * 6, '#c43806');
  c.ellipse(30, 92 + b, 17, 16, TIN);
  lens(c, 25, 88 + b, 6.5, f, EMBER, '#ffb020');
  lens(c, 41, 87 + b, 4.5, f, EMBER, '#ffb020');
  for (const dir of [-1, 1]) {
    const open = wave(f, 1) * 2;
    c.tube([[24 + dir * 6, 102 + b], [24 + dir * (17 + open), 106], [24 + dir * (14 + open), 115], [24 + dir * 3, 114 + b]], 4, 1, BRASS);
  }
  c.tube([[24, 78 + b], [16, 64], [8, 62], [6, 68 + wave(f) * 3]], 1.8, 1, IRON);
  c.ellipse(6, 68 + wave(f) * 3, 3, 3, BRASS);
  steam(c, 12, 104 + b, f, 2, -1);
}

/** A hound of springs and plates. */
function clockhound(c, f) {
  const b = Math.round(wave(f)), wag = wave(f, 1) * 5;
  shadow(c, 66, 122, 46);
  for (let i = 0; i < 6; i++) c.ellipse(98 + i * 4.5 + (wag * i) / 8, 76 - i * 4.5, 4.5 - i * 0.3, 4.5 - i * 0.3, i % 2 ? BRASS : IRON);
  c.ellipse(124 + (wag * 5) / 8, 51, 4, 4, EMBER);
  for (const x of [56, 96]) {
    c.tube([[x, 90], [x + 9, 100], [x + 2, 108], [x + 6, 118]], 5, 3.5, IRON);
    c.ellipse(x + 7, 100, 5, 5, TIN);
  }
  gear(c, 78, 84 + b, 15, 10, f * 9, BRASS);
  c.ellipse(92, 82 + b, 16, 17, TIN);
  c.ellipse(56, 80 + b, 21, 22, TIN, { tex: 0.2 });
  for (const x of [68, 74, 80]) c.tube([[x, 68 + b], [x + 3, 76], [x + 3, 86], [x, 96 + b]], 1.6, 1.6, COPPER);
  rivets(c, [[46, 70 + b], [44, 92 + b], [96, 72 + b], [100, 88 + b]]);
  for (const [x, dx] of [[50, -6], [92, 3]]) {
    c.tube([[x, 90 + b], [x + dx, 102], [x + dx + 5, 108], [x + dx, 117]], 6, 4, TIN);
    c.ellipse(x, 90 + b, 8, 8, BRASS); c.ellipse(x, 90 + b, 2.5, 2.5, DARK, { edge: false });
    c.ellipse(x + dx + 2, 105, 4.5, 4.5, BRASS);
    c.poly([[x + dx - 11, 123], [x + dx - 6, 114], [x + dx + 5, 114], [x + dx + 6, 123]], TIN, { round: 3 });
  }
  c.tube([[52, 74 + b], [44, 70], [40, 68], [36, 66 + b]], 9, 8, IRON);
  c.poly([[22, 50 + b], [42, 48 + b], [50, 62 + b], [44, 76 + b], [22, 74 + b]], TIN, { round: 9 });
  c.poly([[24, 58 + b], [4, 64 + b], [5, 73 + b], [26, 74 + b]], TIN, { round: 5 });
  const jaw = Math.floor(f) % 2 ? 4 : 1;
  c.poly([[8, 79 + b + jaw], [30, 78 + b], [28, 86 + b + jaw / 2], [12, 85 + b + jaw]], BRASS, { round: 4 });
  for (const x of [8, 14, 20]) spike(c, x + 1, 73 + b, 90, 5, 2, STEAM);
  c.ellipse(5, 66 + b, 3.6, 3.4, IRON);
  for (const [x, a] of [[34, 262], [46, 290]]) spike(c, x, 52 + b, a, 22, 6, BRASS);
  lens(c, 34, 61 + b, 5.5, f, EMBER, '#ff5020');
  c.ellipse(46, 66 + b, 4, 4, BRASS);
  steam(c, 8, 60 + b, f, 1, -1);
}

/** A drone that sees everything through one great lens. */
function drone(c, f) {
  const lift = Math.round(wave(f) * 3), y = 62 + lift;
  shadow(c, 64, 122, 28 - lift);
  // Propeller.
  c.tube([[64, y - 26], [64, y - 32], [64, y - 36], [64, y - 40]], 3, 3, IRON);
  const w = pose([34, 18, 6, 18], f);
  for (const dir of [-1, 1]) c.poly([[64, y - 43], [64 + dir * w, y - 46], [64 + dir * (w + 4), y - 41], [64 + dir * w, y - 38], [64, y - 39]], TIN, { round: 3 });
  c.ellipse(64, y - 41, 4.5, 4.5, BRASS);
  for (const dir of [-1, 1]) {
    c.tube([[64 + dir * 24, y], [64 + dir * 36, y - 4], [64 + dir * 44, y - 6], [64 + dir * 48, y - 4]], 4, 4, IRON);
    gear(c, 64 + dir * 50, y - 4, 11, 8, f * 11 * dir, BRASS);
    const k = wave(f, dir * 1.7) * 4;
    c.tube([[64 + dir * 14, y + 24], [64 + dir * 26, y + 32], [64 + dir * 18 + k, y + 40], [64 + dir * 24 + k, y + 46]], 3, 2, IRON);
    for (const dx of [-4, 4]) c.tube([[64 + dir * 24 + k, y + 46], [64 + dir * 24 + k + dx, y + 48], [64 + dir * 24 + k + dx, y + 52], [64 + dir * 24 + k + dx * 0.4, y + 54]], 2, 0.8, TIN);
  }
  c.ellipse(64, y, 29, 28, TIN, { tex: 0.2, grain: 6 });
  c.poly([[37, y - 14], [91, y - 14], [89, y - 9], [39, y - 9]], BRASS, { round: 2 });
  rivets(c, [[44, y + 16], [84, y + 16], [64, y + 24], [48, y - 18], [80, y - 18]]);
  lens(c, 64, y + 2, 16, f);
  c.ellipse(64 + pose([-3, 0, 3, 0], f), y + 2, 2.6, 7, DARK, { edge: false });
  flame(c, 64, y + 40, 5, -10 - (f % 2) * 4, f, 1, GLASS);
}

/** The Grand Engine: a machine that fills the hall, a furnace at its heart. */
function engine(c, f) {
  const b = Math.round(wave(f)), cx = 96;
  shadow(c, cx, 170, 84);
  c.glow(cx, 90 + b, 90, '#ff9020', 0.16);
  // Great wheels behind.
  gear(c, cx - 56, 56, 34, 14, f * (360 / 56), BRASS);
  gear(c, cx + 56, 56, 34, 14, -f * (360 / 56), COPPER);
  gear(c, cx, 34 + b, 30, 12, f * 7.5, IRON);
  gear(c, cx - 72, 108, 18, 9, -f * 10, COPPER);
  gear(c, cx + 72, 108, 18, 9, f * 10, BRASS);
  // Chimneys.
  for (const [x, top, at] of [[-34, 22, 0], [34, 22, 2]]) {
    c.poly([[cx + x - 8, top + 4], [cx + x + 8, top + 4], [cx + x + 9, 70], [cx + x - 9, 70]], IRON, { round: 6 });
    c.poly([[cx + x - 11, top], [cx + x + 11, top], [cx + x + 11, top + 7], [cx + x - 11, top + 7]], BRASS, { round: 3 });
    steam(c, cx + x, top - 4, f, at, x < 0 ? -1 : 1);
  }
  // Tracks to stand on.
  for (const dir of [-1, 1]) {
    c.ellipse(cx + dir * 46, 156, 34, 17, IRON);
    for (const dx of [-20, 0, 20]) gear(c, cx + dir * 46 + dx, 156, 10, 8, f * 11 * dir, TIN);
    for (let dx = -28; dx <= 28; dx += 8) c.line(cx + dir * 46 + dx + f * 2, 171, cx + dir * 46 + dx + f * 2 + 3, 171, '#6a86a2');
  }
  // Boiler body.
  c.poly([[cx - 46, 64 + b], [cx - 30, 54 + b], [cx + 30, 54 + b], [cx + 46, 64 + b], [cx + 40, 132 + b], [cx + 28, 148], [cx - 28, 148], [cx - 40, 132 + b]], TIN, { round: 18, tex: 0.25, grain: 7 });
  for (const y of [66, 132]) c.poly([[cx - 46, y + b], [cx + 46, y + b], [cx + 45, y + 8 + b], [cx - 45, y + 8 + b]], BRASS, { round: 4 });
  rivets(c, [-38, -26, -14, -2, 10, 22, 34].flatMap((x) => [[cx + x, 70 + b], [cx + x + 2, 136 + b]]));
  c.ellipse(cx, 104 + b, 27, 27, BRASS);
  c.ellipse(cx, 104 + b, 21, 21, DARK, { flat: 0.2 });
  c.glow(cx, 104 + b, 34 + wave(f, 1) * 3, '#ff8010', 0.65);
  for (const [x, h, at] of [[-9, 26, 0], [0, 34, 2], [9, 24, 4]]) flame(c, cx + x, 120 + b, 8, h, f, at, EMBER);
  for (const x of [-12, -4, 4, 12]) c.tube([[cx + x, 85 + b], [cx + x, 95], [cx + x, 113], [cx + x, 123 + b]], 2, 2, IRON);
  // Piston arms ending in hammer and claw.
  for (const dir of [-1, 1]) {
    const push = wave(f, dir > 0 ? 0 : 3.14) * 6;
    c.ellipse(cx + dir * 50, 76 + b, 17, 16, COPPER);
    c.tube([[cx + dir * 54, 80 + b], [cx + dir * 76, 82], [cx + dir * 76, 92], [cx + dir * 76, 100]], 9, 8, IRON);
    c.tube([[cx + dir * 76, 98], [cx + dir * 76, 104], [cx + dir * 76, 110], [cx + dir * 76, 116 + push]], 4.5, 4.5, STEAM);
    rivets(c, [[cx + dir * 50, 70 + b]]);
  }
  const l = wave(f, 3.14) * 6, r = wave(f) * 6;
  c.poly([[cx - 92, 116 + l], [cx - 62, 116 + l], [cx - 60, 140 + l], [cx - 94, 140 + l]], BRASS, { round: 8, tex: 0.3 });
  c.poly([[cx - 94, 138 + l], [cx - 60, 138 + l], [cx - 62, 144 + l], [cx - 92, 144 + l]], IRON, { round: 3 });
  c.ellipse(cx + 76, 120 + r, 11, 10, BRASS);
  for (const dir of [-1, 1]) c.tube([[cx + 76 + dir * 6, 122 + r], [cx + 76 + dir * 20, 132 + r], [cx + 76 + dir * 17, 142 + r], [cx + 76 + dir * 4, 148 + r]], 5, 1, TIN);
  // Head: an iron dome with one great lens.
  c.poly(dome(cx, 62 + b, 27, 30), IRON, { round: 14 });
  c.poly([[cx - 30, 58 + b], [cx + 30, 58 + b], [cx + 28, 66 + b], [cx - 28, 66 + b]], BRASS, { round: 4 });
  lens(c, cx, 48 + b, 11, f, EMBER, '#ff4020');
  for (const dir of [-1, 1]) {
    lens(c, cx + dir * 19, 52 + b, 3.6, f, EMBER, '#ff8020');
    c.tube([[cx + dir * 16, 40 + b], [cx + dir * 32, 34], [cx + dir * 38, 20], [cx + dir * 30, 10 + b]], 5, 1, BRASS);
  }
  c.tube([[cx, 33 + b], [cx, 22], [cx, 16], [cx, 8 + b]], 2.4, 1.4, BRASS);
  c.ellipse(cx, 7 + b, 4.5, 4.5, GLASS); c.glow(cx, 7 + b, 11, '#40f0ff', 0.7);
  if (f % 2) bolt(c, cx - 30, 10 + b, cx - 3, 7 + b, f, '#80f0ff'); else bolt(c, cx + 3, 7 + b, cx + 30, 10 + b, f, '#80f0ff');
}

build('gearwork', [
  ['sentinel', sentinel, 128, 128],
  ['spider', cogspider, 128, 128],
  ['golem', brassgolem, 128, 128],
  ['beetle', steambeetle, 128, 128],
  ['hound', clockhound, 128, 128],
  ['drone', drone, 128, 128],
  ['engine', engine, 192, 184],
]);
