// The monsters of the Hollow Caverns (floors 11 to 20). Run with `node scripts/pixel/caverns.mjs [preview.png]`.
import { bolt, build, crystal, dome, motes, pose, ramp, shadow, spike, wave, wing } from './lib.mjs';

const ROCK = ramp('#120e0c', '#2e2622', '#4a3e36', '#6c5c4e', '#94806a', '#bea88a');
const CHITIN = ramp('#140c08', '#3a2416', '#5e3c22', '#885a32', '#b88048', '#e0ac6c');
const GRUB = ramp('#2a1c14', '#7a5c44', '#a88462', '#d0ac84', '#f0d4ac');
const PALE = ramp('#2a2418', '#766a50', '#a89a76', '#d6caa0', '#f6eecb');
const HIDE = ramp('#0c0a14', '#221c34', '#362e50', '#4e4470', '#6c6292');
const SKIN = ramp('#1a0c14', '#3c1e30', '#5c3048', '#7e4660', '#a4627a');
const TOAD = ramp('#0e1210', '#27302a', '#3e4a3c', '#5c6a50', '#808e68', '#aab684');
const FUR = ramp('#0e0908', '#261a16', '#3e2c24', '#5a4034', '#7c5a46');
const AMBER = ramp('#2a1402', '#8a4a06', '#d8860e', '#ffc238', '#fff0a0');
const MAW = ramp('#0a0204', '#200608', '#44101a', '#78202a');

/** A beetle that scuttles over the rocks. */
function skitter(c, f) {
  const b = Math.round(wave(f));
  shadow(c, 64, 122, 46);
  for (const [i, kx, fx, ky] of [[0, 30, 46, 82], [1, 40, 54, 94], [2, 30, 40, 108]]) {
    for (const dir of [-1, 1]) {
      const k = wave(f, i * 2.1 + (dir > 0 ? 2 : 0)) * 3;
      c.tube([[64 + dir * 18, 88 + b], [64 + dir * 26, ky - 8], [64 + dir * kx, ky - 8 + k], [64 + dir * (kx + 8), ky + k]], 4.5, 3, CHITIN, { bias: -0.15 });
      c.tube([[64 + dir * (kx + 8), ky + k], [64 + dir * (kx + 14), ky + 6], [64 + dir * fx, 112], [64 + dir * fx, 122 + Math.min(0, k)]], 3, 1, CHITIN);
    }
  }
  c.poly(dome(64, 100 + b, 34, 46), CHITIN, { round: 24, tex: 0.35, grain: 6 });
  c.line(64, 55 + b, 64, 98 + b, '#140c08'); c.line(65, 55 + b, 65, 98 + b, '#e0ac6c', 130);
  for (const [x, y, r] of [[48, 70, 4], [80, 68, 3.5], [42, 86, 3], [86, 84, 4], [54, 60, 2.5]]) c.ellipse(x, y + b, r, r, ROCK, { tex: 0.6, grain: 2 });
  for (const x of [52, 76]) c.tube([[x - 8, 62 + b], [x - 10, 72], [x - 8, 82], [x - 3, 90 + b]], 0.8, 0.8, PALE, { edge: false, alpha: 120 });
  c.ellipse(64, 100 + b, 22, 15, CHITIN, { tex: 0.5, bias: -0.08 });
  for (const dir of [-1, 1]) {
    const open = wave(f, 1) * 3;
    c.tube([[64 + dir * 12, 108 + b], [64 + dir * (24 + open), 112], [64 + dir * (20 + open), 120], [64 + dir * 6, 119 + b]], 4, 1, PALE);
    c.eye(64 + dir * 10, 98 + b, 5, '#ffcf3a', { shut: Math.floor(f) === 3 });
    c.tube([[64 + dir * 8, 88 + b], [64 + dir * 18, 62], [64 + dir * 34, 52 + wave(f, dir) * 4], [64 + dir * 46, 58 + wave(f, dir) * 6]], 1.8, 0.7, CHITIN);
    c.ellipse(64 + dir * 46, 58 + wave(f, dir) * 6, 2.8, 2.8, AMBER);
  }
}

