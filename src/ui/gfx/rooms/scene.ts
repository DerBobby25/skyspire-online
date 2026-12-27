// What is seen in the rooms of a dungeon besides its fights: a painted background for each and what moves in front of
// it. The pictures are painted by scripts/pixel/rooms.mjs, 640 by 480 with the floor line at 330.
import { motion } from '../../motion.svelte';
import { paintedOnce, picture } from '../pictures';
import type { Picture, Sprite } from '../scene';

const files = import.meta.glob<string>('../../../assets/rooms/*.png', { eager: true, query: '?url', import: 'default' });
const url = (name: string) => files[`../../../assets/rooms/${name}.png`]!;

export type RoomKind =
  | 'treasure' | 'hoard' | 'shop' | 'camp' | 'victory' | 'defeat'
  | 'shrine' | 'spring' | 'crossing' | 'collapse' | 'altar' | 'stranger' | 'smith' | 'sealed';

/** The room of each special event, by its title. */
export const EVENT_ROOMS: Record<string, RoomKind> = {
  'Forgotten Shrine': 'shrine', 'Clear Spring': 'spring', 'Cursed Crossing': 'crossing', 'Collapsing Floor': 'collapse',
  'Blood Altar': 'altar', 'Hooded Stranger': 'stranger', 'Wandering Smith': 'smith', 'Sealed Chest': 'sealed',
};

/** How a choice turned out, which colours what answers it. */
export type Tone = 'buff' | 'heal' | 'hurt' | 'curse' | 'glint' | 'none';
const TONES: Record<Tone, string> = { buff: '#ffd45a', heal: '#6ee7a0', hurt: '#ff4a4a', curse: '#b56bff', glint: '#7fe7e0', none: '#c8d0e8' };

/** A choice just made: when, on the page's clock, and how it turned out. */
export interface Deed {
  at: number;
  tone: Tone;
  /** The room is not left over it, and more can be chosen meanwhile. */
  stay?: boolean;
}

/** How long a choice is shown before the room is left. */
export const DEED_MS = 800;
/** When the lid of a reward chest flies open, after entering. */
export const OPEN_MS = 1000;

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

const light = (colour: string) => paintedOnce(`room light ${colour}`, 128, 128, (c) => {
  const fill = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  fill.addColorStop(0, `${colour}cc`);
  fill.addColorStop(0.4, `${colour}40`);
  fill.addColorStop(1, `${colour}00`);
  c.fillStyle = fill;
  c.fillRect(0, 0, 128, 128);
});
const dot = (colour: string) => paintedOnce(`room dot ${colour}`, 2, 2, (c) => {
  c.fillStyle = colour;
  c.fillRect(0, 0, 2, 2);
});
/** A thin flat ring, for ripples and shock waves. */
const ring = (colour: string) => paintedOnce(`room ring ${colour}`, 128, 128, (c) => {
  c.strokeStyle = colour;
  c.lineWidth = 4;
  c.beginPath();
  c.arc(64, 64, 60, 0, Math.PI * 2);
  c.stroke();
});
/** A ray of light, fading away from its foot. */
const ray = (colour: string) => paintedOnce(`room ray ${colour}`, 32, 128, (c) => {
  const fill = c.createLinearGradient(0, 128, 0, 0);
  fill.addColorStop(0, `${colour}aa`);
  fill.addColorStop(1, `${colour}00`);
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(14, 128);
  c.lineTo(0, 0);
  c.lineTo(32, 0);
  c.lineTo(18, 128);
  c.fill();
});
/** A sign of the hex. */
const glyph = (i: number) => paintedOnce(`room glyph ${i}`, 12, 12, (c) => {
  c.strokeStyle = '#d8a8ff';
  c.lineWidth = 2;
  c.beginPath();
  const paths = [[1, 1, 11, 11, 1, 11, 11, 1], [6, 1, 11, 11, 1, 11, 6, 1], [1, 6, 6, 1, 11, 6, 6, 11, 1, 6], [2, 1, 2, 11, 10, 3, 10, 11]][i % 4]!;
  c.moveTo(paths[0]!, paths[1]!);
  for (let k = 2; k < paths.length; k += 2) c.lineTo(paths[k]!, paths[k + 1]!);
  c.stroke();
});

