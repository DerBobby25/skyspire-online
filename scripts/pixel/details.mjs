// The finer things of the scenery: what is set into the walls, what stands beside the gates, what lies on the floors
// and what fills the views. scenery.mjs calls these.
import { noise } from '../../src/ui/biomes.ts';
import { crystal, flame, gear, ramp, spike, wave } from './lib.mjs';

const FIRE = ramp('#5a0e02', '#c43806', '#ff8c1a', '#ffc238', '#fff09a');
const BONE = ramp('#221a10', '#6c604a', '#948668', '#bcae8a', '#dccfa8');
const IRON = ramp('#08090c', '#1c2028', '#30384a', '#4a5468', '#6c788c');
const GOLD = ramp('#2a1800', '#6a4606', '#a87810', '#d4a42c', '#ffe080');
const WOOD = ramp('#100a04', '#2c1c0c', '#48301a', '#664628', '#88643c');
const LEAF = ramp('#06140a', '#12301a', '#1e4a26', '#2c6b3c', '#46904c');
const MOSSY = ramp('#0c140e', '#1e2c22', '#2c4030', '#3e5640', '#587254');
const ROCK = ramp('#0c0806', '#1e1610', '#30241a', '#443426', '#5e4a36');
const ICE = ramp('#0c2448', '#1c5080', '#3478a8', '#5ca8d0', '#c8f0ff');
const BLACK = ramp('#04020a', '#0e0806', '#1a100e', '#281a16', '#40281e');
const SEA = ramp('#041416', '#0e2e30', '#1a4a48', '#2a6a64', '#449086');
const SAND = ramp('#221408', '#5c4018', '#846024', '#aa8234', '#d0a850');
const WINE = ramp('#14040a', '#38101c', '#56182a', '#7a243c', '#a43c54');
const CLOTH = ramp('#1a0208', '#4a0616', '#741028', '#9c1c38', '#c83a54');
const VOID = ramp('#04020a', '#120a28', '#1e1244', '#2e1e64', '#48328c');
const DARK = ramp('#020203', '#050406', '#0c0a0e');

// ------------------------------------------------------------------------------------------------- shared pieces

const box = (c, x0, y0, x1, y1, colors, opts = {}) => c.poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], colors, { round: 4, tex: 0.4, ...opts });
/** An arched hollow in a wall with a rim of the same stone. */
const niche = (c, x, y, w, h, colors) => {
  const arch = (dw, dh) => [[x - w - dw, y], [x - w - dw, y - h + w], ...Array.from({ length: 9 }, (_, i) => [x + Math.cos(Math.PI + (i / 8) * Math.PI) * (w + dw), y - h + w + Math.sin(Math.PI + (i / 8) * Math.PI) * (w + dh)]), [x + w + dw, y - h + w], [x + w + dw, y]];
  c.poly(arch(5, 5), colors, { round: 6, tex: 0.6, grain: 3 });
  c.poly(arch(0, 0), DARK, { flat: 0.35, edge: false });
  box(c, x - w - 8, y - 2, x + w + 8, y + 5, colors);
};
const torch = (c, x, y, f = 0, colors = FIRE, light = '#ff8c2a') => {
  c.glow(x, y - 10, 30, light, 0.28);
  c.poly([[x - 3, y], [x + 3, y], [x + 2, y + 16], [x - 2, y + 16]], WOOD, { round: 2 });
  box(c, x - 5, y - 2, x + 5, y + 2, IRON, { round: 2, tex: 0 });
  flame(c, x, y - 1, 4.5, 17, f, x, colors);
  flame(c, x, y - 1, 2.4, 9, f, x + 2, ramp('#ff8c1a', '#ffd04a', '#ffe880', '#fffbe0'));
};
const chain = (c, x, y0, y1, colors = IRON) => { for (let y = y0, i = 0; y < y1; y += 6, i++) c.ellipse(x, y, i % 2 ? 1.2 : 2.8, 4.2, colors, { tex: 0 }); };
const vine = (c, x, y, len, colors = LEAF, seed = 0) => {
  c.tube([[x, y], [x + 6, y + len * 0.3], [x - 7, y + len * 0.65], [x + 2, y + len]], 1.6, 0.7, colors);
  for (let k = 6; k < len; k += 7) c.ellipse(x + Math.sin((k / len) * 6 + seed) * 4 + (k % 2 ? 3 : -3), y + k, 3.2, 2, colors, { angle: k % 2 ? 35 : -35 });
};
const skull = (c, x, y, s = 1) => {
  c.poly([[x - 4 * s, y], [x + 4 * s, y], [x + 3 * s, y + 6 * s], [x - 3 * s, y + 6 * s]], BONE, { round: 2, tex: 0 });
  c.ellipse(x, y - 2 * s, 6 * s, 5.5 * s, BONE, { tex: 0.2 });
  for (const d of [-1, 1]) c.ellipse(x + d * 2.6 * s, y - s, 1.7 * s, 1.9 * s, DARK, { edge: false });
  c.line(x, y + 2 * s, x, y + 3 * s, '#1c140c');
};
const web = (c, x, y, r, dir) => {
  const spokes = [0, 22, 45, 68, 90].map((a) => [x + dir * Math.cos(a / 57.3) * r, y + Math.sin(a / 57.3) * r]);
  for (const [u, v] of spokes) c.line(x, y, u, v, '#8a8c98', 120);
  for (let k = 0.3; k < 1; k += 0.22) spokes.slice(1).forEach(([u, v], i) => { const [a, b] = spokes[i]; c.line(x + (a - x) * k, y + (b - y) * k, x + (u - x) * k, y + (v - y) * k, '#8a8c98', 100); });
};
const mushroom = (c, x, y, s, cap, glow) => {
  if (glow) c.glow(x, y - 7 * s, 16 * s, glow, 0.35);
  c.tube([[x, y], [x - s, y - 3 * s], [x + s, y - 5 * s], [x, y - 8 * s]], 2 * s, 1.5 * s, BONE);
  c.poly([[x - 6 * s, y - 7 * s], [x - 3 * s, y - 12 * s], [x + 3 * s, y - 12 * s], [x + 6 * s, y - 7 * s]], cap, { round: 3 });
};
const bush = (c, x, y, s, colors = LEAF) => { for (const [dx, dy, r] of [[-9, -3, 7], [0, -8, 9], [10, -4, 7], [-2, -2, 8], [6, -1, 6]]) c.ellipse(x + dx * s, y + dy * s, r * s, r * s * 0.8, colors, { tex: 0.9, grain: 2, seed: x + dx }); };
const rubble = (c, x, y, s, colors) => { for (const [dx, dy, r] of [[-12, 0, 7], [3, -3, 10], [14, 1, 6], [-3, 3, 5]]) c.poly([[x + (dx - r) * s, y + dy * s], [x + (dx - r / 3) * s, y + (dy - r) * s], [x + (dx + r / 2) * s, y + (dy - r * 0.8) * s], [x + (dx + r) * s, y + dy * s]], colors, { round: 4, tex: 0.9, grain: 3 }); };
const shards = (c, x, y, s, colors, glow) => {
  c.glow(x, y - 10 * s, 22 * s, glow, 0.3);
  for (const [a, len, w, dx] of [[272, 30, 6, 0], [243, 19, 4.5, -7], [301, 22, 4.5, 7], [212, 12, 3, -11], [325, 14, 3, 11]]) crystal(c, x + dx * s, y, a, len * s, w * s, colors);
};
const urn = (c, x, y, s, colors) => {
  c.poly([[x - 5 * s, y - 22 * s], [x + 5 * s, y - 22 * s], [x + 4 * s, y - 18 * s], [x + 11 * s, y - 11 * s], [x + 6 * s, y], [x - 6 * s, y], [x - 11 * s, y - 11 * s], [x - 4 * s, y - 18 * s]], colors, { round: 6, tex: 0.3 });
  box(c, x - 7 * s, y - 25 * s, x + 7 * s, y - 21 * s, colors, { round: 2 });
  c.line(x - 9 * s, y - 11 * s, x + 9 * s, y - 11 * s, '#ffe080', 180);
};
const banner = (c, x, y, w, h, cloth, emblem) => {
  box(c, x - w - 4, y - 4, x + w + 4, y, GOLD, { round: 2 });
  c.poly([[x - w, y], [x + w, y], [x + w, y + h], [x, y + h - 9], [x - w, y + h]], cloth, { round: 6, tex: 0.3 });
  c.line(x - w + 2, y + 1, x - w + 2, y + h - 3, '#d4a42c', 200); c.line(x + w - 2, y + 1, x + w - 2, y + h - 3, '#d4a42c', 200);
  emblem?.(x, y + h * 0.42);
};

// ------------------------------------------------------------------------------------------------- walls