/** A fat grub armoured with stone. */
function grub(c, f) {
  const s = wave(f);
  shadow(c, 64, 122, 50);
  const parts = [[108, 108, 12], [95, 103, 17], [79, 97, 22], [63, 90, 24], [50, 78, 23]];
  parts.forEach(([x, y, r], i) => {
    const dy = wave(f, i * 1.3) * 2.5;
    for (const dx of [-r * 0.45, r * 0.45]) c.tube([[x + dx, y + r * 0.6], [x + dx, y + r], [x + dx - 2, 118], [x + dx - 3, 121]], 3.4, 2.4, GRUB, { bias: -0.15 });
    c.ellipse(x, y + dy, r, r * 0.95, GRUB, { tex: 0.4, grain: 3 });
    c.poly(dome(x, y - r * 0.25 + dy, r * 0.82, r * 0.82), ROCK, { round: r * 0.6, tex: 0.9, grain: 3, seed: i });
    spike(c, x + 3, y - r + dy, 285, 8 + i * 1.5, 4, ROCK, { tex: 0.5 });
  });
  const h = s * 2;
  c.ellipse(34, 66 + h, 22, 21, GRUB, { tex: 0.35 });
  c.poly(dome(36, 60 + h, 23, 20), ROCK, { round: 12, tex: 0.9, grain: 3, seed: 9 });
  spike(c, 30, 42 + h, 250, 14, 5, ROCK); spike(c, 46, 43 + h, 290, 11, 4.5, ROCK);
  for (const [x, r] of [[24, 4.6], [40, 4]]) c.eye(x, 68 + h, r, '#8dffd0', { shut: Math.floor(f) === 2 });
  c.ellipse(26, 81 + h, 10, 6 + s, MAW, { flat: 0.4 });
  for (const x of [19, 24, 30]) { spike(c, x, 76 + h, 90, 5, 2, PALE); spike(c, x + 2, 87 + h + s, 270, 4, 2, PALE); }
  for (const dir of [-1, 1]) c.tube([[26 + dir * 9, 80 + h], [26 + dir * 17, 84], [26 + dir * 13, 92], [26 + dir * 4, 91 + h]], 3, 0.8, PALE);
  crystal(c, 80, 80 + s, 260, 16, 4, ramp('#0c2030', '#1c5a80', '#30a0c0', '#8ae8f0', '#e8ffff'));
  crystal(c, 68, 70 + s, 235, 11, 3, ramp('#0c2030', '#1c5a80', '#30a0c0', '#8ae8f0', '#e8ffff'));
  motes(c, [[10, 104], [116, 70], [56, 40]], f, '#c8b090');
}

/** A bat that lives where no light reaches. */
function bat(c, f) {
  const flap = pose([14, 2, -12, 2], f), y = 66 - flap * 0.35;
  shadow(c, 64, 122, 26);
  for (const dir of [-1, 1]) wing(c, 64 + dir * 10, y - 2, dir, 52, flap, SKIN, HIDE);
  c.ellipse(64, y + 8, 17, 21, HIDE, { tex: 0.8, grain: 2 });
  c.ellipse(64, y + 14, 9, 12, FUR, { tex: 1, grain: 2, edge: false });
  for (const dir of [-1, 1]) {
    c.tube([[64 + dir * 7, y + 26], [64 + dir * 9, y + 32], [64 + dir * 8, y + 34], [64 + dir * 9, y + 37]], 2.6, 1.8, SKIN);
    for (const a of [65, 90, 115]) spike(c, 64 + dir * 9, y + 37, a, 6, 1.4, PALE);
  }
  c.ellipse(64, y - 12, 16, 14, HIDE, { tex: 0.7, grain: 2 });
  for (const dir of [-1, 1]) {
    c.poly([[64 + dir * 5, y - 22], [64 + dir * 22, y - 44], [64 + dir * 18, y - 14]], HIDE, { round: 5 });
    c.poly([[64 + dir * 9, y - 21], [64 + dir * 19, y - 36], [64 + dir * 16, y - 18]], SKIN, { edge: false, round: 3 });
    c.eye(64 + dir * 7, y - 13, 3.8, '#ff5040', { pupil: false });
  }
  c.ellipse(64, y - 6, 3.5, 2.6, SKIN);
  c.poly([[56, y - 2], [72, y - 2], [69, y + 4], [59, y + 4]], MAW, { flat: 0.4 });
  spike(c, 59, y - 2, 90, 6, 1.8, PALE); spike(c, 69, y - 2, 90, 6, 1.8, PALE);
}

