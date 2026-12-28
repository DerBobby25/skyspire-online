// The scenery of the tower: for every area a wall tile, the view through the gate (four frames), the gate with its
// pillars, the floor, what hangs from the ceiling and the gate's look while a boss waits; the gate of the summits;
// and the hall behind the dungeon lobby.
// Run with `node scripts/pixel/scenery.mjs`; the pictures land in src/assets/scenery. Give a folder as argument to
// also get each area put together there, for looking at.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BIOMES, SUMMIT_GATE, noise } from '../../src/ui/biomes.ts';
import { beside, dungeonHall, inView, litter, wallDetails } from './details.mjs';
import { Canvas, bolt, crystal, flame, gear, png, ramp, spike, wave } from './lib.mjs';

/** One painted pixel is this many units of the gate's drawing. Backdrop.svelte counts on it. */
const UNIT = 1.5;
/** The parts of the gate's drawing the pictures cover: left, top, width, height. Backdrop.svelte counts on these. */
const VIEW = [39, -21, 422, 392];
const FRAME = [-35, -36, 570, 411];
const SUMMIT_FRAME = [-65, -144, 630, 519];
/** What stands beside the gate. */
const DECOR = [-330, -36, 1160, 440];
const FLOOR = { w: 2000, h: 460 };

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t));
/** A ramp of six colours around one, from its edge to its highlight. */
const around = (color, spread = 1) => ramp(...[[-0.62, '#05040a'], [-0.34, '#05040a'], [-0.16, '#05040a'], [0, color], [0.14, '#ffffff'], [0.3, '#ffffff']]
  .map(([t, to]) => (t ? mix(color, to, Math.abs(t) * spread) : color)));
const hsl = (h, s, l) => {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  return hex([0, 8, 4].map((n) => { const k = (n + h / 30) % 12; return 255 * (l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }));
};

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const dither = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
/** One of the colours of a list for a value from 0 to 1, dithered between neighbours. */
const pick = (colors, v, x, y) => {
  const at = Math.max(0, Math.min(colors.length - 1.001, v * (colors.length - 1)));
  return colors[Math.floor(at) + (at % 1 > dither(x, y) ? 1 : 0)];
};
const fill = (c, x0, y0, x1, y1, shade) => {
  for (let y = Math.max(0, Math.floor(y0)); y < Math.min(c.h, y1); y++) for (let x = Math.max(0, Math.floor(x0)); x < Math.min(c.w, x1); x++) {
    const colour = shade(x, y);
    if (colour) c.set(x, y, colour[0], colour[1] ?? 255);
  }
};
const save = (name, c) => writeFileSync(fileURLToPath(new URL(`../../src/assets/scenery/${name}.png`, import.meta.url)), png(c.w, c.h, c.px));

/** Noise that repeats after `px` by `py` cells, for tiles without seams. */
const value = (x, y, cell, w, h, seed) => {
  const nx = Math.round(w / cell), ny = Math.round(h / cell), gx = (x / w) * nx, gy = (y / h) * ny;
  const x0 = Math.floor(gx), y0 = Math.floor(gy), s = (t) => t * t * (3 - 2 * t), fx = s(gx - x0), fy = s(gy - y0);
  const n = (i, j) => noise(((i % nx) + nx) % nx + seed, ((j % ny) + ny) % ny + seed * 3);
  const a = n(x0, y0) + (n(x0 + 1, y0) - n(x0, y0)) * fx, b = n(x0, y0 + 1) + (n(x0 + 1, y0 + 1) - n(x0, y0 + 1)) * fx;
  return a + (b - a) * fy;
};

/** Irregular stones that tile: which stone a pixel is in, how far from its border and from which side it is lit. */
const stones = (x, y, cell, w, h, seed, squash = 1) => {
  const nx = Math.round(w / cell), ny = Math.round(h / (cell * squash));
  const cw = w / nx, ch = h / ny, i = Math.floor(x / cw), j = Math.floor(y / ch);
  let best = 1e9, next = 1e9, id = 0, dx = 0, dy = 0;
  for (let v = j - 1; v <= j + 1; v++) for (let u = i - 1; u <= i + 1; u++) {
    const a = ((u % nx) + nx) % nx, b = ((v % ny) + ny) % ny;
    const px = (u + 0.15 + noise(a + seed, b) * 0.7) * cw, py = (v + 0.15 + noise(b + seed, a + 5) * 0.7) * ch;
    const d = Math.hypot(x - px, (y - py) / squash);
    if (d < best) { next = best; best = d; id = a * 31 + b; dx = x - px; dy = y - py; }
    else if (d < next) next = d;
  }
  return { id, edge: next - best, lit: -(dx * 0.6 + dy * 0.8) / cell };
};

/** Courses of blocks: which block, the place inside it and its size. */
const courses = (x, y, bw, bh, w, h, shift = 0.5) => {
  const row = Math.floor(y / bh), rows = h / bh;
  const sx = x + ((row % rows) % 2) * bw * shift;
  const col = Math.floor(sx / bw), cols = w / bw;
  return { id: (col % cols) * 17 + (row % rows) * 53, u: sx - col * bw, v: y - row * bh };
};
const block = (x, y, b, bw, bh, colors, base, seed, w, h) => {
  if (b.u < 1 || b.v < 1) return colors[0];
  let v = base + (noise(b.id, seed) - 0.5) * 0.22 + (value(x, y, 8, w, h, seed) - 0.5) * 0.28 + (noise(x, y) - 0.5) * 0.08;
  if (b.v < 3 || b.u < 2) v += 0.16;
  if (b.v > bh - 3 || b.u > bw - 2) v -= 0.14;
  return pick(colors.slice(1), v, x, y);
};

// ---------------------------------------------------------------------------------------------------- walls

const WALL = 384;

/** The wall of an area, as a tile. */
function wall(theme) {
  const c = new Canvas(WALL, WALL), B = BIOMES[theme], W = WALL;
  const base = around(B.wall, 0.55);
  const faint = (t) => rgb(mix(B.wall, B.joint, t));
  const each = (f) => fill(c, 0, 0, W, W, (x, y) => [f(x, y)]);
  const wrap = (x, y, colour) => c.set(((x % W) + W) % W, ((y % W) + W) % W, colour);

  if (theme === 0) {
    each((x, y) => block(x, y, courses(x, y, 32, 16, W, W), 32, 16, base, 0.45, 1, W, W));
    for (let i = 0; i < 180; i++) {
      const x = noise(i, 1) * W, y = noise(i, 2) * W;
      for (let k = 0; k < 90; k++) {
        const u = x + (noise(k, i) - 0.5) * 26, v = y + (noise(i, k) - 0.5) * 12;
        if (value(u + W, v + W, 4, W, W, 9) > 0.45) wrap(Math.round(u), Math.round(v), faint(noise(k, i + 3) * 0.28));
      }
    }
  } else if (theme === 1 || theme === 3) {
    each((x, y) => {
      const s = stones(x, y, theme === 1 ? 38 : 32, W, W, theme + 2, theme === 1 ? 0.75 : 1.15);
      const n = value(x, y, 6, W, W, 4);
      if (theme === 3 && s.edge < 1.8 && value(x, y, 48, W, W, 7) > 0.62) return rgb(s.edge < 0.8 ? '#c8521a' : '#661c0a');
      if (s.edge < 1.6) return base[0];
      return pick(base.slice(1), 0.42 + s.lit * 0.8 + (noise(s.id, 3) - 0.5) * 0.3 + (n - 0.5) * 0.35, x, y);
    });
  } else if (theme === 2) {
    each((x, y) => {
      const b = courses(x, y, 48, 24, W, W);
      const colour = block(x, y, b, 48, 24, base, 0.45, 2, W, W);
      const streak = (b.u + b.v * 1.4) % 37;
      return b.u > 2 && b.v > 2 && streak < 3 && noise(b.id, 5) > 0.35 ? faint(0.26) : colour;
    });
  } else if (theme === 4) {
    each((x, y) => {
      const s = block(x, y, courses(x, y, 48, 32, W, W), 48, 32, base, 0.45, 4, W, W);
      return value(x, y, 24, W, W, 11) + (value(x, y, 6, W, W, 12) - 0.5) * 0.3 > 0.78 ? faint(0.12 + dither(x, y) * 0.05) : s;
    });
    for (let i = 0; i < 160; i++) {
      const x = Math.floor(noise(i, 4) * W), y = Math.floor(noise(i, 5) * W), r = 1 + Math.floor(noise(i, 6) * 2.5);
      for (let a = 0; a < 16; a++) wrap(x + Math.round(Math.cos(a / 2.55) * r), y + Math.round(Math.sin(a / 2.55) * r), faint(0.32));
    }
  } else if (theme === 5 || theme === 9) {
    const sky = theme === 5 ? ['#100c28', '#171238', '#201a4a', '#2c2462'] : ['#05030e', '#0b0618', '#140a2c', '#241048'];
    each((x, y) => {
      const n = value(x, y, 48, W, W, 3) * 0.6 + value(x, y, 16, W, W, 5) * 0.3 + value(x, y, 4, W, W, 8) * 0.1;
      return rgb(pick(sky.map((s) => s), (n - 0.28) * 1.8, x, y));
    });
    for (let i = 0; i < (theme === 9 ? 680 : 240); i++) {
      const x = Math.floor(noise(i, 14) * W), y = Math.floor(noise(i, 15) * W), big = noise(i, 16) > 0.93;
      const colour = rgb(mix(theme === 9 ? '#fff0c0' : '#d0c8ff', '#140a2c', noise(i, 17) * 0.55));
      wrap(x, y, colour);
      if (big) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) wrap(x + dx, y + dy, rgb(mix('#c9a6ff', '#140a2c', Math.abs(dx + dy) > 1 ? 0.6 : 0.3)));
    }
    if (theme === 9) {
      for (const [a, b] of [[[20, 30], [56, 58]], [[56, 58], [98, 44]], [[98, 44], [126, 92]], [[120, 140], [150, 118]], [[150, 118], [176, 160]]]) {
        for (let t = 0; t <= 1; t += 1 / 40) if (Math.round(t * 40) % 3) wrap(Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), rgb('#5c4a5c'));
        for (const [x, y] of [a, b]) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0], [0, -1]]) wrap(x + dx, y + dy, rgb(dx < 0 || dy < 0 ? '#8a7450' : '#ffe3a0'));
      }
    }
  } else if (theme === 6) {
    each((x, y) => block(x, y, courses(x, y, 48, 24, W, W), 48, 24, base, 0.46, 6, W, W));
    const GLYPHS = [
      ['.###.', '#...#', '#.#.#', '#...#', '.###.'], ['..#..', '.#.#.', '#...#', '#####', '.....'], ['#####', '..#..', '.###.', '..#..', '..#..'],
      ['.##..', '#..#.', '.##..', '..#..', '.###.'], ['.....', '.###.', '#.#.#', '.###.', '#...#'], ['#.#.#', '#.#.#', '.....', '#####', '.....'],
    ];
    for (let row = 0; row < 16; row++) for (let col = 0; col < 16; col++) {
      if (noise(row, col + 2) < 0.52) continue;
      const x = col * 24 + 8, y = row * 24 + 7, g = GLYPHS[Math.floor(noise(col, row) * GLYPHS.length)];
      g.forEach((line, j) => [...line].forEach((p, i) => { if (p === '#') { wrap(x + i * 2, y + j * 2, faint(0.28)); wrap(x + i * 2 + 1, y + j * 2, faint(0.28)); wrap(x + i * 2, y + j * 2 + 1, base[1]); } }));
    }
  } else if (theme === 7) {
    each((x, y) => pick(base.slice(1), 0.42 + (x % 24 < 2 ? -0.16 : 0) + (value(x, y, 24, W, W, 7) - 0.5) * 0.3, x, y));
    // A diamond lattice of ornaments.
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
      const u = (x % 48) - 24, v = (y % 64) - 32, d = Math.abs(u) / 24 + Math.abs(v) / 32;
      if (Math.abs(d - 1) < 0.045) wrap(x, y, faint(0.17));
      else if (d < 0.34) wrap(x, y, faint(d < 0.14 ? 0.3 : d > 0.25 ? 0.22 : 0.1));
      else if (Math.abs(u) + Math.abs(Math.abs(v) - 32) < 5) wrap(x, y, faint(0.24));
    }
  } else if (theme === 8) {
    each((x, y) => block(x, y, courses(x, y, 64, 48, W, W), 64, 48, base, 0.44, 8, W, W));
    for (let row = 0; row < 8; row++) for (let col = 0; col < 6; col++) {
      const x0 = col * 64 + (row % 2) * 32, y0 = row * 48;
      for (const [x, y] of [[6, 6], [56, 6], [6, 40], [56, 40], [32, 6]]) {
        wrap(x0 + x, y0 + y, faint(0.6)); wrap(x0 + x + 1, y0 + y, faint(0.4)); wrap(x0 + x, y0 + y + 1, faint(0.4)); wrap(x0 + x + 1, y0 + y + 1, base[0]); wrap(x0 + x + 2, y0 + y + 1, base[0]);
      }
    }
    for (const [x, y, r, teeth] of [[48, 70, 20, 10], [150, 30, 14, 8], [130, 140, 24, 12]]) gear(c, x, y, r, teeth, 4, around(mix(B.wall, B.joint, 0.12), 0.5));
  }
  wallDetails(c, theme);
  return c;
}

