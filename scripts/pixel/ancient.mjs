// The ancient bosses of the dungeons: each area's tower boss, grown old and terrible. They are built on the finished
// strips of the tower bosses, so run this again after painting those anew.
//   node scripts/pixel/ancient.mjs [sheet.png]
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';
import { Canvas, bolt, crystal, flame, gear, png, ramp, spike, wave } from './lib.mjs';

const PAD = 12;
const file = (name) => fileURLToPath(new URL(`../../src/assets/monsters/${name}.png`, import.meta.url));
/** The pixels of a PNG written by lib.mjs: every row unfiltered. */
function read(name) {
  const b = readFileSync(file(name)), data = [];
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20);
  for (let at = 8; at < b.length; at += b.readUInt32BE(at) + 12) if (b.toString('ascii', at + 4, at + 8) === 'IDAT') data.push(b.subarray(at + 8, at + 8 + b.readUInt32BE(at)));
  const rows = inflateSync(Buffer.concat(data)), px = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) px.set(rows.subarray(y * (w * 4 + 1) + 1, (y + 1) * (w * 4 + 1)), y * w * 4);
  return { w, h, px };
}

const RED = ramp('#1a0206', '#4a0612', '#8a1024', '#d02c40', '#ff7078');
const BONE = ramp('#14100c', '#3c3428', '#6c604a', '#a09070', '#d8ccac');
const FIRE = ramp('#5a0e02', '#c43806', '#ff8c1a', '#ffc238', '#fff09a');

/** Per theme: the skin of the wings, their struts, the light of the rune wheel and what drifts around. */
const LOOKS = [
  { skin: ['#04120a', '#0c2a18', '#164426', '#246038', '#3c8450'], rune: '#8aff6a', shard: ['#0c2410', '#2c6b2c', '#4c9c3c', '#8acc5a', '#d8ffa0'], drift: 'leaf' },
  { skin: ['#0e0806', '#261a12', '#3c2c1e', '#54402c', '#74583c'], rune: '#ffc46a', shard: ['#1a0a30', '#4c2a86', '#7a4ac0', '#b48aee', '#f0e0ff'], drift: 'crystal' },
  { skin: ['#04142c', '#0c2c54', '#14487c', '#2470a4', '#48a0cc'], rune: '#9ce8ff', shard: ['#0c2448', '#1c5080', '#3478a8', '#8cd0f0', '#ffffff'], drift: 'crystal' },
  { skin: ['#140402', '#3a0c04', '#5c1806', '#842a0a', '#b44410'], rune: '#ff8a20', shard: null, drift: 'flame' },
  { skin: ['#021416', '#062c30', '#0c464a', '#146468', '#24908c'], rune: '#50f0d8', shard: ['#06282c', '#14606a', '#24989c', '#6cdcd0', '#e0fffa'], drift: 'crystal' },
  { skin: ['#0c0824', '#1c1448', '#2e2470', '#463a9c', '#6a5cc8'], rune: '#fff08a', shard: null, drift: 'bolt' },
  { skin: ['#1a0e02', '#3c2406', '#5c3a0c', '#845614', '#b07a20'], rune: '#ffe070', shard: ['#2a1800', '#8a5c06', '#c8900e', '#ffc238', '#fff0a0'], drift: 'crystal' },
  { skin: ['#10020a', '#300616', '#520c24', '#781434', '#a82048'], rune: '#ff4060', shard: null, drift: 'blade' },
  { skin: ['#08090c', '#181c24', '#2a303c', '#404858', '#5c6678'], rune: '#ffa030', shard: ['#1c1004', '#5a3e0c', '#86621a', '#b4902c', '#e8cc68'], drift: 'gear' },
  { skin: ['#06031a', '#140a3c', '#241464', '#3a2494', '#5c40c8'], rune: '#c9a6ff', shard: ['#1a0a40', '#5030b0', '#8a60e8', '#c9a6ff', '#fff6d8'], drift: 'crystal' },
];

/** The tower boss each dungeon's boss was once; the last is Aethon. */
const BOSSES = ['verdant/warden', 'caverns/deepmaw', 'frost/matron', 'ember/colossus', 'sunken/regent', 'storm/sovereign', 'dunes/pharaoh', 'crimson/countess', 'gearwork/engine', 'astral/aethon'];

