// The name and the sign it hangs on: node scripts/pixel/logo.mjs
// Both are painted at the size they are shown in the header, one painted pixel to one on screen, so the slant of the
// sign is fine. The loading screen shows the name several times as large.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Canvas, noise, png } from './lib.mjs';

const write = (path, c) => writeFileSync(fileURLToPath(new URL(`../../src/assets/${path}.png`, import.meta.url)), png(c.w, c.h, c.px));
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

function inside(x, y, points) {
  let hit = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, ay] = points[i], [bx, by] = points[j];
    if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) hit = !hit;
  }
  return hit;
}

// ---- the name ----
// Letters 32 high with chamfered corners; each is its width and its outlines, a hole being an outline within another.
const S = [20, [[4, 0], [20, 0], [20, 6], [6, 6], [6, 13], [16, 13], [20, 17], [20, 28], [16, 32], [0, 32], [0, 26], [14, 26], [14, 19], [4, 19], [0, 15], [0, 4]]];
const K = [21, [[0, 0], [6, 0], [6, 13], [14, 0], [21, 0], [11, 16], [21, 32], [14, 32], [6, 19], [6, 32], [0, 32]]];
const Y = [21, [[0, 0], [7, 0], [10.5, 10], [14, 0], [21, 0], [13.5, 18], [13.5, 32], [7.5, 32], [7.5, 18]]];
const P = [20, [[0, 0], [16, 0], [20, 4], [20, 16], [16, 20], [6, 20], [6, 32], [0, 32]], [[6, 6], [14, 6], [14, 14], [6, 14]]];
const R = [21, [[0, 0], [16, 0], [20, 4], [20, 16], [17, 19], [21, 32], [14, 32], [10.5, 20], [6, 20], [6, 32], [0, 32]], [[6, 6], [14, 6], [14, 14], [6, 14]]];
const E = [19, [[0, 0], [19, 0], [19, 6], [6, 6], [6, 13], [16, 13], [16, 19], [6, 19], [6, 26], [19, 26], [19, 32], [0, 32]]];
/**
 * The I is the Spire itself, shaped like the rook of a chess set, with battlements and a stepped foot. It is as tall
 * as the other letters; only the crystal, its dot, floats above them.
 */
const I = [16,
  [[0, 0], [4, 0], [4, 6], [0, 6]], [[6, 0], [10, 0], [10, 6], [6, 6]], [[12, 0], [16, 0], [16, 6], [12, 6]],
  [[0, 4], [16, 4], [16, 8], [13, 11], [3, 11], [0, 8]],
  [[2, 11], [14, 11], [13, 15], [13, 22], [15, 26], [1, 26], [3, 22], [3, 15]],
  [[2, 26], [14, 26], [14, 28], [16, 28], [16, 32], [0, 32], [0, 28], [2, 28]],
];