// ---------------------------------------------------------------------------------------------------- the view through the gate

const VW = Math.round(VIEW[2] / UNIT), VH = Math.round(VIEW[3] / UNIT);

const sky = (c, colors) => fill(c, 0, 0, VW, VH, (x, y) => [rgb(pick(colors, y / VH, x, y))]);
const disc = (c, cx, cy, r, color, alpha = 255) => fill(c, cx - r, cy - r, cx + r + 1, cy + r + 1, (x, y) => ((x - cx) ** 2 + (y - cy) ** 2 <= r * r ? [rgb(color), alpha] : null));
/** A range of hills or mountains: everything below the line through the points. */
const range = (c, points, colors, { rough = 4, seed = 1, rim } = {}) => fill(c, 0, 0, VW, VH, (x, y) => {
  let i = 0;
  while (i < points.length - 2 && x > points[i + 1][0]) i++;
  const [x0, y0] = points[i], [x1, y1] = points[i + 1];
  const top = y0 + ((y1 - y0) * (x - x0)) / (x1 - x0) + (noise(x >> 2, seed) - 0.5) * rough + (noise(x, seed + 1) - 0.5) * rough * 0.4;
  if (y < top) return null;
  const slope = (y1 - y0) / (x1 - x0);
  const lit = 0.55 + (slope < 0 ? 0.25 : -0.2) - Math.min(0.5, (y - top) / 90) + (noise((x + y) >> 2, (y >> 3) + seed) - 0.5) * 0.3;
  return [rgb(rim && y - top < 2 ? rim : pick(colors, lit, x, y))];
});
const twinkle = (c, n, f, color, seed, top = VH) => {
  for (let i = 0; i < n; i++) {
    const x = Math.floor(noise(i, seed) * VW), y = Math.floor(noise(i, seed + 1) * top);
    if ((i + f) % 4 === 0) continue;
    c.dot(x, y, color);
    if ((i + f) % 7 === 1) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) c.dot(x + dx, y + dy, color);
  }
};
const pine = (c, x, y, h, colors) => {
  for (let k = 0; k < 4; k++) {
    const top = y - h + k * h * 0.2, w = h * (0.12 + k * 0.07);
    c.poly([[x, top], [x + w, top + h * 0.34], [x - w, top + h * 0.34]], colors, { round: w * 0.7, tex: 0.7, grain: 3, edge: false });
  }
  c.poly([[x - 2, y - h * 0.2], [x + 2, y - h * 0.2], [x + 3, y], [x - 3, y]], ramp('#0c0804', '#1c1208', '#2c1c0c'), { edge: false });
};

