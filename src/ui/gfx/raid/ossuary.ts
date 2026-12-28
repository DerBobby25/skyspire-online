// The first raid as a picture over the whole screen: its places, what stands in them and what moves. The pictures are
// painted by scripts/pixel/ossuary.mjs and ossuaryScenes.mjs.
import { motion } from '../../motion.svelte';
import { paintedOnce, picture } from '../pictures';
import type { Sprite } from '../scene';

const files = import.meta.glob<string>(['../../../assets/raids/ossuary/*.png', '../../../assets/monsters/ossuary/*.png'], { eager: true, query: '?url', import: 'default' });
const image = (path: string) => picture(files[`../../../assets/${path}.png`]!);
const place = (name: string) => image(`raids/ossuary/${name}`);

/** The measures of every place, the line the gate stands on and the line of the feet. */
const W = 480, H = 270, FLOOR = 214, FEET = 236;
/** How much finer than these measures the pictures are painted. */
const S = 4 / 3;
/** The room scripts/pixel leaves around a figure, and how many frames its strip has. */
const PAD = 12, FRAMES = 8;
const MONSTERS = [['reaver', 200, 168, 158], ['wraith', 200, 168, 158], ['hound', 200, 168, 158], ['executioner', 200, 168, 158]] as const;
/** The gatekeeper has a shape of its own for each phase, and an aura in the colour of its fire. */
const KEEPERS = [['bellwarden', 340, 248, 236], ['bellwarden2', 340, 248, 236], ['bellwarden3', 340, 248, 236]] as const;
const AURAS: Record<string, string> = { bellwarden2: '#c86a10', bellwarden3: '#d01820' };
/** How long it takes to change from one to the next, in milliseconds. */
const TURN = 4000;
/** The gatekeeper's shapes while they laugh. */
const LAUGHS = KEEPERS.map(([name, w, h, ground]) => [`${name}laugh`, w, h, ground] as const);

/** What the screen is asked to show. Times are those of the page's clock; 0 is never. */
export interface Look {
  view: 'field' | 'camp' | 'shop' | 'shady' | 'fight' | 'keeper' | 'opening' | 'fallen';
  /** Which stretch of the forest the run is in, from 0; null once it is behind. */
  woods: number | null;
  /** How far along the way to the gate the run is, 0 to 1 once the forest is behind: the gate comes closer. */
  way: number;
  monster: number;
  phase: number;
  /** When this view began, when the enemy was last hit and when the hero was. */
  since: number;
  hit: number;
  struck: number;
  /** When the enemy began to appear and to fall, and how long each takes in milliseconds. */
  born: number;
  birth: number;
  died: number;
  death: number;
  /** When the gatekeeper began to change into the shape of its phase. */
  turned: number;
  /** Toll of the Living: how brightly the great bell burns with the hero's life, from 0 to 1. */
  toll: number;
  /** The gatekeeper's laughter: from when to when, and from when the head is thrown back. */
  laugh: { from: number; finale: number; until: number } | null;
  /** The blow that has just come down: which of the three, and when. */
  smite: { kind: number; at: number; dodged: boolean } | null;
  /** What the trader is saying: from when, and each syllable in seconds after that. */
  talk: { from: number; syllables: [at: number, length: number][] } | null;
}

const chance = (i: number) => {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

const still = () => motion.level === 'minimal' || matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v: number) => Math.max(0, Math.min(1, v));

const AURA = 32;
/** A dark aura, edged in green, that lifts a figure off what is behind it. */
function auraOf(img: HTMLImageElement, name: string, shown: number, wide: number, high: number) {
  return paintedOnce(`aura ${name} ${shown}`, wide + AURA * 2, high + AURA * 2, (c) => {
    // Only the shadow lands on this canvas: the figure itself is drawn beyond its edge.
    c.shadowOffsetX = wide + AURA * 2;
    for (const [colour, blur] of [['#000', 29], ['#000', 29], [AURAS[name.replace('laugh', '')] ?? '#1c8a5a', 12]] as const) {
      c.shadowColor = colour;
      c.shadowBlur = blur;
      c.drawImage(img, shown * wide, 0, wide, high, -wide - AURA, AURA, wide, high);
    }
  });
}

/** The red light of the Bellwarden's toll. */
const tollGlow = () => paintedOnce('toll glow', 128, 128, (c) => {
  const light = c.createRadialGradient(64, 64, 4, 64, 64, 64);
  light.addColorStop(0, '#ff5030d0');
  light.addColorStop(0.45, '#e0180c70');
  light.addColorStop(1, '#a0000000');
  c.fillStyle = light;
  c.fillRect(0, 0, 128, 128);
});