/** A hairy spider out of the tunnels. */
function spider(c, f) {
  const b = Math.round(wave(f) * 1.5);
  shadow(c, 64, 122, 52);
  [[22, 44, 34], [34, 58, 60], [34, 56, 82], [24, 34, 106]].forEach(([kx, fx, ky], i) => {
    for (const dir of [-1, 1]) {
      const k = wave(f, i * 1.6 + (dir > 0 ? 2 : 0)) * 3;
      const knee = [64 + dir * (kx + 16), ky + k];
      c.tube([[64 + dir * 10, 86 + b], [64 + dir * 18, ky + 10], [64 + dir * (kx + 6), ky - 4], knee], 5, 3.6, FUR, { tex: 1, grain: 2 });
      c.tube([knee, [knee[0] + dir * 8, ky + 8], [64 + dir * (fx + 4), 106], [64 + dir * fx, 122 - (k > 2 ? 4 : 0)]], 3.6, 0.8, FUR, { tex: 0.8, grain: 2 });
      for (let t = 0.2; t < 1; t += 0.2) c.line(knee[0] + dir * 6 * t, knee[1] + (115 - ky) * t, knee[0] + dir * (6 * t + 4), knee[1] + (115 - ky) * t - 3, '#7c5a46');
    }
  });
  c.ellipse(64, 66 + b, 26, 25, FUR, { tex: 1, grain: 2, seed: 3 });
  c.poly([[64, 48 + b], [74, 62 + b], [64, 66 + b], [72, 80 + b], [64, 76 + b], [56, 80 + b], [64, 66 + b], [54, 62 + b]], AMBER, { round: 3, bias: -0.1 });
  c.ellipse(64, 92 + b, 20, 17, FUR, { tex: 0.9, grain: 2 });
  for (const dir of [-1, 1]) {
    const open = wave(f, 2) * 2;
    c.tube([[64 + dir * 8, 100 + b], [64 + dir * (15 + open), 106], [64 + dir * (14 + open), 112], [64 + dir * (7 + open), 118 + b]], 4.4, 1, ramp('#10040a', '#380c18', '#601824', '#902c34', '#c85048'));
  }
  for (const [x, y, r] of [[-8, -2, 4.6], [8, -2, 4.6], [-15, -8, 2.6], [15, -8, 2.6], [-4, -10, 2.2], [4, -10, 2.2], [0, 7, 1.6]]) c.eye(64 + x, 91 + y + b, r, '#ff3a3a', { pupil: false, shut: Math.floor(f) === 3 && r < 3 });
}

/** A pale cave toad with crystals on its back. */
function toad(c, f) {
  const b = Math.round(wave(f)), puff = wave(f, 0.5);
  const GLASS = ramp('#1a0a30', '#4c2a86', '#7a4ac0', '#b48aee', '#f0e0ff');
  shadow(c, 64, 121, 48);
  for (const [x, y, a, len] of [[42, 56, 235, 26], [56, 46, 262, 32], [74, 46, 280, 24], [88, 56, 305, 28], [98, 68, 325, 16]]) crystal(c, x, y + b, a, len, 6, GLASS);
  c.glow(64, 46 + b, 34, '#a878ff', 0.25);
  for (const [x, dir] of [[28, -1], [100, 1]]) {
    c.ellipse(x, 94 + b, 17, 20, TOAD, { angle: dir * 28, tex: 0.8, seed: x, bias: -0.1 });
    c.tube([[x + dir * 4, 105], [x + dir * 16, 111], [x + dir * 12, 118], [x + dir * 2, 118]], 6, 4, TOAD);
    for (const dx of [-2, 6, 14]) c.tube([[x + dir * 4, 118], [x + dir * (6 + dx / 2), 119], [x + dir * (8 + dx), 120], [x + dir * (8 + dx), 122]], 2.6, 1.8, TOAD);
  }
  c.ellipse(64, 80 + b, 39, 32 - b, TOAD, { tex: 0.9, grain: 4 });
  c.ellipse(64, 96 + b, 26 + puff * 3, 18 + puff * 3, PALE, { tex: 0.35, bias: -0.12 });
  c.ellipse(64, 66 + b, 33, 22, TOAD, { tex: 0.85, grain: 4, seed: 21 });
  c.tube([[33, 72 + b], [46, 84], [82, 84], [95, 72 + b]], 2.4, 2.4, MAW, { flat: 0.4 });
  for (const x of [44, 84]) {
    c.ellipse(x, 52 + b, 12, 12, TOAD, { tex: 0.6, seed: x });
    c.eye(x, 52 + b, 6, '#c090ff', { shut: Math.floor(f) === 3 });
    c.tube([[x - 11, 47 + b], [x - 5, 40], [x + 5, 40], [x + 11, 47 + b]], 3, 3, TOAD);
  }
  for (const [x, y, r] of [[34, 78, 4], [94, 80, 4.2], [50, 60, 2.6], [80, 61, 2.4], [26, 92, 3], [102, 94, 3.2], [64, 54, 2.2]]) c.ellipse(x, y + b, r, r, ROCK, { bias: 0.1 });
  for (const [x, dir] of [[44, -1], [84, 1]]) {
    c.tube([[x, 90 + b], [x + dir * 6, 99], [x + dir * 2, 108], [x + dir * 4, 116]], 8.5, 6, TOAD, { tex: 0.7, seed: x });
    for (const dx of [-8, 0, 8]) c.tube([[x + dir * 4, 116], [x + dir * 4 + dx * 0.5, 118], [x + dir * 4 + dx, 119], [x + dir * 4 + dx, 121]], 3, 2.2, TOAD);
  }
}