/** The dark sun behind the figure, with a wheel of runes that turns. */
function sun(c, x, y, r, f, look) {
  for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) {
    const d = Math.hypot(u, v) / r;
    if (d > 1) continue;
    const step = Math.min(4, Math.floor((1 - d) * 7 + ((u + v) & 1) * 0.5));
    c.set(x + u, y + v, [[60, 6, 20], [36, 3, 16], [20, 2, 12], [10, 1, 8], [4, 0, 4]][step], d > 0.93 ? 130 : 205);
  }
  const ring = (radius, color, alpha, gap = 0) => {
    for (let a = 0; a < 360; a += 40 / radius) if (!gap || (a + f * gap / 4) % gap < gap * 0.7) c.set(x + Math.cos(a / 57.3) * radius, y + Math.sin(a / 57.3) * radius, color, alpha);
  };
  const rune = [1, 3, 5].map((i) => parseInt(look.rune.slice(i, i + 2), 16)), red = [208, 44, 64];
  ring(r + 1, red, 230); ring(r + 2, red, 140);
  ring(r - 8, rune, 150); ring(r - 18, red, 120, 18);
  // Runes between the two outer rings, moving one place in four frames.
  for (let i = 0; i < 20; i++) {
    const a = (i + f / 4) * 18 / 57.3, px = x + Math.cos(a) * (r - 4), py = y + Math.sin(a) * (r - 4), kind = i % 4;
    const marks = [[[0, -2], [0, -1], [0, 0], [0, 1], [0, 2], [1, -1]], [[-1, -2], [0, -1], [1, 0], [0, 1], [-1, 2]], [[-2, 0], [-1, 0], [0, 0], [1, 0], [0, -2], [0, 2]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]]][kind];
    for (const [u, v] of marks) c.set(px + u, py + v, rune, 220);
  }
  // Teeth around the rim.
  for (let i = 0; i < 16; i++) spike(c, x + Math.cos((i + f / 4) * 22.5 / 57.3) * (r + 2), y + Math.sin((i + f / 4) * 22.5 / 57.3) * (r + 2), (i + f / 4) * 22.5, 9, 3.4, RED);
}

/** A great torn wing from the shoulder at (x, y); `dir` is -1 to the left. */
function wingOf(c, x, y, dir, span, f, skin) {
  const lift = wave(f) * 7, k = span / 100;
  const at = (u, v) => [x + dir * u * k, y + v * k - lift * (u / 100)];
  c.poly([at(0, -6), at(20, -34), at(48, -52), at(76, -58), at(102, -54), at(88, -44), at(90, -32), at(100, -20), at(82, -22), at(80, -10), at(88, 8), at(68, 0), at(60, 8), at(64, 30), at(46, 18), at(36, 22), at(36, 46), at(20, 30), at(0, 20)], skin, { round: 7, tex: 0.6, grain: 7 });
  // Holes torn into the skin, edged in red.
  for (const [u, v, r] of [[62, -26, 5], [42, -4, 4], [74, -40, 3]]) {
    const [px, py] = at(u, v);
    c.ellipse(px, py, r * k + 1, r * k * 0.8 + 1, RED, { flat: 0.3, edge: false });
    c.ellipse(px, py, r * k, r * k * 0.8, ramp('#060205', '#0a0308', '#10040a'), { edge: false, flat: 0.3 });
  }
  const elbow = at(34, -40);
  for (const tip of [at(102, -54), at(100, -20), at(88, 8), at(64, 30), at(36, 46)]) c.tube([elbow, [(elbow[0] * 2 + tip[0]) / 3, (elbow[1] * 2 + tip[1]) / 3 - 7], [(elbow[0] + tip[0] * 2) / 3, (elbow[1] + tip[1] * 2) / 3 - 5], tip], 2.6 * k, 0.6, BONE);
  c.tube([at(0, 0), at(10, -20), at(22, -34), elbow], 6 * k, 3.4 * k, BONE, { tex: 0.5 });
  for (const tip of [at(102, -54), at(36, 46), at(64, 30)]) c.ellipse(tip[0], tip[1], 1.6, 1.6, RED);
  spike(c, elbow[0], elbow[1], dir > 0 ? 290 : 250, 16 * k, 3.4 * k, BONE);
}