/** The pixels of one frame of a figure drawn in `w` by `h`. */
const frameOf = (w: number, h: number) => [Math.ceil(w * S) + Math.round(PAD * S) * 2, Math.ceil(h * S) + Math.round(PAD * S) * 2] as const;

/** Paints the auras ahead of time, behind the loading screen. */
export function prepareOssuary(): void {
  tollGlow();
  for (const [name, w, h] of [...MONSTERS, ...KEEPERS, ...LAUGHS]) {
    const img = image(`monsters/ossuary/${name}`);
    if (img) for (let shown = 0; shown < FRAMES; shown++) auraOf(img, name, shown, ...frameOf(w, h));
  }
}

export function ossuaryScene(look: Look, time: number, width: number, height: number): Sprite[] {
  const k = Math.max(width / W, height / H), left = (width - W * k) / 2, top = height - H * k;
  const out: Sprite[] = [];
  const add = (img: HTMLImageElement | null | undefined, x: number, y: number, w?: number, h?: number, more: Partial<Sprite> = {}) => {
    if (img) out.push({ image: img, x: left + x * k, y: top + y * k, w: (w ?? img.naturalWidth / S) * k, h: (h ?? img.naturalHeight / S) * k, ...more });
  };
  const calm = still(), full = !calm && motion.level === 'full';
  const frame = calm ? 0 : Math.floor(time / 100);
  const age = calm ? Infinity : time - look.since;
  const flame = (name: string, x: number, base: number, wide: number, high: number, grow = 1, alpha = 1) =>
    add(place(name), x - (wide * grow) / 2, base - (high - 4) * grow, wide * grow, high * grow, { from: [(frame % 4) * Math.ceil(wide * S), 0, Math.ceil(wide * S), Math.ceil(high * S)], alpha });
  const figure = (spec: readonly [string, number, number, number], folder: string) => {
    const [still_, w, h, ground] = spec;
    // Laughing at its own entrance or over a blow that landed. Without motion it stands as it always does.
    const keeper = look.view === 'keeper';
    const jeer = keeper && !calm && !look.died && look.laugh && time >= look.laugh.from && time < look.laugh.until ? look.laugh : null;
    const smirk = keeper && !calm && !look.died && !!look.smite && !look.smite.dodged && time - look.smite.at > 300 && time - look.smite.at < 1800;
    const laughing = !!jeer || smirk;
    const thrown = !!jeer && time >= jeer.finale;
    const name = laughing ? `${still_}laugh` : still_;
    const img = image(`${folder}/${name}`);
    const [px, py] = frameOf(w, h), wide = px / S, high = py / S;
    // Arrives from below, lunges when it strikes, is thrown aside when struck.
    const rise = clamp(age / (keeper ? 1800 : 300));
    const lunge = full ? Math.max(0, 1 - (time - look.struck) / 220) : 0;
    const jolt = calm ? 0 : Math.max(0, 1 - (time - look.hit) / 160);
    // A gatekeeper is drawn a little smaller than painted, so that its bar stays clear above it.
    // With its head thrown back it swells and shakes.
    const grow = (keeper ? 0.86 : 1) * (1 + 0.07 * lunge + (thrown && full ? 0.05 : 0));
    const x = W / 2 - (wide * grow) / 2 + Math.sin(time / 18) * jolt * (keeper ? 1.5 : 4) + (thrown && full ? Math.sin(time / 16) * 3 : 0);
    // Its blow has landed: it shakes with laughter.
    const gloat = keeper && look.smite && !look.smite.dodged && full ? Math.max(0, 1 - (time - look.smite.at - 300) / 1500) : 0;
    const y = (keeper ? FEET + 4 : FEET) - (ground + PAD) * grow + (1 - rise) * 24 + lunge * 6 - Math.abs(Math.sin(time / 70)) * Math.max(Math.min(1, gloat), jeer && full ? 0.6 : 0) * 9;
    // The jaws keep time with the barking; at the end they stay wide and tremble.
    const bark = Math.floor(time / (full ? 75 : 130));
    const shown = !laughing ? frame % FRAMES : thrown ? (bark % 2 ? 7 : 3) : bark % FRAMES;
    const from = [shown * px, 0, px, py] as const;
    if (!img) return;
    // How far it has appeared and how far it has fallen, each from 0 to 1.
    const born = look.born ? clamp((time - look.born) / look.birth) : 1;
    // How far the change into a new shape has come.
    const turn = keeper && look.turned && !calm ? clamp((time - look.turned) / TURN) : 1;
    const fallen = look.died ? clamp((time - look.died) / look.death) : 0;
    const floats = !keeper && look.monster === 1;
    const whole = (alpha: number, dx = 0) => {
      const room = AURA / S;
      const aura = auraOf(img, name, shown, px, py);
      add(aura as unknown as HTMLImageElement, x + dx - room * grow, y - room * grow, (wide + room * 2) * grow, (high + room * 2) * grow, { alpha, smooth: true });
      add(img, x + dx, y, wide * grow, high * grow, { from, alpha });
    };
    /** The figure in pieces: at 0 whole, at 1 strewn over the ground, or risen away if it floats. */
    const pieces = (apart: number, alpha: number) => {
      const cols = 8, rows = 10;
      for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
        const i = row * cols + col;
        const sx = Math.round((col * px) / cols), sy = Math.round((row * py) / rows);
        const sw = Math.round(((col + 1) * px) / cols) - sx, sh = Math.round(((row + 1) * py) / rows) - sy;
        const homeX = x + (sx / S) * grow, homeY = y + (sy / S) * grow;
        // Each piece sets off a little later than the last, from the top down.
        const own = clamp(apart * 1.5 - (row / rows) * 0.3 - chance(i) * 0.2);
        const toX = homeX + (chance(i + 7) - 0.5) * (keeper ? 180 : 90) + (col - cols / 2) * 6;
        const toY = floats ? homeY - 70 - chance(i + 3) * 90 : FEET - (sh / S) * grow * 0.7 + chance(i + 3) * 12;
        add(img, homeX + (toX - homeX) * own, homeY + (toY - homeY) * own * own, (sw / S) * grow, (sh / S) * grow, { from: [shown * px + sx, sy, sw, sh], alpha, angle: (chance(i + 11) - 0.5) * own * 6 });
      }
    };
    /** Green fire that bursts from the ground around it. */
    const eruption = (strength: number) => {
      const spread = keeper ? 34 : 24;
      for (let i = 0; i < 7; i++) flame('greenfire', W / 2 + (i - 3) * spread, FEET + 6, 40, 52, (1.9 - Math.abs(i - 3) * 0.3) * (0.4 + strength * 0.6), strength);
    };

    if (fallen > 0) {
      if (calm) whole(1 - fallen);
      else if (fallen < 0.3) {
        // It shudders and flickers before it comes apart.
        whole(frame % 2 ? 0.55 : 1, Math.sin(time / 22) * 8 * (fallen / 0.3 + 0.4));
      } else {
        const apart = clamp((fallen - 0.3) / 0.55);
        pieces(apart, 1 - clamp((fallen - 0.75) / 0.25));
        // Its soul leaves it.
        const up = clamp((fallen - 0.3) / 0.7);
        flame('greenfire', W / 2 + Math.sin(up * 9) * 16, FEET - 60 - up * 190, 40, 52, keeper ? 2.6 : 1.6, 1 - up);
        eruption(Math.max(0, 1 - Math.abs(fallen - 0.4) * 4));
      }
    } else if (born < 1) {
      if (calm) whole(born);
      else {
        eruption(clamp(born / 0.2) * (1 - clamp((born - 0.7) / 0.3)));
        const together = clamp((born - 0.15) / 0.7);
        if (together >= 1) whole(1, Math.sin(time / 20) * (1 - born) * 20);
        else if (together > 0) pieces(1 - together * together * (3 - 2 * together), clamp(together * 4));
      }
    } else if (turn < 0.5) {
      // The old shape shakes harder and harder and is lifted by what breaks out of it.
      const up = turn / 0.5;
      eruption(up);
      const lift = up * up * 16;
      const shake = Math.sin(time / 17) * (2 + up * 12);
      const room = AURA / S;
      add(auraOf(img, name, shown, px, py) as unknown as HTMLImageElement, x + shake - room * grow, y - lift - room * grow, (wide + room * 2) * grow, (high + room * 2) * grow, { alpha: 1, smooth: true });
      add(img, x + shake, y - lift, wide * grow, high * grow, { from, angle: Math.sin(time / 40) * up * 0.05, alpha: up > 0.7 && frame % 2 ? 0.6 : 1 });
    } else if (turn < 1) {
      // The new one slams down out of the light, and splinters fly.
      const down = clamp((turn - 0.5) / 0.14);
      const big = 1 + (1 - down) * 0.35;
      const quake = Math.sin(time / 14) * Math.max(0, 1 - (turn - 0.5) / 0.3) * 9;
      eruption(1 - clamp((turn - 0.5) / 0.35));
      add(img, x + quake - (wide * grow * (big - 1)) / 2, y - (high * grow * (big - 1)) - (1 - down) * 30, wide * grow * big, high * grow * big, { from });
      if (down >= 1) whole(1, quake);
    } else whole(1);
  };

  /** The blow that landed, over everything else. Without motion it only stands there for a moment. */
  const smite = () => {
    const s = look.smite;
    const age_ = s ? time - s.at : Infinity;
    if (!s || age_ < 0 || age_ >= 1500) return;
    const fade = 1 - clamp((age_ - 1000) / 500);
    if (s.dodged) return dodged(s.kind, age_, fade);
    if (s.kind === 0) {
      // The bell drops on the hero's side, bounces once and rings.
      const down = full ? clamp(age_ / 230) : 1;
      const bounce = full && down >= 1 ? Math.abs(Math.sin(clamp((age_ - 230) / 260) * Math.PI)) * 14 : 0;
      const quake = full && down >= 1 ? Math.sin(time / 12) * Math.max(0, 1 - (age_ - 230) / 400) * 5 : 0;
      add(place('smite-bell'), -10 + quake, H - 180 - (1 - down * down) * 300 - bounce, 170, 180, { alpha: fade });
      if (down >= 1) for (const delay of [0, 160, 320]) {
        const r = clamp((age_ - 230 - delay) / 600);
        if (r > 0 && r < 1) add(place('ring'), 75 - 260 * r, H - 24 - 90 * r, 520 * r, 180 * r, { alpha: 1 - r });
      }
    } else if (s.kind === 1) {
      // The floor breaks open from left to right.
      const img = place('smite-spikes');
      if (!img) return;
      const step = img.naturalWidth / 12;
      for (let i = 0; i < 12; i++) {
        const up = full ? clamp((age_ - i * 35) / 140) : 1;
        const sink = full ? clamp((age_ - 1100) / 400) : 0;
        add(img, i * 40, H + 4 - 130 * up * (1 - sink), 40, 130, { from: [i * step, 0, step, img.naturalHeight], alpha: fade });
      }
      if (full) for (let i = 0; i < 40; i++) {
        const t = clamp((age_ - chance(i) * 300) / 700);
        if (t > 0 && t < 1) add(place('flash'), chance(i + 1) * W, H - 30 - Math.sin(t * Math.PI) * (40 + chance(i + 2) * 90), 3, 3, { alpha: 1 - t, angle: t * 9 });
      }
    } else {
      // Death's face comes out of the gatekeeper and over the whole screen.
      const near = full ? clamp(age_ / 1100) : 0.45;
      const big = 0.4 + near * near * 2.4;
      add(place('smite-death'), W / 2 - 80 * big, 110 - 80 * big + near * 40, 160 * big, 180 * big, { alpha: full ? 1 - clamp((age_ - 950) / 500) : fade });
      if (full) for (const delay of [0, 200]) {
        const r = clamp((age_ - delay) / 700);
        if (r > 0 && r < 1) add(place('ring'), W / 2 - 340 * r, 130 - 210 * r, 680 * r, 420 * r, { alpha: 1 - r });
      }
    }
  };

  /** Golden splinters thrown off a point. */
  const sparks = (x: number, y: number, age_: number, seed: number) => {
    const t = clamp(age_ / 600);
    if (!full || t <= 0 || t >= 1) return;
    for (let i = 0; i < 22; i++) {
      const a = chance(i + seed) * Math.PI * 2, far = t * (40 + chance(i + seed + 1) * 130);
      add(place('flash'), x + Math.cos(a) * far, y + Math.sin(a) * far * 0.7 + t * t * 60, 3, 3, { alpha: 1 - t, angle: t * 8 + i });
    }
  };

  /** The same three blows, answered in time: each is turned aside before it arrives. */
  const dodged = (kind: number, age_: number, fade: number) => {
    const ward = (alpha: number) => add(place('smite-ward'), -28, H - 88, 150, 92, { alpha, smooth: true });
    if (kind === 0) {
      // The bell strikes the ward and is flung away, tumbling.
      const down = full ? clamp(age_ / 230) : 1;
      const off = full ? clamp((age_ - 230) / 800) : 0;
      ward(fade);
      add(place('smite-bell'), -10 + off * 420, H - 250 - (1 - down * down) * 260 - Math.sin(off * Math.PI * 0.75) * 110 + off * off * 90, 170, 180, { angle: off * 3.4, alpha: fade * (1 - off * 0.4) });
      sparks(75, H - 74, age_ - 230, 3);
    } else if (kind === 1) {
      // The thorns come up and burst against a golden wave.
      const img = place('smite-spikes');
      ward(fade);
      if (!img) return;
      const step = img.naturalWidth / 12, tall = img.naturalHeight / 3;
      const burst = full ? clamp((age_ - 420) / 700) : 0;
      for (let i = 3; i < 12; i++) {
        const up = full ? clamp((age_ - i * 25) / 160) * 0.8 : 0.8;
        for (let part = 0; part < 3; part++) {
          const out_ = clamp(burst * 1.6 - (i - 3) * 0.05);
          const x = i * 40 + (chance(i * 3 + part) - 0.5) * out_ * 110;
          const y = H + 4 - 130 * up + part * (130 / 3) - out_ * (50 - part * 12) + out_ * out_ * 110;
          add(img, x, y, 40, 130 / 3, { from: [i * step, part * tall, step, tall], angle: (chance(i + part * 7) - 0.5) * out_ * 6, alpha: fade * (1 - out_) });
        }
        sparks(i * 40 + 20, H - 60, age_ - 420 - (i - 3) * 25, i);
      }
      const sweep = full ? clamp((age_ - 360) / 320) : 0.5;
      if (sweep > 0 && sweep < 1) add(place('smite-slash'), -200 + sweep * 560, H - 90, 260, 30, { alpha: 1 - sweep * 0.5 });
    } else {
      // Death's face comes close and is cut in two.
      const near = full ? clamp(age_ / 500) : 1;
      const big = 0.4 + near * near * 0.9, part = full ? clamp((age_ - 520) / 650) : 0;
      const x = W / 2 - 80 * big, y = 112 - 80 * big, wide = 160 * big, high = 180 * big;
      const img = place('smite-death');
      for (const side of [-1, 1]) {
        const dx = side * part * 90, dy = side * part * 34 + part * part * 50;
        // Above and below a line that runs through its middle, a little aslant.
        const lx = left + (x + dx) * k, rx = left + (x + wide + dx) * k;
        const ly = top + (y + high * 0.56 + dy) * k, ry = top + (y + high * 0.4 + dy) * k;
        const edge = side < 0 ? top + (y - 20 + dy) * k : top + (y + high + 20 + dy) * k;
        add(img, x + dx, y + dy, wide, high, { alpha: fade * (1 - part), clip: part > 0 ? [lx, ly, rx, ry, rx, edge, lx, edge] : undefined });
      }
      const cut = full ? clamp((age_ - 430) / 130) : 1;
      if (cut > 0) add(place('smite-slash'), W / 2 - 210, 112 + 80 * 0.1 - 20, 420 * cut, 40, { angle: -0.13, alpha: 1 - clamp((age_ - 700) / 400) });
      sparks(W / 2, 112, age_ - 520, 9);
    }
  };

  /** The blast of a change: a ring running out, splinters and a flash. */
  const blast = () => {
    const turn = look.turned && !calm ? (time - look.turned) / TURN : 1;
    if (turn < 0.5 || turn >= 1) return;
    const out_ = clamp((turn - 0.5) / 0.3);
    for (const delay of [0, 0.25]) {
      const r = clamp(out_ * (1 + delay) - delay);
      if (r > 0 && r < 1) add(place('ring'), W / 2 - 360 * r, 130 - 220 * r, 720 * r, 440 * r, { alpha: 1 - r });
    }
    if (full) for (let i = 0; i < 26; i++) {
      const a = chance(i) * Math.PI * 2, far = out_ * (120 + chance(i + 5) * 160);
      const img = place('flash');
      add(img, W / 2 + Math.cos(a) * far, 130 + Math.sin(a) * far * 0.6 + out_ * out_ * 90, 3 + chance(i + 9) * 4, 3 + chance(i + 13) * 4, { alpha: 1 - out_, angle: out_ * 7 + i });
    }
    const flash = 1 - clamp((turn - 0.5) / 0.12);
    if (flash > 0) add(place('flash'), 0, 0, W, H, { alpha: full ? flash : flash * 0.4 });
  };

  switch (look.view) {
    case 'camp':
      add(place('camp'), 0, 0);
            flame('campfire', 200, FLOOR + 20, 56, 68);
      break;
    case 'shady':
      add(place('shady'), 0, 0);
      break;
    case 'shop': {
      add(place('shop'), 0, 0);
            // The mouth opens with each syllable.
      const said = look.talk ? (time - look.talk.from) / 1000 : -1;
      const open = look.talk?.syllables.some(([at, length]) => said >= at && said < at + length) ? 1 + (Math.floor(time / 90) % 2) : 0;
      add(place('mouth'), 228, 108, 24, 18, { from: [open * 32, 0, 32, 24] });
      break;
    }
    case 'keeper':
    case 'opening': {
      // The doors part when the gatekeeper has fallen, and the next land shows.
      const open = look.view === 'opening' ? (calm ? 1 : clamp((time - look.since - 600) / 2600)) : 0;
      if (open > 0) add(place('beyond'), 0, 0);
      add(place('door'), 128 - open * 112, 24);
      add(place('door'), 240 + open * 112, 24, undefined, undefined, { flip: true });
      add(place('gate'), 0, 0);
      // The room follows once the new shape stands.
      const changing = look.view === 'keeper' && look.turned && !calm && time - look.turned < TURN / 2;
      const phase = changing ? look.phase - 1 : look.phase;
      if (look.view === 'keeper' && phase === 2) add(place('cracks'), 0, 0, undefined, undefined, { alpha: calm ? 1 : 0.75 + 0.25 * Math.sin(time / 260) });
      for (const x of [56, 424]) flame('greenfire', x, FLOOR - 2, 40, 52);
      if (look.view === 'keeper') {
        if (phase > 0) add(place('rage'), 0, 0, undefined, undefined, { alpha: phase === 1 ? 0.45 : 0.9 });
        add(place('shade'), 0, 0, W, H, { alpha: 0.4 });
        figure(KEEPERS[phase]!, 'monsters/ossuary');
        if (look.toll > 0 && !look.died) {
          const beat = full ? 0.75 + 0.25 * Math.sin(time / 170) : 1;
          const size = (96 + look.toll * 40) * (full ? 0.96 + 0.04 * beat : 1);
          // Around the bell in their chest, which hangs almost still.
          add(tollGlow() as unknown as HTMLImageElement, W / 2 - size / 2, 155 - size / 2, size, size, { alpha: look.toll * beat, smooth: true });
        }
        blast();
      }
      break;
    }
    default: {
      if (look.woods === null) {
        add(place('sky'), 0, 0);
        const near = 0.6 + look.way * 1.5;
        add(place('far'), W / 2 - 60 * near, FLOOR - 4 - 100 * near, 120 * near, 100 * near);
        add(place('ground'), 0, 0);
              } else {
        add(place('wood'), 0, 0);
                // The forest thins: in its last stretch the gate shows between the trees.
        if (look.woods >= 2) add(place('far'), W / 2 - 35, FLOOR - 72, 70, 58);
        else add(place('woodmid'), 0, 0, undefined, undefined, { flip: look.woods === 1 });
        add(place('woodground'), 0, 0);
              }
      for (const x of [86, 394]) flame('greenfire', x, FLOOR - 24, 40, 52);
      if (look.view === 'fight') figure(MONSTERS[look.monster % MONSTERS.length]!, 'monsters/ossuary');
      if (look.view === 'fallen') add(place('rage'), 0, 0);
    }
  }

  // Ash falls over everything out of doors.
  if (look.view !== 'shop') {
    const drift = (name: string, speed: number, sway: number) => {
      const fall = calm ? 0 : Math.floor((time / speed) % 270);
      add(place(name), 0, 0, W, H, { from: [calm ? 0 : Math.floor(Math.sin(time / 2600) * sway), -Math.floor(fall * S), Math.ceil(W * S), Math.ceil(H * S)], tile: true });
    };
    drift('ash', 90, 8);
    if (motion.level === 'full') drift('ashnear', 45, 16);
  }
  // A blow that lands shows red at the edges for a moment.
  const hurt = full ? Math.max(0, 1 - (time - look.struck) / 300) : 0;
  if (hurt > 0) add(place('rage'), 0, 0, undefined, undefined, { alpha: hurt * 0.7 });
  smite();
  return out;
}