const VIEWS = [
  function forest(c, f) {
    sky(c, ['#1d4a44', '#2e6a58', '#57956a', '#8ac47a', '#c8e89a']);
    disc(c, 205, 60, 22, '#e8ffc0', 60); disc(c, 205, 60, 14, '#f4ffd8');
    range(c, [[0, 150], [60, 110], [120, 140], [190, 100], [281, 135]], ['#3c7a5c', '#4c8c66', '#62a472'], { rough: 6, seed: 2 });
    range(c, [[0, 175], [70, 150], [140, 190], [210, 145], [281, 165]], ['#285c46', '#336c50', '#44825c'], { rough: 8, seed: 3 });
    // Light falling between the trees.
    for (const [x, w] of [[60, 14], [132, 20], [215, 12]]) fill(c, 0, 0, VW, VH, (px, py) => {
      const at = px - (x + py * 0.35 + wave(f, x) * 2);
      return at > 0 && at < w && dither(px, py) < 0.3 ? [rgb('#f4ffc0'), 55] : null;
    });
    inView[0](c, f);
    // A waterfall off the middle ridge.
    fill(c, 150, 150, 160, 232, (x, y) => [rgb(pick(['#8ad0c0', '#b8f0e0', '#f0fff8'], noise(x, (y - f * 5 + 400) % 20 >> 1), x, y)), 225]);
    for (const [x, y] of [[148, 232], [155, 235], [163, 233], [152, 238]]) c.ellipse(x + wave(f, x), y, 6, 3, ramp('#8ad0c0', '#b8f0e0', '#e0fff4', '#ffffff'), { edge: false });
    for (let i = 0; i < 12; i++) pine(c, 6 + i * 25 + noise(i, 4) * 10, 232 + noise(i, 5) * 10, 46 + noise(i, 6) * 30, ramp('#0c2418', '#16402a', '#1f5a35', '#2e7442'));
    range(c, [[0, 226], [80, 240], [150, 236], [220, 244], [281, 228]], ['#143a22', '#1c4c2a', '#2c6834'], { rough: 5, seed: 7, rim: '#4c9040' });
    for (const [x, h] of [[18, 118], [262, 134], [44, 72], [236, 80]]) pine(c, x, 262, h, ramp('#06140c', '#0c2418', '#143a22', '#1f5a35'));
    for (let i = 0; i < 26; i++) { const x = noise(i, 30) * VW, y = 232 + noise(i, 31) * 24; c.line(x, y, x + wave(f, i), y - 4, '#6aac4c'); if (i % 5 === 0) c.dot(x + wave(f, i), y - 5, '#ffd9ec'); }
    for (let i = 0; i < 14; i++) { const x = noise(i, 32) * VW + wave(f, i) * 3, y = 90 + noise(i, 33) * 140 + wave(f, i + 2) * 3; c.glow(x, y, 4, '#d8ff70', 0.5); c.dot(x, y, '#f8ffd0'); }
  },
  function cavern(c, f) {
    sky(c, ['#0c0806', '#160f0a', '#24180f', '#3d2b1d', '#2c1f15']);
    fill(c, 0, 0, VW, VH, (x, y) => { const d = Math.hypot((x - 140) / 110, (y - 140) / 100); return d < 1 && dither(x, y) < (1 - d) * 0.8 ? [rgb('#6a4a30'), 90] : null; });
    range(c, [[0, 120], [40, 175], [95, 130], [140, 185], [200, 120], [240, 180], [281, 135]], ['#24180f', '#32231a', '#443024'], { rough: 10, seed: 4 });
    const ROCKS = ramp('#0a0604', '#1a120c', '#2c2018', '#443024', '#5e4634');
    for (let i = 0; i < 16; i++) { const x = i * 19 + noise(i, 8) * 10, h = 24 + noise(i, 9) ** 2 * 90; c.poly([[x - 13, -2], [x + 13, -2], [x + 2, h * 0.7], [x, h]], ROCKS, { round: 8, tex: 0.8, grain: 4 }); if (i % 4 === f) c.dot(x, h + 8, '#9ad0f0'); }
    const GLOWING = [ramp('#0c2030', '#1c5a80', '#30a0c0', '#8ae8f0', '#e8ffff'), ramp('#1a0a30', '#4c2a86', '#7a4ac0', '#b48aee', '#f0e0ff')];
    inView[1](c, f);
    // A still lake.
    fill(c, 0, 222, VW, VH, (x, y) => [rgb(pick(['#06141c', '#0c2430', '#143848'], 0.5 + Math.sin(x * 0.12 + y * 0.9 + f * 1.57) * 0.3 - (y - 222) / 90, x, y))]);
    for (const [x, y] of [[60, 232], [190, 240], [120, 250]]) c.line(x + wave(f, x) * 4, y, x + 22 + wave(f, x) * 4, y, '#4c90a0', 170);
    for (let i = 0; i < 9; i++) { const x = i * 34 + noise(i, 10) * 12, h = 20 + noise(i, 11) * 52; c.poly([[x - 16, 226], [x - 3, 226 - h], [x + 2, 226 - h], [x + 17, 226]], ROCKS, { round: 8, tex: 0.8, grain: 4 }); }
    for (const [x, y, s, kind] of [[52, 218, 1.3, 0], [214, 214, 1.5, 1], [138, 226, 0.7, 0], [252, 150, 0.6, 0], [22, 162, 0.7, 1]]) {
      c.glow(x, y - 10 * s, 26 * s + wave(f, x) * 3, kind ? '#a878ff' : '#40d0f0', 0.45);
      for (const [a, len, w, dx] of [[270, 30, 6, 0], [240, 20, 4.5, -7], [300, 22, 4.5, 7], [215, 13, 3, -11]]) crystal(c, x + dx * s, y, a, len * s, w * s, GLOWING[kind]);
    }
    twinkle(c, 26, f, '#c8f0ff', 40, 200);
  },
  function peaks(c, f) {
    sky(c, ['#0c1c40', '#14305a', '#2c5c8c', '#5c9cc0', '#8fd0ea']);
    twinkle(c, 50, f, '#e8f8ff', 50, 110);
    // Northern lights.
    for (const [base, color, amp] of [[46, '#60f0b0', 14], [70, '#a890ff', 18]]) fill(c, 0, 0, VW, VH, (x, y) => {
      const top = base + Math.sin(x * 0.035 + f * 0.9 + base) * amp + Math.sin(x * 0.11 - f * 1.2) * 4;
      const d = (y - top) / 34;
      return d > 0 && d < 1 && dither(x, y) < (1 - d) * (0.5 + noise(x >> 1, base) * 0.5) ? [rgb(color), 120] : null;
    });
    disc(c, 60, 52, 12, '#f4faff'); disc(c, 65, 49, 11, '#14305a', 120);
    range(c, [[0, 170], [55, 90], [95, 150], [150, 66], [215, 160], [250, 120], [281, 155]], ['#2c4a78', '#46689a', '#7c9cc4'], { rough: 6, seed: 5, rim: '#e8f6ff' });
    fill(c, 0, 60, VW, 130, (x, y) => (c.px[(y * VW + x) * 4] < 130 && c.px[(y * VW + x) * 4 + 1] > 60 && y < 104 + noise(x >> 2, 9) * 24 && (Math.abs(x - 150) < (y - 62) * 0.6 || Math.abs(x - 55) < (y - 86) * 0.6) ? [rgb(pick(['#a8c8e8', '#d8ecfc', '#ffffff'], x < 150 && x > 120 || x < 55 ? 0.9 : 0.2, x, y))] : null));
    inView[2](c, f);
    range(c, [[0, 190], [60, 165], [120, 205], [190, 150], [240, 200], [281, 175]], ['#1c3a68', '#2c5080', '#4c74a4'], { rough: 7, seed: 6, rim: '#b8dcf4' });
    for (let i = 0; i < 14; i++) pine(c, 4 + i * 21 + noise(i, 4) * 9, 226 + noise(i, 5) * 8, 30 + noise(i, 6) * 26, ramp('#08142c', '#10243c', '#1c3854', '#386080'));
    range(c, [[0, 222], [70, 236], [150, 226], [210, 242], [281, 224]], ['#7cacd0', '#b4d4ec', '#f0faff'], { rough: 4, seed: 8, rim: '#ffffff' });
    for (const [x, y, s] of [[20, 238, 1], [258, 240, 1.2], [196, 248, 0.6]]) for (const [a, len, w, dx] of [[268, 40, 7, 0], [245, 24, 5, -8], [296, 28, 5, 8]]) crystal(c, x + dx * s, y, a, len * s, w * s, ramp('#0c2448', '#1e5898', '#3490cc', '#68c4ea', '#d8f8ff'));
    for (let i = 0; i < 70; i++) c.dot((noise(i, 60) * VW + wave(f, i) * 2) % VW, (noise(i, 61) * VH + f * 7) % VH, '#ffffff');
  },
  function volcano(c, f) {
    sky(c, ['#14040a', '#2a0a10', '#5c1810', '#a83c14', '#e8741f']);
    for (let i = 0; i < 9; i++) c.ellipse(120 + i * 12 + wave(f, i) * 3, 70 - i * 7 + noise(i, 2) * 8, 18 + i * 3, 11 + i * 1.6, ramp('#14080a', '#22100f', '#301816', '#442420', '#6a3420'), { tex: 0.9, grain: 7, edge: false, seed: i });
    range(c, [[0, 180], [40, 150], [70, 185], [281, 190]], ['#2a0c0c', '#3c1410', '#541c12'], { rough: 8, seed: 9 });
    range(c, [[0, 232], [112, 96], [126, 100], [140, 92], [154, 99], [168, 94], [281, 236]], ['#14070a', '#240d0e', '#3c1610', '#5a2414'], { rough: 4, seed: 10, rim: '#8a3414' });
    c.glow(140, 92, 40 + wave(f) * 5, '#ff8010', 0.55);
    for (const [pts, w] of [[[[136, 98], [130, 130], [142, 150], [112, 222]], 6], [[[146, 100], [160, 140], [152, 170], [196, 224]], 4.5], [[[140, 140], [146, 170], [134, 186], [140, 224]], 3]]) {
      c.tube(pts, w * 0.4, w, ramp('#5a0e02', '#a82806', '#e8560c', '#ff9a1a', '#ffe060'), { edge: false, tex: 0.9, grain: 5, seed: f * 3 });
    }
    for (let i = 0; i < 5; i++) flame(c, 122 + i * 9, 98, 4, 16 + noise(i, 3) * 14, f, i * 1.3, ramp('#5a0e02', '#c43806', '#ff8c1a', '#ffc238', '#fff09a'));
    fill(c, 0, 218, VW, VH, (x, y) => {
      const n = noise((x + f * 3) >> 3, y >> 2) * 0.5 + Math.sin(x * 0.07 + y * 0.35 + f * 1.57) * 0.25 + 0.3;
      return [rgb(pick(['#7a1a02', '#c83804', '#ff6a0c', '#ffa020', '#ffe060'], n, x, y))];
    });
    inView[3](c, f);
    for (let i = 0; i < 12; i++) { const x = i * 25 + noise(i, 12) * 14, h = 8 + noise(i, 13) * 34; c.poly([[x - 15, 262], [x - 6, 232 - h * 0.4], [x + 2, 240 - h], [x + 16, 262]], ramp('#08030a', '#140808', '#240e0c', '#3c1810', '#8a3010'), { round: 6, tex: 0.7, grain: 3 }); }
    for (let i = 0; i < 30; i++) { const x = noise(i, 14) * VW + wave(f, i) * 3, y = 210 - ((noise(i, 15) * 190 + f * 9) % 190); c.dot(x, y, i % 3 ? '#ffb040' : '#fff0a0'); }
  },
  function drowned(c, f) {
    sky(c, ['#1f8f86', '#147068', '#0c4c54', '#06303c', '#031c2c']);
    for (const [x, w] of [[50, 16], [120, 26], [200, 14], [244, 20]]) fill(c, 0, 0, VW, 230, (px, py) => {
      const at = px - (x - py * 0.28 + wave(f, x) * 4);
      return at > 0 && at < w && dither(px, py) < 0.55 * (1 - py / 230) ? [rgb('#c0fff0'), 80] : null;
    });
    range(c, [[0, 165], [50, 140], [110, 180], [170, 130], [230, 175], [281, 150]], ['#0a3c44', '#0e4a50', '#145c60'], { rough: 8, seed: 11 });
    inView[4](c, f);
    const STONE = ramp('#04181c', '#103438', '#1c5050', '#2c6c66', '#4c9486');
    const column = (x, top, w) => {
      c.poly([[x - w, 240], [x - w, top + 6], [x - w * 0.3, top], [x, top + 9], [x + w * 0.6, top + 2], [x + w, top + 8], [x + w, 240]], STONE, { round: w, tex: 0.6, grain: 4 });
      for (const k of [-0.5, 0, 0.5]) c.line(x + k * w, top + 14, x + k * w, 232, '#103438');
      c.poly([[x - w - 4, 232], [x + w + 4, 232], [x + w + 4, 244], [x - w - 4, 244]], STONE, { round: 4, tex: 0.5 });
    };
    column(70, 128, 8); column(202, 158, 8); column(108, 196, 9); column(34, 96, 13); column(242, 72, 14);
    // A fallen archway.
    c.tube([[132, 236], [128, 150], [190, 140], [196, 176]], 8, 7, STONE, { tex: 0.7, grain: 4 });
    c.ellipse(158, 232, 20, 15, STONE, { tex: 0.8 }); c.ellipse(151, 228, 4, 4.5, ramp('#020c0e', '#04181c', '#0a2428'), { edge: false }); c.ellipse(166, 228, 4, 4.5, ramp('#020c0e', '#04181c', '#0a2428'), { edge: false });
    range(c, [[0, 234], [70, 244], [160, 238], [230, 246], [281, 232]], ['#1c3c34', '#2c5444', '#4c7454'], { rough: 4, seed: 12, rim: '#7ca46c' });
    for (let i = 0; i < 18; i++) {
      const x = 4 + i * 16 + noise(i, 13) * 8, h = 16 + noise(i, 14) * 46, k = wave(f, i);
      c.tube([[x, 252], [x + k * 5, 252 - h * 0.35], [x - k * 4, 252 - h * 0.7], [x + k * 6, 252 - h]], 2.6, 0.7, ramp('#04201a', '#0c3c2c', '#186044', '#2f8a63', '#58b480'));
    }
    for (const [x, y, color] of [[20, 248, '#e0507c'], [96, 252, '#f4a04c'], [222, 250, '#e0507c'], [262, 246, '#c87ce0']]) for (const a of [225, 255, 285, 315]) c.tube([[x, y], [x + Math.cos(a / 57.3) * 6, y - 6], [x + Math.cos(a / 57.3) * 10, y - 9], [x + Math.cos(a / 57.3) * 12, y - 14]], 3, 1.6, around(color, 0.7));
    for (let i = 0; i < 9; i++) {
      const dir = i % 2 ? 1 : -1, x = 70 + noise(i, 15) * 140 + wave(f) * 5 * dir, y = 50 + noise(i, 16) * 90;
      c.ellipse(x, y, 5, 2.6, ramp('#04222c', '#0c3c48', '#14525c', '#206c70'), { edge: false });
      spike(c, x - dir * 3, y, dir > 0 ? 180 : 0, 6, 3 + (f % 2), ramp('#04222c', '#0c3c48', '#14525c'), { edge: false });
    }
    for (let i = 0; i < 26; i++) { const x = noise(i, 17) * VW + wave(f, i) * 2, y = 240 - ((noise(i, 18) * 240 + f * 6) % 240); c.dot(x, y, '#c8fff4'); if (i % 4 === 0) { c.dot(x + 2, y, '#8ad8cc'); c.dot(x + 1, y - 1, '#8ad8cc'); c.dot(x + 1, y + 1, '#8ad8cc'); } }
  },
  function heights(c, f) {
    sky(c, ['#120c30', '#241a56', '#3c2c80', '#5a46a4', '#8a78cc']);
    twinkle(c, 40, f, '#e4dcff', 70, 90);
    const cloud = (x, y, s, colors, seed) => {
      for (const [dx, dy, r] of [[-22, 4, 11], [-10, -2, 15], [6, -6, 18], [22, 1, 13], [34, 6, 8], [0, 6, 14]]) c.ellipse(x + dx * s, y + dy * s, r * s, r * s * 0.7, colors, { tex: 0.6, grain: 6, edge: false, seed: seed + dx });
    };
    const FAR = ramp('#2c2260', '#3a2e74', '#4a3c8a', '#5e4ea0', '#7a68b8'), DARK = ramp('#140e34', '#1c1646', '#281e5a', '#382c72', '#564694');
    cloud(60 + f, 60, 1.2, FAR, 1); cloud(226 - f, 90, 1, FAR, 2); cloud(140, 34, 1.6, DARK, 3);
    range(c, [[0, 205], [60, 170], [100, 200], [170, 150], [220, 205], [281, 180]], ['#342870', '#43368a', '#5848a0'], { rough: 9, seed: 13, rim: '#8a78cc' });
    if (f === 2) { bolt(c, 128, 46, 108, 120, f); bolt(c, 108, 120, 122, 176, f + 3); }
    if (f === 0) bolt(c, 232, 96, 246, 160, f + 1);
    const island = (x, y, w) => {
      const k = y + Math.round(wave(f, x) * 2);
      c.poly([[x - w, k], [x + w, k], [x + w * 0.55, k + w * 0.6], [x + w * 0.15, k + w * 1.15], [x - w * 0.2, k + w * 0.7], [x - w * 0.7, k + w * 0.45]], ramp('#100a2c', '#1c1646', '#2a2058', '#40327c', '#6450a8'), { round: w * 0.4, tex: 0.9, grain: 4 });
      c.ellipse(x, k, w, 4, ramp('#0c2830', '#1c4c54', '#2c6c6c', '#4c948c', '#7cc4ac'), { tex: 0.5 });
      return k;
    };
    const a = island(52, 134, 26), b = island(214, 150, 36), d = island(132, 196, 16);
    for (const [x, y, h] of [[44, a, 26], [66, a, 16], [226, b, 40], [198, b, 20]]) {
      c.poly([[x - 4, y], [x - 3, y - h], [x, y - h - 9], [x + 3, y - h], [x + 4, y]], ramp('#14102c', '#2c2260', '#4a3c8a', '#7a68b8', '#c0b0f0'), { round: 3 });
      c.glow(x, y - h - 9, 5, '#d8ceff', 0.8);
    }
    inView[5](c, f);
    fill(c, 132, d, 137, d + 40, (x, y) => (dither(x, y + f * 3) < 0.7 - (y - d) / 70 ? [rgb('#c0e8ff')] : null));
    for (const [x, y, s, seed] of [[10, 234, 1.4, 4], [80, 248, 1.3, 5], [160, 240, 1.5, 6], [240, 246, 1.4, 7], [120, 262, 1.6, 8], [281, 232, 1, 9]]) cloud(x + wave(f, seed) * 2, y, s, seed % 2 ? FAR : ramp('#3c3078', '#5a4c98', '#7a6cb8', '#a498d8', '#d0c8f4'), seed);
  },
  function desert(c, f) {
    sky(c, ['#2c1440', '#4a2350', '#a84a54', '#e87a4c', '#f4a94a', '#ffd98a']);
    twinkle(c, 24, f, '#ffe8c8', 80, 60);
    c.glow(78, 104, 58 + wave(f) * 3, '#ffd98a', 0.4); disc(c, 78, 104, 32, '#ffdc90'); disc(c, 74, 100, 24, '#ffeab0');
    for (const y of [112, 122, 130]) fill(c, 40, y, 118, y + 2 + (y > 120 ? 1 : 0), (x) => (Math.hypot(x - 78, y - 104) < 33 ? [rgb('#e87a4c')] : null));
    range(c, [[0, 178], [90, 160], [180, 182], [281, 158]], ['#a05a3c', '#b86c40', '#cc8448'], { rough: 2, seed: 14 });
    const pyramid = (x, base, h, w) => {
      c.poly([[x - w, base], [x, base - h], [x + w * 0.25, base]], ramp('#3c2014', '#9c6428', '#c08434', '#dca040', '#f4c060'), { flat: 0.85, edge: false, tex: 0.12 });
      c.poly([[x, base - h], [x + w, base - 6], [x + w * 0.25, base]], ramp('#3c2014', '#4c2c18', '#6c401c', '#845022', '#9c642c'), { flat: 0.5, edge: false, tex: 0.12 });
      for (let y = base - h + 8; y < base - 2; y += 7) { const t = (y - base + h) / h; c.line(x - w * t, y, x + w * 0.25 * t, y, '#8a5a22', 120); }
      c.poly([[x - w * 0.12, base - h * 0.88], [x, base - h], [x + w * 0.13, base - h * 0.88]], ramp('#8a5a10', '#e8b830', '#ffe880', '#fff4c0'), { edge: false, flat: 0.8 });
    };
    pyramid(226, 190, 60, 52); pyramid(160, 204, 104, 88);
    range(c, [[0, 196], [50, 182], [130, 212], [200, 194], [281, 216]], ['#a86c28', '#c88c34', '#e0aa48'], { rough: 2, seed: 15, rim: '#fcd880' });
    inView[6](c, f);
    // Palms by the water.
    fill(c, 176, 222, 250, 236, (x, y) => (((x - 213) / 37) ** 2 + ((y - 229) / 6) ** 2 < 1 ? [rgb(pick(['#1c5c8c', '#2c84ac', '#6cc4d8'], 0.4 + Math.sin(x * 0.3 + y + f * 1.57) * 0.3, x, y))] : null));
    for (const [x, h, lean] of [[190, 52, -8], [240, 66, 10], [252, 40, 4]]) {
      c.tube([[x, 228], [x + lean * 0.3, 228 - h * 0.4], [x + lean * 0.6, 228 - h * 0.7], [x + lean, 228 - h]], 4, 2.4, ramp('#1c0e04', '#4c2c10', '#6c441c', '#946428'), { tex: 0.8, grain: 2 });
      for (const a of [180, 215, 260, 310, 355]) {
        const tx = x + lean + Math.cos(a / 57.3) * 24, ty = 228 - h + Math.sin(a / 57.3) * 12 + 8 + wave(f, a);
        c.tube([[x + lean, 228 - h], [x + lean + Math.cos(a / 57.3) * 12, 228 - h - 8], [tx, ty - 10], [tx, ty]], 3.4, 0.5, ramp('#0c2410', '#1c4c20', '#2c6c2c', '#4c943c'));
      }
    }
    range(c, [[0, 226], [70, 248], [150, 232], [220, 256], [281, 244]], ['#8a5418', '#b47c28', '#d89c3c'], { rough: 2, seed: 16, rim: '#f4c864' });
    for (let i = 0; i < 40; i++) { const x = (noise(i, 19) * VW + f * 11) % VW, y = 190 + noise(i, 20) * 70; c.line(x, y, x + 4, y, '#ffdc9a', 190); }
  },
  function court(c, f) {
    sky(c, ['#0c030a', '#1c0614', '#3c0c20', '#64142c', '#8e1f3a']);
    twinkle(c, 46, f, '#ffb0c0', 90, 130);
    c.glow(140, 84, 76, '#ff3850', 0.3); disc(c, 140, 84, 40, '#e84c5c'); disc(c, 136, 80, 33, '#ff6a72');
    for (const [x, y, r] of [[124, 70, 7], [152, 92, 9], [132, 102, 5], [158, 66, 4]]) disc(c, x, y, r, '#c8384c');
    range(c, [[0, 196], [60, 172], [140, 204], [220, 170], [281, 190]], ['#1c0612', '#280a18', '#380e20'], { rough: 7, seed: 17 });
    const KEEP = ramp('#040104', '#0c0308', '#140610', '#220a18', '#38101f');
    const tower = (x, top, w) => {
      c.poly([[x - w, 236], [x - w, top], [x + w, top], [x + w, 236]], KEEP, { round: 6, tex: 0.3, grain: 3, edge: false });
      c.poly([[x - w - 4, top + 2], [x, top - w * 3], [x + w + 4, top + 2]], KEEP, { round: 5, edge: false });
      c.line(x, top - w * 3, x, top - w * 3 - 8, '#140610');
      for (let y = top + 12; y < 220; y += 24) {
        const lit = noise(x, y) > 0.4 && !((x + y + f) % 9 === 0);
        if (lit) c.glow(x, y + 3, 6, '#ffa030', 0.35);
        fill(c, x - 2, y, x + 2, y + 7, (px, py) => [rgb(lit ? (py < y + 3 ? '#ffd060' : '#ff9a2a') : '#2c0c18')]);
      }
    };
    tower(64, 150, 9); tower(92, 108, 11); tower(196, 120, 12); tower(224, 160, 9); tower(170, 148, 8); tower(140, 138, 20);
    c.poly([[84, 236], [84, 184], [204, 184], [204, 236]], KEEP, { round: 5, tex: 0.4, grain: 3, edge: false });
    for (let x = 86; x < 204; x += 10) c.poly([[x, 178], [x + 6, 178], [x + 6, 186], [x, 186]], KEEP, { edge: false });
    fill(c, 132, 204, 150, 236, (x, y) => (Math.hypot(x - 141, Math.min(0, y - 214)) < 9 ? [rgb(pick(['#ff9a2a', '#c85010', '#481408'], (y - 204) / 34, x, y))] : null));
    range(c, [[0, 230], [70, 236], [141, 226], [200, 240], [281, 228]], ['#0c0308', '#14050e', '#200914'], { rough: 4, seed: 18 });
    inView[7](c, f);
    // Rose bushes and a bare tree.
    for (const [x, dir] of [[14, 1], [268, -1]]) {
      c.tube([[x, 262], [x + dir * 8, 220], [x - dir * 6, 190], [x + dir * 4, 150]], 7, 2, KEEP, { tex: 0.5 });
      for (const [y, dx, dy] of [[206, 30, -26], [184, -18, -30], [168, 26, -20], [154, -10, -26]]) c.tube([[x, y], [x + dir * dx * 0.5, y - 4], [x + dir * dx * 0.7, y + dy * 0.6], [x + dir * dx, y + dy]], 3, 0.6, KEEP);
    }
    for (let i = 0; i < 24; i++) {
      const x = i * 12.4 + noise(i, 21) * 6, y = 246 + noise(i, 22) * 12;
      c.ellipse(x, y, 9, 7, ramp('#040802', '#0c1408', '#14200c', '#1c2c10'), { tex: 0.9, grain: 2, edge: false, seed: i });
      if (i % 2) c.ellipse(x + 2, y - 3, 2.4, 2.4, ramp('#2a0410', '#8a1028', '#c02038', '#ff5868'));
    }
    for (let i = 0; i < 6; i++) {
      const x = 60 + noise(i, 23) * 170 + wave(f, i) * 6, y = 40 + noise(i, 24) * 70 + wave(f, i * 2) * 4, up = (f + i) % 2 ? -3 : 2;
      c.line(x, y, x - 6, y + up, '#0c0308'); c.line(x, y, x + 6, y + up, '#0c0308'); c.line(x, y + 1, x - 4, y + up + 1, '#0c0308'); c.line(x, y + 1, x + 4, y + up + 1, '#0c0308'); c.dot(x, y - 1, '#0c0308');
    }
  },
  function foundry(c, f) {
    sky(c, ['#0c1018', '#141a24', '#2c2c30', '#4c4034', '#6d5a44']);
    const FAR = ramp('#14141c', '#201c20', '#2c2624', '#3c322c', '#54443a');
    for (let i = 0; i < 9; i++) {
      const x = 8 + i * 33 + noise(i, 25) * 10, top = 90 + noise(i, 26) * 80;
      c.poly([[x - 8, 240], [x - 6, top], [x + 6, top], [x + 8, 240]], FAR, { round: 5, edge: false, tex: 0.3 });
      for (let k = 0; k < 3; k++) { const age = (f + k * 1.4 + i) % 4; c.ellipse(x + age * 3, top - 6 - age * 7, 4 + age * 2.4, 3 + age * 2, ramp('#3c4450', '#4c545e', '#5c646e', '#747c86'), { edge: false, alpha: 170 - age * 30 }); }
    }
    const BRASS = ramp('#1c1004', '#4a320c', '#705014', '#94701c', '#bc9430'), IRON = ramp('#08090c', '#181c24', '#2a3040', '#404a5e', '#5c6880'), COPPER = ramp('#1a0808', '#48180c', '#6c2c18', '#904424', '#b86438');
    // Wheels that mesh and turn: a quarter of a tooth every frame.
    for (const [x, y, r, teeth, colors, dir] of [[74, 110, 46, 16, BRASS, 1], [138, 142, 30, 12, COPPER, -1], [208, 78, 60, 20, IRON, -1], [176, 156, 20, 9, BRASS, 1], [40, 182, 26, 11, IRON, -1]]) {
      gear(c, x, y, r, teeth, dir * f * (360 / teeth / 4), colors);
      for (let k = 0; k < 5 && r > 25; k++) { const a = ((k / 5) * 360 + dir * f * (360 / teeth / 4)) / 57.3; c.ellipse(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.11, r * 0.11, ramp('#08090c', '#0c0e14', '#14181f'), { edge: false }); }
    }
    for (const [y, r] of [[60, 5], [196, 7]]) { c.tube([[0, y], [90, y], [180, y], [281, y]], r, r, COPPER, { tex: 0.4 }); for (let x = 24; x < 281; x += 56) c.tube([[x, y - r - 2], [x, y], [x, y], [x, y + r + 2]], 3, 3, BRASS); }
    c.tube([[232, 60], [232, 110], [232, 150], [232, 236]], 6, 6, COPPER, { tex: 0.4 });
    inView[8](c, f);
    // Vats of molten metal.
    for (const x of [58, 206]) {
      c.poly([[x - 26, 214], [x + 26, 214], [x + 20, 250], [x - 20, 250]], IRON, { round: 8, tex: 0.4 });
      c.ellipse(x, 214, 25, 5, ramp('#5a0e02', '#c43806', '#ff8c1a', '#ffc238', '#fff09a'), { flat: 0.6 + wave(f, x) * 0.15 });
      c.glow(x, 208, 30 + wave(f, x) * 3, '#ff8010', 0.45);
      for (const dy of [224, 240]) c.tube([[x - 25, dy], [x - 8, dy + 4], [x + 8, dy + 4], [x + 25, dy]], 2, 2, BRASS);
    }
    fill(c, 0, 248, VW, VH, (x, y) => [rgb(x % 24 < 2 || y === 248 ? '#08090c' : pick(['#181c24', '#2a3040', '#404a5e'], 0.7 - (y - 248) / 20, x, y))]);
    for (let i = 0; i < 16; i++) { const x = noise(i, 27) * VW + wave(f, i) * 3, y = 214 - ((noise(i, 28) * 70 + f * 9) % 70); c.dot(x, y, '#ffc238'); }
  },
  function astral(c, f) {
    sky(c, ['#05020f', '#0d0724', '#1a0e42', '#2a1458', '#3b1d6e']);
    fill(c, 0, 0, VW, VH, (x, y) => {
      const n = noise(x >> 4, y >> 4) * 0.2 + Math.max(0, 1 - Math.hypot((x - 150) / 130, (y - 110) / 70));
      return dither(x, y) < (n - 0.3) * 0.7 ? [rgb(x + y > 250 ? '#8a2a80' : '#3c3c9c'), 110] : null;
    });
    twinkle(c, 130, f, '#fff6d8', 100, 230);
    // Arms of a galaxy that turns.
    for (let arm = 0; arm < 2; arm++) for (let i = 0; i < 420; i++) {
      const t = i / 420, a = t * 7.4 + arm * Math.PI + f * (Math.PI / 24), r = 8 + t * 108;
      const x = 141 + Math.cos(a) * r + (noise(i, arm) - 0.5) * (6 + t * 16), y = 118 + Math.sin(a) * r * 0.55 + (noise(arm, i) - 0.5) * (4 + t * 10);
      c.glow(x, y, 3, arm ? '#ff8fe0' : '#c9a6ff', 0.22 * (1 - t * 0.6));
      if (i % 4 === 0) c.dot(x, y, t < 0.4 ? '#fff6d8' : arm ? '#ffc0ee' : '#e0d0ff');
    }
    c.glow(141, 118, 40 + wave(f) * 3, '#fff0c0', 0.7); disc(c, 141, 118, 12, '#fff6d8'); disc(c, 141, 118, 7, '#ffffff');
    // Ringed worlds.
    for (const [x, y, r, color] of [[52, 56, 16, '#8a5ac8'], [238, 168, 11, '#c87c9c']]) {
      c.ellipse(x, y, r, r, around(color, 0.8), { tex: 0.5, grain: 5 });
      for (let a = 0; a < 6.3; a += 0.05) { const px = x + Math.cos(a) * r * 1.9, py = y + Math.sin(a) * r * 0.45 - Math.cos(a) * r * 0.25; if (Math.sin(a) > 0 || Math.hypot(px - x, py - y) > r) c.dot(px, py, '#e8c56a'); }
    }
    inView[9](c, f);
    // The throne itself, far away, on a broken rock.
    const DARK = ramp('#04020a', '#0a0618', '#120a28', '#1c1040', '#3c2870');
    c.poly([[84, 232], [198, 232], [176, 248], [150, 260], [122, 250]], DARK, { round: 8, tex: 0.9, grain: 4 });
    c.poly([[100, 232], [104, 214], [118, 214], [118, 198], [128, 198], [128, 164], [134, 172], [141, 146], [148, 172], [154, 164], [154, 198], [164, 198], [164, 214], [178, 214], [182, 232]], DARK, { round: 6, edge: false });
    const outline = [[100, 232], [104, 214], [118, 214], [118, 198], [128, 198], [128, 164], [134, 172], [141, 146], [148, 172], [154, 164], [154, 198], [164, 198], [164, 214], [178, 214], [182, 232]];
    outline.slice(1).forEach(([x, y], i) => c.line(outline[i][0], outline[i][1], x, y, '#e8c56a'));
    c.glow(141, 188, 14 + wave(f, 1) * 3, '#80d8ff', 0.8); disc(c, 141, 188, 3, '#e8ffff');
    for (const [x, y, k] of [[36, 200, 0], [250, 214, 2], [66, 236, 4], [216, 236, 1]]) crystal(c, x, y + wave(f, k) * 3, 270, 30, 7, ramp('#1a0a40', '#5030b0', '#8a60e8', '#c0a0ff', '#f0e8ff'));
  },
];