/** A skull with a spine that rattles by itself. */
function rattler(c, f) {
  const b = Math.round(wave(f) * 3), chatter = Math.floor(f) % 2 ? 4 : 0, s = wave(f, 1);
  shadow(c, 64, 122, 30);
  c.glow(64, 54 + b, 46, '#ff8a30', 0.18);
  for (let i = 9; i >= 0; i--) {
    const t = i / 9, x = 64 + Math.sin(t * 5 + f * 1.57) * 16 * t + t * 14, y = 82 + b + t * 36 - t * b;
    c.ellipse(x, y, 8 - t * 4.5, 5 - t * 2.5, PALE, { bias: -0.1 });
    for (const dir of [-1, 1]) if (i < 7) c.tube([[x, y], [x + dir * (12 - i), y - 3], [x + dir * (18 - i), y], [x + dir * (19 - i), y + 8 - t * 4]], 2, 0.8, PALE, { bias: -0.15 });
  }
  c.poly([[42, 66 + b + chatter], [86, 66 + b + chatter], [78, 82 + b + chatter], [64, 86 + b + chatter], [50, 82 + b + chatter]], PALE, { round: 6, tex: 0.3, bias: -0.1 });
  for (let x = 49; x < 80; x += 6) spike(c, x + 2, 71 + b + chatter, 270, 6, 2.4, PALE, { bias: 0.1 });
  c.ellipse(64, 46 + b, 30, 26, PALE, { tex: 0.35, grain: 4 });
  c.poly([[38, 52 + b], [90, 52 + b], [80, 68 + b], [48, 68 + b]], PALE, { round: 6, tex: 0.3 });
  for (let x = 50; x < 78; x += 6) spike(c, x + 2, 66 + b, 90, 7, 2.6, PALE, { bias: 0.1 });
  for (const dir of [-1, 1]) {
    const x = 64 + dir * 13;
    c.ellipse(x, 50 + b, 9, 9, MAW, { flat: 0.2 });
    c.glow(x, 50 + b, 11 + s, '#ff9a30', 0.7);
    c.ellipse(x, 50 + b, 3.4, 3.4, AMBER, { edge: false });
    c.tube([[64 + dir * 22, 30 + b], [64 + dir * 40, 24], [64 + dir * 44, 8], [64 + dir * 32, 4 + b]], 6, 1, ROCK, { tex: 0.4 });
  }
  c.poly([[64, 56 + b], [68, 64 + b], [64, 62 + b], [60, 64 + b]], MAW, { flat: 0.2 });
  c.line(56, 22 + b, 62, 34 + b, '#766a50'); c.line(62, 34 + b, 58, 40 + b, '#766a50');
  motes(c, [[18, 60], [110, 50], [30, 96], [100, 90]], f, '#ff9a30', '#ffe0a0');
}

