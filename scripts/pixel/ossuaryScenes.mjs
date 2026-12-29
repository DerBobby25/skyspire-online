// The places of the first raid: the bone fields, the camp, the trader, the gate and what stands along the way. Run
// with `node scripts/pixel/ossuaryScenes.mjs`; the pictures land in src/assets/raids/ossuary. Give a folder as
// argument to also get them there enlarged, for looking at. The game puts them together (src/ui/gfx/raid).
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Fine, flame, noise, png, ramp, spike, wave } from './lib.mjs';

const [look] = process.argv.slice(2);
mkdirSync(new URL('../../src/assets/raids/ossuary/', import.meta.url), { recursive: true });

function save(name, c, zoom = 2) {
  writeFileSync(fileURLToPath(new URL(`../../src/assets/raids/ossuary/${name}.png`, import.meta.url)), png(c.w, c.h, c.px));
  if (!look) return;
  const big = new Uint8Array(c.w * zoom * c.h * zoom * 4);
  for (let y = 0; y < c.h * zoom; y++) for (let x = 0; x < c.w * zoom; x++) {
    const s = (Math.floor(y / zoom) * c.w + Math.floor(x / zoom)) * 4, a = c.px[s + 3] / 255, d = (y * c.w * zoom + x) * 4;
    for (let k = 0; k < 3; k++) big[d + k] = Math.round(c.px[s + k] * a + [60, 20, 60][k] * (1 - a));
    big[d + 3] = 255;
  }
  writeFileSync(`${look}/${name}.png`, png(c.w * zoom, c.h * zoom, big));
}

// All places are this large. Figures stand on the line FLOOR.
const W = 480, H = 270, FLOOR = 214;
// They are painted a third finer than these measures.
const S = 4 / 3;
const canvas = (w = W, h = H) => new Fine(w, h, S);

const BONE = ramp('#14120f', '#4a4236', '#6e6450', '#948a6e', '#c4ba98');
const OLD = ramp('#0c0b0a', '#24201a', '#38322a', '#4e4638', '#6a6050');
const STONE = ramp('#060608', '#121218', '#1e1e26', '#2e2e38', '#44444e');
const SOIL = ramp('#08080a', '#141416', '#202022', '#2e2c2c', '#403c3a');
const HIDE = ramp('#140c08', '#2e1c12', '#4a2e1c', '#684428', '#8a5e38');
const RED = ramp('#1a0204', '#3c060a', '#601014', '#86201e', '#ac3a30');
const IRON = ramp('#040406', '#101016', '#1c1c26', '#2c2c38', '#484856');
const BRONZE = ramp('#1a1002', '#4a3408', '#785a14', '#a88424', '#dcb848');
const FIRE = ramp('#06301c', '#0c7a3c', '#22c46a', '#7cf4a8', '#e8fff0');
const WARM = ramp('#5a1204', '#c43c0a', '#ff7a14', '#ffc040', '#fff4c0');
const GREEN = '#4ae892';

const rgb = (color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
/** Bands of colour from top to bottom, dithered into one another. */
function fade(c, y0, y1, colors, x0 = 0, x1 = W) {
  const S = c.S, list = colors.map(rgb), top = Math.round(y0 * S), bottom = Math.round(y1 * S);
  for (let y = top; y < bottom; y++) for (let x = Math.round(x0 * S); x < Math.round(x1 * S); x++) {
    const at = ((y - top) / Math.max(1, bottom - top - 1)) * (list.length - 1), i = Math.min(list.length - 2, Math.floor(at));
    c.set(x, y, list[at - i > BAYER[(y & 3) * 4 + (x & 3)] ? i + 1 : i]);
  }
}
const skull = (c, x, y, s, colors = BONE, eyes) => {
  c.ellipse(x, y, 5 * s, 4.4 * s, colors, { tex: 0.3, grain: 2 });
  c.poly([[x - 3.4 * s, y + 2 * s], [x + 3.4 * s, y + 2 * s], [x + 2.6 * s, y + 6.4 * s], [x - 2.6 * s, y + 6.4 * s]], colors, { round: 2, bias: -0.1 });
  for (const d of [-1, 1]) { c.ellipse(x + d * 2 * s, y + 0.4 * s, 1.5 * s, 1.4 * s, IRON); if (eyes) c.glow(x + d * 2 * s, y + 0.4 * s, 3 * s, eyes, 0.9); }
};
const bone = (c, x0, y0, x1, y1, r, colors = BONE) => {
  c.tube([[x0, y0], [x0 + (x1 - x0) / 3, y0 + (y1 - y0) / 3], [x0 + (2 * (x1 - x0)) / 3, y0 + (2 * (y1 - y0)) / 3], [x1, y1]], r * 0.7, r * 0.7, colors);
  c.ellipse(x0, y0, r, r, colors); c.ellipse(x1, y1, r, r, colors);
};
/** A heap of bones and skulls. */
function heap(c, x, y, wide, high, seed, colors = OLD) {
  for (let i = 0; i < wide * high * 0.02; i++) {
    const u = noise(i, seed) - 0.5, v = noise(i, seed + 1);
    const px = x + u * wide, py = y - v * high * (1 - Math.abs(u) * 1.6);
    if (i % 7 === 0) skull(c, px, py, 0.6 + noise(i, seed + 2) * 0.5, colors);
    else { const a = noise(i, seed + 3) * 6.28, l = 3 + noise(i, seed + 4) * 8; bone(c, px - Math.cos(a) * l, py - Math.sin(a) * l * 0.4, px + Math.cos(a) * l, py + Math.sin(a) * l * 0.4, 1.4, colors); }
  }
}
/** A dead spire against the sky. */
function spire(c, x, base, wide, high, colors, seed) {
  const top = base - high;
  c.poly([[x - wide / 2, base], [x - wide / 3, top + high * 0.3], [x - wide / 6, top + high * 0.12], [x - wide / 10, top], [x, top + high * 0.14], [x + wide / 8, top + high * 0.04], [x + wide / 3, top + high * 0.34], [x + wide / 2, base]], colors, { round: 6, tex: 0.5, grain: 4, seed });
  for (let i = 0; i < 4; i++) {
    const wy = top + high * (0.35 + i * 0.15), wx = x + (noise(i, seed) - 0.5) * wide * 0.4;
    c.ellipse(wx, wy, 1.6, 3.4, IRON, { edge: false });
    if (i % 2 === 0) c.glow(wx, wy, 6, GREEN, 0.5);
  }
}
/** A rib of some beast far larger than anything alive, curving out of the ground. */
function rib(c, x, base, reach, high, r, colors) {
  c.tube([[x, base], [x + reach * 0.1, base - high * 0.9], [x + reach * 0.7, base - high * 1.15], [x + reach, base - high * 0.62]], r, r * 0.15, colors, { tex: 0.6, grain: 4 });
}

/** A crack that wanders through stone, with a light edge below it. */
function crack(c, x, y, len, angle, seed, color = '#040406', light = '#3a3a46') {
  for (let i = 0; i < len; i += 2) {
    angle += (noise(i, seed) - 0.5) * 1.1;
    const nx = x + Math.cos(angle) * 2, ny = y + Math.sin(angle) * 2;
    c.line(x, y, nx, ny, color); if (light) c.line(x, y + 0.8, nx, ny + 0.8, light, 120);
    x = nx; y = ny;
  }
}
/** Dry grass. */
function tuft(c, x, y, seed, color = '#4a5a3a') {
  for (let i = 0; i < 6; i++) c.line(x + i - 3, y, x + (i - 3) * 2.2 + noise(i, seed) * 3, y - 3 - noise(seed, i) * 6, i % 2 ? color : '#2a3422');
}
function tombstone(c, x, y, s, seed, colors = STONE) {
  const lean = (noise(seed, 3) - 0.5) * 5 * s;
  c.poly([[x - 7 * s, y], [x - 7 * s + lean, y - 14 * s], [x - 4 * s + lean, y - 19 * s], [x + 4 * s + lean, y - 19 * s], [x + 7 * s + lean, y - 14 * s], [x + 7 * s, y]], colors, { round: 3, tex: 0.7, grain: 3, seed });
  c.line(x + lean, y - 15 * s, x + lean * 0.5, y - 6 * s, '#08080a'); c.line(x - 3 * s + lean, y - 12 * s, x + 3 * s + lean, y - 12 * s, '#08080a');
  if (noise(seed, 4) > 0.5) crack(c, x - 5 * s + lean, y - 17 * s, 10 * s, 1.1, seed);
}
function deadTree(c, x, y, h, seed, colors) {
  c.tube([[x, y], [x - 2, y - h * 0.4], [x + 3, y - h * 0.7], [x - 1, y - h]], h * 0.06, 1, colors, { tex: 0.5 });
  for (let i = 0; i < 6; i++) {
    const d = i % 2 ? 1 : -1, at = y - h * (0.4 + i * 0.1), far = h * (0.34 - i * 0.035);
    c.tube([[x, at], [x + d * far * 0.4, at - 4], [x + d * far * 0.6, at - far * 0.2], [x + d * far, at - far * (0.4 + noise(i, seed) * 0.5)]], h * 0.025, 0.5, colors);
  }
}
/** A torn banner on its bar. */
function banner(c, x, y, wide, high, colors, seed) {
  c.tube([[x - wide / 2 - 4, y], [x - wide / 6, y], [x + wide / 6, y], [x + wide / 2 + 4, y]], 1.6, 1.6, BRONZE);
  const hem = Array.from({ length: 7 }, (_, i) => [x + wide / 2 - (wide * i) / 6, y + high - (i % 2 ? high * 0.18 : 0) - noise(i, seed) * 8]);
  c.poly([[x - wide / 2, y], [x + wide / 2, y], ...hem], colors, { round: 4, tex: 0.9, grain: 4, seed });
  skull(c, x, y + high * 0.36, wide / 16, BONE);
  c.line(x - wide / 2 + 3, y + 3, x - wide / 2 + 3, y + high * 0.7, '#c0962c', 150); c.line(x + wide / 2 - 3, y + 3, x + wide / 2 - 3, y + high * 0.7, '#c0962c', 150);
}
function candle(c, x, y, h, color = '#ffc040') {
  c.poly([[x - 1.5, y], [x - 1.5, y - h], [x + 1.5, y - h], [x + 1.5, y]], BONE, { round: 1, bias: 0.15 });
  c.line(x + 1, y - h, x + 1.5, y - h + 3, '#f0e8c8');
  c.glow(x, y - h - 2, 7, color, 0.6); c.ellipse(x, y - h - 2, 1, 2, WARM, { flat: 0.95, edge: false });
}
function cobweb(c, x, y, r, dx, dy) {
  for (let i = 0; i <= 4; i++) { const a = (i / 4) * (Math.PI / 2); c.line(x, y, x + Math.cos(a) * r * dx, y + Math.sin(a) * r * dy, '#b8c0b8', 70); }
  for (const k of [0.35, 0.6, 0.85]) for (let i = 0; i < 4; i++) {
    const a = (i / 4) * (Math.PI / 2), b = ((i + 1) / 4) * (Math.PI / 2);
    c.line(x + Math.cos(a) * r * k * dx, y + Math.sin(a) * r * k * dy, x + Math.cos(b) * r * k * dx, y + Math.sin(b) * r * k * dy, '#b8c0b8', 60);
  }
}
const moss = (c, x, y, rx, seed) => c.ellipse(x, y, rx, rx * 0.3, ramp('#081408', '#122412', '#1e3a1c', '#30542a'), { tex: 1.4, grain: 2, seed, edge: false });
function pebbles(c, y0, y1, count, seed, x0 = 0, x1 = W) {
  for (let i = 0; i < count; i++) {
    const x = x0 + noise(i, seed) * (x1 - x0), y = y0 + noise(i, seed + 1) * (y1 - y0), r = 0.8 + noise(i, seed + 2) * 1.8;
    c.ellipse(x, y, r * 1.3, r, STONE, { tex: 0.6, grain: 2 });
  }
}

/** The sky of ash with its pale moon and the far city of the dead. */
function sky() {
  const c = canvas();
  fade(c, 0, FLOOR - 20, ['#050608', '#0c1012', '#162019', '#24382a', '#3c5c40']);
  fade(c, FLOOR - 20, H, ['#3c5c40', '#101410', '#08090a']);
  // A dead moon behind drifting banks of ash.
  c.glow(352, 58, 62, '#c8f4c0', 0.2);
  c.ellipse(352, 58, 25, 25, ramp('#3a4a3a', '#7c927a', '#a8bc9e', '#d2e0c4', '#f0f8e4'), { tex: 0.7, grain: 6, edge: false });
  for (const [x, y, rx, seed] of [[320, 68, 74, 1], [96, 34, 120, 2], [430, 100, 90, 3], [200, 92, 110, 4], [40, 116, 80, 5]]) {
    c.ellipse(x, y, rx, 6 + noise(seed, 2) * 5, ramp('#0c1210', '#121a16', '#1a241e', '#222e26'), { tex: 1.2, grain: 8, seed, edge: false, alpha: 200 });
  }
  for (let i = 0; i < 90; i++) c.dot(noise(i, 81) * W, noise(i, 82) * 110, noise(i, 83) > 0.8 ? '#c8f4c0' : '#46604c');
  for (const [dx, dy, r] of [[-9, -6, 5], [7, 3, 6], [-3, 11, 3], [11, -10, 3], [-13, 8, 2], [2, -15, 2]]) c.ellipse(352 + dx, 58 + dy, r, r * 0.9, ramp('#3a4a3a', '#66806a', '#8aa486', '#a8bc9e'), { edge: false, flat: 0.45, tex: 0.4 });
  for (let i = 0; i < 26; i++) spire(c, noise(i, 84) * W, FLOOR - 24, 8 + noise(i, 85) * 10, 24 + noise(i, 86) * 40, ramp('#0c1812', '#14241c', '#1c3226', '#244030', '#2e5040'), 90 + i);
  for (const [x, y, k] of [[130, 66, 1], [152, 58, 0.7], [118, 80, 0.6], [286, 46, 0.8], [306, 54, 0.55]]) {
    c.line(x - 6 * k, y - 2 * k, x, y + k, '#050806'); c.line(x, y + k, x + 6 * k, y - 2 * k, '#050806'); c.line(x - 1, y + k, x + 1, y + 2 * k, '#050806');
  }
  for (const [x, wide, high, seed] of [[30, 34, 74, 3], [66, 22, 52, 4], [98, 44, 96, 5], [142, 20, 42, 6], [330, 24, 50, 7], [372, 46, 84, 8], [412, 20, 60, 9], [452, 40, 108, 10]]) {
    spire(c, x, FLOOR - 16, wide, high, ramp('#0a120e', '#101c16', '#162620', '#1e3228', '#294232'), seed);
  }
  deadTree(c, 180, FLOOR - 14, 54, 4, ramp('#060a08', '#0a120e', '#101c16', '#162620'));
  deadTree(c, 296, FLOOR - 14, 44, 7, ramp('#060a08', '#0a120e', '#101c16', '#162620'));
  // Fog lying between the ruins.
  for (let i = 0; i < 14; i++) c.ellipse(noise(i, 87) * W, FLOOR - 30 + noise(i, 88) * 18, 30 + noise(i, 89) * 40, 3 + noise(i, 90) * 3, ramp('#1c2c22', '#2a4232', '#365440', '#466a50'), { edge: false, alpha: 90, tex: 0.9 });
  for (let x = -10; x < W; x += 34) c.ellipse(x + noise(x, 1) * 16, FLOOR - 14, 30, 8 + noise(x, 2) * 8, ramp('#08100c', '#0e1a14', '#14241c', '#1a2e24'), { tex: 0.8, edge: false });
  return c;
}

/** The ground and what lies on it, drawn over the sky and over the far gate. */
function ground() {
  const c = canvas();
  for (let x = -20; x < W + 20; x += 26) c.ellipse(x + noise(x, 3) * 14, FLOOR - 2, 28, 8 + noise(x, 4) * 5, SOIL, { tex: 0.8, grain: 3, bias: -0.1, edge: false });
  fade(c, FLOOR, H, ['#201f20', '#161617', '#0c0c0e', '#060608']);
  for (let i = 0; i < 700; i++) {
    const x = noise(i, 7) * W, y = FLOOR - 2 + noise(i, 8) ** 1.6 * (H - FLOOR);
    c.line(x, y, x + 1 + noise(i, 9) * 4, y, noise(i, 10) > 0.8 ? '#6e6450' : '#2e2c2c');
  }
  for (let i = 0; i < 26; i++) {
    const x = noise(i, 17) * W, y = FLOOR + 4 + noise(i, 18) * 46;
    if (i % 4 === 0) skull(c, x, y, 0.8 + noise(i, 19) * 0.5, OLD);
    else bone(c, x, y, x + 8 + noise(i, 20) * 10, y + noise(i, 21) * 5 - 2.5, 1.6, OLD);
  }
  pebbles(c, FLOOR, H, 150, 91);
  for (let i = 0; i < 34; i++) tuft(c, noise(i, 92) * W, FLOOR + noise(i, 93) ** 2 * (H - FLOOR - 6), i);
  for (let i = 0; i < 9; i++) crack(c, noise(i, 94) * W, FLOOR + 6 + noise(i, 95) * 40, 16 + noise(i, 96) * 20, noise(i, 97) - 0.5, i, '#040406', null);
  for (const [x, y, s, seed] of [[126, FLOOR + 2, 0.9, 1], [152, FLOOR - 1, 0.65, 2], [334, FLOOR, 0.75, 3], [356, FLOOR + 3, 1, 4], [182, FLOOR - 3, 0.45, 5], [302, FLOOR - 3, 0.5, 6], [6, FLOOR + 30, 1.3, 7], [472, FLOOR + 36, 1.4, 8]]) tombstone(c, x, y, s, seed);
  // Blades and a broken shield left by those who came before.
  for (const [x, y, a] of [[112, FLOOR + 30, -0.3], [372, FLOOR + 38, 0.35], [58, FLOOR + 44, 0.2]]) {
    const tx = x + Math.sin(a) * 30, ty = y - Math.cos(a) * 30;
    c.tube([[x, y], [x + (tx - x) / 3, y + (ty - y) / 3], [x + ((tx - x) * 2) / 3, y + ((ty - y) * 2) / 3], [tx, ty]], 1.6, 1.6, STONE, { bias: 0.35 });
    c.line(tx - 6, ty + 6 + a * 6, tx + 6, ty + 6 - a * 6, '#a88424'); c.ellipse(tx, ty, 2, 2, BRONZE);
  }
  c.ellipse(420, FLOOR + 34, 13, 8, IRON, { angle: -18, tex: 0.6 }); c.ellipse(420, FLOOR + 34, 4, 3, BRONZE); crack(c, 410, FLOOR + 30, 18, 0.4, 3);
  // Great ribs arch in from the sides.
  rib(c, -6, FLOOR + 8, 92, 170, 11, OLD);
  rib(c, 26, FLOOR, 56, 104, 7, ramp('#0a0908', '#1c1914', '#2a261e', '#3a342a'));
  rib(c, W + 6, FLOOR + 8, -92, 160, 11, OLD);
  rib(c, W - 30, FLOOR, -50, 96, 7, ramp('#0a0908', '#1c1914', '#2a261e', '#3a342a'));
  heap(c, 44, FLOOR + 14, 110, 40, 2);
  heap(c, 436, FLOOR + 16, 120, 46, 9);
  for (const [x, y] of [[20, FLOOR - 40], [46, FLOOR - 90], [460, FLOOR - 44], [434, FLOOR - 88]]) moss(c, x, y, 8, x);
  for (const [x, y, h] of [[132, FLOOR + 6, 6], [138, FLOOR + 8, 4], [346, FLOOR + 7, 5]]) candle(c, x, y, h, '#4ae892');
  // Iron bowls for the green fire.
  for (const x of [86, 394]) {
    c.poly([[x - 3, FLOOR + 4], [x - 6, FLOOR - 22], [x + 6, FLOOR - 22], [x + 3, FLOOR + 4]], IRON, { round: 2 });
    c.poly([[x - 13, FLOOR - 30], [x + 13, FLOOR - 30], [x + 8, FLOOR - 19], [x - 8, FLOOR - 19]], IRON, { round: 4 });
  }
  return c;
}

/** The gate in the far distance, seen on the way: it is drawn larger the closer the run has come. */
function far() {
  const c = canvas(120, 100);
  const COL = ramp('#08100c', '#101a14', '#18261e', '#22362a', '#305040');
  for (const x of [14, 106]) spire(c, x, 100, 30, 96, COL, x);
  c.poly([[22, 100], [22, 46], [36, 26], [60, 16], [84, 26], [98, 46], [98, 100]], COL, { round: 8, tex: 0.5, grain: 3 });
  c.poly([[40, 100], [40, 58], [48, 44], [60, 38], [72, 44], [80, 58], [80, 100]], IRON, { round: 3 });
  c.line(60, 40, 60, 99, GREEN);
  c.glow(60, 72, 22, GREEN, 0.35);
  skull(c, 60, 26, 1.6, COL, GREEN);
  for (let i = 0; i < 4; i++) c.poly([[34 - i * 4, 90 + i * 3], [86 + i * 4, 90 + i * 3], [86 + i * 4, 93 + i * 3], [34 - i * 4, 93 + i * 3]], COL, { round: 1, bias: 0.2 });
  for (let i = 0; i < 11; i++) { const a = Math.PI + (i / 10) * Math.PI; skull(c, 60 + Math.cos(a) * 26, 58 + Math.sin(a) * 26, 0.55, COL); }
  for (const x of [32, 88]) { c.glow(x, 74, 7, GREEN, 0.7); c.dot(x, 74, '#e8fff0'); c.line(x, 76, x, 90, '#08100c'); }
  return c;
}

/** The wall of the gate: bone and black stone, with a mighty arch left open for the doors. */
const ARCH = { x: 240, half: 112, top: 24 };
const archPoints = (grow = 0) => [[ARCH.x - ARCH.half - grow, FLOOR], [ARCH.x - ARCH.half - grow, 104], ...Array.from({ length: 21 }, (_, i) => {
  const a = Math.PI + (i / 20) * Math.PI;
  return [ARCH.x + Math.cos(a) * (ARCH.half + grow), 104 + Math.sin(a) * (104 - ARCH.top + grow)];
}), [ARCH.x + ARCH.half + grow, FLOOR]];
const inArch = (x, y) => Math.abs(x - ARCH.x) < ARCH.half && y < FLOOR && (y >= 104 || ((x - ARCH.x) / ARCH.half) ** 2 + ((y - 104) / (104 - ARCH.top)) ** 2 < 1);

function gateWall() {
  const c = canvas();
  fade(c, 0, FLOOR, ['#04060a', '#0a100e', '#12201a']);
  // Blocks of black stone.
  for (let row = 0; row * 22 < FLOOR; row++) {
    for (let x = -noise(row, 1) * 30, i = 0; x < W; i++) {
      const w = 30 + noise(i, row) * 26, y = row * 22;
      c.poly([[x + 1, y + 1], [x + w - 1, y + 1], [x + w - 1, Math.min(FLOOR, y + 21)], [x + 1, Math.min(FLOOR, y + 21)]], STONE, { round: 3, tex: 0.6, grain: 4, seed: row * 31 + i, bias: -0.14 - Math.abs((x + w / 2) / W - 0.5) * 0.4 });
      x += w;
    }
  }
  // The frame of the arch: vertebrae as large as men.
  c.poly(archPoints(16), OLD, { round: 8, tex: 0.6, grain: 3 });
  for (let i = 0; i <= 18; i++) {
    const a = Math.PI + (i / 18) * Math.PI;
    skull(c, ARCH.x + Math.cos(a) * (ARCH.half + 9), 102 + Math.sin(a) * (104 - ARCH.top + 9), 1.5, BONE, i % 3 === 0 ? GREEN : undefined);
  }
  for (let y = 120; y < FLOOR - 6; y += 18) for (const d of [-1, 1]) skull(c, ARCH.x + d * (ARCH.half + 9), y, 1.5, BONE);
  // Columns, niches and hanging chains to the sides.
  for (const d of [-1, 1]) {
    const x = ARCH.x + d * 158;
    c.poly([[x - 15, FLOOR], [x - 11, 30], [x + 11, 30], [x + 15, FLOOR]], STONE, { round: 8, tex: 0.5 });
    skull(c, x, 30, 3.2, OLD, GREEN);
    spike(c, x - 12, 22, 240, 30, 5, BONE); spike(c, x + 12, 22, 300, 30, 5, BONE);
    for (let y = 0; y < 90 + d * 14; y += 5) c.ellipse(x + d * 34, y, y % 2 ? 1.6 : 2.6, 3, IRON, { bias: 0.15 });
    heap(c, ARCH.x + d * 200, FLOOR + 6, 100, 54, 5 + d);
  }
  for (let i = 0; i < 46; i++) {
    const x = noise(i, 101) * W, y = noise(i, 102) * (FLOOR - 20);
    if (!inArch(x, y) && !inArch(x + 14, y + 10)) crack(c, x, y, 10 + noise(i, 103) * 16, noise(i, 104) * 3, i);
  }
  for (let i = 0; i < 30; i++) { const x = noise(i, 105) * W; if (Math.abs(x - ARCH.x) > ARCH.half + 24) moss(c, x, Math.floor(noise(i, 106) * 9) * 22 + 2, 5 + noise(i, 107) * 9, i); }
  for (const d of [-1, 1]) {
    banner(c, ARCH.x + d * 214, 36, 34, 104, d < 0 ? ramp('#0c0610', '#1c0c24', '#2e1438', '#441c50', '#5c2868') : RED, 4 + d);
    cobweb(c, d < 0 ? 0 : W, 0, 46, -d, 1);
    // Runes cut into the columns.
    for (let i = 0; i < 6; i++) { const x = ARCH.x + d * 158, y = 70 + i * 22; c.line(x - 3, y, x + 3, y + 7, GREEN, 190); c.line(x + 3, y, x - 1, y + 4, GREEN, 190); c.glow(x, y + 3, 8, GREEN, 0.25); }
    for (let i = 0; i < 9; i++) candle(c, ARCH.x + d * (132 + i * 7 + noise(i, 108) * 4), FLOOR + 2 + noise(i, 109) * 8, 3 + noise(i, 110) * 8);
  }
  // The floor before the gate.
  fade(c, FLOOR, H, ['#2a2a2e', '#1a1a1e', '#0c0c10', '#060608']);
  for (let row = 0, y = FLOOR; y < H; row++) {
    const high = 7 + row * 4, wide = 34 + row * 18;
    for (let x = ARCH.x - Math.ceil(280 / wide) * wide + (row % 2 ? wide / 2 : 0); x < W; x += wide) { c.line(x, y, x + (x - ARCH.x) * 0.06, y + high, '#06060a'); }
    c.line(0, y, W, y, '#06060a');
    y += high;
  }
  pebbles(c, FLOOR + 2, H, 110, 111);
  for (let i = 0; i < 12; i++) crack(c, noise(i, 112) * W, FLOOR + 4 + noise(i, 113) * 44, 14 + noise(i, 114) * 18, noise(i, 115) - 0.5, i, '#020204', '#3c3c44');
  // A worn ring of runes on the ground before the gate.
  for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2, x = ARCH.x + Math.cos(a) * 118, y = FLOOR + 30 + Math.sin(a) * 17; c.line(x, y, x + Math.cos(a * 7) * 3, y + Math.sin(a * 5) * 2, '#1c8a48', 170); }
  // What lies behind the doors is left empty, so that it can be seen when they part.
  for (let y = 0; y < Math.round(FLOOR * S); y++) for (let x = Math.round((ARCH.x - ARCH.half) * S); x < Math.round((ARCH.x + ARCH.half) * S); x++) if (inArch(x / S, y / S)) c.px.fill(0, (y * c.w + x) * 4, (y * c.w + x) * 4 + 4);
  return c;
}