/** A number from 0 to 1 that is always the same for `i`. */
const hash = (i: number) => {
  const v = Math.sin(i * 127.1) * 43758.5453;
  return v - Math.floor(v);
};

export function roomScene(kind: RoomKind, entered: number, deed: Deed | null, time: number, width: number, height: number): Sprite[] {
  const sprites: Sprite[] = [];
  const moving = motion.level !== 'minimal' && !reduced.matches;
  const full = motion.level === 'full' && !reduced.matches;
  const since = full ? time - entered : Infinity;
  const done = deed && full ? Math.max(0, Math.min(1, (time - deed.at) / DEED_MS)) : null;

  // The background covers the frame, its floor line a good way down, above the choices.
  // A little larger than needed, so that it can be drawn up above the choices.
  const s = Math.max(width / 640, (height / 480) * 1.16);
  const left = (width - 640 * s) / 2;
  let top = Math.min(0, Math.max(height - 480 * s, height * 0.56 - 330 * s));
  // The floor gives way now and then, and a blow shakes the room.
  let jolt = 0;
  if (full && kind === 'collapse' && time % 3600 < 500) jolt = Math.sin(time / 22) * 3 * (1 - (time % 3600) / 500);
  if (done !== null && deed!.tone === 'hurt') jolt = Math.sin(time / 18) * 8 * (1 - done);
  top += jolt * s;

  /** A picture at its place in the room: the middle of its lower edge, and how many of the room's pixels it spans. */
  const put = (image: Picture | null, x: number, y: number, w: number, h: number, more: Partial<Sprite> = {}) => {
    if (image) sprites.push({ image, x: left + (x - w / 2 + jolt) * s, y: top + (y - h) * s, w: w * s, h: h * s, ...more });
  };
  const prop = (name: string, x: number, y: number, w: number, h: number, more: Partial<Sprite> = {}) => put(picture(url(name)), x, y, w, h, more);
  const glow = (colour: string, x: number, y: number, size: number, alpha = 1) =>
    put(light(colour), x, y + size / 2, size, size, { alpha: Math.max(0, Math.min(1, alpha)), smooth: true });
  const speck = (colour: string, x: number, y: number, size: number, alpha = 1) => put(dot(colour), x, y, size, size, { alpha: Math.max(0, Math.min(1, alpha)) });
  const flicker = (at: number) => (full ? 0.75 + 0.14 * Math.sin(time / 130 + at) + 0.11 * Math.sin(time / 53 + at * 3) : 0.8);
  /** Specks drifting up (or, with a negative rise, down) from a strip of the room. */
  const motes = (colour: string, count: number, x: number, spread: number, y: number, rise: number, ms: number, size = 3) => {
    if (!full) return;
    for (let i = 0; i < count; i++) {
      const p = (time / ms + hash(i)) % 1;
      speck(colour, x + (hash(i + 40) - 0.5) * spread + Math.sin(i + p * 7) * 9, y - p * rise, size + (i % 3), Math.sin(p * Math.PI));
    }
  };

  const bg = kind === 'hoard' ? 'treasure' : kind;
  const back = picture(url(`bg-${bg}`));
  if (back) sprites.push({ image: back, x: left + jolt * s, y: top, w: 640 * s, h: 480 * s });
  // Where a shake lays the edge bare.
  if (jolt) sprites.unshift({ image: dot('#08060c'), x: 0, y: 0, w: width, h: height });

  if (kind === 'treasure' || kind === 'hoard') {
    const gold = kind === 'hoard';
    const colour = gold ? '#ffd45a' : '#ffb04a';
    for (const [i, x] of [100, 540].entries()) glow('#ff9a3a', x, 180, 130, flicker(i * 4));
    const fall = Math.min(1, since / 450), open = since >= OPEN_MS || !moving;
    // It drops in, lands with a bounce, shakes, and bursts open.
    const hop = fall < 1 ? (1 - fall * fall) * 260 : since < 700 ? Math.sin(((since - 450) / 250) * Math.PI) * 18 : 0;
    const shake = since > 700 && since < OPEN_MS ? Math.sin(time / 25) * 0.09 * ((since - 700) / 300) : 0;
    const age = since - OPEN_MS;
    if (open) {
      glow(colour, 320, 262, 300, 0.75);
      if (full) {
        for (let i = 0; i < 9; i++) {
          const turn = (i - 4) * 0.26 + Math.sin(time / 900 + i) * 0.05;
          const long = 190 * Math.min(1, age / 250);
          put(ray(colour), 320 + Math.sin(turn) * long / 2, 280 - Math.cos(turn) * long / 2 + long / 2, 34, long, { angle: turn, alpha: 0.35 + 0.2 * Math.sin(time / 300 + i * 2), smooth: true });
        }
      }
    }
    const scale = gold ? 1.5 : 1.3;
    prop(`${gold ? 'chest-gold' : 'chest'}${open ? '-open' : ''}`, 320, 352 - hop, 120 * scale, 110 * scale, { angle: shake });
    if (full && open) {
      // Coins spray out as it opens, and sparkles stay.
      if (age < 900) {
        for (let i = 0; i < 26; i++) {
          const p = age / 900, way = (hash(i) - 0.5) * 260;
          speck(i % 3 ? '#ffd45a' : '#fff2b0', 320 + way * p, 260 - (120 + hash(i + 9) * 130) * Math.sin(p * Math.PI * 0.85), 6, 1 - p * p);
        }
      }
      motes(gold ? '#fff2b0' : '#ffd45a', gold ? 22 : 12, 320, 170, 280, 170, 2600, 2);
    }
  } else if (kind === 'shop') {
    glow('#ffb04a', 384, 178, 110, flicker(1));
    const breath = moving && Math.floor(time / 1000) % 2 ? 2 : 0;
    // A purchase makes him hop; on the way out he bows and lifts his hat.
    const hop = done !== null && deed!.tone === 'glint' && done < 0.4 ? Math.sin((done / 0.4) * Math.PI) * 14 : 0;
    const bow = done !== null && deed!.tone === 'none' ? Math.sin(Math.min(1, done / 0.9) * Math.PI) : 0;
    const rise = 322 + breath - hop + bow * 12;
    prop('peddler', 320, rise, 130 * 1.15, 140 * 1.15);
    prop('hat', 320 + bow * 38, rise - 90 * 1.15 - bow * 34, 130 * 1.15, 50 * 1.15, { angle: bow * 0.55 });
    // His glasses catch the light every few seconds.
    if (full && time % 3800 < 160) for (const x of [308, 332]) glow('#ffffff', x, rise - 105, 26);
    prop('counter', 320, 378, 280 * 1.15, 80 * 1.15);
    motes('#ffd9a0', 14, 320, 460, 330, 240, 7000, 1);
  } else if (kind === 'camp') {
    const rest = done !== null && deed!.tone === 'heal', forge = done !== null && deed!.tone === 'buff';
    const flare = rest ? 1 + Math.sin(done! * Math.PI) * 0.9 : 1;
    glow('#ff7a1f', 320, 320, 330 * flare, flicker(0) * 0.9);
    const frame = moving ? Math.floor(time / 90) % 8 : 0;
    prop('fire', 320, 350, 64 * 1.5 * flare, 88 * 1.5 * flare, { from: [frame * 64, 0, 64, 88] });
    prop('logs', 320, 372, 120 * 1.4, 44 * 1.4);
    motes('#ffb04a', 22, 320, 70, 290, 230, 2300, 2);
    if (full) {
      // Smoke, and stars that twinkle.
      for (let i = 0; i < 5; i++) {
        const p = (time / 5000 + i / 5) % 1;
        glow('#8a8a9a', 320 + Math.sin(p * 5 + i) * 22, 230 - p * 200, 30 + p * 80, Math.sin(p * Math.PI) * 0.22);
      }
      for (let i = 0; i < 7; i++) speck('#ffffff', 190 + hash(i + 3) * 290, 80 + hash(i + 11) * 110, 3, Math.max(0, Math.sin(time / 500 + i * 2.3)));
    }
    if (forge) for (let i = 0; i < 30; i++) speck(i % 2 ? '#ffd45a' : '#fff6c8', 320 + (hash(i) - 0.5) * 300 * done!, 300 - Math.sin(done! * Math.PI * 0.8) * (60 + hash(i + 5) * 120), 5, 1 - done!);
  } else if (kind === 'shrine') {
    const pulse = full ? 0.6 + 0.35 * Math.sin(time / 600) : 0.7;
    glow('#3ae0f0', 320, 188, 150, pulse);
    for (const x of [236, 404]) glow('#ffb04a', x, 312, 60, flicker(x));
    if (full) {
      for (let i = 0; i < 10; i++) {
        const a = time / 1500 + (i / 10) * Math.PI * 2;
        speck('#a8ffff', 320 + Math.cos(a) * 66, 208 + Math.sin(a) * 18, Math.sin(a) > 0 ? 6 : 3, Math.sin(a) > 0 ? 1 : 0.5);
      }
    }
    motes('#5ae8f0', 18, 320, 260, 330, 220, 4200, 2);
  } else if (kind === 'spring') {
    glow('#8ae0c0', 320, 120, 200, full ? 0.5 + 0.12 * Math.sin(time / 800) : 0.55);
    if (moving) {
      // The water falls in short streaks.
      for (let i = 0; i < 14; i++) speck('#e8ffff', 310 + hash(i) * 20, 108 + ((time / 3.2 + hash(i + 7) * 230) % 230), 3, 0.8);
    }
    if (full) {
      for (let i = 0; i < 3; i++) {
        const p = (time / 1800 + i / 3) % 1;
        put(ring('#b8ffff'), 320, 346 + p * 20, 30 + p * 220, (30 + p * 220) * 0.2, { alpha: (1 - p) * 0.7, smooth: true });
      }
      for (let i = 0; i < 6; i++) glow('#fff2a0', 240 + hash(i) * 160, 340 + hash(i + 4) * 22, 16, Math.max(0, Math.sin(time / 420 + i * 1.9)));
      for (let i = 0; i < 9; i++) glow('#c8ff70', 90 + hash(i + 20) * 460 + Math.sin(time / 1300 + i) * 24, 190 + hash(i + 30) * 150 + Math.cos(time / 900 + i) * 16, 14, 0.4 + 0.5 * Math.sin(time / 500 + i));
    }
  } else if (kind === 'crossing') {
    glow('#8a48d8', 320, 190, 140, full ? 0.6 + 0.3 * Math.sin(time / 500) : 0.65);
    if (full) {
      for (let i = 0; i < 14; i++) {
        const p = (time / 4600 + hash(i)) % 1;
        glow('#7a30c8', 60 + hash(i + 8) * 520 + Math.sin(p * 6 + i) * 30, 470 - p * 190, 90 + p * 60, Math.sin(p * Math.PI) * 0.55);
      }
      for (let i = 0; i < 6; i++) {
        const a = time / 2600 + (i / 6) * Math.PI * 2;
        put(glyph(i), 320 + Math.cos(a) * 150, 208 + Math.sin(a) * 46, 18, 18, { alpha: 0.55 + 0.45 * Math.sin(time / 300 + i * 2) });
      }
    }
  } else if (kind === 'collapse') {
    glow('#d8581a', 320, 376, 190, flicker(2));
    const stone = picture(url('stone'));
    if (full) {
      for (let i = 0; i < 7; i++) {
        const p = (time / (1500 + hash(i) * 1400) + hash(i + 2)) % 1;
        const size = 0.6 + hash(i + 5);
        put(stone, 90 + hash(i + 3) * 460, p * p * 420, 24 * size, 22 * size, { angle: p * 9 + i });
      }
      motes('#c8a888', 20, 320, 500, 340, -90, 2400, 1);
    }
    motes('#ffb04a', 10, 320, 150, 376, 130, 2200, 2);
  } else if (kind === 'altar') {
    glow('#ff2030', 320, 190, 190, full ? 0.55 + 0.35 * Math.max(0, Math.sin(time / 380)) ** 6 : 0.6);
    for (const [i, [x, y]] of [[212, 310], [428, 310], [120, 328], [524, 330]].entries()) glow('#ffb04a', x!, y!, 70, flicker(i * 2));
    for (const x of [311, 329]) glow('#ff3040', x, 128, 26, flicker(x));
    if (full) {
      for (const [i, x] of [268, 318, 366].entries()) {
        const p = (time / 1100 + i / 3) % 1;
        speck('#d01828', x + 1, 326 + p * p * 40, 5, p < 0.9 ? 1 : 0);
      }
    }
    motes('#ff5a40', 16, 320, 300, 320, 210, 3600, 2);
  } else if (kind === 'stranger') {
    glow('#e8b04a', 424, 124, 140, flicker(0));
    const float = moving ? Math.sin(time / 1100) * 3 : 0;
    prop('stranger', 320, 352 + float, 110 * 1.25, 170 * 1.25);
    const shut = moving && time % 4600 < 150;
    if (!shut) for (const x of [311, 329]) glow('#ffd860', x, 352 + float - 170 * 1.25 + 44 * 1.25, 22, 0.9);
    // Something turns over his open hand.
    if (full) {
      const x = 346, y = 352 + float - 170 * 1.25 + 92 * 1.25 + Math.sin(time / 400) * 4;
      glow('#b56bff', x, y, 40, 0.8);
      speck('#f0d8ff', x, y + 4, 7);
    }
    if (full) for (let i = 0; i < 9; i++) glow('#8a9ab8', ((time / (60 + i * 7) + hash(i) * 900) % 900) - 130, 330 + hash(i + 6) * 80, 150, 0.2);
  } else if (kind === 'smith') {
    glow('#ff6a14', 149, 254, 190, flicker(1));
    // The hammer goes up slowly and comes down fast.
    const p = moving ? (time % 1300) / 1300 : 0.4;
    const angle = p < 0.62 ? 1.9 - Math.sin((p / 0.62) * Math.PI * 0.5) * 2.2 : p < 0.72 ? -0.3 + ((p - 0.62) / 0.1) ** 2 * 2.2 : 1.9;
    prop('smith', 222, 344, 120, 150);
    const x = 254, y = 262;
    prop('arm', x + Math.cos(angle) * 25 + Math.sin(angle) * 15, y + Math.sin(angle) * 25 - Math.cos(angle) * 15 + 45, 90, 90, { angle });
    if (full && p >= 0.72) {
      const q = (p - 0.72) / 0.28;
      glow('#ffd45a', 276, 300, 90 * (1 - q), 1 - q);
      for (let i = 0; i < 16; i++) speck(i % 2 ? '#ffd45a' : '#fff6c8', 276 + (hash(i) - 0.35) * 150 * q, 300 - Math.sin(q * Math.PI) * (20 + hash(i + 3) * 60), 4, 1 - q);
    }
    motes('#ffb04a', 10, 149, 60, 262, 130, 2000, 2);
  } else if (kind === 'sealed') {
    // It rattles now and then, as if something inside wanted out.
    const rattle = full && !deed && time % 2600 < 420 ? Math.sin(time / 24) * 0.06 : 0;
    const open = deed !== null;
    if (open) glow(TONES[deed.tone], 320, 290, 300, 0.8);
    prop(`chest${open ? '-open' : ''}`, 320, 366, 120 * 1.2, 110 * 1.2, { angle: rattle });
    if (!open) glow('#c8c8ff', 320, 300, 170, full ? 0.25 + 0.2 * Math.sin(time / 700) : 0.3);
    motes('#d8d8ff', 24, 320, 130, 340, 300, 8000, 1);
  } else if (kind === 'victory') {
    glow('#ffd870', 320, 190, 360, full ? 0.7 + 0.15 * Math.sin(time / 700) : 0.75);
    if (full) {
      for (let i = 0; i < 11; i++) {
        const turn = (i - 5) * 0.3 + Math.sin(time / 2200) * 0.12;
        put(ray('#ffe8a0'), 320 + Math.sin(turn) * 150, 200 - Math.cos(turn) * 150 + 150, 44, 300, { angle: turn, alpha: 0.22 + 0.14 * Math.sin(time / 500 + i * 1.7), smooth: true });
      }
      const colours = ['#ffd45a', '#fff2b0', '#6ee7a0', '#7fe7e0', '#ff8ab0'];
      for (let i = 0; i < 46; i++) {
        const p = (time / (2600 + hash(i) * 2400) + hash(i + 1)) % 1;
        speck(colours[i % colours.length]!, 40 + hash(i + 2) * 560 + Math.sin(p * 9 + i) * 16, p * 420, 4 + (i % 3), 1 - p ** 4);
      }
    }
  } else if (kind === 'defeat') {
    glow('#6a70a0', 320, 160, 240, full ? 0.45 + 0.15 * Math.sin(time / 900) : 0.5);
    motes('#9898a8', 30, 320, 540, 60, -340, 7000, 1);
    if (full) for (let i = 0; i < 8; i++) glow('#555a70', ((time / (90 + i * 9) + hash(i) * 900) % 900) - 130, 360 + hash(i + 6) * 70, 170, 0.3);
  }

  // What answers a choice: a flash, a wave and specks in its colour.
  if (done !== null && kind !== 'shop') {
    const colour = TONES[deed!.tone];
    glow(colour, 320, 260, 200 + 420 * done, (1 - done) * 0.9);
    put(ring(colour), 320, 260 + (60 + 500 * done) / 2, 60 + 500 * done, 60 + 500 * done, { alpha: 1 - done, smooth: true });
    for (let i = 0; i < 30; i++) {
      const a = hash(i) * Math.PI * 2, far = 40 + done * (90 + hash(i + 8) * 170);
      // Healing rises, a curse winds inwards, everything else flies apart.
      const x = deed!.tone === 'curse' ? 320 + Math.cos(a + done * 6) * (260 - far) : 320 + Math.cos(a) * far;
      const y = deed!.tone === 'heal' ? 350 - done * (80 + hash(i + 2) * 200) : deed!.tone === 'curse' ? 260 + Math.sin(a + done * 6) * (200 - far * 0.7) : 260 + Math.sin(a) * far * 0.8;
      speck(colour, x, y, deed!.tone === 'heal' ? 8 : 5, 1 - done);
    }
  } else if (done !== null && deed!.tone === 'glint') {
    // Coins cross the counter.
    for (let i = 0; i < 10; i++) {
      const p = Math.max(0, Math.min(1, done * 1.6 - i * 0.05));
      if (p > 0 && p < 1) speck('#7fe7e0', 320 + (hash(i) - 0.5) * 90 * (1 - p), 420 - p * 150 - Math.sin(p * Math.PI) * 50, 7);
    }
  }
  return sprites;
}