{
  const word = [S, K, Y, S, P, I, R, E], GAP = 3, LEFT = 4, TOP = 14;
  const W = word.reduce((sum, [w]) => sum + w, 0) + GAP * (word.length - 1) + LEFT * 2 + 1, H = 52;
  const c = new Canvas(W, H);
  // Which pixel belongs to which letter.
  const at = new Int8Array(W * H).fill(-1);
  let x0 = LEFT, spire = 0;
  word.forEach(([w, ...outlines], n) => {
    if (word[n] === I) spire = x0 + w / 2;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const px = x + 0.5 - x0, py = y + 0.5 - TOP;
      const count = outlines.filter((o) => inside(px, py, o)).length;
      // The parts of the Spire add up; everywhere else an outline within another is a hole.
      if (word[n] === I ? count > 0 : count % 2) at[y * W + x] = n;
    }
    x0 += w + GAP;
  });
  const filled = (x, y) => x >= 0 && y >= 0 && x < W && y < H && at[y * W + x] >= 0;

  // A dark outline around the letters and their shadow below.
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let near = false, cast = false;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      if (Math.abs(dx) + Math.abs(dy) > 3) continue;
      near ||= filled(x + dx, y + dy);
      cast ||= filled(x + dx, y + dy - 3);
    }
    if (near) c.set(x, y, rgb('#0a0616'), 255);
    else if (cast) c.set(x, y, rgb('#05030c'), 150);
  }

  // "Sky" in the pale of clouds, "spire" in the blue of its crystal.
  const SKY = ['#ffffff', '#eef2ff', '#d4dcf6', '#b0bae0'].map(rgb);
  const SPIRE = ['#d9f7ff', '#8fe2ff', '#5ad1ff', '#2f93c8'].map(rgb);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!filled(x, y)) continue;
    const colors = at[y * W + x] < 3 ? SKY : SPIRE;
    const t = Math.min(0.999, Math.max(0, (y - TOP) / 32)) * (colors.length - 1);
    // Soft steps: the bands melt into each other by a checker.
    const k = Math.floor(t + ((x + y) % 2 ? 0.25 : -0.25) + 0.25);
    let color = colors[Math.max(0, Math.min(colors.length - 1, k))];
    if (!filled(x, y - 1) || !filled(x, y - 2)) color = mix(color, [255, 255, 255], 0.75);
    else if (!filled(x, y + 1) || !filled(x, y + 2)) color = mix(color, rgb('#241a4a'), 0.5);
    else if (!filled(x - 1, y)) color = mix(color, [255, 255, 255], 0.35);
    else if (!filled(x + 1, y)) color = mix(color, rgb('#241a4a'), 0.3);
    c.set(x, y, color, 255);
  }

  // The shade the head casts, a line above the foot, and the crystal floating over the battlements.
  const cx = Math.round(spire);
  for (let x = cx - 4; x < cx + 4; x++) for (const y of [11, 12]) c.set(x, TOP + y, rgb(y === 11 ? '#1c4a78' : '#2f78a8'), 255);
  for (let x = cx - 6; x < cx + 6; x++) c.set(x, TOP + 26, rgb('#2f78a8'), 255);
  // A tall arched window, lit from within.
  const WINDOW = ['.##.', '####', '####', '####', '####', '####', '####', '####'];
  WINDOW.forEach((row, y) => [...row].forEach((dot, i) => {
    if (dot !== '#') return;
    const frame = y === 0 || i === 0 || i === 3 || y === WINDOW.length - 1;
    c.set(cx - 2 + i, TOP + 15 + y, rgb(frame ? '#14305a' : y < 3 ? '#fff0a0' : '#ffc94a'), 255);
  }));
  const gem = TOP - 7;
  c.glow(cx, gem, 8, '#5ad1ff', 0.5);
  for (let y = -4; y <= 4; y++) {
    const half = Math.round(4 * (1 - Math.abs(y) / 4));
    for (let x = -half - 1; x <= half; x++) {
      const edge = x === -half - 1 || x === half || Math.abs(y) === 4;
      c.set(cx + x, gem + y, rgb(edge ? '#0a0616' : x < 0 ? '#eafcff' : '#5ad1ff'), 255);
    }
  }
  write('loading/wordmark', c);
  console.log('wordmark', W, H);
}

// ---- the sign ----
// It hangs from the top left corner of the page: a strip of night sky over far mountains, with the panels' rim along
// its foot and up a slanting end.
{
  const W = 300, H = 80, SLANT = 52;
  const c = new Canvas(W, H);
  const rim = ['#05070f', '#6d7cae', '#46527e', '#05070f', '#0a0f1e'].map(rgb);
  const slope = SLANT / H, length = Math.hypot(1, slope);
  const ridge = (x, base, height, step, seed) => {
    const i = Math.floor(x / step), f = x / step - i;
    return base - height * (noise(i, seed, 3) * (1 - f) + noise(i + 1, seed, 3) * f);
  };
  const far = (x) => ridge(x, 70, 34, 24, 5), near = (x) => ridge(x, 76, 17, 13, 11);
  const top = rgb('#0b0f26'), low = rgb('#262057');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    // How far inside the slant and above the foot.
    const side = (W - y * slope - (x + 0.5)) / length, depth = Math.min(side, H - y - 0.5);
    if (depth < 0) continue;
    let color;
    if (depth < rim.length * 2) color = rim[Math.floor(depth / 2)];
    else {
      const t = Math.floor((y / H) * 10 + ((x + y) % 2 ? 0.25 : -0.25)) / 10;
      color = mix(top, low, Math.max(0, Math.min(1, t)));
      if (y > far(x)) color = rgb(y - far(x) < 2 ? '#4a4590' : '#2f2b6a');
      if (y > near(x)) color = rgb(y - near(x) < 2 ? '#24265a' : '#10132f');
    }
    c.set(x, y, color, 242);
  }
  const open = (x, y) => y < Math.min(far(x), near(x)) - 2 && (W - y * slope - x) / length > 12;
  // Stars, few and faint.
  for (let i = 0; i < 46; i++) {
    const x = Math.floor(noise(i, 1, 9) * W), y = 6 + Math.floor(noise(i, 2, 9) * 46);
    if (open(x, y)) c.set(x, y, rgb(i % 5 ? '#8d96c8' : '#dfe6ff'), 255);
  }
  // A small moon behind the end of the name.
  const mx = 236, my = 30;
  c.glow(mx, my, 13, '#8a86d8', 0.3);
  for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) {
    if (x * x + y * y > 36) continue;
    c.set(mx + x, my + y, rgb((x - 3) ** 2 + (y + 2) ** 2 < 30 ? '#6c6aa8' : '#c6c4ec'), 255);
  }
  write('ui/logo', c);
}