/** Single things set into a wall tile of 384 by 384, so that it does not look stamped. */
export function wallDetails(c, theme) {
  if (theme === 0) {
    for (const [x, y] of [[352, 132], [150, 318]]) {
      niche(c, x, y, 17, 52, MOSSY);
      c.poly([[x - 9, y], [x - 10, y - 16], [x - 6, y - 30], [x + 6, y - 30], [x + 10, y - 16], [x + 9, y]], MOSSY, { round: 7, tex: 0.8 });
      for (const d of [-4, 4]) { c.dot(x + d, y - 22, '#c8ffa0'); c.glow(x + d, y - 22, 4, '#9cff5a', 0.4); }
      vine(c, x - 20, y - 66, 46, LEAF, 1); vine(c, x + 18, y - 62, 30, LEAF, 3);
    }
    for (const [x, y] of [[46, 40], [250, 190], [330, 300], [92, 204]]) { for (let i = 0; i < 4; i++) vine(c, x + i * 11 - 16, y + noise(i, x) * 10, 20 + noise(i, y) * 46, LEAF, i); for (let i = 0; i < 9; i++) c.ellipse(x - 22 + i * 5.5, y + (noise(i, y) - 0.5) * 6, 5, 3, LEAF, { angle: noise(i, x) * 180 }); }
    for (const [x, y] of [[230, 70], [60, 340], [300, 214]]) { c.tube([[x, y], [x + 26, y - 6], [x + 22, y + 24], [x + 48, y + 40]], 2.2, 0.5, WOOD, { tex: 0.7 }); c.tube([[x + 22, y + 6], [x + 34, y + 10], [x + 44, y + 4], [x + 52, y + 12]], 1.2, 0.5, WOOD); c.tube([[x + 25, y + 26], [x + 16, y + 36], [x + 20, y + 46], [x + 12, y + 54]], 1.2, 0.5, WOOD); }
  } else if (theme === 1) {
    for (const [x, y, g, col] of [[340, 128, '#40d0f0', ramp('#0c2030', '#1c4c68', '#2c7890', '#54b0c0', '#c0f4f8')], [70, 300, '#a878ff', ramp('#1a0a30', '#3c2468', '#5c3c90', '#8c64c0', '#d8c0ff')], [216, 214, '#ffb040', ramp('#2a1402', '#5c3406', '#8a5410', '#c08420', '#ffd870')]]) { shards(c, x, y, 1, col, g); rubble(c, x, y + 4, 0.8, ROCK); }
    // Fossils in the rock.
    for (const [x, y] of [[112, 108], [300, 330]]) { let px = x, py = y; for (let a = 0; a < 700; a += 12) { const r = 3 + a / 40, u = x + Math.cos(a / 57.3) * r, v = y + Math.sin(a / 57.3) * r; c.line(px, py, u, v, '#8a7a60', 190); if (a > 200 && a % 36 === 0) c.line(u, v, x + Math.cos(a / 57.3) * (r - 4), y + Math.sin(a / 57.3) * (r - 4), '#8a7a60', 190); px = u; py = v; } }
    // Timber that holds up the roof, with a lantern.
    for (const x of [20, 250]) { box(c, x, 14, x + 9, 130, WOOD, { tex: 0.7 }); box(c, x + 66, 14, x + 75, 130, WOOD, { tex: 0.7 }); box(c, x - 6, 10, x + 81, 20, WOOD, { tex: 0.7 }); chain(c, x + 38, 22, 44); c.glow(x + 38, 52, 30, '#ffb040', 0.3); box(c, x + 32, 46, x + 44, 60, IRON); box(c, x + 34, 49, x + 42, 57, FIRE, { flat: 0.95, tex: 0 }); }
    web(c, 6, 140, 30, 1); web(c, 378, 236, 34, -1);
  } else if (theme === 2) {
    for (const [x, y] of [[344, 140], [110, 330]]) {
      niche(c, x, y, 22, 74, ICE);
      c.glow(x, y - 34, 28, '#80d8ff', 0.3);
      // Someone who waited too long.
      c.ellipse(x, y - 42, 6, 7, ramp('#0a1830', '#1c3458', '#2c4c78')); c.poly([[x - 9, y - 34], [x + 9, y - 34], [x + 13, y - 2], [x - 13, y - 2]], ramp('#0a1830', '#142848', '#223c64'), { round: 8 });
      c.line(x - 14, y - 58, x + 6, y - 30, '#c8f0ff', 110); c.line(x - 8, y - 62, x + 14, y - 34, '#c8f0ff', 70);
    }
    for (const [x, y, w] of [[60, 96, 44], [210, 200, 56], [300, 290, 40], [40, 258, 30]]) {
      box(c, x - w, y, x + w, y + 6, ICE);
      c.ellipse(x, y, w, 5, ramp('#5c8cb0', '#b4d4ec', '#e8f6ff', '#ffffff'), { tex: 0.3 });
      for (let i = -w + 4; i < w; i += 8) spike(c, x + i, y + 4, 90, 6 + noise(i, x) * 18, 2.6, ICE);
    }
    for (const [x, y] of [[180, 70], [346, 230], [44, 176]]) for (let a = 0; a < 360; a += 60) { const u = x + Math.cos(a / 57.3) * 17, v = y + Math.sin(a / 57.3) * 17; c.line(x, y, u, v, '#8cc8e8', 170); for (const t of [-40, 40]) c.line(x + (u - x) * 0.6, y + (v - y) * 0.6, x + (u - x) * 0.6 + Math.cos((a + t) / 57.3) * 6, y + (v - y) * 0.6 + Math.sin((a + t) / 57.3) * 6, '#8cc8e8', 170); }
  } else if (theme === 3) {
    for (const [x, y] of [[344, 100], [96, 286]]) {
      // A carved head that spits fire from the mountain.
      c.poly([[x - 26, y - 20], [x - 12, y - 30], [x + 12, y - 30], [x + 26, y - 20], [x + 18, y + 14], [x, y + 24], [x - 18, y + 14]], BLACK, { round: 10, tex: 0.6 });
      for (const d of [-1, 1]) { c.tube([[x + d * 18, y - 24], [x + d * 34, y - 30], [x + d * 36, y - 44], [x + d * 28, y - 52]], 5, 0.8, BLACK); c.glow(x + d * 10, y - 12, 7, '#ff7010', 0.7); c.poly([[x + d * 4, y - 10], [x + d * 16, y - 17], [x + d * 14, y - 9]], FIRE, { edge: false, flat: 0.9 }); }
      c.ellipse(x, y + 7, 11, 8, DARK, { flat: 0.3 });
      for (const d of [-7, -2, 3]) { spike(c, x + d + 2, y, 90, 6, 2.4, BONE); }
      c.glow(x, y + 14, 16, '#ff7010', 0.45);
      c.tube([[x, y + 12], [x, y + 30], [x - 2, y + 54], [x + 1, y + 84]], 5.5, 3, FIRE, { tex: 0.8, grain: 4 });
    }
    for (const x of [26, 200, 232]) { chain(c, x, 10 + (x % 40), 110 + (x % 60)); skull(c, x, 118 + (x % 60)); }
    for (const [x, y] of [[250, 236], [40, 80]]) { box(c, x - 24, y - 16, x + 24, y + 16, IRON); box(c, x - 19, y - 11, x + 19, y + 11, FIRE, { flat: 0.55, tex: 0.5, edge: false }); c.glow(x, y, 34, '#ff6010', 0.3); for (let i = -18; i <= 18; i += 7) box(c, x + i - 1.5, y - 14, x + i + 1.5, y + 14, IRON, { round: 1, tex: 0 }); }
  } else if (theme === 4) {
    for (const [x, y] of [[346, 104], [130, 296]]) {
      c.ellipse(x, y, 25, 25, SEA, { tex: 0.5 });
      c.ellipse(x, y, 17, 17, ramp('#020c10', '#041c24', '#0a3440', '#147078'), { flat: 0.4 });
      c.glow(x, y, 20, '#40e0d0', 0.3);
      for (let a = 22; a < 360; a += 45) c.ellipse(x + Math.cos(a / 57.3) * 21, y + Math.sin(a / 57.3) * 21, 2.2, 2.2, GOLD);
      c.line(x - 10, y - 4, x - 3, y - 11, '#c8fff4', 160);
    }
    for (const [x, y] of [[62, 130], [300, 242]]) {
      chain(c, x, y - 66, y - 34, SEA);
      c.tube([[x, y - 36], [x, y - 12], [x, y], [x, y + 16]], 3.6, 3.6, IRON);
      c.tube([[x - 20, y], [x - 16, y + 22], [x + 16, y + 22], [x + 20, y]], 3.6, 3.6, IRON);
      for (const d of [-1, 1]) spike(c, x + d * 20, y + 2, 270 - d * 20, 9, 4.5, IRON);
      box(c, x - 12, y - 28, x + 12, y - 22, IRON); c.ellipse(x, y - 39, 5, 5, IRON);
    }
    for (const [x, y] of [[210, 150], [30, 320], [350, 358], [180, 40]]) for (const a of [210, 240, 270, 300, 330]) c.tube([[x, y], [x + Math.cos(a / 57.3) * 8, y - 8], [x + Math.cos(a / 57.3) * 16, y - 12], [x + Math.cos(a / 57.3) * 18, y - 22]], 3.4, 1.4, x % 2 ? ramp('#200810', '#5c2438', '#8a3c54', '#b86074', '#e09098') : ramp('#201004', '#5c3814', '#8a5820', '#b87c30', '#e0a850'));
    for (const [x, y] of [[96, 36], [262, 290], [236, 66]]) for (let i = 0; i < 3; i++) vine(c, x + i * 12, y, 40 + noise(i, x) * 40, ramp('#04201a', '#0c342a', '#144c3a', '#1c6448', '#2f8a63'), i);
  } else if (theme === 5) {
    const FAR = ramp('#1c1640', '#261e52', '#302866', '#3c327a', '#4c4090'), CLOUD = ramp('#1e1848', '#2a2260', '#362c74', '#443888', '#58489c');
    for (const [x, y, s] of [[340, 96, 1], [96, 262, 1.3], [230, 340, 0.7]]) {
      c.poly([[x - 30 * s, y], [x + 30 * s, y], [x + 14 * s, y + 18 * s], [x + 2 * s, y + 34 * s], [x - 10 * s, y + 20 * s], [x - 22 * s, y + 12 * s]], FAR, { round: 7, tex: 0.9, grain: 3 });
      c.ellipse(x, y, 30 * s, 4 * s, ramp('#10202c', '#1c3844', '#28505c', '#347074', '#4c8c88'));
      box(c, x - 6 * s, y - 20 * s, x + 6 * s, y, FAR); spike(c, x, y - 19 * s, 270, 14 * s, 9 * s, FAR); c.dot(x, y - 11 * s, '#ffe890');
    }
    for (const [x, y] of [[200, 110], [320, 236], [60, 70], [140, 180]]) for (const [dx, dy, r] of [[-18, 3, 10], [-4, -2, 14], [12, 1, 11], [24, 5, 7]]) c.ellipse(x + dx, y + dy, r, r * 0.55, CLOUD, { edge: false, tex: 0.5, grain: 5 });
    for (const [x, y] of [[150, 90], [162, 84], [176, 93], [280, 180], [292, 186]]) { c.line(x, y, x - 5, y - 3, '#8a78cc'); c.line(x, y, x + 5, y - 3, '#8a78cc'); }
  } else if (theme === 6) {
    for (const [x, y] of [[340, 112], [128, 304]]) {
      // A winged scarab, painted long ago.
      box(c, x - 40, y - 26, x + 40, y + 26, SAND, { round: 3, tex: 0.3 });
      box(c, x - 36, y - 22, x + 36, y + 22, ramp('#140c04', '#2c1c0a', '#3c2810', '#4c3416'), { edge: false });
      for (const d of [-1, 1]) {
        // A broad wing of three rows of feathers.
        c.poly([[x + d * 5, y - 6], [x + d * 18, y - 18], [x + d * 35, y - 19], [x + d * 31, y - 7], [x + d * 34, y - 5], [x + d * 27, y + 5], [x + d * 29, y + 7], [x + d * 19, y + 14], [x + d * 5, y + 8]], ramp('#0a1c30', '#1c4a70', '#2c6c98', '#4c94bc'), { round: 5, tex: 0.2 });
        c.poly([[x + d * 5, y - 6], [x + d * 17, y - 16], [x + d * 31, y - 17], [x + d * 20, y - 7], [x + d * 5, y]], GOLD, { round: 4 });
        for (const [u, v] of [[31, -7], [27, 4], [20, 12]]) c.line(x + d * 7, y, x + d * u, y + v, '#0a1c30');
      }
      c.ellipse(x, y + 2, 8, 11, ramp('#04141c', '#0c3c48', '#146070', '#20909c', '#60c8c8'));
      c.ellipse(x, y - 13, 5.5, 5.5, ramp('#2a0804', '#8a2410', '#c04018', '#e86828'));
      c.line(x, y - 7, x, y + 12, '#04141c');
    }
    for (const [x, y] of [[60, 130], [268, 130], [40, 340], [300, 310]]) torch(c, x, y - 26, x % 3);
    for (const [x, y] of [[196, 90], [222, 250]]) {
      niche(c, x, y, 16, 60, SAND);
      c.poly([[x - 8, y], [x - 7, y - 26], [x + 7, y - 26], [x + 8, y]], ramp('#140c04', '#4c3010', '#6c4818', '#8c6424'), { round: 5, tex: 0.3 });
      c.poly([[x - 9, y - 38], [x + 9, y - 38], [x + 11, y - 24], [x - 11, y - 24]], GOLD, { round: 4 }); c.ellipse(x, y - 34, 5, 6, SAND);
      for (let k = y - 20; k < y - 4; k += 4) c.line(x - 6, k, x + 6, k, '#d4a42c', 170);
    }
  } else if (theme === 7) {
    const SKIN = ramp('#2a1820', '#6a4c54', '#8c6c74', '#ac8c90');
    for (const [x, y, who] of [[340, 126, 0], [86, 306, 1], [220, 210, 2]]) {
      box(c, x - 24, y - 32, x + 24, y + 30, GOLD, { round: 6, tex: 0.5, grain: 2 });
      box(c, x - 18, y - 26, x + 18, y + 24, DARK, { edge: false, flat: 0.5 });
      c.poly([[x - 14, y + 24], [x - 10, y + 6], [x + 10, y + 6], [x + 14, y + 24]], who === 1 ? VOID : CLOTH, { round: 5 });
      c.ellipse(x, y - 5, 8, 10, SKIN);
      c.poly([[x - 10, y - 4], [x - 9, y - 17], [x, y - 19], [x + 9, y - 17], [x + 10, y - 4], [x + 5, y - 12], [x - 5, y - 12]], who === 2 ? BONE : BLACK, { round: 3 });
      for (const d of [-3, 3]) c.dot(x + d, y - 6, '#ff3848');
      for (const [dx, dy] of [[-24, -32], [24, -32], [-24, 30], [24, 30], [0, -34]]) c.ellipse(x + dx, y + dy, 3.4, 3.4, GOLD);
    }
    for (const [x, y] of [[282, 140], [30, 140], [160, 330], [344, 320]]) {
      c.glow(x, y - 16, 34, '#ffa030', 0.25);
      c.tube([[x, y + 22], [x, y + 8], [x, y], [x, y - 8]], 2, 2, GOLD);
      for (const d of [-1, 1]) c.tube([[x, y + 6], [x + d * 6, y + 10], [x + d * 13, y + 6], [x + d * 13, y - 4]], 1.6, 1.6, GOLD);
      for (const [dx, dy] of [[0, -8], [-13, -4], [13, -4]]) { box(c, x + dx - 2, y + dy - 8, x + dx + 2, y + dy, BONE, { round: 1, tex: 0 }); flame(c, x + dx, y + dy - 8, 2.6, 9, x % 3, dx, FIRE); }
    }
    for (const [x, y] of [[152, 96], [330, 232]]) banner(c, x, y - 34, 15, 76, CLOTH, (px, py) => { c.poly([[px - 9, py - 4], [px - 9, py - 12], [px - 4, py - 7], [px, py - 14], [px + 4, py - 7], [px + 9, py - 12], [px + 9, py - 4]], GOLD, { round: 3 }); c.ellipse(px, py + 6, 5, 7, GOLD); });
  } else if (theme === 8) {
    const BRASS = ramp('#1c1004', '#4a320c', '#6c4c14', '#8c6a1c', '#b4902c'), COPPER = ramp('#1a0808', '#44180c', '#642a18', '#843c22', '#a85834');
    for (const [y, r, col] of [[92, 6, COPPER], [276, 9, IRON]]) {
      c.tube([[-10, y], [120, y], [260, y], [394, y]], r, r, col, { tex: 0.4 });
      for (let x = 20; x < 384; x += 64) box(c, x - 4, y - r - 3, x + 4, y + r + 3, BRASS, { round: 3 });
    }
    for (const x of [112, 300]) { c.tube([[x, 92], [x, 150], [x, 220], [x, 276]], 5.5, 5.5, COPPER, { tex: 0.4 }); gear(c, x, 186, 13, 8, 7, BRASS); }
    for (const [x, y, a] of [[344, 160, -50], [58, 190, 30], [210, 330, 80]]) {
      c.ellipse(x, y, 22, 22, BRASS); c.ellipse(x, y, 17, 17, ramp('#3c4048', '#9ca4ac', '#c8ccd0', '#e8e8e0'));
      for (let k = -120; k <= 120; k += 30) c.line(x + Math.sin(k / 57.3) * 12, y - Math.cos(k / 57.3) * 12, x + Math.sin(k / 57.3) * 15, y - Math.cos(k / 57.3) * 15, '#20242c');
      c.line(x, y, x + Math.sin(a / 57.3) * 13, y - Math.cos(a / 57.3) * 13, '#c23b4a'); c.ellipse(x, y, 2.5, 2.5, IRON);
    }
    for (const [x, y] of [[196, 160], [40, 40]]) { box(c, x - 30, y - 22, x + 30, y + 22, IRON); box(c, x - 24, y - 16, x + 24, y + 16, FIRE, { flat: 0.45, tex: 0.6, edge: false }); c.glow(x, y, 40, '#ff8010', 0.25); for (let i = -22; i <= 22; i += 8) box(c, x + i - 1.5, y - 19, x + i + 1.5, y + 19, IRON, { round: 1, tex: 0 }); }
    for (const [x, y, r, n] of [[350, 344, 34, 14], [20, 360, 22, 10], [250, 36, 26, 11]]) gear(c, x, y, r, n, 11, IRON);
  } else if (theme === 9) {
    for (const [x, y, r, col, ring] of [[336, 108, 22, ramp('#100828', '#2c1c58', '#44308c', '#6448b0', '#9878e0'), true], [78, 292, 14, ramp('#200818', '#541c40', '#7c3060', '#a84880', '#d878a8'), false], [226, 206, 7, ramp('#241804', '#5c4418', '#8c6c2c', '#bc9848'), false]]) {
      c.ellipse(x, y, r, r, col, { tex: 0.6, grain: 5 });
      if (ring) for (let a = 0; a < 6.3; a += 0.03) { const u = x + Math.cos(a) * r * 1.8, v = y + Math.sin(a) * r * 0.45 - Math.cos(a) * r * 0.3; if (Math.sin(a) > 0 || Math.hypot(u - x, v - y) > r) { c.dot(u, v, '#a8905c'); c.dot(u, v + 1, '#6c5838'); } }
    }
    // What is left of older spires, adrift.
    for (const [x, y, s] of [[150, 118, 1], [300, 300, 1.3], [40, 120, 0.8]]) {
      box(c, x - 7 * s, y - 30 * s, x + 7 * s, y + 6 * s, VOID);
      spike(c, x, y - 29 * s, 270, 17 * s, 10 * s, VOID); c.poly([[x - 12 * s, y + 6 * s], [x + 12 * s, y + 6 * s], [x, y + 24 * s]], VOID, { round: 6, tex: 0.8 });
      for (let k = y - 24 * s; k < y; k += 9 * s) c.dot(x, k, '#ffe890');
      c.line(x - 7 * s, y - 30 * s, x + 7 * s, y - 30 * s, '#c99b3b');
    }
    for (const [x, y] of [[200, 60], [260, 160], [120, 240], [350, 220]]) crystal(c, x, y, 250 + (x % 40), 16, 4, ramp('#1a0a40', '#38207c', '#5c40a8', '#8c70d0', '#d8c8ff'));
  }
}

