// The graves of beaten dungeon bosses, one per area: node scripts/pixel/graves.mjs [preview.png]
// Each is a stone with the boss's crown, taken over by what grows, falls or burns in its area.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Canvas, crystal, dome, flame, gear, moss, noise, png, ramp, shadow, spike, weed } from './lib.mjs';

export const SIZE = 128;
const CX = 64;

const STONE = {
  grey: ramp('#14161e', '#383d4b', '#565c6c', '#777e8e', '#9ea5b4'),
  brown: ramp('#1c130e', '#3e2e22', '#5c4634', '#7d6249', '#a58766'),
  ice: ramp('#0c2034', '#2c5272', '#4b7ea0', '#76aac6', '#b4dbea'),
  basalt: ramp('#0c0809', '#241b1e', '#382c2f', '#524245', '#72605f'),
  sea: ramp('#08201e', '#1f4643', '#32655f', '#4d887e', '#7db3a4'),
  slate: ramp('#120f24', '#2e2a4e', '#474270', '#665f94', '#928bbc'),
  sand: ramp('#2e1c0a', '#6e4a1e', '#99702e', '#c29844', '#e6c46e'),
  marble: ramp('#1c0a12', '#46222e', '#653442', '#8a4c5a', '#b4707c'),
  iron: ramp('#10141c', '#2c3646', '#445268', '#62738c', '#8fa2ba'),
  star: ramp('#0e0c24', '#262250', '#3c3678', '#5c54a4', '#8a82d0'),
};
const GOLD = ramp('#2a1804', '#7a4e0c', '#b8801c', '#e8b83c', '#fff0a0');
const IVORY = ramp('#2a2418', '#8a7c5c', '#b8aa84', '#dcd0aa', '#fbf4da');
const EARTH = ramp('#0e0906', '#22170f', '#34241a', '#483323', '#60462f');

/** The outline of the standing stone: straight sides under a round head. */
const slab = (half, top, foot) => [[CX - half, foot], ...dome(CX, top + half, half, half), [CX + half, foot]];

/** The stone, its raised panel, the crown in the area's colour, worn lines of writing and a crack. */
function tombstone(c, stone, color, mound) {
  shadow(c, CX, 119, 56);
  c.poly(slab(34, 22, 112), stone, { round: 7, tex: 0.55, grain: 7, seed: 3 });
  c.poly(slab(27, 30, 105), stone, { round: 3, tex: 0.4, grain: 5, seed: 9, bias: -0.14 });
  // Chips out of the edge.
  for (const [x, y] of [[31, 66], [32, 67], [97, 49], [96, 50], [95, 50], [80, 28]]) c.dot(x, y, '#0b1020');
  const crown = ramp(mix(color, 0.25), mix(color, 0.5), mix(color, 0.75), color, '#fff8e0');
  c.glow(CX, 50, 20, color, 0.3);
  c.poly([[48, 60], [49, 41], [57, 50], [64, 38], [71, 50], [79, 41], [80, 60]], crown, { round: 4 });
  c.poly([[48, 62], [80, 62], [80, 67], [48, 67]], crown, { round: 2, bias: -0.1 });
  for (const [x, y] of [[49, 39], [64, 36], [79, 39]]) c.ellipse(x, y, 2.4, 2.4, crown, { bias: 0.15 });
  // Writing too worn to read.
  for (const [y, half] of [[75, 17], [82, 13], [89, 15]]) for (let x = CX - half; x <= CX + half; x++) {
    if (noise(x, y, 5) < 0.2) continue;
    c.set(x, y, stone[0]); c.set(x, y + 1, stone[0]); c.set(x, y + 2, stone[4], 150);
    if (noise(x, y, 8) < 0.3) c.set(x, y - 1, stone[0]);
  }
  for (const [x0, y0, x1, y1] of [[92, 44, 85, 53], [85, 53, 89, 62], [89, 62, 83, 72], [85, 53, 80, 55]]) {
    c.line(x0, y0, x1, y1, '#0b1020'); c.line(x0 + 1, y0, x1 + 1, y1, '#ffffff', 70);
  }
  // A plinth and the mound in front of it.
  c.poly([[24, 107], [104, 107], [106, 115], [22, 115]], stone, { round: 3, tex: 0.45, seed: 4 });
  c.ellipse(CX, 119, 46, 7, mound, { tex: 0.8, grain: 3, seed: 2 });
  for (let i = 0; i < 9; i++) c.ellipse(22 + i * 10 + noise(i, 1) * 5, 120 + noise(i, 2) * 4, 2 + noise(i, 3) * 2, 1.6, stone, { bias: -0.1 });
}