/** The left leaf of the gate; the game mirrors it for the right. Both together fill the arch. */
function door() {
  const wide = ARCH.half, high = FLOOR - ARCH.top, c = canvas(wide, high);
  const whole = canvas();
  whole.poly(archPoints(), IRON, { round: 6, tex: 0.6, grain: 5 });
  for (let x = ARCH.x - ARCH.half + 18; x < ARCH.x; x += 22) whole.line(x, ARCH.top, x, FLOOR, '#040406');
  for (const y of [66, 120, 174]) {
    whole.poly([[ARCH.x - ARCH.half, y], [ARCH.x, y], [ARCH.x, y + 10], [ARCH.x - ARCH.half, y + 10]], OLD, { round: 3, tex: 0.5 });
    for (let x = ARCH.x - ARCH.half + 8; x < ARCH.x; x += 16) whole.ellipse(x, y + 5, 2.6, 2.6, BRONZE);
  }
  for (let x = ARCH.x - ARCH.half + 7; x < ARCH.x; x += 11) for (let y = ARCH.top + 8; y < FLOOR; y += 13) whole.ellipse(x, y, 1.3, 1.3, STONE, { bias: 0.25 });
  for (let i = 0; i < 26; i++) crack(whole, ARCH.x - noise(i, 121) * ARCH.half, ARCH.top + noise(i, 122) * 180, 8 + noise(i, 123) * 14, 1.2 + noise(i, 124), i);
  for (let y = 80; y < 190; y += 4) whole.ellipse(ARCH.x - 62 + Math.sin(y / 30) * 3, y, y % 8 ? 1.4 : 2.6, 3, IRON, { bias: 0.3 });
  for (let x = ARCH.x - 96; x < ARCH.x - 10; x += 13) { skull(whole, x, 186, 0.8, OLD); }
  // Half of a great skull, so that the closed gate shows a whole one.
  skull(whole, ARCH.x, 100, 6, BONE, GREEN);
  for (let i = 0; i < 4; i++) bone(whole, ARCH.x - 92 + i * 6, 196 - i * 22, ARCH.x - 6, 138 + i * 4, 3, OLD);
  for (let y = ARCH.top; y < FLOOR; y += 2) if (inArch(ARCH.x - 1, y)) { whole.dot(ARCH.x - 1, y, GREEN); whole.dot(ARCH.x - 2, y, '#0c7a3c'); }
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) {
    const gx = Math.round((ARCH.x - ARCH.half) * S) + x, gy = Math.round(ARCH.top * S) + y;
    if (inArch((gx + 0.5) / S, gy / S) && gy < whole.h) c.px.set(whole.px.subarray((gy * whole.w + gx) * 4, (gy * whole.w + gx) * 4 + 4), (y * c.w + x) * 4);
  }
  return c;
}

/** Splits across the gate, shown in the last phase. */
function cracks() {
  const c = canvas();
  const split = (x, y, angle, len, seed, depth) => {
    for (let i = 0; i < len; i += 7) {
      angle += (noise(i, seed) - 0.5) * 0.9;
      const nx = x + Math.cos(angle) * 7, ny = y + Math.sin(angle) * 7;
      if (!inArch(nx, ny)) return;
      c.line(x, y, nx, ny, '#c8ffe0'); c.line(x + 1, y, nx + 1, ny, GREEN); c.glow(nx, ny, 5, GREEN, 0.3);
      if (depth && i % 28 === 14) split(nx, ny, angle + (noise(i, seed + 1) > 0.5 ? 1.1 : -1.1), len * 0.4, seed + i, depth - 1);
      x = nx; y = ny;
    }
  };
  for (const [a, seed] of [[-2.6, 1], [-0.5, 2], [2.4, 3], [0.7, 4], [-1.6, 5]]) split(ARCH.x, 116, a, 110, seed, 1);
  return c;
}

/** The land behind the gate: the next raid, glimpsed. */
function beyond() {
  const c = canvas();
  fade(c, 0, FLOOR, ['#0a0410', '#2a1030', '#5a3020', '#8a7a1c']);
  for (let i = 0; i < 26; i++) {
    const x = 120 + noise(i, 31) * 240, top = noise(i, 32) > 0.5;
    spike(c, x, top ? 20 + noise(i, 33) * 30 : FLOOR, top ? 90 : 270, 30 + noise(i, 34) * 70, 6 + noise(i, 35) * 10, ramp('#0c0410', '#1c0a22', '#2e1232', '#461c42'), { tex: 0.7 });
  }
  for (let i = 0; i < 16; i++) { const x = 140 + noise(i, 41) * 200, y = 90 + noise(i, 42) * 110; c.glow(x, y, 9, '#d8e83c', 0.6); c.dot(x, y, '#f8ffc0'); }
  return c;
}

// The dead forest before the gate, in layers: what is far away, the trunks between, and the ground with the nearest.
/** A gnarled trunk with roots and bare branches. */
function trunk(c, x, base, high, thick, colors, seed) {
  const lean = (noise(seed, 1) - 0.5) * thick * 4;
  const at = (u) => [x + lean * u + Math.sin(u * 5 + seed) * thick * 0.35, base - high * u];
  c.tube([at(0), at(0.34), at(0.67), at(1)], thick, thick * 0.45, colors, { tex: 0.9, grain: 3 });
  for (let i = 0; i < 4; i++) {
    const d = (i + seed) % 2 ? 1 : -1, u = 0.3 + i * 0.16 + noise(i, seed) * 0.08, [bx, by] = at(u);
    const far = thick * (3 + noise(i, seed + 2) * 4), up = 10 + noise(i, seed + 3) * 26;
    const end = [bx + d * far, by - up];
    c.tube([[bx, by], [bx + d * far * 0.4, by - up * 0.15], [bx + d * far * 0.7, by - up * 0.55], end], thick * 0.34, 0.5, colors, { tex: 0.6 });
    c.tube([[bx + d * far * 0.5, by - up * 0.3], [bx + d * far * 0.6, by - up * 0.7], [bx + d * far * 0.55, by - up], [bx + d * far * 0.7, by - up * 1.3]], thick * 0.14, 0.4, colors);
  }
  for (const d of [-1, -0.4, 0.5, 1]) c.tube([[x, base - thick], [x + d * thick * 1.4, base - thick * 0.3], [x + d * thick * 2.2, base], [x + d * thick * 3, base + 2]], thick * 0.45, 0.6, colors, { tex: 0.6 });
}
/** A wisp of green light adrift between the trees. */
const wisp = (c, x, y) => { c.glow(x, y, 9, GREEN, 0.5); c.dot(x, y, '#e8fff0'); };

/** The depth of the forest: a sick sky through the crowns and rank upon rank of bare trunks. */
function wood() {
  const c = canvas();
  fade(c, 0, FLOOR - 20, ['#030504', '#07100c', '#0f2016', '#1c3826', '#2e5238']);
  fade(c, FLOOR - 20, H, ['#2e5238', '#0e140f', '#07090a']);
  c.glow(300, 74, 90, '#a8e8b0', 0.16);
  c.ellipse(300, 74, 17, 17, ramp('#3a4a3a', '#66806a', '#8aa486', '#a8bc9e'), { tex: 0.7, grain: 6, edge: false });
  for (const [count, high, thick, colors, seed] of [
    [44, 120, 1.6, ramp('#14261c', '#1a3024', '#213a2b', '#284634'), 200],
    [30, 170, 2.8, ramp('#0c1912', '#112218', '#172c20', '#1e3828'), 300],
  ]) {
    for (let i = 0; i < count; i++) {
      const x = (i + noise(i, seed)) * (W / count);
      // A gap in the trees lets the moon through.
      if (Math.abs(x - 300) > 28) trunk(c, x, FLOOR - 12 + noise(i, seed + 1) * 8, high * (0.7 + noise(i, seed + 2) * 0.6), thick, colors, seed + i);
    }
    for (let i = 0; i < 12; i++) c.ellipse(noise(i, seed + 4) * W, FLOOR - 22 + noise(i, seed + 5) * 14, 34 + noise(i, seed + 6) * 40, 3 + noise(i, seed + 7) * 3, ramp('#1c2c22', '#2a4232', '#365440', '#466a50'), { edge: false, alpha: 85, tex: 0.9 });
  }
  // The crowns close overhead.
  for (let i = 0; i < 46; i++) c.ellipse(noise(i, 210) * W, noise(i, 211) ** 2 * 44 - 8, 16 + noise(i, 212) * 30, 6 + noise(i, 213) * 12, ramp('#020403', '#040806', '#07100b', '#0b1810'), { tex: 1.3, grain: 4, seed: i, edge: false });
  for (let x = -10; x < W; x += 30) c.ellipse(x + noise(x, 1) * 16, FLOOR - 10, 26, 7 + noise(x, 2) * 8, ramp('#060c09', '#0a140f', '#0f1c15', '#15261c'), { tex: 0.9, edge: false });
  return c;
}