/** The great horns behind the head. */
function horns(c, x, y) {
  for (const d of [-1, 1]) {
    c.tube([[x + d * 10, y + 30], [x + d * 44, y + 26], [x + d * 58, y + 2], [x + d * 44, y - 18]], 10, 0.8, ramp('#0c0406', '#2a0c14', '#48141e', '#6c2028', '#9c343c'), { tex: 0.35 });
    for (let k = 0; k < 4; k++) c.line(x + d * (22 + k * 8), y + 20 - k * 4, x + d * (26 + k * 8), y + 30 - k * 6, '#0c0406', 190);
  }
}

/** The eye that hangs over it. */
function eyeOver(c, x, y, f) {
  c.glow(x, y, 20 + wave(f) * 2, '#ff2840', 0.45);
  c.poly([[x - 15, y], [x - 7, y - 7], [x, y - 9], [x + 7, y - 7], [x + 15, y], [x + 7, y + 7], [x, y + 9], [x - 7, y + 7]], RED, { round: 4, tex: 0 });
  c.poly([[x - 11, y], [x - 5, y - 5], [x + 5, y - 5], [x + 11, y], [x + 5, y + 5], [x - 5, y + 5]], ramp('#6c3410', '#e8b040', '#ffe890', '#fff8d0'), { round: 3, flat: 0.7, edge: false });
  const look = [0, 1, 0, -1][f];
  for (let v = -4; v <= 4; v++) for (let u = -1; u <= 1; u++) if (Math.abs(v) < 4 || !u) c.set(x + look + u, y + v, [20, 2, 6]);
  c.dot(x + look - 2, y - 2, '#ffffff');
}

/** What floats around the figure, by area. */
function drift(c, look, w, h, f) {
  const spots = [[0.1, 0.2], [0.9, 0.24], [0.06, 0.62], [0.94, 0.6], [0.2, 0.82], [0.82, 0.84]];
  spots.forEach(([u, v], i) => {
    const x = u * w, y = v * h + wave(f, i * 1.7) * 3.5;
    const col = look.shard && ramp(...look.shard);
    if (look.drift === 'crystal') { c.glow(x, y, 11, look.rune, 0.3); crystal(c, x, y + 7, 270 + (i % 2 ? 14 : -14), 15, 4, col); }
    else if (look.drift === 'leaf') { c.glow(x, y, 9, look.rune, 0.25); for (const a of [-30, 90, 210]) spike(c, x, y, a + f * 8 + i * 20, 10, 3.4, col); }
    else if (look.drift === 'flame') { c.glow(x, y, 13, '#ff6010', 0.4); flame(c, x, y + 8, 5.5, 20, f, i, FIRE); }
    else if (look.drift === 'bolt') { c.glow(x, y, 10, look.rune, 0.35); bolt(c, x - 5, y - 10, x + 4, y + 10, (f + i) % 4); }
    else if (look.drift === 'blade') { c.glow(x, y, 10, look.rune, 0.3); spike(c, x, y - 6, 90, 20, 3, ramp('#2a2430', '#7c748c', '#b4acc4', '#f0ecff')); spike(c, x, y - 6, 270, 7, 1.6, RED); c.line(x - 5, y - 6, x + 5, y - 6, '#d4a42c'); }
    else { gear(c, x, y, 8.5, 8, f * 11 + i * 9, col); c.glow(x, y, 9, look.rune, 0.25); }
  });
}

/** The ring of runes on the floor; only its front half is drawn over the figure. */
function circle(c, x, y, rx, look, f, front) {
  for (let a = front ? 0 : 180; a < (front ? 180 : 360); a += 0.6) {
    const u = Math.cos(a / 57.3), v = Math.sin(a / 57.3);
    for (const [k, color, alpha] of [[1, '#d02c40', 220], [0.84, look.rune, 170]]) {
      if (k < 1 && (a + f * 6) % 24 > 15) continue;
      c.line(x + u * rx * k, y + v * rx * k * 0.16, x + u * rx * k, y + v * rx * k * 0.16, color, alpha);
    }
  }
}