/** Deepmaw: a great worm that broke out of the floor, all mouth and stone. */
function deepmaw(c, f) {
  const b = Math.round(wave(f) * 2), s = wave(f, 1), cx = 96;
  shadow(c, cx, 170, 80);
  // Coils behind.
  for (const dir of [-1, 1]) {
    c.tube([[cx + dir * 24, 160], [cx + dir * 66, 120], [cx + dir * 92, 100 + s * dir * 5], [cx + dir * 74, 72 - s * dir * 6]], 15, 4, GRUB, { tex: 0.5, bias: -0.25 });
    for (const [x, y] of [[56, 128], [70, 112], [78, 92]]) spike(c, cx + dir * x, y, dir > 0 ? -30 : 210, 14, 6, ROCK, { tex: 0.6 });
    spike(c, cx + dir * 74, 72 - s * dir * 6, dir > 0 ? -70 : 250, 16, 5, PALE);
  }
  // Trunk in rings.
  for (let i = 0; i < 6; i++) {
    const y = 162 - i * 17, w = 44 - i * 2.5 + Math.sin(i) * 3;
    c.ellipse(cx + Math.sin(i * 0.9 + f * 1.57) * 2, y + (i > 2 ? b : 0), w, 17, GRUB, { tex: 0.5, grain: 4, seed: i });
    for (const dir of [-1, 1]) {
      c.ellipse(cx + dir * (w - 8), y - 2 + (i > 2 ? b : 0), 12, 11, ROCK, { angle: dir * 30, tex: 0.9, grain: 3, seed: i + 20 });
      if (i % 2) spike(c, cx + dir * (w + 1), y - 4 + b, dir > 0 ? -20 : 200, 17, 6, ROCK, { tex: 0.5 });
    }
  }
  // Arms of stone that hold on to the ground.
  for (const dir of [-1, 1]) {
    c.tube([[cx + dir * 36, 100 + b], [cx + dir * 66, 110], [cx + dir * 70, 134], [cx + dir * 64, 154]], 12, 10, ROCK, { tex: 0.9, grain: 3, seed: dir + 5 });
    c.ellipse(cx + dir * 64, 154, 15, 12, ROCK, { tex: 1, grain: 3 });
    for (const a of [50, 90, 130]) spike(c, cx + dir * 64 + Math.cos((a * Math.PI) / 180) * 10, 160, a, 12, 4.5, PALE);
  }
  // The head: an open ring of jaws.
  const gape = 4 + s * 4, hy = 62 + b;
  c.ellipse(cx, hy, 52, 48, ROCK, { tex: 1, grain: 5, seed: 30 });
  c.ellipse(cx, hy + 3, 38, 34 + gape / 2, GRUB, { tex: 0.4 });
  c.ellipse(cx, hy + 6, 31, 27 + gape, MAW, { flat: 0.25 });
  c.ellipse(cx, hy + 14, 20, 15 + gape / 2, MAW, { edge: false, flat: 0.55 });
  c.ellipse(cx, hy + 18, 10, 8, ramp('#000000', '#040102', '#0c0306'), { edge: false, flat: 0.2 });
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2, x = cx + Math.cos(a) * 30, y = hy + 6 + Math.sin(a) * (26 + gape);
    spike(c, x, y, (a * 180) / Math.PI + 180, i % 2 ? 9 : 14, 3.2, PALE);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.26;
    spike(c, cx + Math.cos(a) * 18, hy + 12 + Math.sin(a) * 14, (a * 180) / Math.PI + 180, 5, 2, PALE, { bias: -0.2 });
  }
  // Mandibles, eyes and horns of crystal.
  for (const dir of [-1, 1]) {
    c.tube([[cx + dir * 40, hy + 14], [cx + dir * (62 + gape), hy + 30], [cx + dir * (52 + gape), hy + 56], [cx + dir * 24, hy + 52]], 9, 1.5, PALE, { tex: 0.3 });
    for (const [x, y, r] of [[30, -28, 5.5], [42, -12, 4.2], [16, -36, 3.6]]) c.eye(cx + dir * x, hy + y, r, '#ffb020', { pupil: false, shut: Math.floor(f) === 3 && r < 4 });
    const GLASS = ramp('#0c2030', '#1c5a80', '#30a0c0', '#8ae8f0', '#e8ffff');
    crystal(c, cx + dir * 34, hy - 34, dir > 0 ? -52 : 232, 34, 8, GLASS);
    crystal(c, cx + dir * 46, hy - 22, dir > 0 ? -26 : 206, 22, 5.5, GLASS);
  }
  crystal(c, cx, hy - 44, 270, 24, 7, ramp('#0c2030', '#1c5a80', '#30a0c0', '#8ae8f0', '#e8ffff'));
  c.glow(cx, hy - 54, 20, '#60e8ff', 0.35);
  // Broken ground at its foot.
  for (const [x, w, h] of [[-72, 14, 14], [-44, 18, 18], [-10, 16, 12], [22, 20, 16], [52, 15, 20], [78, 12, 11]]) {
    c.poly([[cx + x - w, 172], [cx + x - w / 3, 172 - h], [cx + x + w / 2, 172 - h * 0.6], [cx + x + w, 172]], ROCK, { round: 5, tex: 0.9, grain: 3 });
  }
  motes(c, [[10, 150], [180, 130], [24, 96], [170, 60], [150, 164]], f, '#c8b090');
  if (f === 2) bolt(c, cx - 8, hy - 58, cx + 10, hy - 68, f, '#8ae8f0');
}

build('caverns', [
  ['skitter', skitter, 128, 128],
  ['grub', grub, 128, 128],
  ['bat', bat, 128, 128],
  ['spider', spider, 128, 128],
  ['toad', toad, 128, 128],
  ['rattler', rattler, 128, 128],
  ['deepmaw', deepmaw, 192, 184],
]);