/** The trunks between: they leave the middle free, where the enemy stands. */
function woodmid() {
  const c = canvas();
  const colors = ramp('#060c09', '#0b140f', '#111f17', '#1a2c20', '#263c2c');
  for (const [x, thick, seed] of [[62, 8, 1], [112, 5, 2], [150, 4, 3], [338, 4.5, 4], [386, 7, 5], [440, 6, 6]]) trunk(c, x, FLOOR, 250, thick, colors, seed);
  // Skulls hung on cords, to warn whoever comes this way.
  for (const [x, y, seed] of [[96, 70, 1], [134, 104, 2], [360, 88, 3], [412, 62, 4]]) {
    c.line(x, 0, x, y - 4, '#3a342a'); skull(c, x, y, 0.9 + noise(seed, 5) * 0.3, OLD, seed % 2 ? GREEN : undefined);
    bone(c, x - 3, y + 8, x - 5, y + 18, 1, OLD); bone(c, x + 3, y + 8, x + 4, y + 15, 1, OLD);
  }
  for (const [x, y] of [[128, 150], [176, 118], [318, 134], [360, 166], [222, 90]]) wisp(c, x, y);
  return c;
}

/** The floor of the forest with its nearest trees, and the bowls of green fire by the path. */
function woodground() {
  const c = canvas();
  const MOULD = ramp('#050806', '#0b110c', '#131b12', '#1e2818', '#2c3820');
  for (let x = -20; x < W + 20; x += 24) c.ellipse(x + noise(x, 3) * 14, FLOOR - 1, 28, 7 + noise(x, 4) * 5, MOULD, { tex: 1, grain: 3, edge: false });
  fade(c, FLOOR, H, ['#17200f', '#10160d', '#0a0e09', '#050705']);
  // A trodden path leads on into the dark.
  c.poly([[222, FLOOR], [258, FLOOR], [306, H], [174, H]], SOIL, { round: 10, tex: 1.2, grain: 3, edge: false, alpha: 170 });
  for (let i = 0; i < 700; i++) {
    const x = noise(i, 221) * W, y = FLOOR - 2 + noise(i, 222) ** 1.5 * (H - FLOOR);
    c.line(x, y, x + 1 + noise(i, 223) * 3, y - noise(i, 225) * 2, noise(i, 224) > 0.75 ? '#5c4a22' : '#27301c');
  }
  for (let i = 0; i < 14; i++) {
    const x = noise(i, 226) * W, y = FLOOR + 6 + noise(i, 227) * 44;
    if (i % 5 === 0) skull(c, x, y, 0.8, OLD); else bone(c, x, y, x + 8 + noise(i, 228) * 8, y + noise(i, 229) * 4 - 2, 1.4, OLD);
  }
  pebbles(c, FLOOR + 2, H, 60, 230);
  for (let i = 0; i < 60; i++) tuft(c, noise(i, 231) * W, FLOOR + noise(i, 232) ** 2 * (H - FLOOR - 4), i);
  // Roots that cross the path.
  for (const [x, y, reach] of [[40, 250, 120], [460, 244, -130], [96, 228, 60]]) c.tube([[x, y], [x + reach * 0.3, y - 9], [x + reach * 0.65, y + 5], [x + reach, y - 1]], 4, 0.6, ramp('#0a0806', '#16110c', '#241c12', '#342a1a'), { tex: 0.8 });
  const near = ramp('#030504', '#070c08', '#0d140e', '#162015', '#222e1e');
  trunk(c, 14, FLOOR + 40, 300, 17, near, 21);
  trunk(c, 468, FLOOR + 44, 300, 19, near, 22);
  trunk(c, 50, FLOOR + 8, 150, 6, near, 23);
  trunk(c, 432, FLOOR + 6, 130, 5.5, near, 24);
  for (const [x, y, rx] of [[14, 176, 11], [462, 152, 12], [30, FLOOR + 34, 18], [450, FLOOR + 36, 20]]) moss(c, x, y, rx, x);
  cobweb(c, 0, 0, 58, 1, 1); cobweb(c, W, 0, 50, -1, 1);
  for (const x of [86, 394]) {
    c.poly([[x - 3, FLOOR + 4], [x - 6, FLOOR - 22], [x + 6, FLOOR - 22], [x + 3, FLOOR + 4]], IRON, { round: 2 });
    c.poly([[x - 13, FLOOR - 30], [x + 13, FLOOR - 30], [x + 8, FLOOR - 19], [x - 8, FLOOR - 19]], IRON, { round: 4 });
  }
  return c;
}

/**
 * The first sight of the area, shown on entering: over the dead forest to the gate, and what waits behind it. Painted
 * finer than the places, as it is looked at rather than fought in.
 */
function splash() {
  const c = new Fine(W, H, 2);
  fade(c, 0, 150, ['#020403', '#07100d', '#10261a', '#1f4430', '#3a6a46']);
  fade(c, 150, H, ['#3a6a46', '#142418', '#080e0a', '#040605']);
  // The moon, huge and sick, behind it all.
  c.glow(240, 76, 150, '#9fe8ac', 0.22);
  c.ellipse(240, 76, 54, 54, ramp('#27402e', '#4c6c52', '#77997a', '#a6c4a2', '#d4ead0'), { tex: 0.8, grain: 8, edge: false });
  for (const [dx, dy, r] of [[-20, -14, 10], [18, 8, 13], [-6, 24, 7], [27, -20, 6], [-30, 14, 5]]) c.ellipse(240 + dx, 76 + dy, r, r * 0.9, ramp('#35523c', '#587a5e', '#789a7c'), { edge: false, flat: 0.5, tex: 0.5 });
  for (let i = 0; i < 140; i++) c.dot(noise(i, 301) * W, noise(i, 302) * 100, noise(i, 303) > 0.8 ? '#d8f8d0' : '#3e5a48');
  // Something colossal stands behind the gate: only its outline and its eyes.
  const SHADE = ramp('#030806', '#06100b', '#091710', '#0d2016');
  c.poly([[176, 150], [188, 96], [206, 70], [222, 62], [258, 62], [274, 70], [292, 96], [304, 150]], SHADE, { round: 14, edge: false });
  c.ellipse(240, 52, 19, 21, SHADE, { edge: false });
  for (const d of [-1, 1]) {
    c.tube([[240 + d * 14, 40], [240 + d * 34, 32], [240 + d * 46, 14], [240 + d * 42, -2]], 6, 1, SHADE, { edge: false });
    c.tube([[240 + d * 40, 78], [240 + d * 80, 66], [240 + d * 106, 72], [240 + d * 124, 62]], 5, 2, SHADE, { edge: false });
    for (const [at, drop] of [[76, 20], [100, 28], [118, 16]]) {
      const x = 240 + d * at, y = 70 + drop;
      c.line(x, 68, x, y - 7, '#0d2016');
      c.poly([[x - 3, y - 7], [x + 3, y - 7], [x + 7, y + 6], [x - 7, y + 6]], SHADE, { round: 3, edge: false });
      c.glow(x, y + 7, 5, GREEN, 0.3);
    }
    c.glow(240 + d * 7, 50, 9, GREEN, 1); c.ellipse(240 + d * 7, 50, 2.6, 2, FIRE, { flat: 0.9, edge: false });
  }
  for (let i = 0; i < 5; i++) spike(c, 226 + i * 7, 34, 90, 12 + (i % 2) * 6, 3, SHADE, { edge: false });
  // The mountain of black stone that bears the gate.
  const ROCK = ramp('#050b08', '#0a140f', '#101e17', '#182c21', '#223c2d');
  c.poly([[60, 190], [104, 150], [132, 156], [160, 122], [186, 128], [200, 104], [280, 104], [296, 130], [322, 120], [348, 156], [380, 148], [424, 190]], ROCK, { round: 10, tex: 0.9, grain: 4 });
  for (const [x, high, wide] of [[188, 74, 16], [292, 74, 16], [168, 48, 12], [312, 48, 12]]) spire(c, x, 152, wide, high, ROCK, x);
  c.poly([[200, 150], [200, 106], [214, 88], [240, 78], [266, 88], [280, 106], [280, 150]], ROCK, { round: 8, tex: 0.6 });
  c.poly([[214, 150], [214, 114], [225, 99], [240, 93], [255, 99], [266, 114], [266, 150]], IRON, { round: 3, tex: 0.5 });
  c.glow(240, 126, 40, GREEN, 0.45);
  c.line(240, 95, 240, 149, '#c8ffe0'); c.line(241, 95, 241, 149, GREEN);
  for (let i = 0; i <= 12; i++) { const a = Math.PI + (i / 12) * Math.PI; skull(c, 240 + Math.cos(a) * 33, 116 + Math.sin(a) * 33, 0.7, OLD, i % 3 === 0 ? GREEN : undefined); }
  skull(c, 240, 80, 2.2, BONE, GREEN);
  // The dead forest below, rank before rank, with fog between.
  for (const [count, base, high, thick, colors, seed] of [
    [46, 170, 20, 1.3, ramp('#102a1c', '#163624', '#1d442e', '#265238'), 400],
    [30, 192, 30, 2.2, ramp('#0b1d13', '#10281a', '#163422', '#1d422c'), 500],
    [20, 218, 46, 3.4, ramp('#06120c', '#0a1a11', '#0f2418', '#163020'), 600],
  ]) {
    for (let i = 0; i < count; i++) {
      const x = (i + noise(i, seed)) * (W / count);
      // The way runs open through the middle.
      if (Math.abs(x - 240 - (base - 190) * 0.4) <= 22 + (base - 150) * 0.8) continue;
      const foot = base + noise(i, seed + 1) * 8, tall = high * (0.6 + noise(i, seed + 2) * 0.9);
      // Most still carry a ragged crown; the rest are bare.
      trunk(c, x, foot, tall, thick, colors, seed + i);
      if (i % 3) for (let k = 0; k < 3; k++) c.ellipse(x + (noise(i, seed + 8 + k) - 0.5) * tall * 0.5, foot - tall * (0.75 + k * 0.14), tall * (0.3 - k * 0.06), tall * 0.14, colors, { tex: 1.5, grain: 3, seed: i + k, edge: false });
    }
    for (let i = 0; i < 16; i++) c.ellipse(noise(i, seed + 4) * W, base - 2 + noise(i, seed + 5) * 10, 30 + noise(i, seed + 6) * 36, 3 + noise(i, seed + 7) * 3, ramp('#24402c', '#335a3e', '#447452', '#5a9068'), { edge: false, alpha: 80, tex: 0.9 });
  }
  // The path of pale stones that winds up to the gate, lit by green lamps.
  const way = [[262, 252], [228, 232], [206, 214], [232, 196], [264, 182], [252, 168], [238, 156], [240, 150]];
  for (let i = 0; i < way.length - 1; i++) {
    const [x0, y0] = way[i], [x1, y1] = way[i + 1], wide = 17 - i * 2.2;
    c.tube([[x0, y0], [x0 + (x1 - x0) / 3, y0 + (y1 - y0) / 3], [x0 + (2 * (x1 - x0)) / 3, y0 + (2 * (y1 - y0)) / 3], [x1, y1]], Math.max(1, wide), Math.max(0.8, wide - 2.2), ramp('#141a14', '#242c22', '#384232', '#4e5a42'), { tex: 1.3, grain: 2, edge: false });
    c.glow(x0 - wide - 3, y0 - 3, 9 - i, GREEN, 0.8); c.dot(x0 - wide - 3, y0 - 3, '#e8fff0');
    c.glow(x0 + wide + 3, y0 - 3, 9 - i, GREEN, 0.8); c.dot(x0 + wide + 3, y0 - 3, '#e8fff0');
  }
  // Ravens about the gate.
  for (const [x, y, k] of [[150, 66, 1.2], [168, 52, 0.8], [132, 88, 0.7], [318, 48, 1], [340, 66, 0.7], [358, 40, 0.6], [200, 30, 0.6]]) {
    c.line(x - 7 * k, y - 3 * k, x, y + k, '#020403'); c.line(x, y + k, x + 7 * k, y - 3 * k, '#020403'); c.line(x - 2, y + k, x + 2, y + 2 * k, '#020403');
  }
  // The foreground: ribs of a giant arch over the view, and a ledge of rock and bone.
  rib(c, -14, 262, 118, 222, 15, OLD);
  rib(c, 20, 258, 66, 140, 8, ramp('#0a0908', '#1c1914', '#2a261e', '#3a342a'));
  rib(c, W + 14, 262, -118, 212, 15, OLD);
  rib(c, W - 26, 258, -60, 128, 8, ramp('#0a0908', '#1c1914', '#2a261e', '#3a342a'));
  const LEDGE = ramp('#020303', '#060907', '#0b100c', '#121a13', '#1c2619');
  c.poly([[0, H], [0, 214], [34, 210], [62, 218], [96, 212], [134, 224], [150, 244], [196, 258], [290, 262], [340, 248], [392, 240], [438, 224], [W, 228], [W, H]], LEDGE, { round: 8, tex: 1, grain: 3 });
  heap(c, 408, 262, 130, 40, 21);
  heap(c, 34, 268, 80, 30, 22);
  for (let i = 0; i < 30; i++) tuft(c, noise(i, 701) * 150, 216 + noise(i, 702) * 30, i);
  for (const [x, y, h] of [[388, 240, 8], [398, 242, 5], [444, 230, 7]]) candle(c, x, y, h, '#4ae892');
  // The hero, seen from behind, looking out over all of it: cloak, sword across the back. Drawn a part larger than
  // its measures, about the spot between its feet.
  const hero = new Fine(W, H, 2 * 1.35);
  const paintHero = (c) => {
  const CLOAK = ramp('#04060a', '#0a1018', '#121c2a', '#1d2c40', '#2e4462');
  c.tube([[92, 214], [91, 204], [90, 196], [91, 190]], 3.2, 3, IRON); c.tube([[104, 214], [104, 204], [103, 196], [101, 190]], 3.2, 3, IRON);
  c.poly([[88, 166], [108, 166], [112, 184], [122, 205], [110, 201], [104, 208], [96, 200], [86, 205], [85, 184]], CLOAK, { round: 7, tex: 0.6 });
  c.ellipse(98, 158, 8, 8.5, CLOAK); c.ellipse(98, 156, 7, 6, ramp('#1a0e08', '#3a2012', '#5c3820', '#7c5030'), { tex: 0.8, grain: 2 });
  c.tube([[80, 198], [92, 184], [102, 172], [114, 158]], 1.8, 1.8, ramp('#14181c', '#2a3238', '#4a5860', '#90a8b0'));
  c.tube([[112, 160], [115, 156], [118, 153], [121, 149]], 1.6, 1.6, BRONZE); c.line(110, 153, 119, 164, '#dcb848');
  // The moon catches the edge of cloak and hair.
  c.line(108, 167, 112, 184, '#8ad8a4'); c.line(112, 184, 122, 205, '#8ad8a4'); c.line(104, 151, 106, 158, '#8ad8a4');
  };
  paintHero(hero);
  const dx = Math.round(98 * 2 - 98 * hero.S), dy = Math.round(216 * 2 - 214 * hero.S);
  for (let y = 0; y < hero.h; y++) for (let x = 0; x < hero.w; x++) {
    const from = (y * hero.w + x) * 4, tx = x + dx, ty = y + dy;
    if (!hero.px[from + 3] || tx < 0 || ty < 0 || tx >= c.w || ty >= c.h) continue;
    c.px.set(hero.px.subarray(from, from + 3), (ty * c.w + tx) * 4);
  }
  // Darkness below, where the name will stand.
  for (let y = Math.round(196 * c.S); y < c.h; y++) for (let x = 0; x < c.w; x++) {
    const a = Math.min(1, (y / c.S - 196) / 70) * 0.55 * (1 - Math.min(1, Math.max(0, Math.abs(x / c.S - 240) - 120) / 60));
    if (a <= 0) continue;
    const i = (y * c.w + x) * 4;
    for (let k = 0; k < 3; k++) c.px[i + k] = Math.round(c.px[i + k] * (1 - a));
  }
  return c;
}