/** The four frames of a view side by side. */
function view(theme) {
  const sheet = new Canvas(VW * 4, VH);
  let first;
  for (let f = 0; f < 4; f++) {
    const c = new Canvas(VW, VH);
    VIEWS[theme](c, f);
    first ??= c;
    for (let y = 0; y < VH; y++) sheet.px.set(c.px.subarray(y * VW * 4, (y + 1) * VW * 4), (y * VW * 4 + f * VW) * 4);
  }
  return { sheet, first };
}

// ---------------------------------------------------------------------------------------------------- gates

/** From the units of the gate's drawing to painted pixels of a picture covering `frame`. */
const mapping = (frame) => ([x, y]) => [(x - frame[0]) / UNIT, (y - frame[1]) / UNIT];

/** Places along a line of points, evenly spaced, each with the direction pointing out of the gate. */
const steps = (points, gap) => {
  const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
  const total = lengths.reduce((a, b) => a + b, 0), n = Math.max(1, Math.round(total / gap));
  return Array.from({ length: n + 1 }, (_, k) => {
    let left = (total * k) / n, i = 0;
    while (i < lengths.length - 1 && left > lengths[i]) left -= lengths[i++];
    const [x1, y1] = points[i], [x2, y2] = points[i + 1];
    const dx = (x2 - x1) / lengths[i], dy = (y2 - y1) / lengths[i];
    return { x: x1 + dx * left, y: y1 + dy * left, nx: dy, ny: -dx };
  });
};