const made = BOSSES.map((path, theme) => {
  const look = LOOKS[theme], skin = ramp(...look.skin);
  // The room around the boss for wings, wheel and eye; Aethon is larger to begin with.
  const aethon = theme === 9;
  // Aethon's strip has eight frames, of which every other one is used here.
  const count = aethon ? 8 : 4;
  const source = read(path), fw = source.w / count, fh = source.h;
  const width = aethon ? 340 : 296, height = aethon ? 244 : 214, ox = (width - (fw - PAD * 2)) / 2 - PAD, oy = height - (fh - PAD * 2) - PAD;
  const w = width + PAD * 2, h = height + PAD * 2;
  const sheet = new Canvas(w * 4, h);
  const solid = (x, y, f) => x >= 0 && y >= 0 && x < fw && y < fh && source.px[(y * source.w + f * (count / 4) * fw + x) * 4 + 3] > 200;
  // Where the figure's head is: the highest row that is wide near the middle.
  let top = 0;
  for (; top < fh; top++) { let n = 0; for (let x = fw / 2 - 26; x < fw / 2 + 26; x++) if (solid(x, top, 0)) n++; if (n > 5) break; }
  const ground = (aethon ? 216 : 170) + PAD + oy;
  const frames = Array.from({ length: 4 }, (_, f) => {
    const c = new Canvas(width, height, PAD);
    const cx = width / 2, head = oy + top, chest = oy + PAD + (fh - PAD * 2) * 0.46;
    sun(c, cx, chest, aethon ? 108 : 90, f, look);
    for (const d of [-1, 1]) wingOf(c, cx + d * 24, chest - 14, d, width / 2 - 26, f, skin);
    horns(c, cx, Math.max(20, head));
    circle(c, cx, ground - 2, aethon ? 130 : 112, look, f, false);
    // A red fire along the outline of the figure.
    for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
      if (solid(x, y, f)) continue;
      const near = (r) => solid(x - r, y, f) || solid(x + r, y, f) || solid(x, y - r, f) || solid(x, y + r, f);
      const d = near(1) ? 1 : near(2) ? 2 : near(3) || near(4) ? 3 : 0;
      if (d) c.set(ox + x, oy + y, [[255, 112, 120], [208, 36, 60], [138, 12, 40]][d - 1], [235, 190, 95][d - 1]);
    }
    // The figure itself, older and darker: shadows turn to blood, only what glows stays bright.
    for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
      const i = (y * source.w + f * (count / 4) * fw + x) * 4, a = source.px[i + 3];
      if (!a) continue;
      let [r, g, b] = source.px.subarray(i, i + 3);
      const light = (r * 0.3 + g * 0.55 + b * 0.15) / 255;
      if (light < 0.72) {
        const k = 0.55 + light * 0.4;
        r = r * k + (1 - light) * 22; g *= k * 0.9; b = b * k * 0.95 + (1 - light) * 6;
      }
      c.set(ox + x, oy + y, [Math.round(r), Math.round(g), Math.round(b)], a);
    }
    circle(c, cx, ground - 2, aethon ? 130 : 112, look, f, true);
    eyeOver(c, cx, Math.max(9, head - 17), f);
    drift(c, look, width, height, f);
    for (let i = 0; i < 16; i++) {
      const rise = ((f + i) % 4) * 6, x = cx + Math.sin(i * 7.3) * width * 0.34, y = ground - 6 - (i % 5) * 11 - rise;
      c.glow(x, y, 3.5, look.rune, 0.6); c.dot(x, y, '#ffffff');
    }
    for (let y = 0; y < h; y++) sheet.px.set(c.px.subarray(y * w * 4, (y + 1) * w * 4), (y * w * 4 + f * w) * 4);
    return c;
  });
  writeFileSync(file(`ancient/${theme}`), png(sheet.w, sheet.h, sheet.px));
  console.log(theme, width, height, ground - PAD, 'head', top);
  return { frames, w, h };
});

// A contact sheet for looking at.
const out = process.argv[2];
if (out) {
  const cw = Math.max(...made.map((m) => m.w)), ch = Math.max(...made.map((m) => m.h)), cols = 4, W = cw * cols, H = ch * Math.ceil(made.length / cols);
  const big = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) big.set([30, 34, 48, 255], i * 4);
  made.forEach(({ frames, w, h }, n) => {
    const x0 = (n % cols) * cw + (cw - w) / 2, y0 = Math.floor(n / cols) * ch + (ch - h), c = frames[0];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const s = (y * w + x) * 4, a = c.px[s + 3] / 255, d = ((y0 + y) * W + x0 + x) * 4;
      for (let k = 0; k < 3; k++) big[d + k] = Math.round(c.px[s + k] * a + big[d + k] * (1 - a));
    }
  });
  writeFileSync(out, png(W, H, big));
}