/** The camp: a hollow under the ribs of a fallen giant, with a tent of hide. The fire burns in front of it. */
function camp() {
  const c = canvas();
  fade(c, 0, H, ['#030404', '#0a0e0c', '#161a14', '#141210', '#060606']);
  for (let i = 0; i < 140; i++) c.dot(noise(i, 51) * W, noise(i, 52) * 130, noise(i, 53) > 0.7 ? '#c8f4c0' : '#4a6a50');
  // Behind the camp: a moon, the dead city, cliffs, and hills with graves on them.
  c.glow(318, 66, 40, '#c8f4c0', 0.18);
  c.ellipse(318, 66, 15, 15, ramp('#3a4a3a', '#7c927a', '#a8bc9e', '#d2e0c4', '#f0f8e4'), { tex: 0.7, grain: 4, edge: false });
  for (const [x, y, rx] of [[300, 72, 60], [120, 52, 80], [420, 96, 70]]) c.ellipse(x, y, rx, 5, ramp('#0c1210', '#121a16', '#1a241e', '#222e26'), { tex: 1.2, grain: 8, edge: false, alpha: 190 });
  for (let i = 0; i < 24; i++) spire(c, noise(i, 54) * W, FLOOR - 40, 10 + noise(i, 55) * 16, 30 + noise(i, 56) * 58, ramp('#0a120e', '#0e1812', '#122018', '#182a1e', '#1e3426'), 200 + i);
  for (const [x, wide, high] of [[24, 90, 150], [468, 110, 164]]) c.poly([[x - wide / 2, FLOOR], [x - wide / 3, FLOOR - high * 0.7], [x - wide / 8, FLOOR - high], [x + wide / 6, FLOOR - high * 0.82], [x + wide / 2, FLOOR]], ramp('#08080a', '#101012', '#18181a', '#222222', '#2e2c2a'), { round: 14, tex: 0.9, grain: 5 });
  const hill = (y, amp, colors, seed) => c.poly([[0, H], ...Array.from({ length: 25 }, (_, i) => [i * 20, y - Math.sin(i * 0.7 + seed) * amp - noise(i, seed) * 5]), [W, H]], colors, { round: 6, tex: 0.7, grain: 4, seed });
  hill(FLOOR - 36, 10, ramp('#08100c', '#0c1610', '#101c14', '#162418', '#1c2c1e'), 1);
  for (let i = 0; i < 12; i++) c.ellipse(noise(i, 57) * W, FLOOR - 26 + noise(i, 58) * 8, 34 + noise(i, 59) * 30, 4, ramp('#1c2c22', '#2a4232', '#365440', '#466a50'), { edge: false, alpha: 80, tex: 0.9 });
  deadTree(c, 236, FLOOR - 36, 66, 11, ramp('#070807', '#0c0e0b', '#121510', '#1a1e16'));
  deadTree(c, 404, FLOOR - 24, 80, 12, ramp('#070807', '#0c0e0b', '#121510', '#1a1e16'));
  hill(FLOOR - 12, 7, ramp('#0a0908', '#12110e', '#1a1814', '#24201a', '#302a22'), 4);
  // Each grave stands where the near hill is.
  const ground = (x) => FLOOR - 12 - Math.sin((x / 20) * 0.7 + 4) * 7 - 1;
  for (const [i, x] of [250, 268, 290, 356, 392, 414, 436, 452].entries()) tombstone(c, x, ground(x) + 3, 0.55 + noise(i, 133) * 0.35, i + 20, OLD);
  for (let i = 0; i < 40; i++) { const x = noise(i, 60) * W; tuft(c, x, ground(x) + 3, i, '#3a4428'); }
  for (let i = 0; i < 6; i++) { const d = i < 3 ? 1 : -1, k = i % 3; rib(c, d > 0 ? 20 + k * 52 : W - 20 - k * 52, FLOOR - k * 8, d * (150 - k * 26), 190 - k * 30, 12 - k * 3, k ? ramp('#0a0908', '#1c1914', '#2a261e', '#3a342a') : OLD); }
  for (let x = 0; x < W; x++) c.dot(x, 8 + Math.abs(x - 240) * 0.05 + Math.sin(x / 9) * 2, '#2e2018');
  for (let x = 20; x < W; x += 30) skull(c, x, 14 + noise(x, 5) * 8 + Math.abs(x - 240) * 0.05, 1.2, OLD);
  fade(c, FLOOR, H, ['#2a221a', '#1a140f', '#0a0807']);
  c.glow(200, FLOOR, 130, '#ff8a20', 0.16);
  c.glow(200, FLOOR, 80, '#ffa830', 0.14);
  // The tent.
  c.poly([[46, FLOOR + 6], [106, 112], [166, FLOOR + 6]], HIDE, { round: 10, tex: 0.6, grain: 5 });
  c.poly([[84, FLOOR + 6], [106, 138], [130, FLOOR + 6]], IRON, { round: 3 });
  bone(c, 98, 100, 118, 126, 2.4); bone(c, 116, 100, 94, 126, 2.4);
  skull(c, 107, 114, 1.4);
  for (let y = 130; y < FLOOR; y += 13) { c.line(82 - (y - 130) * 0.3, y, 90 - (y - 130) * 0.28, y + 4, '#14080a'); c.line(132 + (y - 130) * 0.3, y, 124 + (y - 130) * 0.28, y + 4, '#14080a'); }
  // A log to sit on, a pack, a sword stuck in the ground.
  c.tube([[248, FLOOR + 14], [266, FLOOR + 12], [286, FLOOR + 16], [306, FLOOR + 12]], 8, 8, HIDE, { tex: 0.9, grain: 2 });
  c.ellipse(306, FLOOR + 12, 4, 8, ramp('#2e1c12', '#684428', '#8a5e38', '#b08050'));
  c.ellipse(160, FLOOR + 12, 13, 12, RED, { tex: 0.6 });
  c.poly([[318, 140], [324, 134], [330, 140], [327, FLOOR + 8], [321, FLOOR + 8]], STONE, { round: 2, bias: 0.3 });
  c.poly([[308, 158], [340, 158], [340, 163], [308, 163]], BRONZE, { round: 2 });
  // The ring of stones and the wood of the fire.
  for (let i = 0; i < 9; i++) c.ellipse(178 + i * 6, FLOOR + 20 + (i % 2), 5, 3.6, STONE, { tex: 0.6 });
  bone(c, 182, FLOOR + 17, 218, FLOOR + 8, 3, OLD); bone(c, 182, FLOOR + 8, 218, FLOOR + 17, 3, OLD);
  heap(c, 440, FLOOR + 14, 90, 30, 13);
  pebbles(c, FLOOR + 2, H, 120, 134);
  for (let i = 0; i < 26; i++) tuft(c, noise(i, 135) * W, FLOOR + noise(i, 136) * 46, i, '#6a5a30');
  // A pot over the fire on three poles.
  for (const [x0, x1] of [[172, 199], [228, 201]]) c.tube([[x0, FLOOR + 18], [x0 + (x1 - x0) / 3, FLOOR - 4], [x0 + ((x1 - x0) * 2) / 3, FLOOR - 26], [x1, FLOOR - 48]], 1.5, 1.5, HIDE, { tex: 0.6 });
  // Bedroll, bottles, a lantern on a post and weapons leaning.
  c.ellipse(340, FLOOR + 26, 26, 8, RED, { tex: 0.7, grain: 3 }); c.ellipse(362, FLOOR + 24, 7, 7, HIDE, { tex: 0.5 });
  for (let x = 322; x < 356; x += 8) c.line(x, FLOOR + 20, x + 2, FLOOR + 32, '#1a0204');
  for (const [x, col] of [[140, '#2060a8'], [150, '#1c8a48'], [146, '#a02030']]) { c.ellipse(x, FLOOR + 30, 3, 4, ramp('#0a0a0e', '#14141c', col, '#c0e4ff')); c.line(x, FLOOR + 25, x, FLOOR + 22, '#8a5e38'); }
  c.tube([[372, FLOOR + 8], [372, FLOOR - 26], [372, FLOOR - 56], [372, FLOOR - 74]], 2.4, 2, HIDE, { tex: 0.7 });
  c.glow(384, FLOOR - 62, 30, '#ffb040', 0.35);
  c.line(372, FLOOR - 72, 384, FLOOR - 70, '#2c2c38'); c.poly([[378, FLOOR - 68], [384, FLOOR - 73], [390, FLOOR - 68], [389, FLOOR - 54], [379, FLOOR - 54]], IRON, { round: 2 }); c.ellipse(384, FLOOR - 61, 3, 5, WARM, { flat: 0.9 });
  c.ellipse(52, FLOOR + 18, 14, 10, HIDE, { tex: 0.8 }); c.ellipse(52, FLOOR + 9, 6, 4, HIDE); c.line(46, FLOOR + 11, 58, FLOOR + 11, '#c0962c');
  for (const x of [64, 74]) { c.line(x, FLOOR + 22, x - 14, FLOOR - 26, '#8a8ea8'); spike(c, x - 14, FLOOR - 26, 254, 10, 3, STONE, { bias: 0.35 }); }
  // Charms strung from the ribs.
  for (const [x, len] of [[150, 40], [172, 26], [306, 30], [330, 46]]) { c.line(x, 20, x, 20 + len, '#4a3418'); skull(c, x, 22 + len, 0.7, OLD); c.line(x - 2, 30 + len, x - 4, 40 + len, '#86201e'); c.line(x + 2, 30 + len, x + 3, 38 + len, '#86201e'); }
  return c;
}

/** The trader behind a long table. The wares on it are the game's own to place, at TABLE. */
function shop() {
  const c = canvas();
  fade(c, 0, H, ['#040508', '#0c1012', '#1a241c', '#121210', '#060606']);
  for (let i = 0; i < 60; i++) c.dot(noise(i, 141) * W, noise(i, 142) * 80, noise(i, 143) > 0.7 ? '#c8f4c0' : '#46604c');
  for (const [x, wide, high, seed] of [[30, 40, 130, 61], [450, 50, 150, 62], [424, 26, 80, 63], [62, 24, 70, 64]]) spire(c, x, FLOOR, wide, high, ramp('#080e0c', '#0e1814', '#14221c', '#1c2e24'), seed);
  deadTree(c, 36, FLOOR + 4, 120, 5, ramp('#0a0807', '#16100a', '#221a10', '#322616'));
  fade(c, FLOOR, H, ['#242220', '#161514', '#080808']);
  pebbles(c, FLOOR + 2, H, 150, 144);
  for (let i = 0; i < 30; i++) tuft(c, noise(i, 145) * W, FLOOR + noise(i, 146) * 50, i);
  c.glow(240, 150, 150, '#ffb040', 0.09);
  // The back of the stall: boards and shelves full of oddities.
  c.poly([[112, 70], [368, 70], [368, 176], [112, 176]], ramp('#080504', '#140c08', '#22160e', '#301f14'), { round: 3, tex: 0.6, grain: 3 });
  for (let x = 128; x < 368; x += 18) c.line(x, 72, x, 174, '#080504');
  for (const y of [112, 142]) for (const [x0, x1] of [[118, 188], [292, 362]]) {
    c.poly([[x0, y], [x1, y], [x1, y + 4], [x0, y + 4]], HIDE, { round: 2, bias: 0.15 });
    for (let i = 0, x = x0 + 8; x < x1 - 4; i++, x += 13) {
      const what = Math.floor(noise(i, x0 + y) * 4);
      if (what === 0) skull(c, x, y - 7, 0.9, OLD);
      else if (what === 1) for (let k = 0; k < 3; k++) c.poly([[x - 5 + k * 4, y], [x - 5 + k * 4, y - 11 - k * 2], [x - 2 + k * 4, y - 11 - k * 2], [x - 2 + k * 4, y]], [RED, BRONZE, IRON][k], { round: 1 });
      else if (what === 2) { c.ellipse(x, y - 6, 4.6, 6, ramp('#04100c', '#0e3428', '#1c5a44', '#4ae892'), { tex: 0.4 }); c.poly([[x - 3, y - 14], [x + 3, y - 14], [x + 3, y - 11], [x - 3, y - 11]], HIDE, { round: 1 }); }
      else candle(c, x, y, 6 + noise(i, 147) * 6);
    }
  }
  // Posts and awning.
  for (const x of [108, 372]) { c.poly([[x - 5, FLOOR + 10], [x - 4, 56], [x + 4, 56], [x + 5, FLOOR + 10]], HIDE, { round: 3, tex: 0.8, grain: 2 }); for (let y = 90; y < 170; y += 26) c.line(x - 4, y, x + 4, y + 6, '#c0962c', 170); }
  // The trader, hooded, eyes like coins.
  c.poly([[200, 178], [206, 104], [218, 86], [240, 76], [262, 86], [274, 104], [280, 178]], ramp('#08060a', '#181020', '#261a30', '#382844', '#4c3a58'), { round: 16, tex: 0.8, grain: 4 });
  c.ellipse(240, 106, 15, 19, IRON);
  for (const d of [-1, 1]) { c.glow(240 + d * 6, 101, 8, '#ffd040', 0.9); c.ellipse(240 + d * 6, 101, 1.8, 1.4, WARM, { flat: 0.95, edge: false }); }
  c.tube([[218, 99], [226, 80], [254, 80], [262, 99]], 3, 3, ramp('#08060a', '#261a30', '#4c3a58'), {});
  c.line(228, 138, 252, 138, '#c0962c'); for (let i = 0; i < 7; i++) c.ellipse(228 + i * 4, 141 + Math.sin(i / 6 * Math.PI) * 6, 1.6, 2, BRONZE);
  for (const d of [-1, 1]) { c.tube([[240 + d * 24, 138], [240 + d * 48, 146], [240 + d * 46, 162], [240 + d * 30, 168]], 7, 5, ramp('#08060a', '#181020', '#261a30', '#382844'), {}); c.ellipse(240 + d * 28, 168, 5, 4, BONE); for (let i = 0; i < 4; i++) c.line(240 + d * (27 - i * 2.4), 168, 240 + d * (25 - i * 2.4), 173, '#948a6e'); }
  c.poly([[96, 62], [240, 34], [384, 62], [380, 84], [354, 76], [328, 90], [300, 76], [270, 88], [240, 72], [210, 88], [180, 76], [152, 90], [126, 76], [100, 86]], RED, { round: 7, tex: 0.9, grain: 4 });
  for (let x = 130; x < 360; x += 34) c.line(x, 60, x - (240 - x) * 0.05, 76, '#1a0204');
  for (const [x, y] of [[152, 66], [314, 58]]) { c.poly([[x, y], [x + 16, y + 2], [x + 14, y + 14], [x + 1, y + 12]], HIDE, { round: 2, tex: 0.6 }); c.line(x + 1, y + 1, x + 15, y + 3, '#c4ba98'); }
  // The table: wide, its front hung with cloth.
  c.poly([[118, 178], [362, 178], [356, FLOOR + 12], [124, FLOOR + 12]], HIDE, { round: 6, tex: 0.8, grain: 3 });
  c.poly([[108, 168], [372, 168], [372, 180], [108, 180]], HIDE, { round: 3, bias: 0.22, tex: 0.5 });
  for (let x = 132; x < 360; x += 22) c.line(x, 182, x, FLOOR + 10, '#140c08');
  c.poly([[140, 180], [340, 180], [336, 196], [306, 190], [272, 198], [240, 190], [208, 198], [174, 190], [144, 196]], ramp('#0c0610', '#1c0c24', '#2e1438', '#441c50'), { round: 4, tex: 0.9 });
  for (let x = 150; x < 340; x += 12) c.dot(x, 184, '#dcb848');
  for (const x of [116, 364]) { candle(c, x, 168, 12); candle(c, x + (x < 240 ? 8 : -8), 168, 7); }
  for (const [x, y] of [[132, 166], [136, 164], [142, 166], [348, 166], [343, 165]]) c.ellipse(x, y, 3.4, 2, BRONZE, { bias: 0.25 });
  for (const x of [76, 404]) {
    c.line(x, 66, x, 92, '#2c2c38'); c.line(x, 66, x < 240 ? 108 : 372, 66, '#2c2c38');
    c.glow(x, 104, 32, '#ffb040', 0.35);
    c.poly([[x - 8, 96], [x, 90], [x + 8, 96], [x + 7, 114], [x - 7, 114]], IRON, { round: 2 });
    c.ellipse(x, 105, 4.4, 7, WARM, { flat: 0.8 });
  }
  heap(c, 46, FLOOR + 22, 100, 36, 21); heap(c, 436, FLOOR + 20, 110, 40, 22);
  return c;
}

/** The trader's mouth: shut, half open, wide. Four lie side by side as the game reads them. */
function mouth() {
  const c = canvas(24 * 3, 18);
  [0, 3.5, 7].forEach((open, i) => {
    const x = i * 24 + 12;
    if (open) c.poly([[x - 7, 4], [x + 7, 4], [x + 5, 5 + open], [x - 5, 5 + open]], ramp('#050204', '#14060a', '#2a0a10'), { round: 2 });
    c.line(x - 7, 4, x + 7, 4, '#948a6e');
    for (let k = -2; k <= 2; k++) spike(c, x + k * 2.6, 4, 90, open ? 2.6 : 1.6, 1, BONE);
    c.poly([[x - 7, 4 + open], [x - 5, 8 + open], [x, 10 + open], [x + 5, 8 + open], [x + 7, 4 + open], [x + 5, 5.5 + open], [x - 5, 5.5 + open]], BONE, { round: 2, bias: -0.15 });
    for (let k = -2; k <= 2; k++) spike(c, x + k * 2.4, 5.6 + open, 270, open ? 2.4 : 1.4, 0.9, BONE);
  });
  return c;
}