// ------------------------------------------------------------------------------------------------- beside the gates

/**
 * What stands and hangs beside the gate. `at` turns a place in the gate's drawing into painted pixels; the floor is
 * at 370 and the pillars are at 39 and 461.
 */
export function beside(c, theme, at) {
  // Each thing once left and once right of the gate, mirrored; `n` counts them from the gate outwards.
  const pair = (x, y, draw) => [[x, 0, 1], [500 - x, 1, -1]].forEach(([u, side, dir]) => draw(...at([u, y]), side, dir));
  if (theme === 0) {
    pair(-4, 384, (x, y) => { bush(c, x, y, 1.3); for (const [dx, col] of [[-10, '#ffd9ec'], [4, '#fff0a0'], [13, '#ffd9ec']]) c.ellipse(x + dx, y - 12, 2.2, 2.2, ramp('#40102c', col, '#ffffff')); });
    pair(-44, 370, (x, y, side) => { box(c, x - 8, y - 46, x + 8, y, MOSSY, { tex: 0.9, grain: 3 }); box(c, x - 13, y - 52, x + 13, y - 44, MOSSY); box(c, x - 9, y - 68, x + 9, y - 52, MOSSY); c.glow(x, y - 60, 22, '#c8ff70', 0.45); box(c, x - 4, y - 65, x + 4, y - 56, ramp('#6c9c20', '#c8ff70', '#f4ffc8'), { flat: 0.9, tex: 0 }); c.poly([[x - 17, y - 68], [x, y - 80], [x + 17, y - 68]], MOSSY, { round: 5 }); vine(c, x + (side ? 10 : -10), y - 68, 40); });
    pair(-120, 386, (x, y) => { rubble(c, x, y, 1.5, MOSSY); bush(c, x + 22, y + 2, 0.9); mushroom(c, x - 24, y, 1.3, CLOTH); mushroom(c, x - 14, y + 3, 0.8, CLOTH); });
    pair(-200, 372, (x, y) => { c.poly([[x - 12, y], [x - 7, y - 90], [x - 10, y - 190], [x + 10, y - 190], [x + 7, y - 90], [x + 13, y]], WOOD, { round: 8, tex: 1 }); for (const [dx, dy, r] of [[0, -200, 30], [-22, -184, 20], [24, -188, 22]]) c.ellipse(x + dx, y + dy, r, r * 0.8, LEAF, { tex: 1, grain: 3 }); vine(c, x - 20, y - 180, 90); vine(c, x + 22, y - 178, 60); bush(c, x, y + 4, 1.2); });
    pair(-70, 40, (x, y) => { for (let i = 0; i < 3; i++) vine(c, x + i * 12, y - 20, 50 + i * 16); });
  } else if (theme === 1) {
    pair(-4, 382, (x, y, side) => shards(c, x, y, 1.1, side ? ramp('#1a0a30', '#4c2a86', '#7a4ac0', '#b48aee', '#f0e0ff') : ramp('#0c2030', '#1c5a80', '#30a0c0', '#8ae8f0', '#e8ffff'), side ? '#a878ff' : '#40d0f0'));
    pair(-60, 376, (x, y) => { rubble(c, x, y, 1.6, ROCK); mushroom(c, x + 24, y + 4, 1.5, ramp('#08202c', '#1c6c80', '#30a8b0', '#80e8e0'), '#40e0e0'); mushroom(c, x + 34, y + 6, 0.9, ramp('#08202c', '#1c6c80', '#30a8b0', '#80e8e0'), '#40e0e0'); });
    pair(-44, 150, (x, y) => { box(c, x - 3, y - 4, x + 3, y + 36, WOOD); c.tube([[x, y], [x + 10, y - 10], [x + 18, y - 8], [x + 18, y + 2]], 2, 2, IRON); c.glow(x + 18, y + 14, 30, '#ffb040', 0.4); box(c, x + 12, y + 6, x + 24, y + 24, IRON); box(c, x + 15, y + 10, x + 21, y + 20, FIRE, { flat: 0.95, tex: 0 }); });
    pair(-150, 378, (x, y, side) => { if (side) { box(c, x - 26, y - 30, x + 26, y - 8, WOOD); box(c, x - 30, y - 34, x + 30, y - 29, IRON); for (const d of [-16, 14]) { c.ellipse(x + d, y - 5, 8, 8, IRON); c.ellipse(x + d, y - 5, 2.5, 2.5, DARK, { edge: false }); } for (const [dx, dy] of [[-14, -38], [0, -42], [13, -37]]) crystal(c, x + dx, y + dy + 6, 270 + dx, 14, 5, ramp('#2a1402', '#8a4a06', '#d8860e', '#ffc238', '#fff0a0')); } else { rubble(c, x, y, 2, ROCK); skull(c, x + 6, y - 14, 1.4); } });
  } else if (theme === 2) {
    pair(-6, 382, (x, y) => shards(c, x, y, 1.2, ICE, '#80d8ff'));
    pair(-62, 370, (x, y) => { c.tube([[x, y], [x, y - 40], [x, y - 70], [x, y - 92]], 3, 2.4, IRON); c.glow(x, y - 100, 34, '#80e0ff', 0.45); box(c, x - 7, y - 110, x + 7, y - 92, IRON); box(c, x - 4, y - 107, x + 4, y - 96, ramp('#3490cc', '#b8f0fc', '#ffffff'), { flat: 0.95, tex: 0 }); c.ellipse(x, y - 112, 10, 4, ramp('#5c8cb0', '#d8ecfc', '#ffffff')); c.ellipse(x, y + 1, 14, 5, ramp('#5c8cb0', '#b4d4ec', '#ffffff')); });
    pair(-130, 384, (x, y, side) => { c.ellipse(x, y - 6, 34, 13, ramp('#5c8cb0', '#a4c8e4', '#e8f6ff', '#ffffff'), { tex: 0.4 }); if (!side) { c.ellipse(x - 6, y - 22, 13, 13, ramp('#5c8cb0', '#b4d4ec', '#ffffff'), { tex: 0.3 }); c.ellipse(x - 6, y - 40, 9, 9, ramp('#5c8cb0', '#b4d4ec', '#ffffff')); for (const d of [-9, -3]) c.dot(x + d, y - 42, '#101828'); spike(c, x - 6, y - 39, 8, 9, 2, FIRE); } else for (const [dx, h] of [[-16, 30], [2, 44], [18, 24]]) crystal(c, x + dx, y - 8, 270 + dx / 2, h, 7, ICE); });
    pair(-210, 374, (x, y) => { for (let k = 0; k < 5; k++) c.poly([[x, y - 150 + k * 26], [x + 14 + k * 8, y - 104 + k * 24], [x - 14 - k * 8, y - 104 + k * 24]], ramp('#061828', '#10304c', '#1c4868', '#2c6484', '#c8e8f8'), { round: 10, tex: 0.7, grain: 3 }); });
  } else if (theme === 3) {
    pair(-6, 370, (x, y) => { c.poly([[x - 12, y], [x - 7, y - 30], [x + 7, y - 30], [x + 12, y]], BLACK, { round: 6 }); box(c, x - 17, y - 40, x + 17, y - 30, IRON); flame(c, x, y - 38, 12, 42, 0, x, FIRE); flame(c, x - 7, y - 38, 6, 24, 1, x, FIRE); flame(c, x + 7, y - 38, 6, 26, 2, x, FIRE); c.glow(x, y - 52, 46, '#ff6010', 0.35); });
    pair(-70, 384, (x, y) => { c.ellipse(x, y, 40, 8, FIRE, { flat: 0.75, tex: 0.9, grain: 3 }); c.glow(x, y - 4, 40, '#ff6010', 0.3); for (const [dx, h] of [[-36, 22], [-20, 12], [30, 28], [42, 14]]) spike(c, x + dx, y + 2, 270 + dx / 4, h, 8, BLACK, { tex: 0.7 }); });
    pair(-140, 376, (x, y, side) => { if (side) { rubble(c, x, y, 1.7, BLACK); skull(c, x - 10, y - 15, 1.5); skull(c, x + 12, y - 8, 1); for (const d of [-22, 20]) c.tube([[x + d, y - 4], [x + d * 1.3, y - 16], [x + d * 1.1, y - 24], [x + d * 0.8, y - 26]], 2.4, 1, BONE); } else for (const [dx, h] of [[0, 110], [-18, 60], [20, 76]]) { spike(c, x + dx, y, 270 + dx / 6, h, 12, BLACK, { tex: 0.8 }); c.line(x + dx, y - 8, x + dx + dx / 12, y - h * 0.7, '#c43806'); } });
    pair(-40, 30, (x, y, side) => { chain(c, x, y - 40, y + 60 + side * 24); c.tube([[x - 12, y + 72 + side * 24], [x - 10, y + 88 + side * 24], [x + 10, y + 88 + side * 24], [x + 12, y + 72 + side * 24]], 2.4, 2.4, IRON); flame(c, x, y + 80 + side * 24, 8, 22, side, 2, FIRE); c.glow(x, y + 70 + side * 24, 30, '#ff6010', 0.4); });
  } else if (theme === 4) {
    pair(-8, 384, (x, y, side) => { urn(c, x, y, 1.5, SEA); if (side) urn(c, x + 20, y + 3, 0.8, SEA); for (const [dx, h] of [[-20, 30], [16, 22]]) c.tube([[x + dx, y + 2], [x + dx + 8, y - h * 0.4], [x + dx - 6, y - h * 0.7], [x + dx + 4, y - h]], 2.4, 0.8, ramp('#04201a', '#0c3c2c', '#186044', '#2f8a63', '#58b480')); });
    pair(-64, 374, (x, y, side, dir) => { box(c, x - 18, y - 16, x + 18, y, SEA, { tex: 0.7 }); c.poly([[x - 12, y - 16], [x - 15, y - 56], [x - 6, y - 68], [x + 6, y - 68], [x + 15, y - 56], [x + 12, y - 16]], SEA, { round: 10, tex: 0.7, grain: 3 }); c.ellipse(x, y - 78, 11, 12, SEA, { tex: 0.6 }); for (const d of [-4, 4]) { c.dot(x + d, y - 79, '#80fff0'); c.glow(x + d, y - 79, 5, '#40f0d0', 0.5); } c.tube([[x + dir * 14, y], [x + dir * 16, y - 50], [x + dir * 16, y - 80], [x + dir * 16, y - 100]], 1.8, 1.8, GOLD); for (const d of [-6, 0, 6]) spike(c, x + dir * 16 + d, y - 98, 270, 10, 1.8, GOLD); vine(c, x - 8, y - 70, 40, ramp('#04201a', '#0c3c2c', '#186044', '#2f8a63')); });
    pair(-150, 386, (x, y) => { rubble(c, x, y, 1.8, SEA); c.ellipse(x + 20, y - 10, 9, 8, ramp('#300c20', '#8a2c50', '#c04c6c', '#f08c9c'), { tex: 0.5 }); for (let a = 0; a < 5; a++) spike(c, x - 22, y - 8, 180 + a * 45, 13, 3, ramp('#301004', '#a04c14', '#e0842c', '#ffc060')); });
    pair(-210, 372, (x, y) => { box(c, x - 14, y - 150, x + 14, y, SEA, { tex: 0.8 }); box(c, x - 20, y - 164, x + 20, y - 150, SEA); for (const d of [-6, 0, 6]) c.line(x + d, y - 140, x + d, y - 8, '#0e2e30'); vine(c, x + 10, y - 160, 100, ramp('#04201a', '#0c3c2c', '#186044', '#2f8a63')); });
  } else if (theme === 5) {
    const STONE = ramp('#14102c', '#261e50', '#3a3074', '#54489c', '#8474c4'), CLOUD = ramp('#3c3078', '#5a4c98', '#7a6cb8', '#a498d8', '#d0c8f4');
    pair(-6, 384, (x, y) => { for (const [dx, dy, r] of [[-20, 0, 12], [-4, -5, 16], [14, -1, 13], [28, 3, 9]]) c.ellipse(x + dx, y + dy, r, r * 0.6, CLOUD, { tex: 0.6, grain: 5 }); });
    pair(-56, 370, (x, y) => { box(c, x - 10, y - 18, x + 10, y, STONE); c.poly([[x - 6, y - 18], [x - 4, y - 96], [x, y - 108], [x + 4, y - 96], [x + 6, y - 18]], STONE, { round: 5 }); for (let k = y - 86; k < y - 24; k += 14) { c.line(x, k, x, k + 6, '#e4dcff'); c.glow(x, k + 3, 6, '#b6a8ff', 0.5); } c.glow(x, y - 118, 24, '#c8b8ff', 0.6); crystal(c, x, y - 110, 270, 20, 6, ramp('#2c2260', '#7a68b8', '#b6a8ff', '#e4dcff', '#ffffff')); });
    pair(-130, 200, (x, y, side) => { const u = y + side * 40; c.poly([[x - 26, u], [x + 26, u], [x + 12, u + 16], [x, u + 36], [x - 14, u + 18]], STONE, { round: 8, tex: 0.9, grain: 3 }); c.ellipse(x, u, 26, 4, ramp('#10303c', '#1c5058', '#2c7074', '#4c9890', '#80c8b0')); for (const dx of [-12, 6]) crystal(c, x + dx, u - 2, 266 + dx, 24, 5, ramp('#2c2260', '#5c4ca4', '#8c7cd4', '#c4b8f4', '#ffffff')); });
    pair(-200, 376, (x, y) => { for (const [dx, dy, r] of [[-26, -6, 18], [0, -14, 24], [26, -4, 17]]) c.ellipse(x + dx, y + dy, r, r * 0.7, CLOUD, { tex: 0.6, grain: 6 }); });
  } else if (theme === 6) {
    pair(-6, 384, (x, y, side) => { urn(c, x - 8, y, 1.5, SAND); urn(c, x + 14, y + 3, 1, ramp('#1c0804', '#6c2c14', '#943c1c', '#bc5428', '#e08048')); });
    pair(-64, 370, (x, y, side, dir) => { box(c, x - 22, y - 14, x + 22, y, SAND); c.poly([[x - 12, y - 14], [x - 10, y - 46], [x + 10, y - 46], [x + 12, y - 14]], BLACK, { round: 7, tex: 0.2 }); for (const d of [-1, 1]) box(c, x + d * 10 - 4, y - 20, x + d * 10 + 4, y - 14, BLACK); c.ellipse(x, y - 56, 11, 11, BLACK); for (const d of [-1, 1]) spike(c, x + d * 7, y - 62, 270 + d * 14, 18, 5, BLACK); box(c, x - 13, y - 47, x + 13, y - 41, GOLD); for (const d of [-4, 4]) c.dot(x + d, y - 58, '#ffe080'); });
    pair(-44, 140, (x, y) => torch(c, x, y));
    pair(-140, 386, (x, y, side) => { c.ellipse(x, y, 52, 12, SAND, { tex: 0.9, grain: 2 }); if (side) { skull(c, x - 14, y - 9, 1.3); for (let i = 0; i < 4; i++) c.tube([[x + i * 7, y - 2], [x + i * 7 + 3, y - 18], [x + i * 7 + 8, y - 16], [x + i * 7 + 8, y - 4]], 1.8, 0.8, BONE); } else { box(c, x - 16, y - 24, x + 16, y - 6, WOOD); c.poly([[x - 17, y - 24], [x - 12, y - 34], [x + 12, y - 34], [x + 17, y - 24]], WOOD, { round: 5 }); box(c, x - 3, y - 28, x + 3, y - 18, GOLD); for (let i = -20; i < 26; i += 9) c.ellipse(x + i, y - 2, 3.4, 2, GOLD); } });
    pair(-210, 372, (x, y) => { box(c, x - 16, y - 170, x + 16, y, SAND, { tex: 0.6 }); for (const k of [0, 170]) box(c, x - 22, y - k - 12, x + 22, y - k, SAND); for (let k = 150; k > 24; k -= 26) { box(c, x - 16, y - k, x + 16, y - k + 5, ramp('#0a1c30', '#1c4a70', '#2c6c98'), { round: 1 }); c.ellipse(x, y - k + 14, 5, 4, GOLD); } });
  } else if (theme === 7) {
    pair(-6, 384, (x, y) => { bush(c, x, y, 1.2, ramp('#040802', '#101a08', '#182808', '#223810', '#304c18')); for (const [dx, dy] of [[-10, -10], [2, -16], [12, -8], [-2, -5]]) c.ellipse(x + dx, y + dy, 3, 3, ramp('#2a0410', '#8a1028', '#c02038', '#ff5868')); });
    pair(-58, 370, (x, y, side, dir) => { box(c, x - 16, y - 8, x + 16, y, WINE); c.poly([[x - 9, y - 8], [x - 11, y - 30], [x + 11, y - 30], [x + 9, y - 8]], IRON, { round: 6 }); c.poly([[x - 12, y - 30], [x - 14, y - 52], [x, y - 58], [x + 14, y - 52], [x + 12, y - 30]], IRON, { round: 9 }); c.poly([[x - 7, y - 58], [x - 6, y - 70], [x, y - 74], [x + 6, y - 70], [x + 7, y - 58]], IRON, { round: 5 }); c.line(x - 4, y - 66, x + 4, y - 66, '#ff3040'); spike(c, x, y - 73, 270, 12, 3, CLOTH); c.tube([[x + dir * 16, y], [x + dir * 16, y - 40], [x + dir * 16, y - 70], [x + dir * 16, y - 92]], 1.6, 1.6, WOOD); spike(c, x + dir * 16, y - 90, 270, 14, 4, IRON); c.ellipse(x, y - 42, 4, 5, GOLD); });
    pair(-40, 110, (x, y) => banner(c, x, y, 13, 86, CLOTH, (px, py) => { c.ellipse(px, py, 7, 9, GOLD); spike(c, px, py + 7, 90, 12, 3.5, GOLD); }));
    pair(-134, 372, (x, y) => { c.tube([[x, y], [x, y - 30], [x, y - 46], [x, y - 58]], 2.6, 2.6, GOLD); c.ellipse(x, y, 12, 4, GOLD); for (const d of [-1, 1]) c.tube([[x, y - 40], [x + d * 8, y - 36], [x + d * 17, y - 42], [x + d * 17, y - 54]], 2, 2, GOLD); for (const [dx, dy] of [[0, -58], [-17, -54], [17, -54]]) { box(c, x + dx - 2.5, y + dy - 11, x + dx + 2.5, y + dy, BONE, { round: 1, tex: 0 }); flame(c, x + dx, y + dy - 11, 3.4, 13, 0, dx, FIRE); c.glow(x + dx, y + dy - 16, 18, '#ffa030', 0.3); } });
    pair(-210, 374, (x, y) => { box(c, x - 26, y - 170, x + 26, y - 60, WINE); c.poly([[x - 19, y - 68], [x - 19, y - 140], [x, y - 164], [x + 19, y - 140], [x + 19, y - 68]], ramp('#14040a', '#5c1024', '#8e1f3a', '#c8405c', '#ff8090'), { flat: 0.55, tex: 0.4 }); c.glow(x, y - 115, 40, '#ff3850', 0.3); for (const d of [-7, 7]) c.line(x + d, y - 150, x + d, y - 68, '#14040a'); for (const k of [92, 118, 142]) c.line(x - 19, y - k, x + 19, y - k, '#14040a'); });
  } else if (theme === 8) {
    const BRASS = ramp('#1c1004', '#4a320c', '#705014', '#94701c', '#c8a034'), COPPER = ramp('#1a0808', '#48180c', '#6c2c18', '#904424', '#b86438');
    pair(-8, 382, (x, y, side) => { for (const [dx, dy] of [[-10, 0], [12, 3]]) { box(c, x + dx - 10, y + dy - 26, x + dx + 10, y + dy, WOOD, { tex: 0.6 }); for (const k of [6, 20]) box(c, x + dx - 11, y + dy - k - 2, x + dx + 11, y + dy - k + 1, IRON, { round: 1 }); } if (side) gear(c, x, y - 34, 11, 8, 5, BRASS); });
    pair(-58, 370, (x, y) => { box(c, x - 18, y - 84, x + 18, y, IRON, { tex: 0.5 }); for (const k of [84, 6]) box(c, x - 22, y - k - 6, x + 22, y - k + 4, BRASS); box(c, x - 10, y - 66, x + 10, y - 40, FIRE, { flat: 0.55, tex: 0.6 }); c.glow(x, y - 52, 30, '#ff8010', 0.4); for (const d of [-6, 0, 6]) box(c, x + d - 1, y - 66, x + d + 1, y - 40, IRON, { round: 1, tex: 0 }); gear(c, x, y - 20, 10, 8, 3, BRASS); c.tube([[x - 8, y - 88], [x - 8, y - 120], [x - 8, y - 150], [x - 8, y - 180]], 5, 5, COPPER); });
    pair(-126, 376, (x, y) => { gear(c, x, y - 30, 32, 13, 4, IRON); gear(c, x + 24, y - 6, 15, 9, 14, COPPER); });
    pair(-200, 374, (x, y) => { c.tube([[x, y], [x, y - 90], [x, y - 140], [x + 40, y - 140]], 10, 10, COPPER, { tex: 0.4 }); for (const k of [10, 76]) box(c, x - 14, y - k - 6, x + 14, y - k, BRASS); c.ellipse(x, y - 50, 14, 14, BRASS); c.ellipse(x, y - 50, 10, 10, ramp('#3c4048', '#c8ccd0', '#e8e8e0')); c.line(x, y - 50, x + 6, y - 56, '#c23b4a'); });
    pair(-42, 60, (x, y, side) => { chain(c, x, y - 60, y + 30 + side * 20, ramp('#14100a', '#3a2f22', '#6d5a44', '#8b7355', '#c0a880')); c.glow(x, y + 46 + side * 20, 34, '#ffb040', 0.35); c.poly([[x - 12, y + 44 + side * 20], [x - 6, y + 30 + side * 20], [x + 6, y + 30 + side * 20], [x + 12, y + 44 + side * 20]], BRASS, { round: 5 }); c.ellipse(x, y + 46 + side * 20, 7, 4, FIRE, { flat: 0.95, tex: 0 }); });
  } else {
    const SPIRE = ramp('#04020a', '#1a1040', '#2a1a52', '#3b2a66', '#5c4696'), STARS = ramp('#1a0a40', '#5030b0', '#8a60e8', '#c9a6ff', '#fff6d8');
    pair(-6, 382, (x, y) => { box(c, x - 16, y - 8, x + 16, y, SPIRE); c.line(x - 16, y - 8, x + 16, y - 8, '#e8c56a'); shards(c, x, y - 8, 1, STARS, '#c9a6ff'); });
    pair(-62, 370, (x, y) => { box(c, x - 9, y - 60, x + 9, y, SPIRE); box(c, x - 14, y - 68, x + 14, y - 60, GOLD); for (let k = y - 52; k < y - 8; k += 11) c.dot(x, k, '#ffe890'); c.glow(x, y - 96, 36, '#c9a6ff', 0.5); c.ellipse(x, y - 92, 13, 13, STARS); for (let a = 0; a < 6.3; a += 0.05) c.dot(x + Math.cos(a) * 24, y - 92 + Math.sin(a) * 7 - Math.cos(a) * 6, '#e8c56a'); });
    pair(-130, 200, (x, y, side) => { const u = y - side * 36; crystal(c, x, u + 60, 270, 120, 13, SPIRE); crystal(c, x, u + 40, 270, 60, 5, GOLD); for (const [dx, dy] of [[-24, 20], [22, -10], [-16, -40]]) crystal(c, x + dx, u + dy, 270, 18, 4, STARS); });
    pair(-200, 376, (x, y) => { c.poly([[x - 40, y - 14], [x + 40, y - 14], [x + 20, y + 4], [x - 4, y + 12], [x - 26, y + 2]], SPIRE, { round: 8, tex: 0.9 }); for (const [dx, h] of [[-22, 50], [0, 74], [24, 40]]) { box(c, x + dx - 6, y - 14 - h, x + dx + 6, y - 14, SPIRE); spike(c, x + dx, y - 13 - h, 270, 16, 8, GOLD); c.dot(x + dx, y - 14 - h / 2, '#ffe890'); } });
  }
  // A step up to the gate.
  const stone = [MOSSY, ROCK, ICE, BLACK, SEA, ramp('#14102c', '#261e50', '#3a3074', '#54489c', '#8474c4'), SAND, WINE, IRON, VOID][theme];
  for (const [x0, x1, y0, y1] of [[58, 442, 370, 377], [46, 454, 377, 385]]) {
    const [a, b] = at([x0, y0]), [d, e] = at([x1, y1]);
    for (let x = a; x < d; x += 32) box(c, x, b, Math.min(d, x + 31), e, stone, { round: 2, tex: 0.6, bias: (noise(x, y0) - 0.5) * 0.2 });
  }
}