/** A frame of single stones around the gate, `inner` to `outer` wide. */
function voussoirs(c, gate, inner, outer, gap, colors, { tex = 0.7, jag = 0, seed = 1 } = {}) {
  const at = steps(gate, gap);
  at.slice(1).forEach((b, i) => {
    const a = at[i], out = outer + noise(i, seed) * jag;
    c.poly([[a.x - a.nx * inner, a.y - a.ny * inner], [a.x + a.nx * out, a.y + a.ny * out], [b.x + b.nx * out, b.y + b.ny * out], [b.x - b.nx * inner, b.y - b.ny * inner]], colors, { round: 4, tex, grain: 3, seed: seed + i, bias: (noise(i, seed + 2) - 0.5) * 0.18 });
  });
}
const rimLine = (c, gate, color, width = 1, offset = 0, dash = null) => {
  const at = steps(gate, 3);
  at.slice(1).forEach((b, i) => {
    if (dash && (i % dash[0]) >= dash[1]) return;
    const a = at[i];
    for (let w = 0; w < width; w++) c.line(a.x + a.nx * (offset + w), a.y + a.ny * (offset + w), b.x + b.nx * (offset + w), b.y + b.ny * (offset + w), color);
  });
};

const PILLARS = [
  function tree(c, x, y) {
    const BARK = ramp('#140c06', '#2c1c0e', '#4a3524', '#6a4c30', '#8a6840');
    c.poly([[x - 12, y], [x - 6, y - 14], [x - 7, y - 110], [x - 4, y - 188], [x + 6, y - 188], [x + 7, y - 110], [x + 6, y - 14], [x + 13, y]], BARK, { round: 7, tex: 1, grain: 3 });
    for (let k = 0; k < 9; k++) c.line(x - 4 + (k % 3) * 4, y - 20 - k * 18, x - 4 + (k % 3) * 4, y - 8 - k * 18, '#1c1008');
    c.tube([[x - 6, y - 150], [x - 16, y - 160], [x - 18, y - 166], [x - 20, y - 176]], 4, 2, BARK);
    for (const [dx, dy, r] of [[-14, -186, 22], [14, -196, 19], [0, -214, 18], [-20, -206, 13], [22, -176, 12], [2, -186, 17]]) {
      c.ellipse(x + dx, y + dy, r, r * 0.85, ramp('#0a200e', '#1c4a24', '#2c6b3c', '#3f9a4f', '#72c464'), { tex: 0.9, grain: 3, seed: dx });
    }
    c.tube([[x + 5, y - 170], [x - 9, y - 130], [x + 12, y - 90], [x - 6, y - 40]], 2, 1.2, ramp('#0a200e', '#1c4a1e', '#2f7a2a', '#55a836'));
  },
  function column(c, x, y) {
    const ROCK = ramp('#0e0906', '#241a12', '#3a2c20', '#54402f', '#745c44');
    c.poly([[x - 17, y], [x - 8, y - 40], [x - 12, y - 68], [x - 5, y - 116], [x - 8, y - 150], [x - 2, y - 190], [x + 3, y - 212], [x + 9, y - 180], [x + 14, y - 160], [x + 9, y - 118], [x + 17, y - 80], [x + 13, y - 46], [x + 20, y - 18], [x + 22, y]], ROCK, { round: 9, tex: 1.1, grain: 4 });
    for (const [dx, dy, len, a] of [[-12, -4, 22, 262], [14, -2, 18, 285], [-19, 0, 13, 240]]) { c.glow(x + dx, y + dy - 8, 14, '#ffb040', 0.3); crystal(c, x + dx, y + dy, a, len, len / 4, ramp('#2a1402', '#8a4a06', '#d8860e', '#ffc238', '#fff0a0')); }
  },
  function ice(c, x, y) {
    const ICE = ramp('#0c2448', '#2c6c9c', '#4c9cc8', '#7cc4e6', '#d8f8ff');
    crystal(c, x, y, 270, 214, 13, ICE); crystal(c, x - 13, y, 263, 118, 9, ICE); crystal(c, x + 12, y, 278, 140, 9, ICE); crystal(c, x - 16, y, 250, 56, 7, ICE);
  },
  function obsidian(c, x, y) {
    const ROCK = ramp('#04020a', '#100a10', '#1c1013', '#321c1e', '#54302c');
    c.poly([[x - 16, y], [x - 11, y - 80], [x - 16, y - 92], [x - 7, y - 148], [x - 6, y - 176], [x + 1, y - 223], [x + 6, y - 164], [x + 14, y - 144], [x + 10, y - 110], [x + 18, y - 72], [x + 13, y - 34], [x + 18, y]], ROCK, { round: 8, tex: 0.8, grain: 4 });
    for (const [a, b] of [[[1, -190], [-3, -150]], [[-3, -150], [4, -120]], [[4, -120], [-4, -72]], [[-4, -72], [2, -44]], [[2, -44], [-2, -6]]]) { c.line(x + a[0], y + a[1], x + b[0], y + b[1], '#ff6a2a'); c.line(x + a[0] + 1, y + a[1], x + b[0] + 1, y + b[1], '#ffb040'); }
    c.glow(x, y - 110, 16, '#ff6010', 0.25);
  },
  function ruined(c, x, y, side) {
    const STONE = ramp('#061c1e', '#1c4644', '#3c6f69', '#5d958a', '#8cc0ac');
    const top = y - (side ? 148 : 204);
    c.poly([[x - 12, y - 10], [x - 12, top + 9], [x - 6, top], [x, top + 6], [x + 6, top - 3], [x + 12, top + 12], [x + 12, y - 10]], STONE, { round: 10, tex: 0.6, grain: 4 });
    for (const k of [-6, 0, 6]) c.line(x + k, top + 16, x + k, y - 14, '#1c4644');
    c.poly([[x - 16, y - 11], [x + 16, y - 11], [x + 16, y], [x - 16, y]], STONE, { round: 4, tex: 0.5 });
    c.tube([[x - 14, y], [x - 20, y - 30], [x + 2, y - 52], [x - 9, y - 86]], 3, 1.2, ramp('#04201a', '#0c3c2c', '#2f8a63', '#58b480'));
    for (const [dx, dy] of [[-7, -40], [8, -76], [-4, -112]]) c.ellipse(x + dx, y + dy, 3, 3, ramp('#203430', '#5c7c70', '#8cac9c', '#c0d8c8'));
  },
  function pylon(c, x, y) {
    const STONE = ramp('#14102c', '#2c2260', '#4a3f8a', '#6a5cb0', '#9c90d8');
    c.poly([[x - 9, y - 24], [x - 6, y - 180], [x, y - 196], [x + 6, y - 180], [x + 9, y - 24], [x, y - 14]], STONE, { round: 6, tex: 0.4 });
    c.poly([[x - 14, y], [x - 9, y - 16], [x + 9, y - 16], [x + 14, y]], STONE, { round: 5 });
    for (let k = y - 160; k < y - 36; k += 12) { c.line(x, k, x, k + 6, '#e4dcff'); c.line(x - 1, k + 1, x - 1, k + 5, '#9787d4'); }
    c.glow(x, y - 212, 17, '#b6a8ff', 0.6); c.ellipse(x, y - 212, 8, 8, ramp('#2c2260', '#7a68b8', '#b6a8ff', '#e4dcff', '#ffffff'));
  },
  function obelisk(c, x, y) {
    const STONE = ramp('#2c1c08', '#6b4a1f', '#96692e', '#b98a45', '#dcae64');
    c.poly([[x - 10, y - 17], [x - 6, y - 210], [x, y - 224], [x + 6, y - 210], [x + 10, y - 17]], STONE, { round: 7, tex: 0.5, grain: 3 });
    c.poly([[x - 6, y - 210], [x, y - 224], [x + 6, y - 210]], ramp('#8a5a10', '#c89420', '#f0c440', '#ffec9a'), { round: 4 });
    c.poly([[x - 17, y], [x - 17, y - 18], [x + 17, y - 18], [x + 17, y]], STONE, { round: 4, tex: 0.5 });
    for (let k = y - 190, i = 0; k < y - 30; k += 16, i++) {
      for (const [dx, dy] of i % 3 === 0 ? [[-2, 0], [2, 0], [0, -2], [0, 2], [0, 0]] : i % 3 === 1 ? [[-3, 3], [-1, 0], [1, -3], [3, 0], [0, 3]] : [[-3, 0], [-1, 0], [1, 0], [3, 0], [0, 4], [0, -3]]) c.dot(x + dx, k + dy, '#3c2810');
    }
  },
  function drape(c, x, y) {
    const STONE = ramp('#10040a', '#2a0f1a', '#471827', '#6e2f42', '#9c4a60'), GOLD = ramp('#2a1800', '#7a5006', '#b88410', '#eab82c', '#ffe880'), CLOTH = ramp('#220208', '#56081a', '#8e1f3a', '#b83450', '#e05c70');
    c.poly([[x - 11, y - 12], [x - 11, y - 200], [x + 11, y - 200], [x + 11, y - 12]], STONE, { round: 9, tex: 0.4 });
    for (const k of [-5, 5]) c.line(x + k, y - 194, x + k, y - 16, '#2a0f1a');
    for (const [a, b] of [[0, 12], [200, 210]]) c.poly([[x - 17, y - a], [x + 17, y - a], [x + 17, y - b], [x - 17, y - b]], STONE, { round: 4 });
    c.poly([[x - 13, y - 160], [x + 13, y - 160], [x + 12, y - 84], [x, y - 96], [x - 12, y - 84]], CLOTH, { round: 8, tex: 0.3 });
    c.poly([[x - 14, y - 164], [x + 14, y - 164], [x + 14, y - 158], [x - 14, y - 158]], GOLD, { round: 2 });
    c.ellipse(x, y - 132, 5, 6, GOLD); c.ellipse(x, y - 132, 2, 2.4, CLOTH, { edge: false });
    c.poly([[x - 9, y - 214], [x + 9, y - 214], [x + 6, y - 210], [x - 6, y - 210]], GOLD, { round: 2 });
    c.poly([[x - 2, y - 222], [x + 2, y - 222], [x + 2, y - 214], [x - 2, y - 214]], ramp('#2a2018', '#d8caa4', '#f8eecc'), { round: 2 });
    c.glow(x, y - 230, 14, '#ffa030', 0.6); flame(c, x, y - 222, 3.5, 13, 0, 1, ramp('#5a0e02', '#c43806', '#ff8c1a', '#ffc238', '#fff09a'));
  },
  function pipe(c, x, y) {
    const IRON = ramp('#14100a', '#3a2f22', '#6d5a44', '#8b7355', '#c0a880'), BRASS = ramp('#1c1004', '#62420a', '#946812', '#c29422', '#ecc24a');
    c.tube([[x, y - 8], [x, y - 80], [x, y - 140], [x, y - 222]], 9, 9, IRON, { tex: 0.3 });
    for (const k of [10, 70, 150, 212]) c.poly([[x - 13, y - k], [x + 13, y - k], [x + 13, y - k - 9], [x - 13, y - k - 9]], BRASS, { round: 4 });
    c.poly([[x - 15, y], [x + 15, y], [x + 15, y - 9], [x - 15, y - 9]], IRON, { round: 3 });
    gear(c, x, y - 108, 18, 10, 6, BRASS);
    c.ellipse(x, y - 45, 10, 10, BRASS); c.ellipse(x, y - 45, 7, 7, ramp('#5c646e', '#c0c8d0', '#e8e0cf', '#ffffff'));
    c.line(x, y - 45, x + 4, y - 50, '#c23b4a');
    c.ellipse(x, y - 185, 6, 6, ramp('#04141c', '#0c6478', '#18a4b4', '#54dce0', '#b8fcf4')); c.glow(x, y - 185, 11, '#40f0ff', 0.4);
  },
  function spire(c, x, y) {
    const VOID = ramp('#04020a', '#1a1040', '#2a1a52', '#3b2a66', '#5c4696'), GOLD = ramp('#2a1800', '#7a5006', '#c99b3b', '#e8c56a', '#fff6d8');
    c.poly([[x - 11, y], [x - 7, y - 52], [x + 7, y - 52], [x + 11, y]], VOID, { round: 6 });
    c.line(x - 7, y - 52, x + 7, y - 52, '#e8c56a');
    c.glow(x, y - 140, 24, '#c9a6ff', 0.3);
    crystal(c, x, y - 66, 270, 150, 10, VOID); crystal(c, x, y - 90, 270, 70, 5, GOLD);
    c.poly([[x, y - 248], [x + 9, y - 232], [x, y - 214], [x - 9, y - 232]], ramp('#1a0a40', '#5030b0', '#8a60e8', '#c9a6ff', '#fff6d8'), { round: 4 });
    for (const [dx, dy] of [[-15, -100], [16, -150], [-13, -196]]) crystal(c, x + dx, y + dy, 270, 16, 3.5, GOLD);
  },
];