/** The things to be clicked, each on its own picture of 96 by 112, standing on its lower edge. */
const prop = (draw) => { const c = canvas(96, 112); draw(c); c.draw = draw; return c; };
const PURPLE = ramp('#0c0410', '#2a0a4a', '#4a1c80', '#7a3cc0', '#c090ff');
const things = {
  pack: prop((c) => {
    for (let i = 0; i < 4; i++) c.tube([[14 + i * 6, 106], [10 + i * 6, 88], [22 + i * 6, 84], [26 + i * 5, 102]], 1.8, 1.2, BONE);
    skull(c, 20, 96, 1.8); bone(c, 10, 108, 46, 104, 2.6);
    c.ellipse(58, 84, 26, 25, HIDE, { tex: 0.8, grain: 4 });
    c.poly([[36, 70], [80, 70], [76, 88], [58, 94], [40, 88]], RED, { round: 6, tex: 0.7 });
    for (const x of [46, 70]) { c.tube([[x, 62], [x, 74], [x, 84], [x, 96]], 2, 2, HIDE, { bias: -0.2 }); c.ellipse(x, 90, 3, 3.6, BRONZE); }
    c.ellipse(58, 58, 20, 9, ramp('#14100a', '#3a2c1c', '#5a4630', '#7c6648'), { tex: 0.9, grain: 2 });
    for (const x of [46, 58, 70]) c.line(x, 50, x, 66, '#14100a');
    c.line(82, 40, 90, 108, '#2c2c38'); spike(c, 82, 40, 262, 12, 3, STONE, { bias: 0.4 });
  }),
  purse: prop((c) => {
    c.glow(48, 92, 34, '#ffd040', 0.25);
    c.tube([[20, 104], [34, 94], [50, 100], [70, 92]], 3, 2.4, BONE); for (const [x, y] of [[72, 88], [76, 92], [74, 96]]) c.tube([[68, 93], [x - 2, y - 2], [x + 2, y], [x + 8, y + 2]], 1.6, 0.8, BONE);
    c.ellipse(44, 90, 17, 16, HIDE, { tex: 0.8, grain: 3 }); c.ellipse(44, 74, 8, 6, HIDE); c.tube([[35, 76], [40, 79], [48, 79], [53, 76]], 1.8, 1.8, BRONZE);
    for (const [x, y] of [[62, 106], [68, 104], [58, 108], [74, 108], [30, 108], [36, 106], [65, 100]]) { c.ellipse(x, y, 4, 2.4, BRONZE, { bias: 0.3 }); c.dot(x - 1, y - 1, '#fff6c0'); }
    skull(c, 14, 98, 1.4);
  }),
  blade: prop((c) => {
    c.glow(48, 46, 38, '#ff5040', 0.22);
    c.ellipse(48, 102, 30, 12, STONE, { tex: 0.9, grain: 4 }); c.ellipse(30, 106, 14, 7, STONE, { tex: 0.9 }); c.ellipse(68, 106, 13, 6, STONE, { tex: 0.9 });
    c.poly([[43, 34], [53, 34], [52, 94], [48, 100], [44, 94]], STONE, { round: 3, bias: 0.4, tex: 0.5, grain: 2 });
    c.line(48, 38, 48, 92, '#1e1e26'); for (let y = 46; y < 86; y += 10) { c.line(46, y, 50, y + 4, '#86201e'); }
    c.poly([[28, 28], [44, 31], [52, 31], [68, 28], [66, 36], [52, 37], [44, 37], [30, 36]], BRONZE, { round: 3 });
    c.tube([[48, 30], [48, 22], [48, 14], [48, 10]], 3.4, 3.4, HIDE, { tex: 0.7 }); c.ellipse(48, 8, 5, 5, BRONZE); c.ellipse(48, 33, 3, 3, RED, { flat: 0.7 }); c.glow(48, 33, 8, '#ff5040', 0.8);
    crack(c, 34, 100, 14, -0.4, 2); moss(c, 34, 110, 10, 3);
  }),
  stone: prop((c) => {
    c.glow(48, 54, 44, GREEN, 0.3);
    c.poly([[12, 112], [84, 112], [78, 100], [18, 100]], STONE, { round: 4, tex: 0.6 });
    c.poly([[24, 100], [28, 40], [48, 18], [68, 40], [72, 100]], STONE, { round: 10, tex: 0.9, grain: 4 });
    skull(c, 48, 46, 2.8, OLD, GREEN);
    for (const y of [70, 80, 90]) for (let x = 34; x < 62; x += 6) { c.line(x, y, x + 2 + noise(x, y) * 2, y + 5, GREEN, 210); if (noise(y, x) > 0.5) c.line(x, y + 2, x + 4, y + 2, GREEN, 210); }
    crack(c, 58, 30, 24, 1.8, 6); moss(c, 30, 99, 11, 2); moss(c, 66, 101, 8, 5);
    candle(c, 14, 100, 10, '#4ae892'); candle(c, 82, 100, 7, '#4ae892');
  }),
  road: prop((c) => {
    c.poly([[44, 112], [45, 34], [52, 34], [53, 112]], HIDE, { round: 3, tex: 0.9, grain: 2 });
    c.poly([[24, 40], [72, 38], [88, 49], [72, 60], [24, 58]], HIDE, { round: 4, tex: 0.8, grain: 3, bias: 0.12 });
    for (const y of [45, 52]) c.line(30, y, 66, y - 1, '#140c08');
    for (const [x, y] of [[29, 44], [29, 54], [70, 43], [70, 55]]) c.ellipse(x, y, 1.4, 1.4, IRON, { bias: 0.4 });
    skull(c, 48.5, 28, 1.6);
    for (let i = 0; i < 9; i++) tuft(c, 28 + i * 5, 112, i);
    c.ellipse(34, 108, 7, 4, STONE, { tex: 0.7 }); c.ellipse(64, 109, 9, 4, STONE, { tex: 0.7 });
  }),
  left: prop((c) => arch(c, '#c060ff', 1)),
  right: prop((c) => arch(c, '#ff8a3a', 2)),
  reliquary: prop((c) => {
    c.glow(48, 68, 44, '#c060ff', 0.28);
    c.poly([[14, 112], [82, 112], [72, 96], [24, 96]], STONE, { round: 5, tex: 0.7 });
    c.poly([[22, 60], [74, 60], [70, 96], [26, 96]], BRONZE, { round: 6, tex: 0.7, grain: 3 });
    c.poly([[20, 60], [32, 40], [64, 40], [76, 60]], BRONZE, { round: 8, bias: 0.12, tex: 0.4 });
    c.poly([[20, 58], [76, 58], [76, 64], [20, 64]], IRON, { round: 2 });
    for (const x of [30, 66]) { c.poly([[x - 3, 44], [x + 3, 44], [x + 3, 96], [x - 3, 96]], IRON, { round: 2 }); for (const y of [50, 72, 90]) c.ellipse(x, y, 1.2, 1.2, BRONZE, { bias: 0.4 }); }
    c.ellipse(48, 78, 10, 12, IRON); c.glow(48, 78, 16, '#c060ff', 0.8); c.ellipse(48, 78, 4.4, 7, PURPLE, { flat: 0.8 });
    skull(c, 48, 32, 2, BONE, '#c060ff');
    for (const d of [-1, 1]) spike(c, 48 + d * 24, 42, 270 + d * 30, 20, 3.6, BONE);
    for (let y = 66; y < 96; y += 4) c.ellipse(16 + Math.sin(y / 6) * 3, y, 1.6, 2.4, IRON, { bias: 0.3 });
  }),
  cup: prop((c) => {
    c.glow(48, 62, 36, GREEN, 0.28);
    c.poly([[18, 112], [78, 112], [66, 96], [30, 96]], STONE, { round: 5, tex: 0.8 });
    c.poly([[34, 96], [44, 90], [45, 76], [28, 66], [24, 50], [72, 50], [68, 66], [51, 76], [52, 90], [62, 96]], BRONZE, { round: 6, tex: 0.5 });
    c.ellipse(48, 50, 24, 6, BRONZE, { bias: 0.2 }); c.ellipse(48, 50, 20, 4, ramp('#04100c', '#0e3428', '#1c5a44', '#4ae892'), { flat: 0.6 });
    for (const [x, y] of [[36, 62], [48, 66], [60, 62]]) c.ellipse(x, y, 2.6, 3, ramp('#04100c', '#1c8a48', '#4fd08a', '#a8ffd0'), { flat: 0.8 });
    for (const [x, y] of [[40, 40], [52, 32], [46, 22]]) { c.glow(x, y, 6, GREEN, 0.6); c.dot(x, y, '#e8fff0'); }
  }),
  pool: prop((c) => {
    c.ellipse(48, 98, 46, 15, STONE, { tex: 0.9, grain: 4 });
    c.ellipse(48, 96, 38, 10, ramp('#04100c', '#082018', '#0e3428', '#1c5a44', '#4ae892'), { flat: 0.45, tex: 0.3 });
    c.line(26, 94, 46, 94, '#a8ffd0', 160); c.line(54, 100, 72, 100, '#4ae892', 160);
    for (const [x, y] of [[36, 97], [56, 95], [62, 98]]) { c.glow(x, y, 7, '#ffd040', 0.8); c.dot(x, y, '#fff6c0'); }
    for (const [x, s] of [[8, 1.5], [88, 1.3], [74, 0.9]]) skull(c, x, 102, s);
    bone(c, 12, 84, 26, 110, 2.6);
    for (let i = 0; i < 4; i++) c.tube([[70 + i * 3, 92], [66 + i * 3, 74], [74 + i * 3, 66], [72 + i * 4, 58]], 1.4, 0.8, BONE);
  }),
  sack: prop((c) => {
    c.glow(48, 84, 42, '#ffd040', 0.28);
    c.ellipse(46, 84, 25, 24, HIDE, { tex: 0.8, grain: 3 }); c.ellipse(46, 57, 11, 7, HIDE, { tex: 0.5 }); c.tube([[33, 62], [40, 66], [52, 66], [59, 62]], 2.4, 2.4, BRONZE);
    for (const [x, y] of [[68, 104], [76, 108], [62, 108], [82, 102], [18, 106], [26, 108], [72, 96], [40, 46], [52, 48]]) { c.ellipse(x, y, 5, 3.2, BRONZE, { bias: 0.3 }); c.dot(x - 1, y - 1, '#fff6c0'); }
    c.glow(46, 84, 10, '#ffd040', 0.5); c.ellipse(46, 86, 7, 7, BRONZE, { bias: 0.2 }); skull(c, 46, 84, 0.8, OLD);
  }),
  crone: prop((c) => {
    const CLOTH = ramp('#08060a', '#181220', '#2a2034', '#40304a', '#5a4664');
    for (let i = 0; i < 9; i++) c.tube([[20 + i * 4, 46 - (i % 3) * 3], [44 + i * 2, 40], [66, 44 + i], [78, 50 + i]], 1.8, 1.2, HIDE, { tex: 0.7 });
    c.tube([[46, 46], [50, 62], [50, 62], [52, 78]], 4, 4, HIDE);
    c.poly([[30, 108], [36, 70], [46, 54], [60, 50], [68, 62], [72, 108]], CLOTH, { round: 10, tex: 0.9, grain: 3 });
    c.ellipse(36, 56, 12, 12, CLOTH, { tex: 0.7 }); c.ellipse(32, 60, 7, 8, BONE, { tex: 0.5 });
    c.glow(29, 58, 3, GREEN, 0.8); c.dot(29, 58, '#e8fff0'); c.tube([[27, 61], [23, 64], [23, 64], [25, 66]], 1.4, 0.8, BONE); c.line(29, 67, 36, 66, '#140c08');
    c.tube([[40, 70], [30, 80], [30, 80], [22, 82]], 3.4, 2, CLOTH); c.tube([[20, 78], [21, 92], [21, 92], [19, 108]], 1.6, 1.6, HIDE, { tex: 0.8 }); c.ellipse(21, 81, 3, 3, BONE);
    c.ellipse(40, 109, 7, 3, IRON); c.ellipse(62, 109, 8, 3, IRON);
  }),
  cage: prop((c) => {
    for (let y = 0; y < 26; y += 5) c.ellipse(48, y + 2, 2, 3.4, IRON, { bias: 0.3 });
    c.ellipse(48, 30, 26, 8, IRON, { bias: 0.2 });
    skull(c, 46, 56, 2.2, BONE, GREEN); for (const d of [-1, 1]) bone(c, 46 + d * 4, 72, 46 + d * 20, 62, 2); c.poly([[36, 70], [58, 70], [62, 94], [32, 94]], RED, { round: 6, tex: 0.9 });
    for (const x of [24, 33, 43, 54, 64, 72]) c.tube([[48 + (x - 48) * 0.5, 28], [x, 40], [x, 70], [x, 96]], 1.6, 1.6, IRON, { bias: 0.35 });
    c.ellipse(48, 98, 27, 8, IRON, { bias: 0.15 }); c.ellipse(64, 72, 5, 6, BRONZE); c.ellipse(64, 73, 1.4, 2.4, IRON);
  }),
  grave: prop((c) => {
    c.glow(48, 92, 38, GREEN, 0.3);
    tombstone(c, 48, 98, 3.2, 17);
    c.ellipse(48, 104, 34, 10, SOIL, { tex: 1.3, grain: 2 });
    for (let i = 0; i < 7; i++) wisp(c, 22 + noise(i, 171) * 52, 62 + noise(i, 172) * 34);
    candle(c, 18, 108, 9, '#4ae892'); bone(c, 62, 108, 84, 102, 2.2);
  }),
  cauldron: prop((c) => {
    for (const d of [-1, 0, 1]) flame(c, 48 + d * 14, 110, 14, 22 - Math.abs(d) * 4, d + 1, 0, WARM);
    c.ellipse(48, 76, 30, 26, IRON, { tex: 0.6, grain: 3, bias: 0.15 });
    c.ellipse(48, 56, 30, 8, IRON, { bias: 0.35 }); c.ellipse(48, 56, 25, 5, FIRE, { flat: 0.8, edge: false }); c.glow(48, 52, 30, GREEN, 0.6);
    for (const [x, y, r] of [[36, 52, 4], [56, 48, 3], [48, 38, 2.4], [62, 30, 2], [42, 24, 1.6]]) c.ellipse(x, y, r, r, FIRE, { flat: 0.6 });
    skull(c, 48, 76, 1.8, OLD);
  }),
  knight: prop((c) => {
    c.poly([[24, 100], [26, 64], [38, 52], [58, 52], [70, 64], [72, 100]], IRON, { round: 9, tex: 0.6, bias: 0.3 });
    c.poly([[60, 58], [76, 70], [72, 106], [62, 100]], RED, { round: 3, tex: 0.9 });
    c.ellipse(46, 38, 14, 15, IRON, { bias: 0.4 }); c.poly([[36, 34], [56, 34], [54, 39], [38, 39]], ramp('#040406', '#040406'), { flat: 1 }); c.line(46, 39, 46, 52, '#040406'); spike(c, 46, 24, 270, 13, 3, RED);
    for (const x of [28, 68]) c.ellipse(x, 62, 9, 8, IRON, { bias: 0.45 });
    c.tube([[28, 66], [30, 82], [30, 82], [46, 86]], 5, 4, IRON, { bias: 0.35 });
    c.line(14, 90, 82, 84, '#c4c8d8'); c.line(14, 91, 82, 85, '#6a6e80'); c.line(24, 84, 26, 96, '#dcb848'); c.ellipse(15, 90, 3, 3, BRONZE);
    c.ellipse(40, 104, 16, 7, IRON, { bias: 0.3 }); c.ellipse(66, 106, 15, 6, IRON, { bias: 0.3 });
  }),
  dice: prop((c) => {
    c.ellipse(48, 100, 34, 10, HIDE, { tex: 1, grain: 2 }); c.poly([[18, 100], [78, 100], [72, 112], [24, 112]], HIDE, { round: 4, tex: 0.9 });
    skull(c, 48, 46, 3, BONE, '#ffd040'); c.poly([[30, 34], [66, 34], [60, 30], [58, 18], [38, 18], [36, 30]], HIDE, { round: 3, tex: 0.8 });
    c.poly([[36, 66], [60, 66], [64, 96], [32, 96]], RED, { round: 7, tex: 0.9 }); for (let y = 70; y < 90; y += 6) c.line(42, y, 54, y, '#c4ba98');
    for (const d of [-1, 1]) { bone(c, 48 + d * 12, 70, 48 + d * 26, 82, 2.2); bone(c, 48 + d * 26, 82, 48 + d * 16, 96, 2); }
    for (const [x, y] of [[34, 98], [60, 97]]) { c.poly([[x - 5, y - 8], [x + 4, y - 9], [x + 5, y + 1], [x - 4, y + 2]], BONE, { round: 2, bias: 0.3 }); for (const [dx, dy] of [[-2, -5], [1, -2]]) c.dot(x + dx, y + dy, '#1a0204'); }
  }),
  bonebell: prop((c) => {
    c.tube([[4, 14], [30, 8], [56, 16], [92, 6]], 5, 2.4, ramp('#0a0c08', '#1a1c14', '#2c2e22', '#44452f'), { tex: 0.8 });
    c.line(48, 14, 48, 34, '#8a5e38'); c.line(49, 14, 49, 34, '#4a2e1c');
    c.glow(48, 66, 36, GREEN, 0.3); c.poly([[40, 36], [56, 36], [62, 56], [72, 82], [24, 82], [34, 56]], BONE, { round: 9, tex: 0.5 });
    c.poly([[22, 80], [74, 80], [74, 86], [22, 86]], STONE, { round: 2, bias: 0.6 }); c.poly([[38, 40], [58, 40], [59, 45], [37, 45]], STONE, { round: 1, bias: 0.6 });
    c.ellipse(48, 92, 6, 6, BONE); skull(c, 48, 62, 1.2, OLD);
  }),
  lantern: prop((c) => {
    c.glow(48, 56, 46, '#ffc040', 0.55);
    c.tube([[36, 34], [40, 20], [56, 20], [60, 34]], 2, 2, IRON, { bias: 0.4 });
    c.poly([[30, 40], [66, 40], [56, 30], [40, 30]], IRON, { round: 3, bias: 0.3 });
    c.poly([[34, 40], [62, 40], [64, 76], [32, 76]], WARM, { round: 8 });
    flame(c, 48, 74, 9, 28, 1, 0, WARM);
    for (const x of [33, 48, 63]) c.line(x, 40, x, 76, '#101016');
    c.poly([[28, 76], [68, 76], [62, 86], [34, 86]], IRON, { round: 3, bias: 0.3 }); c.ellipse(48, 90, 3, 4, IRON);
  }),
  raven: prop((c) => {
    const PLUME = ramp('#020204', '#0a0a12', '#14141f', '#22222e', '#3a3a50');
    c.poly([[44, 112], [46, 78], [54, 78], [56, 112]], HIDE, { round: 3, tex: 1 }); c.ellipse(50, 77, 12, 4, HIDE);
    for (const x of [44, 54]) c.line(x, 66, x - 1, 76, '#dcb848');
    c.poly([[56, 50], [88, 74], [80, 78], [52, 64]], PLUME, { round: 4, tex: 0.6 });
    c.ellipse(50, 52, 18, 15, PLUME, { tex: 0.7, grain: 3 }); c.ellipse(36, 34, 11, 11, PLUME, { tex: 0.6 });
    c.poly([[27, 32], [8, 40], [28, 42]], BRONZE, { round: 2 }); c.glow(33, 31, 4, '#ff5040', 0.9); c.dot(33, 31, '#fff0e0');
    c.poly([[46, 46], [68, 54], [72, 68], [48, 60]], PLUME, { round: 3, bias: 0.3 });
    c.glow(10, 45, 8, '#ffd040', 0.9); c.ellipse(10, 45, 3.4, 3.4, BRONZE, { bias: 0.4 });
  }),
  mushrooms: prop((c) => {
    c.glow(48, 92, 44, '#c060ff', 0.3);
    c.ellipse(48, 100, 40, 10, ramp('#081408', '#122412', '#1e3a1c', '#30542a'), { tex: 1.4, grain: 2 });
    for (const [x, y, s] of [[20, 96, 1.1], [34, 90, 0.8], [52, 88, 0.7], [70, 91, 0.85], [80, 98, 1.2], [64, 108, 1.4], [36, 109, 1.3]]) {
      c.tube([[x, y], [x - 1, y - 8 * s], [x - 1, y - 8 * s], [x, y - 14 * s]], 2.6 * s, 2 * s, BONE);
      c.ellipse(x, y - 16 * s, 9 * s, 5.4 * s, ramp('#2a0a2a', '#6a1c5a', '#a03a80', '#d070a8', '#f8c0e0'), { tex: 0.4 });
      for (const d of [-1, 0.6]) c.ellipse(x + d * 4 * s, y - 17 * s, 1.4 * s, 1.1 * s, BONE, { bias: 0.5 });
    }
    for (let i = 0; i < 6; i++) c.dot(24 + noise(i, 181) * 48, 50 + noise(i, 182) * 34, '#f0d0ff');
  }),
  cart: prop((c) => {
    const WOOD = ramp('#100804', '#2a180c', '#462a16', '#644022', '#8a5c34');
    c.poly([[14, 72], [70, 54], [80, 92], [26, 108]], WOOD, { round: 5, tex: 0.9, grain: 3 });
    for (const k of [0.33, 0.66]) c.line(14 + 12 * k, 72 + 36 * k, 70 + 10 * k, 54 + 38 * k, '#100804');
    c.poly([[10, 72], [30, 50], [62, 44], [72, 54], [42, 66]], ramp('#14100a', '#3a2c1c', '#5a4630', '#7c6648', '#9c8660'), { round: 7, tex: 1, grain: 2 });
    const wheel = (x, y, r) => { c.ellipse(x, y, r, r, IRON, { bias: 0.35 }); c.ellipse(x, y, r - 3.4, r - 3.4, ramp('#060608', '#101016')); for (let i = 0; i < 8; i++) c.line(x, y, x + Math.cos(i * 0.785) * (r - 3), y + Math.sin(i * 0.785) * (r - 3), '#8a5c34'); c.ellipse(x, y, 3, 3, BRONZE); };
    wheel(72, 88, 18);
    c.ellipse(16, 104, 9, 8, HIDE, { tex: 0.8 }); c.ellipse(32, 108, 7, 5, HIDE);
    for (const [x, y] of [[46, 108], [53, 110], [40, 111]]) c.ellipse(x, y, 3.4, 2.2, BRONZE, { bias: 0.3 });
  }),
  mirror: prop((c) => {
    c.glow(48, 56, 46, '#c060ff', 0.25);
    c.ellipse(48, 56, 28, 46, BRONZE, { tex: 0.5 });
    c.ellipse(48, 56, 22, 39, ramp('#040408', '#0c0e1c', '#1a2038', '#2c3658', '#46587c'), { flat: 0.5, tex: 0.5 });
    c.line(36, 34, 46, 24, '#a8c8e0', 200); c.line(34, 46, 40, 40, '#a8c8e0', 150);
    skull(c, 49, 50, 2, ramp('#0c0e1c', '#1a2038', '#2c3658', '#46587c'), '#c8a0ff'); c.poly([[38, 66], [60, 66], [64, 90], [34, 90]], ramp('#0c0e1c', '#161c30', '#222a44'), { round: 6 });
    skull(c, 48, 10, 1.6); c.poly([[34, 100], [62, 100], [70, 112], [26, 112]], STONE, { round: 4, tex: 0.8 });
  }),
  chest: prop((c) => chest(c, false)),
  chestopen: prop((c) => chest(c, true)),
};