// ------------------------------------------------------------------------------------------------- floors

/** Small things that lie about on the floor, denser towards the sides. */
export function litter(c, theme, w, h) {
  const stone = [MOSSY, ROCK, ICE, BLACK, SEA, ramp('#14102c', '#261e50', '#3a3074', '#54489c'), SAND, WINE, IRON, VOID][theme];
  // One thing somewhere in each cell of a grid, so that nothing clumps and no side stays empty.
  const roll = (a, b) => { let v = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263); v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
  const cols = 40, rows = 13;
  for (let i = 0; i < cols * rows; i++) {
    const y = 8 + ((Math.floor(i / cols) + roll(i, 1)) / rows) * (h - 16), k = (y + 100) / 100, x = (((i % cols) + roll(i, 2)) / cols) * w;
    // The runner to the gate and the middle of the floor stay clear.
    if (Math.abs((x - w / 2) / k) < 62) continue;
    const s = Math.min(3.4, k * 0.8), kind = Math.floor(roll(i, 3) * 9);
    if (kind < 3) c.poly([[x - 3 * s, y], [x - s, y - 2.4 * s], [x + 2 * s, y - 2 * s], [x + 3 * s, y]], stone, { round: 2 * s, tex: 0.7 });
    else if (kind === 3) { let px = x, py = y; for (let j = 1; j < 6; j++) { const u = x + j * 4 * s, v = y + (noise(j, i) - 0.5) * 5 * s; c.line(px, py, u, v, '#05040a', 200); px = u; py = v; } }
    else if (theme === 0) { if (kind < 6) for (let j = -2; j <= 2; j++) c.line(x + j * s, y, x + j * s * 1.8, y - s * (4 - Math.abs(j)), j % 2 ? '#2c6b3c' : '#4f9a52'); else if (kind === 6) { c.ellipse(x, y - 2 * s, 1.4 * s, 1.2 * s, ramp('#40102c', '#d86aa0', '#ffd9ec')); c.line(x, y, x, y - 2 * s, '#2c6b3c'); } else c.ellipse(x, y, 2.6 * s, 1.3 * s, LEAF, { angle: noise(i, 9) * 180 }); }
    else if (theme === 1) { if (kind === 4) crystal(c, x, y, 265 + noise(i, 9) * 20, 6 * s, 1.6 * s, ramp('#0c2030', '#1c5a80', '#30a0c0', '#8ae8f0', '#e8ffff')); else if (kind === 5) skull(c, x, y - 2 * s, s * 0.4); }
    else if (theme === 2) { if (kind < 7) c.ellipse(x, y, 7 * s, 2 * s, ramp('#3c6488', '#8cb4d4', '#c8e0f4', '#f0faff'), { tex: 0.4, edge: false }); else crystal(c, x, y, 250 + noise(i, 9) * 40, 7 * s, 1.8 * s, ICE); }
    else if (theme === 3) { if (kind < 6) { c.glow(x, y, 4 * s, '#ff6010', 0.45); c.dot(x, y, '#ffb040'); c.dot(x + 1, y, '#ff6010'); } else if (kind === 6) skull(c, x, y - 2 * s, s * 0.45); }
    else if (theme === 4) { if (kind === 4) for (let a = 0; a < 5; a++) spike(c, x, y, a * 72, 3 * s, s, ramp('#301004', '#a04c14', '#e0842c')); else if (kind === 5) c.ellipse(x, y, 2 * s, 1.4 * s, ramp('#3c3420', '#a89870', '#d8c8a0')); else if (kind === 6) c.tube([[x, y], [x + 3 * s, y - 4 * s], [x - 2 * s, y - 7 * s], [x + s, y - 10 * s]], s, 0.4 * s, ramp('#04201a', '#186044', '#2f8a63')); }
    else if (theme === 5) { if (kind < 6) c.ellipse(x, y, 9 * s, 2 * s, ramp('#3c3078', '#5a4c98', '#7a6cb8'), { edge: false, alpha: 130 }); }
    else if (theme === 6) { if (kind < 6) c.ellipse(x, y, 10 * s, 1.8 * s, SAND, { edge: false, tex: 0.6, grain: 2 }); else if (kind === 6) skull(c, x, y - 2 * s, s * 0.45); else c.ellipse(x, y, 1.6 * s, s, GOLD); }
    else if (theme === 7) { if (kind < 7) c.ellipse(x, y, 2.2 * s, 1.1 * s, CLOTH, { angle: noise(i, 9) * 180 }); else c.ellipse(x, y, 1.8 * s, s, GOLD); }
    else if (theme === 8) { if (kind === 4 || kind === 5) gear(c, x, y, 3 * s, 7, i * 7, ramp('#1c1004', '#4a320c', '#705014', '#94701c')); else if (kind === 6) c.ellipse(x, y, 6 * s, 1.8 * s, DARK, { edge: false, alpha: 190 }); }
    else if (kind < 6) { c.dot(x, y, '#ffe890'); if (kind === 4) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) c.dot(x + dx * 2, y + dy, '#c99b3b'); }
  }
}