/** The gate of an area with what grows on it and a pillar on each side. */
function gatePicture(theme) {
  const B = BIOMES[theme], map = mapping(FRAME);
  const c = new Canvas(Math.round(FRAME[2] / UNIT), Math.round(FRAME[3] / UNIT));
  const gate = B.gate.map(map);
  const trim = around(B.trim, 1);
  if (theme === 9) {
    for (const [r, color, dash] of [[214, '#e8c56a', 9], [228, '#8a7450', 4]]) for (let a = 180; a <= 360; a += 0.6) {
      if (Math.floor(a / 3) % dash === 0) continue;
      const [x, y] = map([250 + Math.cos(a / 57.3) * r, 220 + Math.sin(a / 57.3) * r]);
      c.dot(x, y, color);
    }
  }
  if (theme === 9 || theme === 5) for (let i = 14; i > 9; i--) rimLine(c, gate, theme === 9 ? '#3c2c48' : '#30285c', 1, i);
  voussoirs(c, gate, 4, theme === 1 ? 12 : theme === 0 ? 8 : 9, theme === 1 ? 13 : theme === 3 ? 18 : 15, trim, { tex: theme === 1 || theme === 3 ? 1.1 : 0.6, jag: theme === 1 ? 7 : theme === 3 ? 3 : 0, seed: theme + 3 });
  if (theme === 3) rimLine(c, gate, '#ff7a2a', 2, -1, [14, 9]);
  if (theme === 4) rimLine(c, gate, '#8cc0ac', 1, 6, [9, 5]);
  if (theme === 5) { rimLine(c, gate, '#e4dcff', 1, -3); rimLine(c, gate, '#b6a8ff', 1, 2, [8, 4]); }
  if (theme === 6) { rimLine(c, gate, '#1d5f8a', 2, 1, [8, 5]); rimLine(c, gate, '#ffe880', 1, -4); }
  if (theme === 7) { rimLine(c, gate, '#eab82c', 1, -4); rimLine(c, gate, '#d9a441', 1, 8); }
  if (theme === 8) steps(gate, 9).forEach(({ x, y, nx, ny }) => c.ellipse(x + nx * 3, y + ny * 3, 1.8, 1.8, ramp('#14100a', '#8b7355', '#c0a880', '#fff0d0')));
  if (theme === 9) {
    rimLine(c, gate, '#fff6d8', 2, -4);
    steps(gate, 11).forEach(({ x, y, nx, ny }, i) => { const px = x + nx * 2.5, py = y + ny * 2.5; c.dot(px, py, '#e0d0ff'); if (i % 2) { c.dot(px + 1, py, '#c9a6ff'); c.dot(px - 1, py, '#c9a6ff'); c.dot(px, py + 1, '#c9a6ff'); c.dot(px, py - 1, '#c9a6ff'); } });
    steps(gate, 62).forEach(({ x, y, nx, ny }) => { if (y < 190) crystal(c, x + nx * 8, y + ny * 8, (Math.atan2(ny, nx) * 180) / Math.PI, 17, 4, ramp('#2a1800', '#7a5006', '#c99b3b', '#e8c56a', '#fff6d8')); });
  }
  const growth = steps(gate, 8);
  if (theme === 0) growth.forEach(({ x, y, nx, ny }, i) => {
    const out = noise(i, 31) * 9 - 2;
    c.ellipse(x + nx * out, y + ny * out, 4 + noise(i, 32) * 4, 3.2, ramp('#0a200e', '#1c4a24', '#2c6b3c', '#3f9a4f', '#72c464'), { angle: noise(i, 33) * 180, tex: 0.4 });
    if (noise(i, 35) > 0.85) { c.ellipse(x + nx * out, y + ny * out, 2.2, 2.2, ramp('#6a2050', '#d86aa0', '#ffd9ec', '#ffffff')); }
  });
  if (theme === 2) growth.forEach(({ x, y, nx, ny }, i) => {
    if (y > 190) return;
    spike(c, x - nx * 3, y - ny * 3, 90, 9 + noise(i, 30) * 22, 3.4, ramp('#2c6c9c', '#7cc4e6', '#a9def5', '#d8f4ff', '#ffffff'));
    c.ellipse(x + nx * 7, y + ny * 7, 6, 3.4, ramp('#5c8cb0', '#b4d4ec', '#e8f6ff', '#ffffff'), { tex: 0.3 });
  });
  if (theme === 4) growth.forEach(({ x, y }, i) => {
    if (y > 130 || noise(i, 36) < 0.62) return;
    const long = 14 + noise(i, 37) * 30;
    c.tube([[x, y], [x + 5, y + long * 0.4], [x - 3, y + long * 0.7], [x + 1, y + long]], 1.8, 0.6, ramp('#04201a', '#0c3c2c', '#2f8a63', '#58b480'));
  });
  if (theme === 6) { const [x, y] = map([250, 88]); c.ellipse(x, y, 9, 9, ramp('#8a5a10', '#c89420', '#f0c440', '#ffec9a', '#fffce0')); for (const dir of [-1, 1]) for (let k = 0; k < 4; k++) spike(c, x + dir * 8, y - 3 + k * 3, dir > 0 ? -8 + k * 5 : 188 - k * 5, 26 - k * 4, 2.2, ramp('#2a1800', '#1d5f8a', '#3c8cc4', '#8ac8f0')); }
  [[39, 0], [461, 1]].forEach(([x, side]) => PILLARS[theme](c, ...map([x, 370]), side));
  return c;
}

/** What stands and hangs beside the gate, in front of wall and floor. */
function decorPicture(theme) {
  const c = new Canvas(Math.round(DECOR[2] / UNIT), Math.round(DECOR[3] / UNIT));
  beside(c, theme, mapping(DECOR));
  return c;
}

// ---------------------------------------------------------------------------------------------------- floors

const MARK = ['#4f9a52', '#8a7059', '#8cc4e0', '#ff8a2a', '#3fd0c0', '#8a7cc0', '#c8a060', '#c92a4a', '#8c9cb4', '#c8b070'];

/** A floor in perspective, its middle running towards the gate. */
function floorPicture(theme) {
  const B = BIOMES[theme], { w, h } = FLOOR, c = new Canvas(w, h);
  const [hue, sat, light] = B.floor;
  const slab = [0, 1, 2, 3, 4].map((i) => rgb(hsl(hue, sat, Math.max(3, light - 5 + i * 3.4))));
  const gap = rgb(B.gap), tint = rgb(THEME_COLOR[theme]);
  const rows = [0];
  for (let deep = 13; rows.at(-1) < h; deep *= 1.22) rows.push(rows.at(-1) + deep);
  const HORIZON = 100, TILE = 64;
  fill(c, 0, 0, w, h, (x, y) => {
    let row = 0;
    while (rows[row + 1] <= y) row++;
    const k = (y + HORIZON) / HORIZON, u = (x - w / 2) / k / TILE + (row % 2) / 2;
    const col = Math.floor(u), fx = (u - col) * TILE * k, fy = y - rows[row], deep = rows[row + 1] - rows[row];
    const chip = noise(x >> 1, y >> 1);
    let color;
    if (fy < (theme === 3 ? 1.5 : 2) || fx < (theme === 3 ? 1.5 : 2)) color = gap;
    else {
      const stone = noise(col + 40, row), grain = noise((x >> 2) + col, (y >> 1) + row) - 0.5 + (noise(x >> 3, y >> 3) - 0.5);
      let v = 0.3 + stone * 0.36 + grain * 0.22;
      if (fy < 4) v += 0.2;
      if (fx < 4) v += 0.1;
      if (fy > deep - 3 || fx > TILE * k - 4) v -= 0.18;
      if (chip > 0.985) v -= 0.3;
      color = pick(slab, v, x, y);
    }
    // A worn runner leads to the gate, in the colour of the area.
    const at = Math.abs((x - w / 2) / k);
    const blend = at > 50 ? 0 : at > 47 ? 0.42 : at > 42 && at < 44 ? 0.3 : 0.1 + (noise(x >> 2, y >> 2) > 0.7 ? 0.05 : 0);
    const shade = y < 10 ? 0.4 + y * 0.06 : Math.min(1, 1.08 - (y / h) * 0.2);
    return [color.map((v, i) => Math.round((v + (tint[i] - v) * blend) * shade))];
  });
  // What lies on the slabs.
  rows.slice(0, -1).forEach((top, row) => {
    const deep = rows[row + 1] - top, k = (top + deep / 2 + HORIZON) / HORIZON, width = TILE * k;
    for (let col = -Math.ceil(w / 2 / width) - 1; col < w / 2 / width + 1; col++) {
      if (noise(col + 11, row) < 0.66) continue;
      const x = w / 2 + (col - (row % 2) / 2 + 0.25 + noise(row, col) * 0.5) * width, y = top + deep * (0.4 + noise(col, row + 7) * 0.3);
      const s = Math.max(2, deep * 0.3), color = MARK[theme];
      if (theme === 0) for (let i = -2; i <= 2; i++) c.line(x + i * s * 0.3, y, x + i * s * 0.5, y - s * (1.3 - Math.abs(i) * 0.3), i % 2 ? '#2c6b3c' : color);
      else if (theme === 1) for (const [dx, r] of [[-s * 0.6, s * 0.55], [s * 0.6, s * 0.35]]) c.ellipse(x + dx, y, r, r * 0.6, around(color, 0.8));
      else if (theme === 2) { c.line(x - s, y + s * 0.4, x + s * 0.6, y - s * 0.6, color, 170); c.line(x - s * 0.2, y + s * 0.5, x + s, y - s * 0.3, '#d6f3ff', 120); }
      else if (theme === 3) { let px = x - s * 1.6, py = y; for (let i = 1; i <= 4; i++) { const nx = x - s * 1.6 + i * s * 0.8, ny = y + (noise(col, i + row) - 0.5) * s; c.line(px, py, nx, ny, color); c.line(px, py + 1, nx, ny + 1, '#8a2a0c'); px = nx; py = ny; } c.glow(x, y, s * 2, '#ff6a10', 0.25); }
      else if (theme === 4) { c.ellipse(x, y, s * 1.8, s * 0.55, ramp('#123b39', '#1c5c58', '#2c8c80', '#4cb8a8'), { flat: 0.4, edge: false, alpha: 190 }); c.line(x - s, y - 1, x - s * 0.2, y - 1, '#c8fff4', 160); }
      else if (theme === 5) c.tube([[x - s * 1.5, y], [x - s * 0.5, y + s * 0.6], [x + s * 0.5, y - s * 0.6], [x + s * 1.5, y]], 0.9, 0.6, around(color, 0.6), { edge: false });
      else if (theme === 6) for (const dy of [0, 4]) c.tube([[x - s * 1.6, y + dy], [x - s * 0.6, y + dy - s * 0.5], [x + s * 0.6, y + dy + s * 0.5], [x + s * 1.6, y + dy]], 0.8, 0.8, around(color, 0.5), { edge: false, alpha: 130 });
      else if (theme === 7) for (let i = 0; i < 3; i++) c.ellipse(x + (i - 1) * s * 1.3, y + (noise(i, col) - 0.5) * s, s * 0.5, s * 0.28, around(color, 0.7), { angle: noise(col, i) * 180 });
      else if (theme === 8) for (const dx of [-s * 1.4, s * 1.4]) c.ellipse(x + dx, y, s * 0.3, s * 0.22, around(color, 0.8));
      else { for (let i = -s; i <= s; i++) c.dot(x + i, y, color); for (let i = -s / 2; i <= s / 2; i++) c.dot(x, y + i, color); c.glow(x, y, s, '#ffe9b0', 0.35); }
    }
  });
  litter(c, theme, w, h);
  fill(c, 0, 0, w, 2, () => [rgb(B.trim)]);
  return c;
}