/** A stone arch over a way into the dark, lit in its own colour. */
function arch(c, light, seed) {
  c.poly([[10, 112], [10, 52], [22, 26], [48, 12], [74, 26], [86, 52], [86, 112]], STONE, { round: 9, tex: 0.9, grain: 4, seed });
  c.poly([[24, 112], [24, 58], [32, 42], [48, 33], [64, 42], [72, 58], [72, 112]], IRON, { round: 2 });
  c.glow(48, 88, 28, light, 0.5);
  for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI; c.line(48 + Math.cos(a) * 26, 54 + Math.sin(a) * 26, 48 + Math.cos(a) * 36, 54 + Math.sin(a) * 34, '#060608'); }
  skull(c, 48, 22, 1.9, BONE, light);
  for (const x of [16, 80]) for (let y = 58; y < 104; y += 14) { c.glow(x, y, 6, light, 0.5); c.line(x - 2, y - 3, x + 2, y + 3, light); c.line(x + 2, y - 3, x, y, light); }
  for (let i = 0; i < 6; i++) c.dot(36 + noise(i, seed) * 24, 56 + noise(seed, i) * 40, '#ffffff');
  moss(c, 16, 108, 10, seed); crack(c, 70, 30, 18, 1.4, seed);
}

/** The chest of the dead: planks, iron, a skull for a lock. Open, its lid is thrown back and it shines. */
function chest(c, open) {
  const WOOD = ramp('#100804', '#2a180c', '#462a16', '#644022', '#8a5c34');
  c.glow(48, 84, 46, '#ffd040', open ? 0.45 : 0.18);
  if (open) {
    c.poly([[14, 66], [12, 34], [26, 22], [70, 22], [84, 34], [82, 66]], WOOD, { round: 7, tex: 0.7, grain: 3 });
    c.poly([[20, 64], [20, 38], [30, 30], [66, 30], [76, 38], [76, 64]], RED, { round: 6, tex: 0.6 });
    for (const x of [24, 72]) c.poly([[x - 3.5, 26], [x + 3.5, 26], [x + 3.5, 64], [x - 3.5, 64]], IRON, { round: 2 });
    c.ellipse(48, 68, 34, 11, ramp('#4a3408', '#a86000', '#ffc030', '#ffe070', '#fff8d0'), { flat: 0.85 });
    for (let i = 0; i < 26; i++) { const x = 20 + noise(i, 151) * 56, y = 64 + noise(i, 152) * 8; c.ellipse(x, y, 4, 2.4, BRONZE, { bias: 0.35 }); if (i % 3 === 0) c.dot(x, y - 1, '#ffffff'); }
    for (const [x, y] of [[30, 56], [62, 48], [50, 40], [72, 58], [24, 46]]) { c.glow(x, y, 7, '#fff0a0', 0.8); c.line(x - 2, y, x + 2, y, '#ffffff'); c.line(x, y - 2, x, y + 2, '#ffffff'); }
  } else {
    c.poly([[12, 68], [14, 50], [28, 38], [68, 38], [82, 50], [84, 68]], WOOD, { round: 11, tex: 0.7, grain: 3 });
    for (let y = 46; y < 66; y += 8) c.line(18, y, 78, y, '#100804');
    for (const x of [24, 72]) c.poly([[x - 4, 39], [x + 4, 39], [x + 4, 68], [x - 4, 68]], IRON, { round: 2 });
  }
  c.poly([[12, 68], [84, 68], [82, 108], [14, 108]], WOOD, { round: 5, tex: 0.8, grain: 3 });
  for (const y of [80, 92]) c.line(15, y, 81, y, '#100804');
  for (const x of [24, 72]) { c.poly([[x - 4, 68], [x + 4, 68], [x + 4, 108], [x - 4, 108]], IRON, { round: 2 }); for (const y of [74, 86, 100]) c.ellipse(x, y, 1.4, 1.4, BRONZE, { bias: 0.4 }); }
  c.poly([[9, 64], [87, 64], [87, 72], [9, 72]], BRONZE, { round: 2, tex: 0.5 }); c.poly([[11, 104], [85, 104], [85, 112], [11, 112]], IRON, { round: 2, bias: 0.15 });
  for (let x = 14; x < 86; x += 9) c.ellipse(x, 68, 1.2, 1.2, IRON, { bias: 0.4 });
  for (const [x, y] of [[16, 76], [80, 76], [16, 98], [80, 98]]) { c.line(x - 3, y, x + 3, y, '#c0962c'); c.line(x, y - 3, x, y + 3, '#c0962c'); }
  c.ellipse(48, 82, 12, 13, BRONZE, { tex: 0.4 }); skull(c, 48, 78, 1.6, BONE, open ? '#ffd040' : GREEN);
  moss(c, 18, 110, 9, 8);
}

/** A flask of the brew of this colour, the same wherever a potion is shown. */
function flask(colors) {
  const c = canvas(32, 46);
  const liquid = ramp('#0a0a10', ...colors), glass = ramp('#06080c', '#1c2430', '#34465a', '#58748c', '#a8c8e0');
  c.glow(16, 30, 16, colors[2], 0.4);
  c.ellipse(16, 30, 13, 13, glass);
  c.ellipse(16, 31, 11, 11, liquid, { tex: 0.35, grain: 3 });
  c.line(7, 25, 25, 25, colors[3]); c.ellipse(16, 25, 8.6, 1.6, liquid, { edge: false, flat: 0.95 });
  for (const [x, y] of [[12, 34], [19, 37], [21, 30], [14, 29]]) c.dot(x, y, colors[3]);
  c.poly([[12, 9], [20, 9], [20, 19], [12, 19]], glass, { round: 3 });
  c.poly([[10, 16], [22, 16], [22, 19.5], [10, 19.5]], BRONZE, { round: 1.5 });
  c.poly([[12.5, 3], [19.5, 3], [19, 10], [13, 10]], HIDE, { round: 2, tex: 0.6, grain: 2 });
  c.tube([[8, 27], [8, 22], [11, 20], [13, 20]], 1.2, 0.8, ramp('#58748c', '#c0e4ff', '#ffffff'), { edge: false });
  c.dot(9, 30, '#ffffff'); c.dot(9, 32, '#ffffff'); c.dot(22, 38, '#c0e4ff'); c.line(14, 5, 14, 17, '#c0e4ff', 150);
  c.line(11, 19, 8, 24, '#c0962c'); skull(c, 7, 24, 0.45, BONE);
  return c;
}
const BREWS = {
  heal: ['#601018', '#a02030', '#e0586a', '#ff98a4'],
  regen: ['#0e5028', '#1c8a48', '#4fd08a', '#a8ffd0'],
  strength: ['#7a3004', '#c45a08', '#ff8a28', '#ffc080'],
  dodge: ['#103868', '#2060a8', '#6ab8ff', '#c0e4ff'],
  guard: ['#382068', '#6840a8', '#c9a6ff', '#ecdcff'],
  antidote: ['#105858', '#1c9090', '#5ae0e0', '#d0ffff'],
};

/** The trader's answer to chains: an old iron key, rusted through in places. */
function rustedKey() {
  const c = canvas(32, 46);
  const RUST = ramp('#160a04', '#4a2410', '#7a3c18', '#a85a24', '#e0904a');
  c.glow(16, 24, 15, '#ff8a28', 0.3);
  c.ellipse(16, 11, 8.5, 8.5, RUST, { tex: 0.8, grain: 2 });
  c.ellipse(16, 11, 4, 4, ramp('#06060a', '#0a0a10', '#101018'), { edge: false });
  c.poly([[13.8, 17], [18.2, 17], [18.2, 42], [13.8, 42]], RUST, { round: 2, tex: 0.8, grain: 2 });
  c.poly([[12, 19], [20, 19], [20, 22], [12, 22]], IRON, { round: 1.5, bias: 0.3 });
  for (const [y, long] of [[32, 8], [38, 6]]) c.poly([[18, y], [18 + long, y], [18 + long, y + 4], [18, y + 4]], RUST, { round: 1.5, tex: 0.8, grain: 2 });
  c.dot(12, 7, '#ffd8a0'); c.dot(15, 25, '#ffd8a0'); c.dot(15, 28, '#ffc080');
  return c;
}

/** A flame of four frames side by side. */
function fire(colors, wide, high) {
  const c = canvas(wide * 4, high);
  for (let f = 0; f < 4; f++) {
    const x = f * wide + wide / 2, base = high - 4;
    c.glow(x, base - high * 0.22, wide * 0.46, colors === FIRE ? GREEN : '#ff8a20', 0.3);
    for (const [dx, k, at] of [[-0.18, 0.55, 0], [0.18, 0.62, 2], [0, 0.92, 4], [-0.06, 0.6, 1], [0.08, 0.45, 3]]) flame(c, x + dx * wide * 0.8, base, wide * 0.13, (high - 8) * k, f, at, colors);
    for (let i = 0; i < 4; i++) c.dot(x + wave(f, i * 2) * wide * 0.2, base - high * (0.55 + 0.1 * i) - f * 2, i % 2 ? '#ffffff' : colors === FIRE ? GREEN : '#ffc040');
  }
  return c;
}

/** Falling ash, repeated over the whole screen. */
function ash(count, seed, size) {
  const c = canvas(240, 270);
  for (let i = 0; i < count; i++) {
    const x = Math.floor(noise(i, seed) * 238), y = Math.floor(noise(i, seed + 1) * 268), glow = noise(i, seed + 2) > 0.86;
    const color = rgb(glow ? GREEN : noise(i, seed + 3) > 0.5 ? '#c8c4b8' : '#807c74');
    for (let dx = 0; dx < size; dx++) for (let dy = 0; dy < size; dy++) c.set(Math.round(x * S) + dx, Math.round(y * S) + dy, color, glow ? 230 : 150);
  }
  return c;
}

/** A darkness that closes in from the edges, reddening as a gatekeeper grows angry. */
function rage() {
  const c = canvas();
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) {
    const d = Math.hypot((x - c.w / 2) / (c.w / 2), (y - c.h / 2) / (c.h / 2));
    const a = Math.max(0, d - 0.55) / 0.75;
    if (a > 0) c.set(x, y, rgb('#8a0814'), Math.min(220, Math.floor(a * 6 + BAYER[(y & 3) * 4 + (x & 3)]) * 36));
  }
  return c;
}