// ------------------------------------------------------------------------------------------------- the views

/** What stands in the middle distance of a view; each is drawn between its hills and its foreground. */
export const inView = [
  function shrine(c, f) {
    const STONE = ramp('#122c22', '#28503c', '#3c6c50', '#548864', '#74a880'), RED = ramp('#2c100c', '#6c2c20', '#96402c', '#b85c3c');
    for (const d of [-20, 20]) box(c, 66 + d - 3, 132, 66 + d + 3, 196, RED);
    box(c, 36, 134, 96, 141, RED); c.poly([[30, 128], [102, 128], [96, 134], [36, 134]], RED, { round: 3 });
    for (let k = 0; k < 3; k++) { box(c, 192 - 24 + k * 6, 170 - k * 15, 192 + 24 - k * 6, 182 - k * 15, STONE); c.poly([[192 - 30 + k * 7, 170 - k * 15], [192, 160 - k * 15], [192 + 30 - k * 7, 170 - k * 15]], STONE, { round: 4 }); c.dot(192, 176 - k * 15, '#fff0a0'); }
    for (let i = 0; i < 5; i++) { const x = 90 + i * 13 + wave(f, i) * 2 + f * 2, y = 60 + (i % 3) * 7; c.line(x, y, x - 4, y - 2 - (f % 2), '#10281c'); c.line(x, y, x + 4, y - 2 - (f % 2), '#10281c'); }
  },
  function bridge(c, f) {
    for (let x = 30; x <= 250; x += 8) box(c, x, 196 + Math.sin((x - 30) / 70) * -7, x + 7, 200 + Math.sin((x - 30) / 70) * -7, WOOD, { round: 2 });
    for (let x = 34; x <= 250; x += 36) { const y = 196 - Math.sin((x - 30) / 70) * 7; box(c, x, y - 16, x + 3, y, WOOD, { round: 1 }); c.line(x + 1, y - 14, x + 37, y - 16, '#88643c'); c.line(x + 1, y + 4, x + 1, 226, '#2c1c0c'); if (x % 72 === 34) { c.glow(x + 1, y - 19, 11 + wave(f, x), '#ffb040', 0.55); box(c, x - 1, y - 22, x + 4, y - 16, FIRE, { flat: 0.95, tex: 0 }); } }
    for (let i = 0; i < 6; i++) { const x = 70 + i * 28 + wave(f, i) * 6, y = 70 + (i % 3) * 16 + wave(f, i * 2) * 5, up = (f + i) % 2 ? -3 : 2; c.line(x, y, x - 5, y + up, '#06040a'); c.line(x, y, x + 5, y + up, '#06040a'); c.dot(x, y, '#06040a'); c.dot(x, y + 1, '#06040a'); }
    for (const [x, y] of [[24, 222], [258, 220], [98, 224]]) { mushroom(c, x, y, 1.6, ramp('#08202c', '#1c6c80', '#30a8b0', '#80e8e0'), '#40e0e0'); mushroom(c, x + 11, y + 2, 1, ramp('#08202c', '#1c6c80', '#30a8b0', '#80e8e0'), '#40e0e0'); }
  },
  function icecastle(c, f) {
    const WALL = ramp('#10203c', '#2c4c74', '#487098', '#6c98bc', '#a8d0e8');
    for (const [x, top, w] of [[196, 104, 8], [214, 86, 10], [234, 112, 7]]) { box(c, x - w, top, x + w, 160, WALL); spike(c, x, top + 1, 270, w * 2.6, w + 2, ICE); for (let y = top + 8; y < 150; y += 13) { c.dot(x, y, '#fff0a0'); c.dot(x, y + 1, '#ffb040'); } c.glow(x, top + 12, 9, '#ffd060', 0.35 + wave(f, x) * 0.1); }
    box(c, 188, 134, 244, 164, WALL); for (let x = 190; x < 244; x += 9) box(c, x, 128, x + 5, 135, WALL, { round: 1 });
    c.poly([[176, 176], [190, 156], [216, 164], [244, 154], [262, 178]], ramp('#1c3458', '#3c5c84', '#5c84a8', '#b8dcf4'), { round: 8, tex: 0.6 });
  },
  function keep(c, f) {
    for (const [x, top, w] of [[30, 150, 9], [46, 132, 11], [64, 158, 8]]) { box(c, x - w, top, x + w, 214, BLACK); for (const d of [-w, 0, w - 4]) box(c, x + d, top - 6, x + d + 4, top + 1, BLACK, { round: 1 }); for (let y = top + 10; y < 200; y += 16) { c.dot(x, y, '#ffb040'); c.dot(x, y + 1, '#ff6010'); c.glow(x, y, 6, '#ff6010', 0.3); } }
    // A bridge of black stone over the lake of fire.
    box(c, 0, 214, 281, 221, BLACK); for (let x = 14; x < 281; x += 46) { box(c, x, 220, x + 11, 244, BLACK); c.tube([[x + 11, 232], [x + 20, 221], [x + 35, 221], [x + 46, 232]], 2.5, 2.5, BLACK); }
    for (let x = 6; x < 281; x += 20) { box(c, x, 207, x + 3, 214, BLACK, { round: 1 }); if (x % 80 === 6) flame(c, x + 1, 207, 3, 11, f, x, FIRE); }
    for (let i = 0; i < 5; i++) { const x = 190 + i * 17 + wave(f, i) * 4, y = 40 + (i % 3) * 13, up = (f + i) % 2 ? -3 : 2; c.line(x, y, x - 6, y + up, '#14040a'); c.line(x, y, x + 6, y + up, '#14040a'); c.dot(x, y + 1, '#14040a'); }
  },
  function facade(c, f) {
    const STONE = ramp('#05222a', '#0e3c44', '#18545a', '#246c6c', '#3a8c84');
    for (let k = 0; k < 4; k++) box(c, 84 - k * 9, 180 + k * 8, 196 + k * 9, 189 + k * 8, STONE, { round: 2 });
    for (let x = 90; x <= 190; x += 25) { box(c, x - 5, 122, x + 5, 180, STONE); box(c, x - 8, 118, x + 8, 124, STONE, { round: 2 }); }
    box(c, 80, 106, 200, 119, STONE); c.poly([[78, 107], [140, 72], [202, 107]], STONE, { round: 8, tex: 0.6 }); c.glow(140, 95, 11 + wave(f) * 2, '#60ffe0', 0.5); c.ellipse(140, 95, 6, 6, SEA);
    box(c, 126, 142, 154, 180, DARK, { flat: 0.35 }); c.glow(140, 162, 17 + wave(f, 2) * 2, '#40e0d0', 0.35);
    for (let i = 0; i < 4; i++) { const x = 34 + i * 70 + wave(f, i) * 3, y = 60 + (i % 2) * 34 + wave(f, i * 2) * 5; c.glow(x, y, 11, '#c87ce0', 0.35); c.poly([[x - 7, y], [x - 4, y - 7], [x + 4, y - 7], [x + 7, y]], ramp('#2c1040', '#7c3c98', '#b060c8', '#e0a0f0'), { round: 4, alpha: 210 }); for (const d of [-4, 0, 4]) c.line(x + d, y, x + d + wave(f, d + i) * 3, y + 11, '#b060c8', 180); }
  },
  function skycastle(c, f) {
    const STONE = ramp('#140e34', '#2c2260', '#44388a', '#6456ac', '#9c90d8'), ROOF = ramp('#0c1c34', '#1c4060', '#2c5c80', '#4c84a4'), y = 126 + Math.round(wave(f, 1) * 2);
    c.poly([[104, y], [178, y], [160, y + 22], [144, y + 46], [128, y + 28], [112, y + 14]], ramp('#100a2c', '#1c1646', '#2a2058', '#40327c', '#6450a8'), { round: 14, tex: 0.9, grain: 4 });
    for (const [x, h, w] of [[118, 30, 7], [141, 54, 10], [164, 36, 7]]) { box(c, x - w, y - h, x + w, y, STONE); spike(c, x, y - h + 1, 270, w * 2.4, w + 3, ROOF); for (let k = y - h + 8; k < y - 4; k += 11) c.dot(x, k, '#fff0a0'); }
    box(c, 112, y - 16, 170, y, STONE); for (let x = 116; x < 168; x += 12) { c.dot(x, y - 9, '#ffe890'); c.dot(x, y - 8, '#ffb040'); }
    for (let i = 0; i < 4; i++) { const x = 40 + i * 12 + f * 3, by = 94 + (i % 2) * 9; c.line(x, by, x - 4, by - 2 - (f % 2), '#140e34'); c.line(x, by, x + 4, by - 2 - (f % 2), '#140e34'); }
  },
  function sphinx(c, f) {
    const STONE = ramp('#3c2410', '#80521e', '#a8722c', '#c89440', '#e8bc64');
    box(c, 24, 214, 108, 222, STONE);
    c.poly([[30, 214], [30, 196], [46, 188], [76, 192], [80, 214]], STONE, { round: 10, tex: 0.3 });
    box(c, 74, 206, 106, 214, STONE); c.poly([[68, 196], [70, 166], [92, 166], [96, 196]], STONE, { round: 6 });
    c.poly([[66, 188], [68, 164], [81, 158], [94, 164], [98, 188], [90, 180], [74, 180]], GOLD, { round: 5 });
    c.ellipse(82, 176, 8, 10, STONE); for (const d of [-3, 3]) c.dot(82 + d, 174, '#3c2410');
    for (let y = 168; y < 188; y += 5) { c.line(69, y, 74, y, '#2c6c98'); c.line(90, y, 95, y, '#2c6c98'); }
    // A caravan on the far ridge.
    for (let i = 0; i < 3; i++) { const x = 112 + i * 17 + f, y = 176 - i; box(c, x, y - 6, x + 9, y - 2, ramp('#3c1808', '#5c2c10', '#6c3818'), { edge: false }); c.ellipse(x + 4, y - 7, 2.4, 2, ramp('#3c1808', '#5c2c10'), { edge: false }); c.line(x + 9, y - 5, x + 11, y - 10, '#3c1808'); for (const d of [1, 3, 6, 8]) c.line(x + d, y - 2, x + d + ((f + d) % 2), y + 3, '#3c1808'); }
  },
  function graves(c, f) {
    const STONE = ramp('#0c040c', '#22101c', '#341a2a', '#48283a', '#643c50');
    box(c, 0, 216, 120, 224, STONE); for (let x = 8; x < 112; x += 26) c.tube([[x, 232], [x + 2, 216], [x + 18, 216], [x + 20, 232]], 3, 3, STONE);
    for (const [x, y, cross] of [[176, 230, 0], [196, 234, 1], [216, 228, 0], [238, 236, 1]]) { if (cross) { box(c, x - 2, y - 17, x + 2, y, STONE, { round: 1 }); box(c, x - 7, y - 13, x + 7, y - 9, STONE, { round: 1 }); } else { c.poly([[x - 7, y], [x - 7, y - 10], [x - 4, y - 15], [x + 4, y - 15], [x + 7, y - 10], [x + 7, y]], STONE, { round: 4, tex: 0.6 }); c.line(x - 3, y - 8, x + 3, y - 8, '#0c040c'); } }
    for (let i = 0; i < 9; i++) c.ellipse(16 + i * 34 + wave(f, i) * 7, 224 + (i % 3) * 7, 26, 4.5, ramp('#5c3040', '#8c5064', '#b47488'), { edge: false, alpha: 62 });
  },
  function catwalk(c, f) {
    box(c, 0, 168, 281, 174, IRON); for (let x = 6; x < 281; x += 17) { box(c, x, 154, x + 2, 168, IRON, { round: 1 }); c.line(x, 156, x + 17, 156, '#4a5468'); c.line(x + 1, 174, x + 17, 186, '#30384a'); }
    chain(c, 112, 0, 112 + wave(f) * 4, ramp('#14100a', '#3a2f22', '#6d5a44', '#8b7355'));
    c.tube([[112, 112], [112, 126], [124, 128], [122, 118]], 3, 1, ramp('#14100a', '#6d5a44', '#8b7355', '#c0a880'));
    // Ingots that ride along.
    box(c, 92, 238, 190, 244, IRON); for (let x = 98; x < 190; x += 14) c.ellipse(x, 247, 4, 4, IRON);
    for (let x = 94 + f * 6; x < 176; x += 24) { box(c, x, 232, x + 14, 238, FIRE, { flat: 0.75, tex: 0.3 }); c.glow(x + 7, 234, 9, '#ff8010', 0.3); }
    for (let i = 0; i < 10; i++) { const t = (i + f) % 4, x = 224 + (noise(i, 81) - 0.5) * 22 * (t + 1), y = 150 - t * 5 + t * t * 3 + noise(i, 82) * 8; c.dot(x, y, '#ffe890'); c.dot(x, y + 1, '#ff8010'); }
  },
  function ruins(c, f) {
    const VOIDSTONE = ramp('#04020a', '#140c30', '#22164c', '#342470', '#5c44a0');
    // Steps of light up to the throne.
    for (let k = 0; k < 9; k++) { const y = 262 - k * 3.4, w = 30 - k * 2.4; c.line(141 - w, y, 141 + w, y, '#ffe890', 200 - k * 12); c.glow(141, y, w * 0.7, '#ffe890', 0.08); }
    for (const [x, y, k] of [[42, 152, 0], [240, 108, 2]]) {
      const u = y + Math.round(wave(f, k) * 2);
      c.poly([[x - 24, u], [x + 24, u], [x + 10, u + 14], [x - 2, u + 28], [x - 16, u + 12]], VOIDSTONE, { round: 8, tex: 0.9, grain: 3 });
      for (let d = -16; d <= 16; d += 8) box(c, x + d - 1.5, u - 20, x + d + 1.5, u, VOIDSTONE, { round: 1 });
      box(c, x - 20, u - 24, x + 20, u - 19, VOIDSTONE, { round: 1 }); c.poly([[x - 21, u - 23], [x, u - 35], [x + 21, u - 23]], VOIDSTONE, { round: 5 });
      c.line(x - 20, u - 24, x + 20, u - 24, '#c99b3b'); c.glow(x, u - 10, 8, '#80d8ff', 0.5);
    }
    const hx = 214 - f * 9, hy = 40 + f * 5;
    c.tube([[hx + 40, hy - 22], [hx + 26, hy - 15], [hx + 14, hy - 8], [hx, hy]], 0.5, 3, ramp('#2c4c9c', '#5c84d0', '#a8d0ff', '#ffffff'), { edge: false });
    c.glow(hx, hy, 8, '#c8e8ff', 0.8);
  },
];