const THEME_COLOR = ['#4fbf6b', '#a98a6a', '#74c7e8', '#f08a4b', '#4bb8a9', '#a48cf2', '#d9a441', '#d94f6a', '#93a9c4', '#ffe3a0'];

// ---------------------------------------------------------------------------------------------------- ceilings

const CEIL = { w: 384, h: 96 };
/** What hangs from the top of the page, as a strip that repeats. */
function ceiling(theme) {
  const c = new Canvas(CEIL.w, CEIL.h), W = CEIL.w;
  // Everything is painted three times over, so that the strip has no seam.
  const each = (count, draw) => { for (let i = 0; i < count; i++) for (const off of [-W, 0, W]) draw(i, off + (i + noise(i, 8) * 0.5) * (W / count)); };
  if (theme === 0) each(9, (i, x) => {
    const long = 22 + noise(i, 9) ** 2 * 62, vine = ramp('#0a200e', '#16381c', '#22522a', '#2c6b3c', '#4c9040');
    c.tube([[x, -4], [x + 9, long * 0.35], [x - 8, long * 0.65], [x + 2, long]], 2, 1, vine);
    for (let y = 8; y < long; y += 9) c.ellipse(x + Math.sin(y * 0.16) * 5 + (y % 2 ? 4 : -4), y, 4, 2.4, vine, { angle: y % 2 ? 35 : -35 });
    c.ellipse(x + 20, 0, 24, 8 + noise(i, 7) * 6, ramp('#06140c', '#0c2414', '#143a1e', '#1c4c28', '#2c6b3c'), { tex: 1, grain: 3 });
  });
  else if (theme === 1 || theme === 2) each(theme === 1 ? 12 : 22, (i, x) => {
    const long = 14 + noise(i, 9) ** 2 * (theme === 2 ? 36 : 70), half = theme === 1 ? 15 + noise(i, 7) * 8 : 6;
    const colors = theme === 1 ? ramp('#0e0906', '#1c130d', '#2c2018', '#3e2e22', '#54402f') : ramp('#1c4c78', '#3c7ca8', '#6cacd0', '#a9def5', '#f0fcff');
    c.poly([[x - half, -6], [x + half, -6], [x + half * 0.25, long * 0.7], [x, long]], colors, { round: half * 0.6, tex: theme === 1 ? 0.9 : 0.2, grain: 4 });
  });
  else if (theme === 3) each(14, (i, x) => {
    const long = 8 + noise(i, 9) * 30;
    c.poly([[x - 16, -6], [x + 16, -6], [x + 3, long * 0.6], [x, long]], ramp('#04020a', '#10080a', '#1c1013', '#2c1a1a', '#442422'), { round: 8, tex: 0.9, grain: 4 });
    if (i % 3 === 0) { c.line(x, long * 0.3, x, long - 1, '#ff6a2a'); c.ellipse(x, long + 4, 1.6, 2.6, ramp('#a82806', '#ff8c1a', '#ffc238')); }
  });
  else if (theme === 4) each(10, (i, x) => {
    const long = 16 + noise(i, 9) * 50;
    c.tube([[x, -4], [x + 7, long * 0.35], [x - 6, long * 0.65], [x + 3, long]], 2.4, 0.8, ramp('#04201a', '#0c3c2c', '#186044', '#2f8a63', '#58b480'));
  });
  else if (theme === 6) each(6, (i, x) => {
    c.ellipse(x, -4, 34, 9 + noise(i, 9) * 8, ramp('#2c1c08', '#6b4a1f', '#96692e', '#b98a45', '#dcae64'), { tex: 0.8, grain: 2 });
    for (let y = 8; y < 16 + noise(i, 7) * 50; y += 3) c.dot(x + noise(y, i) * 2, y, '#c8a060');
  });
  else if (theme === 7) each(4, (i, x) => {
    const half = W / 8 + 2, drop = 26 + noise(i, 8) * 18, pts = [[x - half, -4], [x + half, -4]];
    for (let k = 10; k >= 0; k--) { const t = k / 10; pts.push([x - half + t * half * 2, 4 + Math.sin(t * Math.PI) * drop]); }
    c.poly(pts, ramp('#1a0208', '#3c0616', '#5e1226', '#86203a', '#b03850'), { round: 14, tex: 0.3 });
    for (let k = 1; k < 6; k++) c.tube([[x - half + 4, 2], [x - half * 0.4, drop * (k / 6)], [x + half * 0.4, drop * (k / 6)], [x + half - 4, 2]], 0.8, 0.8, ramp('#2a0410', '#3c0616', '#4a0a1c'), { edge: false });
    for (let k = 0; k <= 24; k++) { const t = k / 24; c.dot(x - half + t * half * 2, 5 + Math.sin(t * Math.PI) * drop, '#eab82c'); }
    c.ellipse(x - half, 6, 5, 5, ramp('#2a1800', '#7a5006', '#b88410', '#eab82c', '#ffe880'));
    spike(c, x - half, 9, 90, 18, 3, ramp('#2a1800', '#b88410', '#eab82c', '#ffe880'));
  });
  else if (theme === 8) each(5, (i, x) => {
    const long = 24 + noise(i, 9) * 56, IRON = ramp('#14100a', '#3a2f22', '#6d5a44', '#8b7355', '#c0a880');
    for (let y = 0; y < long; y += 7) c.ellipse(x, y, y % 14 ? 1.4 : 3, 5, IRON);
    c.tube([[x, long], [x, long + 12], [x + 10, long + 12], [x + 8, long + 3]], 2.6, 1, IRON);
    if (i % 2) gear(c, x + 34, 3, 15, 10, 9, ramp('#1c1004', '#4a320c', '#705014', '#94701c', '#bc9430'));
  });
  return c;
}

// ---------------------------------------------------------------------------------------------------- bosses and summits

const inside = (points, x, y) => points.reduce((hit, [x1, y1], i) => {
  const [x2, y2] = points[(i + 1) % points.length];
  return (y1 > y) !== (y2 > y) && x < x1 + ((y - y1) * (x2 - x1)) / (y2 - y1) ? !hit : hit;
}, false);

/** What a waiting boss does to a gate: the view reddens, the arch grows teeth, a skull and braziers appear. */
function dangerPicture(points, frame) {
  const map = mapping(frame), gate = points.map(map);
  const c = new Canvas(Math.round(frame[2] / UNIT), Math.round(frame[3] / UNIT));
  const [cx, cy] = map([250, 290]);
  fill(c, 0, 0, c.w, c.h, (x, y) => {
    if (!inside(gate, x, y)) return null;
    const d = Math.min(1, Math.hypot(x - cx, y - cy) / 150);
    return d < 0.5 ? [rgb('#ff2a2a'), dither(x, y) < 0.5 - d ? 118 : 84] : [rgb(pick(['#c01820', '#6a0812', '#2a0008'], (d - 0.5) * 2, x, y)), 120 + Math.round(d * 50)];
  });
  const RED = ramp('#2a0a10', '#5c141c', '#8d2630', '#bc3c44', '#ee6c68');
  steps(gate, 16).forEach(({ x, y, nx, ny }, i) => spike(c, x + nx * 5, y + ny * 5, (Math.atan2(ny, nx) * 180) / Math.PI, i % 2 ? 14 : 22, 6, RED));
  voussoirs(c, gate, 4, 8, 14, RED, { tex: 0.4 });
  // Where the gate crosses its middle line: there the skull sits.
  const apex = Math.min(...points.slice(1).flatMap(([x, y], i) => {
    const [px, py] = points[i];
    return (px - 250) * (x - 250) <= 0 && px !== x ? [py + ((250 - px) / (x - px)) * (y - py)] : [];
  }));
  const [sx, sy] = map([250, apex]);
  const BONE = ramp('#2a0a10', '#8a8070', '#bcb4a4', '#d9d2c3', '#fbf6ea'), DARK = ramp('#0c0204', '#1c060a', '#2a0a10');
  c.poly([[sx - 8, sy + 4], [sx + 8, sy + 4], [sx + 7, sy + 14], [sx - 7, sy + 14]], BONE, { round: 4 });
  c.ellipse(sx, sy - 2, 13, 12, BONE, { tex: 0.3 });
  for (const dir of [-1, 1]) {
    c.poly([[sx + dir * 2, sy - 1], [sx + dir * 9, sy - 5], [sx + dir * 9, sy + 2], [sx + dir * 4, sy + 4]], DARK, { flat: 0.2 });
    c.glow(sx + dir * 5.5, sy, 6, '#ff3b3b', 0.8); c.dot(sx + dir * 5.5, sy, '#ffb0a0'); c.dot(sx + dir * 5.5 + 1, sy, '#ff3b3b');
    c.tube([[sx + dir * 10, sy - 8], [sx + dir * 20, sy - 10], [sx + dir * 22, sy - 18], [sx + dir * 18, sy - 24]], 3.6, 0.6, RED);
  }
  spike(c, sx, sy + 3, 90, 5, 2, DARK);
  for (let x = -5; x <= 5; x += 3) c.line(sx + x, sy + 9, sx + x, sy + 14, '#2a0a10');
  for (const x of [39, 461]) {
    const [bx, by] = map([x, 225]);
    c.poly([[bx - 10, by + 8], [bx + 10, by + 8], [bx + 5, by + 19], [bx - 5, by + 19]], ramp('#14060a', '#2a0a10', '#4a1018', '#6c1c24', '#8d2630'), { round: 4 });
    c.poly([[bx - 12, by + 6], [bx + 12, by + 6], [bx + 12, by + 10], [bx - 12, by + 10]], RED, { round: 2 });
  }
  return c;
}

/**
 * What the boss at the end of an area adds to its waiting gate: a second ring of great thorns, a horned crown over
 * the arch and two tall braziers outside the pillars.
 */