// The pictures of the tales told before an event: small scenes of 192 by 108, one for every step of the telling.
const TW = 192, TH = 108;
/** Puts one of the things of the events into a picture: the middle of it and its foot, and how large. */
function stamp(c, thing, x, foot, size = 1) {
  const p = new Fine(96, 112, c.S * size);
  thing.draw(p);
  const dx = Math.round(x * c.S - 48 * p.S), dy = Math.round(foot * c.S - 112 * p.S);
  for (let py = 0; py < p.h; py++) for (let px = 0; px < p.w; px++) {
    const from = (py * p.w + px) * 4, a = p.px[from + 3] / 255, tx = px + dx, ty = py + dy;
    if (!a || tx < 0 || ty < 0 || tx >= c.w || ty >= c.h) continue;
    const to = (ty * c.w + tx) * 4;
    for (let k = 0; k < 3; k++) c.px[to + k] = Math.round(p.px[from + k] * a + c.px[to + k] * (1 - a));
    c.px[to + 3] = 255;
  }
}
/** The dead wood a tale plays in, with a clear floor in front; `gap` leaves the middle open. */
function glade(seed, gap = 30, floor = 82) {
  const c = new Fine(TW, TH, 10 / 3);
  fade(c, 0, floor, ['#030705', '#0a1610', '#152c1f', '#2a5038'], 0, TW);
  fade(c, floor, TH, ['#1c3022', '#101a12', '#080d09'], 0, TW);
  for (const [count, base, high, thick, colors, at] of [
    [20, floor - 3, 50, 1.6, ramp('#102a1c', '#163624', '#1d442e', '#265238'), 700],
    [9, floor + 2, 84, 3.4, ramp('#06120c', '#0a1a11', '#0f2418', '#163020'), 800],
  ]) for (let i = 0; i < count; i++) {
    const x = (i + noise(i, seed + at)) * (TW / count);
    if (Math.abs(x - TW / 2) > gap) trunk(c, x, base, high * (0.7 + noise(i, seed + 2) * 0.6), thick, colors, seed + at + i);
  }
  for (let i = 0; i < 9; i++) c.ellipse(noise(i, seed + 5) * TW, floor - 1 + noise(i, seed + 6) * 5, 24, 4, ramp('#16301f', '#1f4230', '#2a5540'), { tex: 1.6, grain: 3, seed: i, edge: false });
  for (let i = 0; i < 26; i++) tuft(c, noise(i, seed + 7) * TW, floor + 4 + noise(i, seed + 8) * 22, seed + i);
  for (let i = 0; i < 5; i++) wisp(c, noise(i, seed + 9) * TW, 14 + noise(i, seed + 10) * 48);
  return c;
}
/** One who did not make it: leaning back where they fell, armour split. */
function corpse(c, x, foot, s) {
  const p = (dx, dy) => [x + dx * s, foot + dy * s];
  for (const d of [1, 2]) { bone(c, ...p(2, -4 - d), ...p(18, -6 + d * 2), 2 * s); bone(c, ...p(18, -6 + d * 2), ...p(30, -1 + d), 1.8 * s); }
  c.poly([p(-12, -2), p(-14, -24), p(-6, -31), p(6, -27), p(8, -4)], IRON, { round: 5 * s, tex: 0.8 });
  c.poly([p(-13, -22), p(-19, -2), p(-9, -4)], RED, { round: 2, tex: 0.9 });
  c.line(...p(-4, -28), ...p(1, -8), '#040406'); for (let i = 0; i < 4; i++) c.line(...p(-6, -22 + i * 4), ...p(3, -20 + i * 4), '#c4ba98');
  bone(c, ...p(2, -24), ...p(14, -14), 1.8 * s); bone(c, ...p(14, -14), ...p(22, -6), 1.5 * s);
  skull(c, ...p(-6, -38), 1.7 * s);
  c.poly([p(-16, -40), p(-13, -49), p(-4, -50), p(3, -42), p(-6, -44)], IRON, { round: 3 * s });
}
const spear = (c, x0, y0, x1, y1) => { c.line(x0, y0, x1, y1, '#4a2e1c'); c.line(x0 + 1, y0, x1 + 1, y1, '#2e1c12'); spike(c, x1, y1, (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI, 9, 2.4, STONE, { bias: 0.4 }); };
/** Eyes that watch from the dark. */
const eyes = (c, x, y, color = '#ff5040') => { for (const d of [-1, 1]) { c.glow(x + d * 3, y, 4, color, 0.9); c.dot(x + d * 3, y, '#fff0e0'); } };

const tales = {
  // Fallen raider: stumbling over them, seeing what was done to them, what they carried.
  'tale-raider-1': () => {
    const c = glade(11);
    c.ellipse(100, 94, 40, 9, SOIL, { tex: 1.2, grain: 3 });
    skull(c, 112, 86, 2.2, BONE, GREEN);
    for (let i = 0; i < 4; i++) c.tube([[80 + i * 4, 92], [76 + i * 4, 84], [82 + i * 4, 80], [86 + i * 4, 86]], 1.1, 0.8, BONE);
    bone(c, 118, 96, 144, 90, 2.4); heap(c, 70, 98, 40, 8, 12);
    // Your own boot, caught on it.
    c.poly([[18, 108], [24, 84], [38, 82], [42, 96], [62, 99], [66, 108]], HIDE, { round: 6, tex: 0.7, grain: 3 });
    c.line(22, 106, 64, 106, '#140c08'); c.ellipse(52, 101, 2, 2, BRONZE);
    return c;
  },
  'tale-raider-2': () => {
    const c = glade(23, 22);
    deadTree(c, 74, 92, 76, 5, ramp('#0a0c08', '#1a1c14', '#2c2e22', '#44452f'));
    corpse(c, 90, 94, 1.25);
    spear(c, 118, 100, 176, 66);
    heap(c, 56, 98, 30, 8, 24);
    return c;
  },
  'tale-raider-3': () => {
    const c = glade(31, 36);
    corpse(c, 96, 84, 0.9);
    stamp(c, things.purse, 50, 106, 0.78);
    stamp(c, things.pack, 142, 108, 0.8);
    return c;
  },
  // The shrine: candles in the wood, the blade and the stone, something that listens.
  'tale-shrine-1': () => {
    const c = glade(41, 40);
    stamp(c, things.stone, 96, 88, 0.55);
    for (let i = 0; i < 9; i++) { const d = i % 2 ? 1 : -1; candle(c, 96 + d * (22 + i * 5), 88 + i * 2, 4 + noise(i, 42) * 5, '#4ae892'); }
    heap(c, 40, 102, 44, 10, 43); heap(c, 154, 102, 44, 10, 44);
    return c;
  },
  'tale-shrine-2': () => {
    const c = glade(47, 44);
    c.glow(96, 56, 60, GREEN, 0.14);
    stamp(c, things.stone, 130, 102, 0.8);
    stamp(c, things.blade, 62, 104, 0.82);
    return c;
  },
  'tale-shrine-3': () => {
    const c = glade(53, 34);
    c.glow(96, 42, 52, GREEN, 0.4);
    c.ellipse(96, 40, 15, 19, ramp('#06301c', '#0c5a30', '#1c8a48', '#4fd08a'), { flat: 0.6, tex: 1.4, grain: 3, edge: false });
    eyes(c, 96, 36, GREEN); c.ellipse(96, 50, 4, 5, IRON, { edge: false });
    stamp(c, things.stone, 96, 108, 0.62);
    return c;
  },
  // The hexed path: the fork, and what is carved by the ways.
  'tale-path-1': () => {
    const c = glade(61, 16);
    for (const d of [-1, 1]) c.tube([[96, 112], [96 + d * 4, 96], [96 + d * 34, 88], [96 + d * 56, 80]], 13, 4, SOIL, { tex: 1.2, grain: 3 });
    stamp(c, things.road, 96, 90, 0.5);
    for (const d of [-1, 1]) for (let i = 0; i < 3; i++) wisp(c, 96 + d * (22 + i * 14), 84 - i * 3);
    return c;
  },
  'tale-path-2': () => {
    const c = glade(67, 8);
    stamp(c, things.left, 52, 104, 0.8); stamp(c, things.right, 140, 104, 0.8);
    eyes(c, 52, 72, '#c060ff'); eyes(c, 140, 74, '#ff8a3a');
    return c;
  },
  // The reliquary: the mound it stands on, and the knock from inside.
  'tale-reliquary-1': () => {
    const c = glade(71, 40);
    c.ellipse(96, 100, 62, 22, SOIL, { tex: 1.1, grain: 4 });
    heap(c, 96, 96, 100, 20, 72);
    stamp(c, things.reliquary, 96, 86, 0.6);
    return c;
  },
  'tale-reliquary-2': () => {
    const c = glade(73, 46);
    stamp(c, things.reliquary, 96, 108, 0.92);
    for (const d of [-1, 1]) for (const k of [0, 1, 2]) c.line(96 + d * (38 + k * 5), 62 + k * 9, 96 + d * (48 + k * 7), 58 + k * 11, '#e0b8ff', 220);
    return c;
  },
  // Still water: the pool, the face in it, the glimmer below.
  'tale-water-1': () => {
    const c = glade(83, 40);
    stamp(c, things.pool, 96, 108, 0.9);
    return c;
  },
  'tale-water-2': () => {
    const c = glade(89, 60, 30);
    c.ellipse(96, 66, 84, 34, STONE, { tex: 0.9, grain: 4 });
    c.ellipse(96, 64, 72, 27, ramp('#04100c', '#082018', '#0e3428', '#1c5a44', '#4ae892'), { flat: 0.45, tex: 0.3 });
    // What looks back is not your face.
    skull(c, 96, 60, 3.4, ramp('#06301c', '#0e3428', '#1c5a44', '#2c7a58', '#4fa878'), '#c8ffe0');
    for (const [y, w] of [[50, 34], [70, 46], [80, 30]]) c.line(96 - w, y, 96 + w, y, '#4ae892', 90);
    return c;
  },
  'tale-water-3': () => {
    const c = glade(97, 60, 30);
    c.ellipse(96, 68, 88, 36, STONE, { tex: 0.9, grain: 4 });
    c.ellipse(96, 66, 76, 29, ramp('#04100c', '#082018', '#0e3428', '#1c5a44', '#4ae892'), { flat: 0.45, tex: 0.3 });
    for (let i = 0; i < 22; i++) { const x = 58 + noise(i, 98) * 76, y = 56 + noise(i, 99) * 24; c.ellipse(x, y, 3, 1.6, BRONZE, { bias: 0.2 }); if (i % 4 === 0) { c.glow(x, y, 6, '#ffd040', 0.8); c.dot(x, y, '#fff6c0'); } }
    for (let i = 0; i < 4; i++) c.tube([[128 + i * 6, 70], [124 + i * 5, 58], [118 + i * 5, 58], [114 + i * 5, 64]], 1.4, 0.8, BONE);
    return c;
  },
};
/** Raised, so that what a picture shows stands clear of the lines told below it. */
function raise(c, by = 18) {
  c.px.copyWithin(0, Math.round(by * c.S) * c.w * 4);
  fade(c, TH - by, TH, ['#080d09', '#040605'], 0, TW);
  for (let i = 0; i < 22; i++) tuft(c, noise(i, 911) * TW, TH - by + 3 + noise(i, 912) * (by - 4), i, '#2a3422');
  return c;
}
// The others are each first seen from a distance among the trees, then close before one.
['crone', 'cage', 'grave', 'cauldron', 'knight', 'dice', 'bonebell', 'lantern', 'raven', 'mushrooms', 'cart', 'mirror'].forEach((name, i) => {
  tales[`tale-${name}-1`] = () => {
    const c = glade(131 + i * 7, 30);
    stamp(c, things[name], i % 2 ? 112 : 82, 90, 0.48);
    return c;
  };
  tales[`tale-${name}-2`] = () => {
    const c = glade(137 + i * 11, 40);
    stamp(c, things[name], 96, 108, 0.92);
    return c;
  };
});
// The trader's stall seen from the way, before one is there.
tales['tale-trader'] = () => {
  const c = glade(409, 44);
  c.glow(96, 62, 46, '#ffb040', 0.22);
  c.poly([[74, 50], [118, 50], [118, 82], [74, 82]], ramp('#080504', '#140c08', '#22160e', '#301f14'), { round: 2, tex: 0.6 });
  c.poly([[89, 78], [91, 62], [96, 58], [101, 62], [103, 78]], ramp('#08060a', '#181020', '#261a30', '#382844', '#4c3a58'), { round: 5, tex: 0.8 });
  for (const d of [-1, 1]) { c.glow(96 + d * 2, 65, 3, '#ffd040', 0.9); c.dot(96 + d * 2, 65, '#fff0c0'); }
  c.poly([[68, 48], [96, 40], [124, 48], [122, 55], [113, 52], [104, 57], [96, 51], [88, 57], [79, 52], [70, 55]], RED, { round: 3, tex: 0.9 });
  c.poly([[72, 74], [120, 74], [118, 86], [74, 86]], HIDE, { round: 3, tex: 0.8 });
  for (const x of [72, 120]) { c.glow(x, 62, 11, '#ffb040', 0.6); c.ellipse(x, 62, 2, 3, WARM, { flat: 0.8 }); }
  for (const x of [80, 112]) candle(c, x, 74, 5);
  return c;
};
// The stage for what comes of a choice: the game puts the thing on it.
tales['tale-after'] = () => glade(311, 52);
for (const [name, paint] of Object.entries(tales)) save(name, raise(paint()), 1);

// ---- the shady trader and what hangs in their coat ----

const COAT = ramp('#07070a', '#14131a', '#23212c', '#34313f', '#4a4658');
const LINING = ramp('#14040a', '#2c0a14', '#46101e', '#621a28', '#7e2a34');
const STEEL = ramp('#14141c', '#3a3c4c', '#626678', '#9398aa', '#d8dcea');
/** A limb through two or three points, as the painter's curves of four want them. */
const limb = (c, [a, b, d], ...rest) => c.tube(d ? [a, b, b, d] : [a, a, b, b], ...rest);
/** Where the four wares hang in the open coat: the middle of each, and the line it hangs from. */
const HOOKS = [144, 190, 290, 336], HOOK = 120;

/** Each ware in a picture of its own, 32 wide and 52 high, hung by a loop at its top. */
const WARE_ART = {
  edge(c) {
    limb(c, [[16, 26], [16, 46]], 2.4, 2.6, HIDE, { tex: 0.8 }); c.ellipse(16, 48, 3.4, 2.4, BRONZE);
    c.poly([[9, 8], [25, 6], [27, 20], [22, 27], [12, 27], [10, 21], [13, 19], [9, 16]], STEEL, { round: 4, tex: 0.5 });
    c.line(24, 8, 25, 20, '#f0f4ff'); c.ellipse(21, 10, 1.6, 1.6, IRON); c.line(14, 26, 20, 26, '#c0962c');
  },
  skin(c) {
    c.ellipse(16, 27, 14, 15, IRON); c.ellipse(16, 27, 11.5, 12.5, HIDE, { tex: 0.8, grain: 3 });
    for (let a = 0; a < 8; a++) c.ellipse(16 + Math.cos(a / 8 * 6.283) * 12.6, 27 + Math.sin(a / 8 * 6.283) * 13.6, 1, 1, BRONZE);
    c.ellipse(16, 27, 4.6, 5, STEEL); c.line(7, 20, 13, 25, '#140c08'); c.line(19, 33, 25, 36, '#140c08');
  },
  heart(c) {
    c.line(16, 4, 9, 24, '#c0962c'); c.line(16, 4, 23, 24, '#c0962c');
    c.glow(16, 32, 16, '#ff4050', 0.45);
    c.poly([[16, 27], [20, 22], [26, 24], [26, 31], [16, 43], [6, 31], [6, 24], [12, 22]], RED, { round: 5 });
    c.poly([[15, 21], [17, 21], [17, 25], [15, 25]], BRONZE, { round: 1 }); c.dot(11, 27, '#ff9a90'); c.dot(10, 28, '#ff9a90'); c.line(16, 29, 16, 38, '#c0962c');
  },
  quick(c) {
    limb(c, [[16, 6], [16, 18]], 2, 2.2, COAT); c.ellipse(16, 5, 2.6, 2.6, BRONZE);
    c.poly([[8, 18], [24, 18], [22, 22], [10, 22]], BRONZE, { round: 2 });
    c.poly([[13, 22], [19, 22], [18, 38], [16, 49], [14, 38]], STEEL, { round: 3 }); c.line(16, 23, 16, 44, '#f0f4ff');
    c.ellipse(16, 20, 1.6, 1.6, ramp('#04100c', '#0e3428', '#1c5a44', '#4ae892'));
  },
  savage(c) {
    limb(c, [[8, 10], [13, 16], [18, 16], [22, 11]], 2, 2, HIDE, { tex: 0.7 });
    c.poly([[11, 16], [19, 16], [21, 44], [17, 49], [12, 44]], BONE, { round: 3, tex: 0.5 });
    c.poly([[19, 17], [22, 18], [24, 44], [21, 45]], STEEL, { round: 1 });
    for (let y = 19; y < 44; y += 4) c.poly([[22, y], [27, y + 2], [23, y + 4]], STEEL, { round: 1 });
    c.ellipse(14.5, 22, 1.2, 1.2, IRON); c.ellipse(15, 36, 1.2, 1.2, IRON); c.line(13, 40, 18, 41, '#86201e');
  },
  instinct(c) {
    c.line(16, 4, 16, 18, '#c0962c'); for (let y = 6; y < 18; y += 3) c.ellipse(16, y, 1.2, 1.6, BRONZE);
    c.ellipse(16, 30, 12, 12, BRONZE); c.ellipse(16, 30, 9, 9, ramp('#06141c', '#0e3a50', '#1c6478', '#4ab0c0', '#c8f8ff'), { flat: 0.3 });
    c.line(11, 24, 14, 22, '#ffffff'); c.line(14, 29, 19, 35, '#e8fcff'); c.line(17, 32, 22, 30, '#e8fcff');
    limb(c, [[26, 36], [29, 44], [27, 50]], 0.8, 0.8, HIDE);
  },
};
function ware(name) {
  const c = canvas(32, 52);
  c.line(16, 0, 16, 5, '#c4ba98'); c.line(13, 2, 19, 2, '#948a6e');
  WARE_ART[name](c);
  return c;
}

/** Lays a picture onto another, its top middle at (x, y). */
function hang(c, p, x, y) {
  const dx = Math.round(x * c.S - p.w / 2), dy = Math.round(y * c.S);
  for (let py = 0; py < p.h; py++) for (let px = 0; px < p.w; px++) {
    const from = (py * p.w + px) * 4, a = p.px[from + 3] / 255, tx = px + dx, ty = py + dy;
    if (!a || tx < 0 || ty < 0 || tx >= c.w || ty >= c.h) continue;
    const to = (ty * c.w + tx) * 4;
    for (let k = 0; k < 3; k++) c.px[to + k] = Math.round(p.px[from + k] * a + c.px[to + k] * (1 - a));
    c.px[to + 3] = 255;
  }
}

/** The figure in the long coat, standing on FLOOR + 24 at the middle; `open` holds the flaps wide. */
function shadyFigure(c, cx, open) {
  const foot = FLOOR + 24;
  c.ellipse(cx, foot, open ? 92 : 34, 6, ramp('#030304', '#050507', '#08080a'), { edge: false, alpha: 170 });
  for (const d of [-1, 1]) {
    limb(c, [[cx + d * 12, 170], [cx + d * 14, foot - 10]], 8, 6, ramp('#08070a', '#16121a', '#241e2a'), { tex: 0.6 });
    c.ellipse(cx + d * 18, foot - 5, 13, 7, HIDE, { tex: 0.5 });
  }
  if (open) {
    // The body between the flaps: a patched shirt and a belt hung with keys.
    c.poly([[cx - 24, 96], [cx + 24, 96], [cx + 20, 182], [cx - 20, 182]], ramp('#0c0a0a', '#1e1a18', '#322c26', '#48403a'), { round: 8, tex: 0.9, grain: 3 });
    c.poly([[cx - 22, 160], [cx + 22, 160], [cx + 21, 170], [cx - 21, 170]], HIDE, { round: 2 }); c.ellipse(cx, 165, 4, 4, BRONZE);
    for (const x of [-12, 11]) { c.line(cx + x, 170, cx + x, 180, '#c0962c'); c.ellipse(cx + x, 182, 2, 3, BRONZE); }
    for (const d of [-1, 1]) {
      // Each flap: the lining turned outward, hemmed by the coat's own cloth, and the arm that holds it.
      const at = (x) => cx + d * x;
      c.poly([[at(22), 88], [at(128), 98], [at(122), 214], [at(96), 204], [at(70), 220], [at(44), 208], [at(24), 222]], COAT, { round: 6, tex: 0.8, grain: 3 });
      c.poly([[at(26), 98], [at(119), 108], [at(114), 202], [at(94), 195], [at(70), 210], [at(46), 198], [at(28), 210]], LINING, { round: 10, tex: 0.9, grain: 4 });
      for (const x of [58, 92]) c.line(at(x), 104, at(x - 2), 196, '#2c0a14');
      c.line(at(36), HOOK, at(112), HOOK + 4, '#c0962c'); c.line(at(36), 172, at(112), 176, '#4a3418');
      limb(c, [[at(20), 92], [at(70), 90], [at(124), 100]], 10, 7, COAT, { tex: 0.7 });
      c.ellipse(at(128), 102, 7, 8, ramp('#140c08', '#3a2a20', '#66503c', '#8a7056'));
      for (let i = 0; i < 4; i++) c.line(at(126 - i), 98 + i * 3, at(120 - i), 99 + i * 3, '#1a100a');
    }
  } else {
    c.poly([[cx - 24, 92], [cx + 24, 92], [cx + 38, 204], [cx + 14, 210], [cx, 200], [cx - 14, 210], [cx - 38, 204]], COAT, { round: 14, tex: 0.9, grain: 3 });
    c.line(cx + 3, 104, cx + 6, 198, '#050508');
    for (let y = 118; y < 180; y += 20) c.ellipse(cx + 9, y, 2, 2, BRONZE);
    for (const d of [-1, 1]) limb(c, [[cx + d * 22, 98], [cx + d * 30, 132], [cx + d * 14, 146]], 8, 5, COAT, { tex: 0.7 });
  }
  // The head: collar turned up, a wide hat pulled low, and under it only a grin and two glints.
  c.ellipse(cx, 80, 15, 17, ramp('#040406', '#0a0a0e', '#12121a'));
  for (const d of [-1, 1]) c.poly([[cx + d * 4, 98], [cx + d * 27, 70], [cx + d * 26, 96], [cx + d * 14, 106]], COAT, { round: 4, tex: 0.7 });
  for (const d of [-1, 1]) { c.glow(cx + d * 6, 77, 7, '#ffd040', 0.8); c.dot(cx + d * 6, 77, '#fff0c0'); c.dot(cx + d * 6 + 1, 77, '#ffd040'); }
  c.line(cx - 7, 87, cx + 8, 85, '#948a6e'); for (let x = -5; x < 8; x += 3) c.line(cx + x, 85, cx + x, 88, '#140c08'); c.dot(cx + 3, 86, '#ffe070');
  c.poly([[cx - 38, 69], [cx - 16, 62], [cx + 16, 62], [cx + 38, 67], [cx + 24, 74], [cx, 70], [cx - 24, 75]], COAT, { round: 4, tex: 0.6 });
  c.poly([[cx - 17, 63], [cx - 13, 43], [cx - 2, 47], [cx + 12, 42], [cx + 18, 63]], COAT, { round: 7, tex: 0.7 });
  c.poly([[cx - 17, 58], [cx + 17, 57], [cx + 18, 63], [cx - 17, 64]], LINING, { round: 2 });
}

/** A nook off the way, between a broken wall and a dead tree. */
function shadyScene() {
  const c = canvas();
  fade(c, 0, H, ['#030308', '#0a0a16', '#161826', '#100e12', '#050505']);
  for (let i = 0; i < 50; i++) c.dot(noise(i, 551) * W, noise(i, 552) * 90, noise(i, 553) > 0.7 ? '#c8d8f4' : '#46506c');
  c.glow(66, 44, 44, '#a8c0e8', 0.3); c.ellipse(66, 44, 15, 15, ramp('#4a5878', '#8a9ab8', '#c8d4e8', '#f0f4ff'), { flat: 0.4 });
  deadTree(c, 428, FLOOR + 8, 150, 9, ramp('#0a0807', '#16100a', '#221a10', '#322616'));
  // The wall behind them: worn blocks, fallen away at the top.
  for (let row = 0, y = FLOOR - 16; row < 8; row++, y -= 18) for (let x = 100 + (row % 2) * 14; x < 372; x += 29) {
    if (row > 3 && noise(x, row * 7) < (row - 3) * 0.22) continue;
    c.poly([[x, y], [x + 27, y + 1], [x + 26, y + 16], [x + 1, y + 15]], STONE, { round: 3, tex: 0.9, grain: 3, bias: noise(x, row) * 0.14 - 0.14 });
  }
  cobweb(c, 108, 92, 26, 1, 1); cobweb(c, 364, 108, 22, -1, 1);
  fade(c, FLOOR, H, ['#201e1e', '#121112', '#060606']);
  pebbles(c, FLOOR + 2, H, 150, 554);
  for (let i = 0; i < 26; i++) tuft(c, noise(i, 555) * W, FLOOR + 6 + noise(i, 556) * 44, i);
  for (const x of [102, 378]) { c.glow(x, FLOOR, 34, '#ffb040', 0.3); candle(c, x, FLOOR + 22, 12); candle(c, x + (x < 240 ? 9 : -9), FLOOR + 22, 7); }
  heap(c, 40, FLOOR + 24, 92, 30, 557); heap(c, 440, FLOOR + 22, 100, 34, 558);
  return c;
}
function shady() {
  const c = shadyScene();
  shadyFigure(c, 240, true);
  return c;
}
/** As the tale shows it: with the wares in the coat. */
function shadyShown() {
  const c = shady();
  ['edge', 'skin', 'heart', 'quick'].forEach((name, i) => hang(c, ware(name), HOOKS[i], HOOK));
  return c;
}
function shadyClosed() {
  const c = shadyScene();
  shadyFigure(c, 240, false);
  return c;
}
save('shady', shady()); save('tale-shady', shadyClosed()); save('tale-shady-open', shadyShown());

// The same figure has followed down into the Festering Deep, and set up between rocks and mushrooms.
function deepNook() {
  const c = canvas();
  fade(c, 0, H, ['#05040a', '#100c18', '#1c2018', '#14101a', '#060509']);
  const ROCK = ramp('#07040c', '#100a18', '#1a1126', '#271a36', '#382648'), CAP = ramp('#1a0620', '#380e40', '#5c1c5e', '#86307a', '#b85494');
  const STEM = ramp('#1c1420', '#3a2c38', '#5c4a50', '#86736a', '#b4a488');
  for (let i = 0; i < 44; i++) c.ellipse(noise(i, 561) < 0.5 ? noise(i, 562) * 130 : 350 + noise(i, 562) * 130, noise(i, 563) * FLOOR, 26 + noise(i, 564) * 26, 20 + noise(i, 565) * 18, ROCK, { tex: 1.2, grain: 4, seed: i });
  for (let i = 1; i <= 8; i++) c.glow(240, 150, 20 * i, '#b8e838', 0.022);
  fade(c, FLOOR, H, ['#2a2030', '#18121e', '#08060c']);
  pebbles(c, FLOOR + 2, H, 150, 566);
  for (const [x, base, high, wide] of [[44, FLOOR + 14, 90, 70], [84, FLOOR + 24, 40, 32], [438, FLOOR + 10, 118, 84], [398, FLOOR + 28, 34, 30]]) {
    c.tube([[x, base], [x - 4, base - high * 0.4], [x + 3, base - high * 0.7], [x, base - high]], wide * 0.11, wide * 0.08, STEM, { tex: 0.8 });
    c.glow(x, base - high, wide * 0.7, '#b8e838', 0.25);
    c.poly([...Array.from({ length: 13 }, (_, i) => [x + Math.cos(Math.PI + (i / 12) * Math.PI) * wide / 2, base - high + Math.sin(Math.PI + (i / 12) * Math.PI) * wide * 0.34]), [x, base - high + wide * 0.08]], CAP, { round: wide * 0.14, tex: 0.8, grain: 3, seed: x });
  }
  for (const x of [102, 378]) { c.glow(x, FLOOR, 34, '#ffb040', 0.3); candle(c, x, FLOOR + 22, 12); candle(c, x + (x < 240 ? 9 : -9), FLOOR + 22, 7); }
  for (let i = 0; i < 40; i++) { const x = noise(i, 567) * W, y = noise(i, 568) * FLOOR; c.glow(x, y, 4, '#b8e838', 0.5); c.dot(x, y, '#f0ffa8'); }
  return c;
}
const deepFigure = (open, wares) => {
  const c = deepNook();
  shadyFigure(c, 240, open);
  if (wares) ['edge', 'skin', 'heart', 'quick'].forEach((name, i) => hang(c, ware(name), HOOKS[i], HOOK));
  return c;
};
for (const [name, c] of [['deepshady', deepFigure(true)], ['tale-deepshady', deepFigure(false)], ['tale-deepshady-open', deepFigure(true, true)]])
  writeFileSync(new URL(`../../src/assets/raids/festering/${name}.png`, import.meta.url), png(c.w, c.h, c.px));
// And up into the Chained Abyss, on a rock of their own among the chains.
function abyssNook() {
  const c = canvas();
  fade(c, 0, H, ['#02020a', '#0a0820', '#181044', '#2a1660', '#12082c', '#020106']);
  const ROCK = ramp('#04040c', '#0c0c1c', '#161830', '#232848', '#343c66'), IRON = ramp('#050508', '#121218', '#22222e', '#3a3a4c', '#62627a');
  for (let i = 0; i < 180; i++) c.dot(noise(i, 571) * W, noise(i, 572) * H, noise(i, 573) > 0.8 ? '#e8c8ff' : '#6a68a8');
  for (let i = 1; i <= 8; i++) c.glow(240, 120, 22 * i, '#6a18c0', 0.05);
  for (const [x, y0, y1] of [[40, -10, 214], [86, -10, 120], [404, -10, 150], [452, -10, 214]]) for (let y = y0; y < y1; y += 13) c.ellipse(x, y, (y / 13) % 2 ? 2.5 : 5, 9, IRON);
  c.poly([[20, FLOOR - 2], [460, FLOOR - 2], [430, H + 10], [50, H + 10]], ROCK, { round: 8, tex: 1.2, grain: 5 });
  c.line(20, FLOOR - 2, 460, FLOOR - 2, '#6a6ab0');
  pebbles(c, FLOOR + 2, H, 90, 574);
  for (const x of [102, 378]) { c.glow(x, FLOOR, 34, '#ffb040', 0.3); candle(c, x, FLOOR + 22, 12); candle(c, x + (x < 240 ? 9 : -9), FLOOR + 22, 7); }
  for (let i = 0; i < 44; i++) { const x = noise(i, 575) * W, y = noise(i, 576) * FLOOR; c.glow(x, y, 3, i % 3 ? '#a850ff' : '#ff7a14', 0.5); }
  return c;
}
const abyssFigure = (open, wares) => {
  const c = abyssNook();
  shadyFigure(c, 240, open);
  if (wares) ['edge', 'skin', 'heart', 'quick'].forEach((name, i) => hang(c, ware(name), HOOKS[i], HOOK));
  return c;
};
for (const [name, c] of [['abyssshady', abyssFigure(true)], ['tale-abyssshady', abyssFigure(false)], ['tale-abyssshady-open', abyssFigure(true, true)]])
  writeFileSync(new URL(`../../src/assets/raids/abyss/${name}.png`, import.meta.url), png(c.w, c.h, c.px));
for (const name of Object.keys(WARE_ART)) save(`ware-${name}`, ware(name), 6);

/** A bundle of grave sage, tied with a red cord, one end already smouldering. */
function sage() {
  const c = canvas(48, 44);
  const LEAF = ramp('#101a14', '#24382a', '#3c5a44', '#62866a', '#9cbc9a');
  for (let i = 0; i < 26; i++) {
    const x = 8 + noise(i, 661) * 32, y = 6 + noise(i, 662) * 18;
    c.tube([[24, 34], [24, 34], [x, y], [x, y]], 0.8, 0.6, HIDE);
    c.ellipse(x, y, 2.6 + noise(i, 663) * 1.6, 4.6, LEAF, { tex: 0.6 });
  }
  for (const d of [-4, 0, 4]) c.tube([[24, 30], [24, 30], [24 + d, 43], [24 + d, 43]], 1.6, 1.2, HIDE, { tex: 0.7 });
  c.poly([[18, 29], [30, 29], [29, 34], [19, 34]], RED, { round: 2 }); c.line(28, 34, 33, 40, '#86201e');
  for (const [x, y] of [[13, 9], [34, 7], [22, 5]]) { c.glow(x, y, 6, '#ff9a30', 0.8); c.dot(x, y, '#ffe0a0'); }
  return c;
}
save('sage', sage(), 6);

save('sky', sky()); save('ground', ground()); save('far', far(), 4);
save('gate', gateWall()); save('door', door()); save('cracks', cracks()); save('beyond', beyond());
save('wood', wood()); save('woodmid', woodmid()); save('woodground', woodground());
save('splash', splash(), 2);
save('camp', camp()); save('shop', shop()); save('mouth', mouth(), 6);
for (const [name, c] of Object.entries(things)) save(name, c, 3);
for (const [name, colors] of Object.entries(BREWS)) save(`flask-${name}`, flask(colors), 4);
save('flask-key', rustedKey(), 4);
save('greenfire', fire(FIRE, 40, 52), 4); save('campfire', fire(WARM, 56, 68), 4);
// One plain pixel each, not a finer canvas: a single design pixel would fill only part of that.
const black = new Fine(1, 1, 1);
black.set(0, 0, [0, 0, 0]);
save('shade', black);

// The gatekeeper's three blows, as they land. A bell as large as a house:
const fallen = canvas(170, 180);
fallen.ellipse(85, 14, 16, 13, IRON);
fallen.poly([[58, 20], [112, 20], [128, 52], [132, 104], [162, 150], [8, 150], [38, 104], [42, 52]], BRONZE, { round: 36, tex: 0.5, grain: 4 });
fallen.ellipse(85, 152, 80, 14, BRONZE, { bias: 0.12 });
fallen.ellipse(85, 156, 62, 8, IRON);
fallen.ellipse(85, 168, 13, 11, IRON);
for (const y of [58, 104, 128]) fallen.line(42 - (y - 52) * 0.3, y, 128 + (y - 52) * 0.3, y, '#1a1002', 200);
skull(fallen, 85, 82, 3.4, BONE, GREEN);
crack(fallen, 60, 30, 44, 1.3, 11, '#1a1002', '#dcb848');
crack(fallen, 118, 74, 36, 2.1, 12, '#1a1002', '#dcb848');
save('smite-bell', fallen);
// bone thorns that break out of the whole floor:
const thorns = canvas(480, 130);
for (let i = 0; i < 26; i++) {
  const x = 6 + i * 18.6 + (noise(i, 71) - 0.5) * 12, h = 46 + noise(i, 72) * 76, lean = (noise(i, 73) - 0.5) * 30;
  thorns.tube([[x, 134], [x + lean * 0.2, 130 - h * 0.45], [x + lean * 0.6, 130 - h * 0.75], [x + lean, 130 - h]], 8 + noise(i, 74) * 4, 0.6, BONE, { tex: 0.5 });
  if (i % 3 === 0) skull(thorns, x + 7, 118, 1.6, BONE, GREEN);
}
save('smite-spikes', thorns);
// and the face of death itself, rushing at whoever looks.
const death = canvas(160, 180);
death.glow(80, 80, 78, '#4ae892', 0.55);
// Wisps of it trail away in waves.
for (let i = 0; i < 12; i++) {
  const a = (i / 12) * Math.PI * 2 + 0.2, reach = 56 + noise(i, 75) * 22, sway = i % 2 ? 16 : -16;
  const at = (far, off) => [80 + Math.cos(a) * far - Math.sin(a) * off, 82 + Math.sin(a) * far + Math.cos(a) * off];
  death.tube([at(30, 0), at(reach * 0.7, sway), at(reach * 0.95, -sway), at(reach + 14, sway * 0.3)], 6, 0.4, FIRE, { tex: 0.7 });
}
skull(death, 80, 66, 9.6, BONE, '#ff2a30');
for (const d of [-1, 1]) { death.ellipse(80 + d * 19, 70, 13, 12, IRON); death.glow(80 + d * 19, 70, 17, '#ff2a30', 1); death.ellipse(80 + d * 19, 70, 4, 4, ramp('#8a0810', '#ff2a30', '#ffe8c0'), { flat: 0.9, edge: false }); }
death.poly([[58, 122], [102, 122], [96, 164], [64, 164]], IRON, { round: 8 });
for (let x = 62; x < 100; x += 8) { spike(death, x, 122, 90, 12, 3, BONE); spike(death, x + 4, 164, 270, 11, 3, BONE); }
save('smite-death', death);
// What a perfect answer puts in their way: a golden ward over the hero, and the stroke of the blade.
const ward = canvas(150, 92);
for (let y = 0; y < ward.h; y++) for (let x = 0; x < ward.w; x++) {
  const d = Math.hypot((x / ward.w) * 2 - 1, (ward.h - y) / ward.h);
  if (d > 1) continue;
  const rim = d > 0.93 ? 235 : d > 0.86 ? 150 : d > 0.7 ? 70 : 34;
  ward.set(x, y, rgb(d > 0.96 ? '#fffbe0' : d > 0.86 ? '#ffd45a' : '#e8a020'), rim);
}
for (const a of [0.35, 0.95, 1.57, 2.19, 2.79]) ward.line(100, 120, 100 + Math.cos(a) * 92, 120 - Math.sin(a) * 112, '#fff0a8', 110);
save('smite-ward', ward);
const slash = canvas(420, 40);
slash.poly([[0, 24], [120, 14], [260, 10], [420, 16], [260, 24], [120, 28]], ramp('#8a5a08', '#e8a020', '#ffd45a', '#fff0a8', '#ffffff'), { flat: 0.9, edge: false });
slash.line(30, 22, 400, 16, '#ffffff');
slash.glow(300, 18, 20, '#fff0a8', 0.7);
save('smite-slash', slash);
const white = new Fine(1, 1, 1);
white.set(0, 0, [255, 255, 255]);
save('flash', white);
// The wave that runs out from a gatekeeper as it changes: a ring, hot inside.
const wave_ = canvas(128, 128);
for (let y = 0; y < wave_.h; y++) for (let x = 0; x < wave_.w; x++) {
  const d = Math.hypot(x - wave_.w / 2 + 0.5, y - wave_.h / 2 + 0.5) / (wave_.w / 2);
  if (d > 1 || d < 0.6) continue;
  const a = Math.round(((d - 0.6) / 0.4) * 5) / 5;
  if (a > 0) wave_.set(x, y, rgb(d > 0.92 ? '#fff6e0' : '#ffb070'), Math.round(a * 230));
}
save('ring', wave_);
save('ash', ash(80, 3, 1)); save('ashnear', ash(34, 11, 2)); save('rage', rage());