// ------------------------------------------------------------------------------------------------- the dungeon hall

/** One large picture of 1280 by 720, so that nothing behind the dungeons and raids repeats. */
export function dungeonHall(c) {
  const STONE = ramp('#08090d', '#171a23', '#1f232e', '#282d3a', '#343a4a');
  const TRIM = ramp('#08090d', '#20242f', '#2e3342', '#3f4658', '#565e74');
  const METAL = ramp('#050608', '#12151c', '#1e232e', '#2e3544', '#465066');
  const RAG = ramp('#10040a', '#2a0c14', '#3e121e', '#541a2a', '#70283a');
  const ASH = ramp('#14100c', '#3a342a', '#5a5242', '#7a705c', '#9a9078');
  const W = 1280, FLOORY = 596;

  // Masonry, every stone a little different.
  box(c, 0, 0, W, FLOORY, ramp('#090a0f', '#0d0f15', '#11131a'), { edge: false, flat: 0.5, tex: 0 });
  for (let row = 0; row * 26 < FLOORY; row++) {
    for (let x = -noise(row, 3) * 50, i = 0; x < W; i++) {
      const w = 38 + noise(i, row) * 34, y = row * 26;
      c.poly([[x + 1, y + 1], [x + w - 1, y + 1], [x + w - 1, Math.min(FLOORY, y + 25)], [x + 1, Math.min(FLOORY, y + 25)]], STONE, { round: 3, tex: 0.7, grain: 4, seed: row * 31 + i, bias: (noise(row, i, 5) - 0.5) * 0.22 });
      x += w;
    }
  }
  const crack = (x, y, n, seed) => { let px = x, py = y; for (let i = 1; i < n; i++) { const u = px + (noise(i, seed) - 0.4) * 14, v = py + 4 + noise(seed, i) * 8; c.line(px, py, u, v, '#05060a'); px = u; py = v; } };
  for (const [x, y, n] of [[232, 130, 12], [1040, 90, 9], [700, 40, 7], [1226, 300, 11], [36, 350, 8], [520, 70, 6]]) crack(x, y, n, x);

  // The vault: ribs that spring from the pillars.
  const rib = (x0, x1, spring, rise) => {
    const pts = Array.from({ length: 25 }, (_, i) => { const t = i / 24; return [x0 + (x1 - x0) * t, spring - Math.pow(Math.sin(t * Math.PI), 0.7) * rise]; });
    c.poly([[x0, -10], [x1, -10], ...pts.slice().reverse()], ramp('#040508', '#0b0d13', '#10121a', '#161a24'), { edge: false, round: 30, tex: 0.6 });
    for (let i = 0; i < 24; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
      c.poly([[ax, ay - 12], [bx, by - 12], [bx, by + 6], [ax, ay + 6]], TRIM, { round: 3, tex: 0.6, bias: i % 2 ? 0.06 : -0.08 });
    }
  };
  rib(-160, 110, 190, 120); rib(110, 390, 190, 130); rib(390, 890, 210, 180); rib(890, 1170, 190, 130); rib(1170, 1440, 190, 120);

  // The great gate in the middle: steps lead down into a red dark behind a portcullis.
  const arch = (hw, top) => [[640 - hw, FLOORY], ...Array.from({ length: 21 }, (_, i) => [640 - Math.cos((i / 20) * Math.PI) * hw, top + 150 - Math.pow(Math.sin((i / 20) * Math.PI), 0.85) * 150]), [640 + hw, FLOORY]];
  c.poly(arch(178, 196), TRIM, { round: 9, tex: 0.7 });
  c.poly(arch(150, 224), ramp('#020203', '#050406', '#09070b'), { flat: 0.4 });
  for (let k = 0; k < 9; k++) { const y = FLOORY - 10 - k * 17, w = 140 - k * 12; box(c, 640 - w, y, 640 + w, y + 9, ramp('#030304', '#0d0a0e', '#161016', '#20161c'), { edge: false, round: 2, bias: -k * 0.06 }); }
  c.glow(640, 420, 120, '#8a1420', 0.32); c.glow(640, 430, 60, '#d0401c', 0.3);
  for (let x = 516; x <= 764; x += 31) { const t = (x - 640) / 150, top = 374 - Math.pow(Math.max(0, 1 - t * t), 0.5) * 148; box(c, x - 3, top, x + 3, 430, METAL, { round: 2, tex: 0.4 }); spike(c, x, 429, 90, 16, 4, METAL); }
  for (const y of [300, 366, 414]) box(c, 496, y, 784, y + 6, METAL, { round: 2 });
  for (let i = 0; i <= 18; i++) { const a = Math.PI + (i / 18) * Math.PI, x = 640 + Math.cos(a) * 164, y = 346 + Math.sin(a) * 136; c.ellipse(x, y, 3, 3, METAL); }
  // A horned skull for a keystone.
  for (const d of [-1, 1]) c.tube([[640 + d * 14, 200], [640 + d * 44, 196], [640 + d * 56, 170], [640 + d * 44, 150]], 7, 0.8, ASH, { tex: 0.4 });
  skull(c, 640, 204, 3.4);
  for (const d of [-3, 3]) { c.glow(640 + d * 3, 201, 9, '#ff2a30', 0.7); c.dot(640 + d * 3, 201, '#ff7060'); }

  // Pillars with torches.
  for (const x of [110, 390, 890, 1170]) {
    box(c, x - 26, 180, x + 26, FLOORY, TRIM, { round: 18, tex: 0.6 });
    for (let y = 232; y < FLOORY - 30; y += 44) c.line(x - 25, y, x + 25, y, '#08090d');
    for (const [y, w, h] of [[170, 40, 14], [184, 33, 10], [FLOORY - 30, 34, 12], [FLOORY - 18, 42, 18]]) box(c, x - w, y, x + w, y + h, TRIM, { round: 4, tex: 0.5 });
    c.glow(x, 318, 84, '#ff7a20', 0.16);
    torch(c, x, 340, x % 4);
    chain(c, x - 16, 196, 236 + (x % 50), METAL);
  }

  // Guardians in niches between the pillars.
  for (const [x, dir] of [[250, 1], [1030, -1]]) {
    niche(c, x, 560, 60, 270, TRIM);
    box(c, x - 46, 532, x + 46, 560, TRIM, { tex: 0.7 });
    c.poly([[x - 34, 532], [x - 30, 446], [x - 40, 420], [x - 22, 396], [x + 22, 396], [x + 40, 420], [x + 30, 446], [x + 34, 532]], STONE, { round: 14, tex: 0.6, bias: 0.12 });
    c.poly([[x - 20, 400], [x - 24, 372], [x - 12, 346], [x, 338], [x + 12, 346], [x + 24, 372], [x + 20, 400]], STONE, { round: 12, tex: 0.6, bias: 0.14 });
    c.ellipse(x, 376, 13, 17, DARK, { flat: 0.3 });
    for (const d of [-5, 5]) { c.glow(x + d, 372, 6, '#60c8ff', 0.5); c.dot(x + d, 372, '#a8e8ff'); }
    for (const d of [-1, 1]) c.tube([[x + d * 32, 420], [x + d * 40, 450], [x + d * 26, 466], [x + d * 7, 460]], 9, 6, STONE, { bias: 0.1 });
    box(c, x - 4, 444, x + 4, 530, TRIM, { round: 3 }); spike(c, x, 529, 90, 10, 4, TRIM); box(c, x - 18, 444, x + 18, 451, TRIM, { round: 3 }); box(c, x - 3, 418, x + 3, 444, METAL, { round: 2 }); c.ellipse(x, 416, 5, 5, TRIM);
    web(c, x - dir * 54, 312, 34, dir);
  }

  // Tattered banners beside the gate.
  for (const x of [438, 842]) {
    box(c, x - 26, 236, x + 26, 242, METAL, { round: 2 });
    c.poly([[x - 21, 242], [x + 21, 242], [x + 21, 372], [x + 12, 356], [x + 6, 390], [x - 3, 362], [x - 12, 382], [x - 21, 360]], RAG, { round: 8, tex: 0.6 });
    c.ellipse(x, 292, 11, 13, ASH, { bias: -0.2 }); skull(c, x, 292, 1.5);
    spike(c, x, 306, 90, 22, 4, ASH, { bias: -0.15 });
  }

  // The far ends: a cell window and someone who stayed in chains.
  for (const [x, dir] of [[26, 1], [1254, -1]]) {
    box(c, x - 30, 300, x + 30, 382, TRIM); box(c, x - 22, 308, x + 22, 374, DARK, { flat: 0.25, edge: false });
    for (let i = -14; i <= 14; i += 9) box(c, x + i - 1.5, 308, x + i + 1.5, 374, METAL, { round: 1, tex: 0 });
    web(c, x - dir * 26, 18, 70, dir);
  }
  for (const x of [196, 304, 976, 1084]) { const y = 190 + (x % 70); chain(c, x, 70, y, METAL); c.ellipse(x, y + 7, 8, 8, METAL); c.ellipse(x, y + 7, 4, 4, DARK, { edge: false }); }
  for (const x of [520, 760]) { chain(c, x, 30, 128, METAL); c.glow(x, 150, 40, '#ff9030', 0.2); c.poly([[x - 15, 140], [x - 8, 128], [x + 8, 128], [x + 15, 140]], METAL, { round: 4 }); flame(c, x, 141, 7, 16, 0, x, FIRE); }

  // The floor, running into the hall.
  box(c, 0, FLOORY, W, 720, ramp('#05060a', '#0a0b10', '#0e1016'), { edge: false, flat: 0.5, tex: 0 });
  for (let y = FLOORY + 3, row = 0, h = 14; y < 720; y += h, h += 7, row++) {
    const spread = 1 + (y - FLOORY) / 90;
    for (let i = -16; i < 16; i++) {
      const at = (k, far) => 640 + (k + (row % 2) * 0.5) * 68 * (far ? spread + h / 90 : spread);
      c.poly([[at(i, false) + 1, y], [at(i + 1, false) - 1, y], [at(i + 1, true) - 1, y + h - 2], [at(i, true) + 1, y + h - 2]], STONE, { round: 3, tex: 0.8, grain: 5, seed: row * 40 + i, bias: (noise(row, i, 9) - 0.5) * 0.2 });
    }
  }
  box(c, 0, FLOORY - 5, W, FLOORY + 3, TRIM, { round: 3 });
  for (const [hw, y] of [[190, 596], [212, 606]]) for (let x = 640 - hw; x < 640 + hw; x += 40) box(c, x, y, Math.min(640 + hw, x + 39), y + 10, TRIM, { round: 3, tex: 0.6 });
  // Braziers before the gate, and what is left of earlier visitors.
  for (const x of [430, 850]) {
    c.glow(x, 556, 74, '#ff6a18', 0.22);
    for (const d of [-1, 0, 1]) c.tube([[x + d * 6, 578], [x + d * 10, 594], [x + d * 14, 606], [x + d * 20, 620]], 2.6, 2, METAL);
    c.poly([[x - 26, 564], [x + 26, 564], [x + 16, 582], [x - 16, 582]], METAL, { round: 7 });
    flame(c, x, 566, 13, 40, 0, x, FIRE); flame(c, x - 10, 566, 7, 24, 1, x, FIRE); flame(c, x + 10, 566, 7, 26, 2, x, FIRE);
  }
  for (const [x, y, s] of [[176, 612, 1.6], [330, 648, 1.2], [965, 630, 1.4], [1130, 606, 1.8], [560, 686, 1.3]]) { rubble(c, x + 20, y + 6, s * 0.8, STONE); skull(c, x, y, s); c.tube([[x - 24, y + 14], [x - 16, y + 12], [x - 8, y + 16], [x + 4, y + 13]], 1.8, 1.8, ASH); }
  for (const [x, y] of [[70, 640], [1222, 660], [742, 664], [420, 700]]) rubble(c, x, y, 1.4, STONE);
}