function crownPicture(theme) {
  const map = mapping(SUMMIT_FRAME), points = BIOMES[theme].gate, gate = points.map(map);
  const c = new Canvas(Math.round(SUMMIT_FRAME[2] / UNIT), Math.round(SUMMIT_FRAME[3] / UNIT));
  const IRON = ramp('#0c0406', '#1e0a0e', '#3a1216', '#5c1e1c', '#8a3426');
  const EMBER = ramp('#3a0e02', '#8a2c06', '#d8620e', '#ff9a3d', '#ffe0a0');
  const [, ground] = map([250, 370]);

  // Great thorns outward, long and short in turn, tipped with embers.
  steps(gate, 34).forEach(({ x, y, nx, ny }, i) => {
    if (y > ground - 34) return;
    const angle = (Math.atan2(ny, nx) * 180) / Math.PI, long = i % 2 ? 22 : 36;
    spike(c, x + nx * 10, y + ny * 10, angle, long, 9, IRON);
    spike(c, x + nx * (10 + long * 0.62), y + ny * (10 + long * 0.62), angle, long * 0.4, 3.4, EMBER);
  });
  rimLine(c, gate, '#ff8a1f', 2, 11, [7, 4]);

  // The crown over the arch.
  const apex = Math.min(...points.slice(1).flatMap(([x, y], i) => {
    const [px, py] = points[i];
    return (px - 250) * (x - 250) <= 0 && px !== x ? [py + ((250 - px) / (x - px)) * (y - py)] : [];
  }));
  const [sx, sy] = map([250, apex]);
  c.glow(sx, sy - 22, 46, '#ff7a1a', 0.55);
  for (const dir of [-1, 1]) {
    c.tube([[sx + dir * 10, sy - 6], [sx + dir * 40, sy - 8], [sx + dir * 52, sy - 30], [sx + dir * 40, sy - 56]], 8, 0.8, IRON);
    c.tube([[sx + dir * 12, sy - 14], [sx + dir * 24, sy - 20], [sx + dir * 30, sy - 32], [sx + dir * 24, sy - 46]], 5, 0.6, IRON);
    for (let k = 0; k < 3; k++) spike(c, sx + dir * (22 + k * 11), sy - 4 - k * 6, dir > 0 ? -20 - k * 16 : 200 + k * 16, 16 - k * 3, 3.4, EMBER);
  }
  for (const [dx, len, width] of [[-10, 26, 4], [0, 40, 6], [10, 26, 4]]) crystal(c, sx + dx, sy - 16, 270 + dx, len, width, EMBER);
  c.glow(sx, sy - 34, 14, '#ffd08a', 0.7);

  // Tall braziers outside the pillars.
  for (const x of [-34, 534]) {
    const [bx, by] = map([x, 150]);
    fill(c, bx - 3, by + 10, bx + 4, ground, (px) => [rgb(px < bx - 1 ? '#5c1e1c' : px > bx + 1 ? '#0c0406' : '#2a0e12')]);
    for (let y = by + 26; y < ground - 10; y += 30) c.ellipse(bx, y, 5.5, 3, IRON);
    c.poly([[bx - 14, by], [bx + 14, by], [bx + 7, by + 14], [bx - 7, by + 14]], IRON, { round: 6 });
    c.poly([[bx - 16, by - 3], [bx + 16, by - 3], [bx + 16, by + 2], [bx - 16, by + 2]], EMBER, { round: 3 });
    c.poly([[bx - 11, ground], [bx - 6, ground - 12], [bx + 6, ground - 12], [bx + 11, ground]], IRON, { round: 4 });
    for (const dir of [-1, 1]) spike(c, bx + dir * 13, by - 2, dir > 0 ? -70 : 250, 16, 3.6, IRON);
  }
  return c;
}

/** The flame of a brazier, four frames. */
function brazierFlame() {
  const sheet = new Canvas(24 * 4, 56);
  for (let f = 0; f < 4; f++) {
    const c = new Canvas(24, 56), FIRE = ramp('#5a0e02', '#c43806', '#e0452f', '#ff8c1a', '#ffc238');
    c.glow(12, 40, 12, '#ff5a1f', 0.6);
    flame(c, 12, 46, 9, 38, f, 0, FIRE); flame(c, 8, 46, 5, 22, f, 2, FIRE); flame(c, 16, 46, 5, 24, f, 4, FIRE);
    flame(c, 12, 46, 5, 20, f, 1, ramp('#ff8c1a', '#ffb02a', '#ffd04a', '#ffe880', '#fffbe0'));
    c.dot(12 + wave(f, 2) * 6, 14 - f * 3, '#ffc238');
    for (let y = 0; y < 56; y++) sheet.px.set(c.px.subarray(y * 24 * 4, (y + 1) * 24 * 4), (y * 24 * 4 + f * 24) * 4);
  }
  return sheet;
}

/** The gate of a summit: gold and night, with two burning spires. */
function summitGate() {
  const map = mapping(SUMMIT_FRAME), gate = SUMMIT_GATE.map(map);
  const c = new Canvas(Math.round(SUMMIT_FRAME[2] / UNIT), Math.round(SUMMIT_FRAME[3] / UNIT));
  const NIGHT = ramp('#06030c', '#120a22', '#1b1030', '#2c1a4c', '#4a2e78'), GOLD = ramp('#2a1800', '#7a5006', '#c99b3b', '#e8c56a', '#fff3c4');
  // Shafts of light.
  for (const x of [-52, 8, 492, 552]) {
    const [sx] = map([x, 370]);
    fill(c, sx - 16, 0, sx + 16, c.h - 2, (px, py) => (Math.abs(px - sx) < 5 + (py / c.h) * 12 && dither(px, py) < 0.35 ? [rgb('#ffe9a8'), 36] : null));
  }
  voussoirs(c, gate, 6, 15, 24, NIGHT, { tex: 0.6 });
  voussoirs(c, gate, 4, 8, 16, GOLD, { tex: 0.35, seed: 5 });
  rimLine(c, gate, '#3a2457', 4, 0);
  steps(gate, 9).forEach(({ x, y, nx, ny }, i) => { const px = x + nx * 2, py = y + ny * 2; c.dot(px, py, '#fff3c4'); if (i % 3 === 0) { c.dot(px + 1, py, '#e8c56a'); c.dot(px - 1, py, '#e8c56a'); c.dot(px, py + 1, '#e8c56a'); c.dot(px, py - 1, '#e8c56a'); } });
  for (const [x, y] of gate.slice(2, -2)) crystal(c, x, y + 9, 270, 18, 5, GOLD);
  for (const x of [-6, 506]) {
    const at = (dx, dy) => map([x + dx, dy]);
    c.poly([at(-30, 370), at(-20, 20), at(0, -34), at(20, 20), at(30, 370)], NIGHT, { round: 12, tex: 0.5 });
    for (const [a, b] of [[[-30, 370], [-20, 20]], [[-20, 20], [0, -34]], [[0, -34], [20, 20]], [[20, 20], [30, 370]]]) c.line(...at(...a), ...at(...b), '#e8c56a');
    for (let y = 40; y < 340; y += 26) { const [px, py] = at(0, y); crystal(c, px, py + 7, 270, 13, 3.4, ramp('#1a0a40', '#5030b0', '#8a60e8', '#c9a6ff', '#fff6d8')); }
    const [fx, fy] = at(0, -52);
    c.glow(fx, fy, 30, '#c9a6ff', 0.55);
    flame(c, fx, fy + 12, 10, 46, 0, 1, ramp('#1a0a40', '#5030b0', '#8a60e8', '#c9a6ff', '#fff6d8'));
    c.ellipse(fx, fy + 10, 9, 5, GOLD);
  }
  return c;
}

/** The left of the two doors in a summit's gate; the right one is its mirror image. */
function door() {
  const map = mapping(VIEW), hole = SUMMIT_GATE.map(map);
  const c = new Canvas(VW, VH);
  const [mid] = map([250, 0]);
  const NIGHT = ramp('#06030c', '#120a22', '#1b1030', '#2c1a4c', '#4a2e78'), GOLD = ramp('#2a1800', '#7a5006', '#b88410', '#e8c56a', '#fff3c4');
  fill(c, 0, 0, mid, VH, (x, y) => (inside(hole, x, y) || x >= mid - 1 ? [rgb(x % 22 < 1 ? '#0c0618' : pick(['#120a22', '#1b1030', '#26184a'], 0.5 + (noise(x >> 2, y >> 3) - 0.5) * 0.9, x, y))] : null));
  const panel = (x0, y0, x1, y1) => {
    const [a, b] = map([x0, y0]), [d, e] = map([x1, y1]);
    for (const [p, q] of [[[a, b], [d, b]], [[d, b], [d, e]], [[d, e], [a, e]], [[a, e], [a, b]]]) c.tube([p, p, q, q], 2, 2, ramp('#2a1800', '#4a3410', '#6a4c1c', '#8a6a2a', '#b89444'));
    for (const [px, py] of [[a + 7, b + 7], [d - 7, b + 7], [a + 7, e - 7], [d - 7, e - 7]]) c.ellipse(px, py, 3, 3, GOLD);
  };
  panel(70, 90, 228, 180); panel(70, 200, 228, 348);
  // Half of the seal.
  const [sx, sy] = map([250, 190]);
  for (const [r, w] of [[70 / UNIT, 3.6], [50 / UNIT, 1.6]]) for (let a = 90; a <= 270; a += 2) c.ellipse(sx + Math.cos(a / 57.3) * r, sy + Math.sin(a / 57.3) * r, w, w, GOLD, { edge: false });
  c.tube([[sx, sy - 26], [sx - 12, sy - 4], [sx - 18, sy + 8], [sx - 27, sy + 17]], 1.4, 1.4, GOLD);
  c.tube([[sx - 27, sy + 17], [sx - 18, sy + 17], [sx - 8, sy + 17], [sx, sy + 17]], 1.4, 1.4, GOLD);
  c.glow(sx, sy, 24, '#ffd35a', 0.6);
  c.line(mid - 1, 0, mid - 1, VH, '#e8c56a'); c.line(mid, 0, mid, VH, '#fff3c4');
  return c;
}

/** The great seal in the wall behind a summit's gate. */
function sigil() {
  const c = new Canvas(448, 448), m = 224;
  const ring = (r, color, dash, on, w = 1) => {
    for (let a = 0; a < 360; a += 40 / r) {
      if (dash && a % dash >= on) continue;
      for (let k = 0; k < w; k++) c.dot(m + Math.cos(a / 57.3) * (r + k), m + Math.sin(a / 57.3) * (r + k), color);
    }
  };
  ring(196, '#e8c56a', 18, 13, 3); ring(214, '#c99b3b', 4, 1.4, 8); ring(188, '#8a6a2a'); ring(148, '#8a6a2a'); ring(96, '#c99b3b', 9, 6, 2);
  for (const turn of [0, 180]) {
    const pts = [0, 120, 240].map((a) => [m + Math.cos((a + turn - 90) / 57.3) * 196, m + Math.sin((a + turn - 90) / 57.3) * 196]);
    pts.forEach(([x, y], i) => { const [u, v] = pts[(i + 1) % 3]; c.line(x, y, u, v, '#e8c56a'); c.line(x + 1, y, u + 1, v, '#8a6a2a'); });
  }
  return c;
}

// ---------------------------------------------------------------------------------------------------- everything

function hall() {
  const c = new Canvas(1280, 720);
  dungeonHall(c);
  return c;
}

const preview = process.argv[2];
const shared = { flame: brazierFlame(), 'summit-gate': summitGate(), 'summit-danger': dangerPicture(SUMMIT_GATE, SUMMIT_FRAME), 'summit-door': door(), 'summit-sigil': sigil(), 'dungeon-hall': hall() };
for (const [name, c] of Object.entries(shared)) save(name, c);

for (let theme = 0; theme < BIOMES.length; theme++) {
  if (process.argv[3] !== undefined && Number(process.argv[3]) !== theme) continue;
  const pictures = { wall: wall(theme), view: view(theme), gate: gatePicture(theme), floor: floorPicture(theme), decor: decorPicture(theme), ceiling: ceiling(theme), danger: dangerPicture(BIOMES[theme].gate, FRAME), crown: crownPicture(theme) };
  // The last area ends in a summit, which has a gate of its own.
  if (theme === 9) delete pictures.crown;
  for (const [name, c] of Object.entries(pictures)) if (name !== 'ceiling' || theme !== 5 && theme !== 9) save(`${name}-${theme}`, c.sheet ?? c);
  if (!preview) continue;
  // The area put together, as the page shows it.
  const S = new Canvas(720, 460);
  const origin = [-290, -100];
  const lay = (src, x, y, clip) => {
    for (let v = 0; v < src.h; v++) for (let u = 0; u < src.w; u++) {
      const s = (v * src.w + u) * 4, a = src.px[s + 3];
      if (!a || (clip && !clip(x + u, y + v))) continue;
      S.set(x + u, y + v, [src.px[s], src.px[s + 1], src.px[s + 2]], a);
    }
  };
  const at = ([x, y]) => [Math.round((x - origin[0]) / UNIT), Math.round((y - origin[1]) / UNIT)];
  const t = pictures.wall;
  for (let y = 0; y < S.h; y += t.h) for (let x = 0; x < S.w; x += t.w) lay(t, x, y);
  const hole = BIOMES[theme].gate.map(at);
  lay(pictures.view.first, ...at(VIEW), (x, y) => inside(hole, x, y));
  lay(pictures.gate, ...at(FRAME));
  lay(pictures.danger, ...at(FRAME));
  if (pictures.crown) lay(pictures.crown, ...at(SUMMIT_FRAME));
  const floorY = at([0, 370])[1];
  lay(pictures.floor, at([250, 0])[0] - FLOOR.w / 2, floorY);
  lay(pictures.decor, ...at(DECOR));
  for (let x = 0; x < S.w; x += CEIL.w) lay(pictures.ceiling, x, 0);
  writeFileSync(`${preview}/scene-${theme}.png`, png(S.w, S.h, S.px));
}