/** A colour darkened towards black; `k` of it remains. */
function mix(color, k) {
  return '#' + [1, 3, 5].map((i) => Math.round(parseInt(color.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
}

const blade = (c, x, y, angle, colors) => {
  const a = (angle * Math.PI) / 180, dx = Math.cos(a), dy = Math.sin(a);
  spike(c, x, y, angle, 40, 4, colors);
  c.tube([[x - dy * 9, y + dx * 9], [x - dy * 3, y + dx * 3], [x + dy * 3, y - dx * 3], [x + dy * 9, y - dx * 9]], 2.4, 2.4, GOLD);
  c.tube([[x, y], [x - dx * 4, y - dy * 4], [x - dx * 8, y - dy * 8], [x - dx * 12, y - dy * 12]], 2.4, 2.4, EARTH);
  c.ellipse(x - dx * 14, y - dy * 14, 3, 3, GOLD);
};
const flower = (c, x, y, petal, heart) => {
  for (let i = 0; i < 5; i++) c.ellipse(x + Math.cos(i * 1.257) * 3, y + Math.sin(i * 1.257) * 3, 2.4, 2.4, petal);
  c.ellipse(x, y, 1.8, 1.8, heart, { bias: 0.2 });
};
const star = (c, x, y, r, color = '#ffffff') => {
  c.glow(x, y, r * 2.4, color, 0.6);
  c.line(x - r, y, x + r, y, color); c.line(x, y - r, x, y + r, color); c.dot(x, y, '#ffffff');
};

const GRAVES = [
  { color: '#4fbf6b', stone: STONE.grey, mound: EARTH, dress(c) {
    moss(c, [[41, 30, 11, 5], [33, 45, 5, 9], [96, 96, 8, 12], [30, 108, 12, 6], [76, 115, 13, 4]]);
    weed(c, 36, 36, 34, 0, 1); weed(c, 92, 42, 26, 0, 3); weed(c, 44, 27, 16, 0, 2);
    for (const [x, y] of [[26, 116], [44, 122], [101, 113]]) flower(c, x, y, ramp('#3a1028', '#a03a70', '#d86098', '#f894c0', '#ffd8ea'), GOLD);
    for (const [x, r] of [[108, 7], [99, 4.5]]) {
      c.tube([[x, 121], [x, 118], [x, 116], [x, 113]], r * 0.35, r * 0.3, IVORY);
      c.poly(dome(x, 115, r, r * 0.8), ramp('#300808', '#7c1c14', '#b4301c', '#e05030', '#ffa070'), { round: 3 });
      c.dot(x - 2, 112, '#ffe8d0'); c.dot(x + 2, 110, '#ffe8d0');
    }
  } },
  { color: '#a98a6a', stone: STONE.brown, mound: EARTH, dress(c) {
    const gem = ramp('#102c3c', '#2c6c84', '#48a0b8', '#80d4e4', '#e0ffff');
    for (const [x, y, a, l, w] of [[24, 116, -112, 30, 6], [31, 117, -70, 18, 4], [102, 117, -68, 34, 7], [93, 118, -104, 20, 4], [112, 119, -40, 16, 4]]) { c.glow(x, y - 10, 14, '#60e0ff', 0.3); crystal(c, x, y, a, l, w, gem); }
    for (const [x, y, r] of [[46, 121, 5], [80, 122, 4], [58, 123, 3]]) c.ellipse(x, y, r, r * 0.7, STONE.brown, { tex: 0.6, seed: x });
  } },
  { color: '#74c7e8', stone: STONE.ice, mound: ramp('#1c3448', '#7ca0bc', '#a8c8dc', '#d4e8f4', '#ffffff'), dress(c) {
    const snow = ramp('#2c4c68', '#9cc0d8', '#c4dcec', '#e4f2fc', '#ffffff');
    for (const [x, y, rx, ry] of [[64, 23, 17, 5], [50, 27, 9, 4], [79, 28, 10, 4], [38, 39, 5, 4], [33, 107, 11, 4], [95, 107, 12, 4]]) c.ellipse(x, y, rx, ry, snow, { tex: 0.3 });
    for (const [x, y, l] of [[31, 56, 9], [36, 41, 13], [43, 32, 7], [86, 33, 11], [92, 43, 15], [97, 60, 8], [27, 108, 7], [101, 108, 9]]) spike(c, x, y, 90, l, 2.2, snow);
    for (const [x, y] of [[18, 40], [108, 26], [16, 84], [112, 70], [100, 96], [52, 12]]) star(c, x, y, 2, '#cfeeff');
  } },
  { color: '#f08a4b', stone: STONE.basalt, mound: STONE.basalt, dress(c) {
    for (const [x0, y0, x1, y1] of [[34, 70, 40, 82], [40, 82, 36, 96], [40, 82, 46, 86], [92, 86, 86, 96], [86, 96, 90, 106], [30, 112, 44, 111], [78, 112, 96, 113], [52, 24, 58, 34]]) {
      c.glow((x0 + x1) / 2, (y0 + y1) / 2, 8, '#ff7020', 0.5); c.line(x0, y0, x1, y1, '#ffb030'); c.line(x0 + 1, y0, x1 + 1, y1, '#ff5a10');
    }
    const fire = ramp('#7a1400', '#d83c04', '#ff7c14', '#ffc032', '#fff6b0');
    for (const [x, y, w, h, at] of [[20, 118, 5, 24, 0], [28, 121, 3, 13, 2], [108, 118, 6, 28, 3], [99, 121, 3, 14, 1]]) { c.glow(x, y - 8, 14, '#ff6010', 0.4); flame(c, x, y, w, h, 0, at, fire); }
    for (const [x, y] of [[16, 70], [24, 52], [106, 62], [114, 82], [100, 30], [40, 14]]) { c.glow(x, y, 4, '#ff8020', 0.7); c.dot(x, y, '#ffe080'); }
  } },
  { color: '#4bb8a9', stone: STONE.sea, mound: ramp('#1c1c10', '#4c4830', '#6c6644', '#8e8660', '#b4ac84'), dress(c) {
    moss(c, [[36, 40, 6, 10], [90, 105, 12, 5], [58, 26, 9, 3]]);
    weed(c, 34, 44, 40, 0, 2); weed(c, 93, 50, 30, 0, 4); weed(c, 70, 24, 14, 0, 1);
    const coral = ramp('#3c0c14', '#9c2c34', '#d04c48', '#f07c68', '#ffc0a8');
    for (const [x, y, x1, y1] of [[22, 118, 14, 92], [22, 112, 30, 96], [20, 106, 8, 100], [106, 119, 112, 94], [107, 110, 98, 98]]) c.tube([[x, y], [x, y - 8], [x1, y1 + 6], [x1, y1]], 3.2, 1.6, coral);
    for (const [x, y, r] of [[34, 100, 3.5], [39, 104, 2.4], [90, 36, 3], [95, 82, 2.6]]) { c.ellipse(x, y, r, r, IVORY, { tex: 0.4 }); c.dot(x, y, '#2a2418'); }
    for (const [x, y, r] of [[16, 58, 3], [108, 40, 4], [112, 58, 2], [20, 34, 2]]) {
      for (let a = 0; a < 16; a++) c.dot(x + Math.cos((a / 16) * 6.283) * r, y + Math.sin((a / 16) * 6.283) * r, '#9fe4dc');
      c.dot(x - 1, y - 1, '#ffffff');
    }
  } },
  { color: '#a48cf2', stone: STONE.slate, mound: STONE.slate, dress(c) {
    // A rod on the stone still draws the storm.
    c.tube([[64, 24], [64, 18], [64, 12], [64, 5]], 1.8, 1.2, STONE.iron);
    c.ellipse(64, 5, 3, 3, GOLD, { bias: 0.2 });
    for (const [pts, glow] of [[[[10, 12], [28, 20], [24, 26], [62, 6]], 1], [[[118, 30], [104, 42], [110, 46], [96, 62]], 0], [[[14, 80], [24, 92], [18, 96], [28, 108]], 0]]) {
      for (let i = 1; i < pts.length; i++) { c.line(pts[i - 1][0] + 1, pts[i - 1][1], pts[i][0] + 1, pts[i][1], '#c8b0ff'); c.line(...pts[i - 1], ...pts[i], '#ffffff'); }
      c.glow(...pts.at(-1), glow ? 10 : 7, '#d8c8ff', 0.8);
    }
    const cloud = ramp('#1c1838', '#5c5488', '#827ab0', '#a8a0d0', '#d8d4f4');
    for (const [x, y, r] of [[18, 119, 9], [30, 122, 7], [108, 119, 10], [95, 122, 7], [8, 122, 5]]) c.ellipse(x, y, r, r * 0.75, cloud, { tex: 0.4 });
  } },
  { color: '#d9a441', stone: STONE.sand, mound: STONE.sand, dress(c) {
    // Sand drifts up one side; a skull and a jar were left behind.
    c.poly([[10, 122], [20, 108], [34, 96], [42, 108], [60, 116], [66, 123]], STONE.sand, { round: 8, tex: 0.6, grain: 3, seed: 12 });
    c.ellipse(105, 114, 8, 7, IVORY); c.poly([[100, 117], [110, 117], [108, 123], [102, 123]], IVORY, { round: 2 });
    for (const x of [102, 108]) c.ellipse(x, 114, 2, 2.2, ramp('#140c05', '#140c05', '#241808'), { edge: false });
    for (const x of [103, 105, 107]) c.line(x, 120, x, 122, '#2a2418');
    const blue = ramp('#08142c', '#1c3c78', '#2c5ca8', '#4884d0', '#a0ccff');
    c.ellipse(20, 100, 7, 9, blue); c.poly([[16, 89], [24, 89], [23, 93], [17, 93]], GOLD, { round: 2 }); c.line(14, 100, 26, 100, '#e8b83c');
    for (const [x, y] of [[14, 60], [110, 76], [102, 40], [20, 44]]) c.dot(x, y, '#ffe8a0');
  } },
  { color: '#d94f6a', stone: STONE.marble, mound: EARTH, dress(c) {
    const rose = ramp('#2c0008', '#7c0c20', '#b41c30', '#e03c48', '#ff9090');
    for (const [x, y] of [[34, 114], [42, 119], [50, 115], [88, 118]]) { c.tube([[x, y], [x - 3, y + 2], [x - 5, y + 3], [x - 8, y + 3]], 1.2, 0.8, ramp('#0c1f16', '#1d4a2c', '#2f6b37', '#549046', '#8ab85a')); flower(c, x, y, rose, rose); }
    const wax = ramp('#3c2c24', '#a89078', '#d0b89c', '#f0dcc4', '#fffaf0');
    const fire = ramp('#a83400', '#f06c04', '#ffa420', '#ffd858', '#fffbe0');
    for (const [x, h] of [[18, 24], [26, 15], [108, 28]]) {
      c.poly([[x - 3, 120 - h], [x + 3, 120 - h], [x + 3, 121], [x - 3, 121]], wax, { round: 3 });
      c.ellipse(x - 2, 122 - h, 2, 3, wax);
      c.glow(x, 113 - h, 11, '#ff9030', 0.5); flame(c, x, 119 - h, 2.6, 10, 0, x, fire);
    }
  } },
  { color: '#93a9c4', stone: STONE.iron, mound: STONE.iron, dress(c) {
    const brass = ramp('#241404', '#6c4810', '#9c6c1c', '#cc9830', '#f8d878');
    const copper = ramp('#240c04', '#703018', '#a04c28', '#cc7040', '#f8a878');
    gear(c, 22, 108, 15, 9, 8, brass); gear(c, 36, 119, 8, 7, 20, copper); gear(c, 106, 112, 11, 8, 3, copper);
    // Riveted like the machine it covers.
    for (const [x, y] of [[36, 62], [36, 84], [36, 100], [92, 62], [92, 84], [92, 100], [44, 34], [84, 34], [64, 26]]) c.ellipse(x, y, 1.8, 1.8, brass, { bias: 0.15 });
    c.tube([[97, 110], [110, 90], [112, 76], [100, 68]], 3, 3, copper);
    for (const [x, y, r] of [[104, 58, 4], [110, 48, 5.5], [106, 36, 7]]) c.ellipse(x, y, r, r, ramp('#3c4450', '#8c96a4', '#a8b2c0', '#c4ceda', '#e4ecf4'), { edge: false, alpha: 120 });
  } },
  { color: '#ffe3a0', stone: STONE.star, mound: STONE.star, dress(c) {
    for (let a = 0; a < 360; a += 4) { const r = (a * Math.PI) / 180; c.ellipse(CX + Math.cos(r) * 22, 12 + Math.sin(r) * 5, 1.6, 1.4, GOLD, { edge: false, bias: 0.2 }); }
    // The blade it fell by stands in the mound.
    const steel = ramp('#0c2444', '#3c7cb0', '#68b0dc', '#a8e0fc', '#f4ffff');
    c.glow(106, 92, 20, '#80d0ff', 0.35); blade(c, 108, 80, 96, steel);
    for (const [x, y, r] of [[16, 30, 4], [24, 72, 2], [12, 100, 3], [112, 22, 3], [100, 46, 2], [40, 10, 2], [90, 8, 2]]) star(c, x, y, r, '#ffe8a0');
    for (let i = 0; i < 40; i++) { const x = 33 + noise(i, 21) * 62, y = 36 + noise(i, 22) * 68; if (x < 44 || x > 84 || y > 94) c.dot(x, y, noise(i, 23) < 0.5 ? '#d0f8ff' : '#ffe880'); }
  } },
];

const out = fileURLToPath(new URL('../../src/assets/graves/', import.meta.url));
mkdirSync(out, { recursive: true });
const made = GRAVES.map(({ color, stone, mound, dress }, theme) => {
  const c = new Canvas(SIZE, SIZE);
  tombstone(c, stone, color, mound);
  dress(c);
  writeFileSync(`${out}${theme}.png`, png(SIZE, SIZE, c.px));
  return c;
});

// A contact sheet for looking at, enlarged.
if (process.argv[2]) {
  const ZOOM = 3, cols = 5, W = SIZE * cols * ZOOM, H = SIZE * 2 * ZOOM, big = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const n = Math.floor(y / (SIZE * ZOOM)) * cols + Math.floor(x / (SIZE * ZOOM));
    const s = ((Math.floor(y / ZOOM) % SIZE) * SIZE + (Math.floor(x / ZOOM) % SIZE)) * 4, px = made[n].px, a = px[s + 3] / 255;
    big.set([0, 1, 2].map((k) => Math.round(px[s + k] * a + [24, 52, 56][k] * (1 - a))).concat(255), (y * W + x) * 4);
  }
  writeFileSync(process.argv[2], png(W, H, big));
}
