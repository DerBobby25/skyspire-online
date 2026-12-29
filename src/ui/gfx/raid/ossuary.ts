// The raids with pictures of their own, as one picture over the whole screen: the places, what stands in them and what
// moves. They are painted by scripts/pixel/ossuary.mjs, ossuaryScenes.mjs, festering.mjs, festeringScenes.mjs,
// abyss.mjs and abyssScenes.mjs. The abyss has traders of its own.
import { motion } from '../../motion.svelte';
import { vortexFrame, vortexSheet } from './vortex';
import { changing as jailerChanging, drawChange, stance } from './jailer';
import { paintedOnce, picture } from '../pictures';
import type { Sprite } from '../scene';

const files = import.meta.glob<string>(['../../../assets/raids/{ossuary,festering,abyss}/*.png', '../../../assets/monsters/{ossuary,festering,abyss}/*.png'], { eager: true, query: '?url', import: 'default' });
const image = (path: string) => picture(files[`../../../assets/${path}.png`]!);
const place = (name: string) => image(`raids/ossuary/${name}`);
const place2 = (name: string) => image(`raids/festering/${name}`);
const place3 = (name: string) => image(`raids/abyss/${name}`);

/** The measures of every place, the line the gate stands on and the line of the feet. */
const W = 480, H = 270, FLOOR = 214, FEET = 236;
/** How much finer than these measures the pictures are painted. */
const S = 4 / 3;
/** The room scripts/pixel leaves around a figure, and how many frames its strip has. */
const PAD = 12, FRAMES = 8;
const MONSTERS = [['reaver', 200, 168, 158], ['wraith', 200, 168, 158], ['hound', 200, 168, 158], ['executioner', 200, 168, 158]] as const;
/** The gatekeeper has a shape of its own for each phase, and an aura in the colour of its fire. */
const KEEPERS = [['bellwarden', 340, 248, 236], ['bellwarden2', 340, 248, 236], ['bellwarden3', 340, 248, 236]] as const;
const DEEP_MONSTERS = [['brute', 200, 168, 158], ['crawler', 200, 168, 158], ['priest', 200, 168, 158], ['mother', 200, 168, 158]] as const;
const SHEPHERDS = [['shepherd', 340, 248, 236], ['shepherd2', 340, 248, 236], ['shepherd3', 340, 248, 236]] as const;
const ABYSS_MONSTERS = [['ghoul', 200, 168, 158], ['warder', 200, 168, 158], ['stalker', 200, 168, 158], ['penitent', 200, 168, 158]] as const;
/** One shape for each of his four phases; the angel of the first three reaches past both edges of the field. */
const JAILERS = [['jailer', 640, 270, 262], ['jailer2', 640, 270, 262], ['jailer3', 640, 270, 262], ['jailer4', 480, 270, 262]] as const;
const AURAS: Record<string, string> = { ghoul: '#5a22b0', warder: '#7a2ae0', stalker: '#8a30e8', penitent: '#a04810', jailer: '#5a22b0', jailer2: '#7a2ae0', jailer3: '#c06018', jailer4: '#d02050',  bellwarden2: '#c86a10', bellwarden3: '#d01820', shepherd: '#5c7a10', shepherd2: '#a01c78', shepherd3: '#c8500c' };
/** The stretches of the abyss, from the broken stair to the threshold. */
const HEIGHTS = ['stair', 'cells', 'threshold'];
/** The stretches of the deep, from the way down to where the flock is kept. */
const STRETCHES = ['throat', 'pastures', 'womb'];
/** How long it takes to change from one to the next, in milliseconds. */
const TURN = 4000;
/** What a gatekeeper does besides standing: the Bellwarden laughs; the Shepherd sings, and hushes whom he has struck. */
const posed = (keepers: readonly (readonly [string, number, number, number])[], pose: string) => keepers.map(([name, w, h, ground]) => [`${name}${pose}`, w, h, ground] as const);
/** Every figure of each land, with the folder its pictures are in. */
const CAST = [
  { folder: 'monsters/ossuary', figures: [...MONSTERS, ...KEEPERS, ...posed(KEEPERS, 'laugh')] },
  { folder: 'monsters/festering', figures: [...DEEP_MONSTERS, ...SHEPHERDS, ...posed(SHEPHERDS, 'sing'), ...posed(SHEPHERDS, 'hush')] },
  { folder: 'monsters/abyss', figures: [...ABYSS_MONSTERS, ...JAILERS] },
];

/** What the screen is asked to show. Times are those of the page's clock; 0 is never. */
export interface Look {
  /** Which land the pictures are of: the ossuary, the deep or the abyss. */
  land: 0 | 1 | 2;
  /** In the deep, which of its three stretches the run is in. */
  stretch: number;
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
  laugh: { from: number; finale: number; until: number; notes?: number[] } | null;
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
    for (const [colour, blur] of [['#000', 29], ['#000', 29], [AURAS[name.replace(/(laugh|sing|hush)$/, '')] ?? '#1c8a5a', 12]] as const) {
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

/** A soft point of light in the colours of the deep: the spores that bear its monsters, and take them back. */
const DOTS = { bright: ['#f4ffb0', '#b8e020'], dim: ['#a8d040', '#4a7a1c'], haze: ['#8aa83090', '#4a2a6a40'], vbright: ['#f0dcff', '#a850ff'], vdim: ['#ffc070', '#c85008'], vhaze: ['#8a50d090', '#2a085840'] } as const;
const sporeDot = (name: keyof typeof DOTS) => paintedOnce(`spore ${name}`, 64, 64, (c) => {
  const [core, rim] = DOTS[name];
  const light = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  light.addColorStop(0, core!);
  light.addColorStop(name.endsWith('haze') ? 0.55 : 0.3, rim!);
  light.addColorStop(1, `${rim!.slice(0, 7)}00`);
  c.fillStyle = light;
  c.fillRect(0, 0, 64, 64);
});

/** The pixels of one frame of a figure drawn in `w` by `h`. */
const frameOf = (w: number, h: number) => [Math.ceil(w * S) + Math.round(PAD * S) * 2, Math.ceil(h * S) + Math.round(PAD * S) * 2] as const;

/** Paints the auras ahead of time, behind the loading screen. */
export function prepareOssuary(): void {
  tollGlow();
  for (const name of Object.keys(DOTS) as (keyof typeof DOTS)[]) sporeDot(name);
  for (const { folder, figures } of CAST) for (const [name, w, h] of figures) {
    const img = image(`${folder}/${name}`);
    if (img) for (let shown = 0; shown < FRAMES; shown++) auraOf(img, name, shown, ...frameOf(w, h));
  }
}

/** When the maelstrom of the last phase opened, and when it was last shown. */
const vortex = { from: 0, seen: -Infinity };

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
  /** How far into a change of shape the Jailer is, in seconds; null when he stands as he is. */
  const shifting = look.land === 2 && look.view === 'keeper' && !calm && !look.died ? jailerChanging(look.phase, look.turned, time) : null;
  const figure = (spec: readonly [string, number, number, number], folder: string) => {
    const [still_, w, h, ground] = spec;
    // Laughing at its own entrance or over a blow that landed. Without motion it stands as it always does.
    const keeper = look.view === 'keeper';
    const jeer = keeper && !calm && !look.died && look.laugh && time >= look.laugh.from && time < look.laugh.until ? look.laugh : null;
    const smirk = keeper && !calm && !look.died && !!look.smite && !look.smite.dodged && time - look.smite.at > 300 && time - look.smite.at < 1800;
    const deep = look.land === 1, abyss = look.land === 2;
    const posing = !!jeer || smirk;
    // Only the Bellwarden laughs: with barking jaws, a thrown back head and shaking shoulders.
    const laughing = posing && !look.land;
    const thrown = laughing && !!jeer && time >= jeer.finale;
    // The Jailer has no face to laugh with: as he screams, all of him swells and shakes.
    const scream = abyss && !!jeer && full;
    // A singer's mouth closes for a moment before each new note.
    const breath = !!jeer?.notes?.some((note) => note > 0 && time - jeer.from >= note - 110 && time - jeer.from < note);
    const name = posing && !abyss && !(deep && breath) ? `${still_}${deep ? (jeer ? 'sing' : 'hush') : 'laugh'}` : still_;
    const img = image(`${folder}/${name}`);
    const [px, py] = frameOf(w, h), wide = px / S, high = py / S;
    // Arrives from below, lunges when it strikes, is thrown aside when struck. The Jailer does neither: nothing moves him.
    const unmoved = keeper && abyss;
    const rise = clamp(age / (keeper ? 1800 : 300));
    const lunge = full && !unmoved ? Math.max(0, 1 - (time - look.struck) / 220) : 0;
    const jolt = calm || unmoved ? 0 : Math.max(0, 1 - (time - look.hit) / 160);
    // What was inside the Jailer stands larger than the field, about its middle.
    const beast = still_ === 'jailer4';
    // A gatekeeper is drawn a little smaller than painted, so that its bar stays clear above it.
    // With its head thrown back it swells and shakes.
    const grow = (keeper ? (beast ? stance(3).scale : abyss ? 0.9 : 0.86) : 1) * (1 + 0.07 * lunge + (thrown && full ? 0.05 : 0) + (scream ? 0.06 : 0));
    const x = W / 2 - (wide * grow) / 2 + Math.sin(time / 18) * jolt * (keeper ? 1.5 : 4) + (thrown && full ? Math.sin(time / 16) * 3 : 0) + (scream ? Math.sin(time / 14) * 5 : 0);
    // Its blow has landed: it shakes with laughter.
    const gloat = !look.land && keeper && look.smite && !look.smite.dodged && full ? Math.max(0, 1 - (time - look.smite.at - 300) / 1500) : 0;
    const y = (beast ? stance(3).y - (high * grow) / 2 : (keeper ? FEET + (abyss ? 24 : 4) : FEET) - (ground + PAD) * grow) + (1 - rise) * 24 + lunge * 6 - Math.abs(Math.sin(time / 70)) * Math.max(Math.min(1, gloat), laughing && jeer && full ? 0.6 : 0) * 9;
    // The jaws keep time with the barking; at the end they stay wide and tremble.
    const bark = Math.floor(time / (full ? 75 : 130));
    const shown = !laughing ? frame % FRAMES : thrown ? (bark % 2 ? 7 : 3) : bark % FRAMES;
    const from = [shown * px, 0, px, py] as const;
    if (!img) return;
    // How far it has appeared and how far it has fallen, each from 0 to 1.
    const born = look.born ? clamp((time - look.born) / look.birth) : 1;
    // How far the change into a new shape has come.
    const turn = keeper && !abyss && look.turned && !calm ? clamp((time - look.turned) / TURN) : 1;
    const fallen = look.died ? clamp((time - look.died) / look.death) : 0;
    const floats = !keeper && look.monster === 1;
    const whole = (alpha: number, dx = 0, dy = 0) => {
      const room = AURA / S;
      const aura = auraOf(img, name, shown, px, py);
      add(aura as unknown as HTMLImageElement, x + dx - room * grow, y + dy - room * grow, (wide + room * 2) * grow, (high + room * 2) * grow, { alpha, smooth: true });
      add(img, x + dx, y + dy, wide * grow, high * grow, { from, alpha });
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
    /** One mote of the deep's spores, `size` across. */
    const mote = (x: number, y: number, size: number, alpha: number, name: 'bright' | 'dim' | 'haze' = 'bright', tall = 1) => {
      if (alpha > 0) add(sporeDot(abyss ? `v${name}` : name) as unknown as HTMLImageElement, x - size / 2, y - (size * tall) / 2, size, size * tall, { alpha: Math.min(1, alpha), smooth: true });
    };
    // Fewer of them with reduced motion.
    const many = (count: number) => Math.round(count * (full ? 1 : 0.45));
    const reach = keeper ? 120 : 66;
    /**
     * How a creature of the deep appears, from 0 to 1: spores pour from the ceiling and heap up on the floor, and out
     * of the heap it rises.
     */
    const summon = (born: number) => {
      // The heap, which sinks away once it stands.
      const heap = clamp(born / 0.45) * (1 - clamp((born - 0.82) / 0.18));
      mote(W / 2, FEET + 2, reach * 3.2 * heap, heap, 'haze', 0.28);
      for (let i = 0; i < many(26); i++) mote(W / 2 + (chance(i + 40) - 0.5) * reach * 1.9 * heap, FEET + 3 - chance(i + 41) * 9 * heap, 7 + chance(i + 42) * 13, heap, i % 3 ? 'dim' : 'bright', 0.6);
      // It comes up out of the floor, head first.
      const up = clamp((born - 0.4) / 0.5);
      if (up > 0) {
        const eased = up * up * (3 - 2 * up);
        const feet = ground + PAD, sunk = (1 - eased) * feet;
        const shake = Math.sin(time / 23) * (1 - eased) * 4;
        add(img, x + shake, y + sunk * grow, wide * grow, (feet - sunk) * grow, { from: [from[0], 0, px, Math.max(1, Math.round((feet - sunk) * S))], alpha: clamp(up * 3) });
      }
      // What pours down.
      for (let i = 0; i < many(keeper ? 150 : 90); i++) {
        const own = clamp((born - chance(i) * 0.5) / 0.3);
        if (own <= 0 || own >= 1) continue;
        const toX = W / 2 + (chance(i + 2) - 0.5) * reach * 1.6, fromX = toX + (chance(i + 1) - 0.5) * reach * 1.4;
        const fall = own * own * 0.6 + own * 0.4;
        mote(fromX + (toX - fromX) * fall + Math.sin(own * 7 + i) * 7 * (1 - own), -10 + (FEET + 10) * fall, 4 + chance(i + 3) * 7, Math.min(1, own * 5), i % 4 ? 'bright' : 'dim', 2.4);
      }
      // And what it throws up as it breaks out.
      for (let i = 0; i < many(44); i++) {
        const own = clamp((born - 0.4 - chance(i + 60) * 0.3) / 0.3);
        if (own <= 0 || own >= 1) continue;
        mote(W / 2 + (chance(i + 61) - 0.5) * reach * (0.8 + own * 2.4), FEET - Math.sin(own * Math.PI) * (16 + chance(i + 62) * 60), 4 + chance(i + 63) * 8, 1 - own, i % 3 ? 'bright' : 'dim');
      }
    };
    /** A column of spores that whirls up round it. */
    const whirl = (strength: number) => {
      mote(W / 2, FEET, reach * 3 * strength, strength, 'haze', 0.35);
      for (let i = 0; i < many(keeper ? 110 : 60); i++) {
        const along = (time / (900 + chance(i) * 700) + chance(i + 1)) % 1;
        const round = along * 8 + i;
        mote(W / 2 + Math.cos(round) * reach * (0.35 + chance(i + 2) * 0.8), FEET - along * 210 + Math.sin(round) * 9, (4 + chance(i + 3) * 8) * (0.6 + strength * 0.4), strength * (1 - along), i % 3 ? 'bright' : 'dim');
      }
    };
    /**
     * How one of the abyss arrives, from 0 to 1: let down on two chains out of the dark, faster at first, and set on the
     * ground with a burst of dust.
     */
    const lower = (born: number) => {
      const down = clamp(born / 0.8);
      const drop = -((1 - down) ** 3) * (FEET + 20);
      const chain = place3('hanging');
      for (const side of [-1, 1]) add(chain, W / 2 + side * reach * 0.55 - 7, y + drop + high * grow * 0.45 - 270, 14, 270, { alpha: 1 - clamp((born - 0.85) / 0.15) });
      whole(clamp(born * 4), Math.sin(time / 90) * (1 - down) * 5, drop);
      for (let i = 0; i < many(46); i++) {
        const own = clamp((born - 0.72 - chance(i) * 0.08) / 0.22);
        if (own <= 0 || own >= 1) continue;
        mote(W / 2 + (chance(i + 1) - 0.5) * reach * (0.8 + own * 2.6), FEET - Math.sin(own * Math.PI) * (10 + chance(i + 2) * 44), 5 + chance(i + 3) * 10, 1 - own, i % 3 ? 'bright' : 'dim');
      }
    };
    /** Green fire that bursts from the ground around it; in the deep and the abyss, motes instead. */
    const eruption = (strength: number) => {
      if (look.land) return whirl(strength);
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
        if (look.land) {
          // It goes back to what it was made of: a cloud that drifts up and apart.
          mote(W / 2, FEET - 70 - up * 90, reach * (1.4 + up * 2), (1 - up) * 0.9, 'haze');
          for (let i = 0; i < many(keeper ? 130 : 70); i++) {
            const own = clamp(up * 1.4 - chance(i + 70) * 0.4);
            if (own <= 0 || own >= 1) continue;
            mote(W / 2 + (chance(i + 71) - 0.5) * reach * (1 + own * 2) + Math.sin(own * 6 + i) * 8, FEET - 10 - chance(i + 72) * 110 - own * (60 + chance(i + 73) * 130), 4 + chance(i + 74) * 8, 1 - own, i % 3 ? 'bright' : 'dim');
          }
        } else {
          flame('greenfire', W / 2 + Math.sin(up * 9) * 16, FEET - 60 - up * 190, 40, 52, keeper ? 2.6 : 1.6, 1 - up);
          eruption(Math.max(0, 1 - Math.abs(fallen - 0.4) * 4));
        }
      }
    } else if (born < 1) {
      if (calm) whole(born);
      else if (deep) summon(born);
      else if (abyss) lower(born);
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

  /**
   * The Jailer's four blows, each in two ways: as it lands, and as it is turned aside by a perfect answer. Without full
   * motion, one picture of the moment it strikes, fading.
   */
  const sentence = () => {
    const s = look.smite;
    const old = s ? time - s.at : Infinity;
    if (!s || old < 0 || old >= 2000) return;
    const t = full ? old : s.dodged ? 620 : 560;
    const fade = full ? 1 - clamp((old - 1500) / 500) : 1 - clamp((old - 1000) / 500);
    /** From 0 to 1 between two moments of it. */
    const run = (from: number, to: number) => clamp((t - from) / (to - from));
    const quake = (at: number, much: number) => (full && t >= at ? Math.sin(time / 11) * Math.max(0, 1 - (t - at) / 420) * much : 0);
    const put = (name: string, cx: number, cy: number, w: number, h: number, more: Partial<Sprite> = {}) => add(place3(name), cx - w / 2, cy - h / 2, w, h, { alpha: fade, ...more });
    const light = (x: number, y: number, size: number, alpha: number) => {
      if (alpha > 0) add(sporeDot('vbright') as unknown as HTMLImageElement, x - size / 2, y - size / 2, size, size, { alpha: Math.min(1, alpha) * fade, smooth: true });
    };
    const ring = (x: number, y: number, at: number, size: number) => {
      const r = run(at, at + 620);
      if (full && r > 0 && r < 1) add(place('ring'), x - size * r, y - size * 0.6 * r, size * 2 * r, size * 1.2 * r, { alpha: 1 - r });
    };
    const flash = (at: number, strength: number) => {
      const f = 1 - run(at, at + 160);
      if (full && t >= at && f > 0) add(place('flash'), 0, 0, W, H, { alpha: f * strength });
    };
    /** Pieces of iron thrown from a point. */
    const scrap = (x: number, y: number, at: number, count: number, far: number) => {
      const p = run(at, at + 800);
      if (!full || p <= 0 || p >= 1) return;
      for (let i = 0; i < count; i++) {
        const a = chance(i + x) * Math.PI * 2, d = p * (0.3 + chance(i + y + 1) * 0.7) * far, size = 0.7 + chance(i + 5) * 1.1;
        put('blow-shard', x + Math.cos(a) * d, y + Math.sin(a) * d * 0.65 + p * p * 120, 22 * size, 16 * size, { alpha: fade * (1 - p), angle: p * 9 + i });
      }
    };
    /** A picture in pieces that fly apart and fall, from 0 whole to 1 gone. */
    const burst = (name: string, cx: number, cy: number, w: number, h: number, apart: number, flip = false) => {
      const img = place3(name);
      if (!img) return;
      const cols = 5, rows = 5;
      for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
        const i = row * cols + col, sw = img.naturalWidth / cols, sh = img.naturalHeight / rows;
        const own = clamp(apart * 1.3 - chance(i) * 0.25);
        const x = cx - w / 2 + ((flip ? cols - 1 - col : col) * w) / cols + (col - (cols - 1) / 2) * (flip ? -1 : 1) * own * 70 + (chance(i + 3) - 0.5) * own * 80;
        const y = cy - h / 2 + (row * h) / rows - own * 60 * chance(i + 4) + own * own * 210;
        add(img, x, y, w / cols, h / rows, { from: [col * sw, row * sh, sw, sh], alpha: fade * (1 - own), angle: (chance(i + 9) - 0.5) * own * 7, flip });
      }
    };
    const ward = (cx: number, cy: number, w: number, h: number, at: number) => {
      const up = run(at - 160, at);
      add(place('smite-ward'), cx - (w * up) / 2, cy - (h * up) / 2, w * up, h * up, { alpha: fade * (1 - run(at + 500, at + 900)), smooth: true });
    };
    const cut = (cx: number, cy: number, long: number, thick: number, angle: number, at: number) => {
      const grow = run(at, at + 120);
      if (grow > 0) add(place('smite-slash'), cx - (long * grow) / 2, cy - thick / 2, long * grow, thick, { angle, alpha: fade * (1 - run(at + 380, at + 700)) });
    };
    const mid = W / 2, eye = 132;

    if (s.kind === 0) {
      // Shackle: two jaws of iron rush in from both sides and snap shut; blocked, they burst on a ward.
      const rush = run(0, 260) ** 2, back = s.dodged ? run(260, 700) : 0, snap = quake(260, 9);
      for (const side of [-1, 1]) {
        const x = mid + side * (330 - rush * 270) + side * back * 90 + snap;
        for (let i = 0; i < 4; i++) put('blow-chain', x + side * (90 + i * 130), eye, 34, 150, { angle: Math.PI / 2, alpha: fade * (1 - back) });
        if (back > 0) burst('blow-cuff', x, eye, 120, 232, back, side > 0);
        else put('blow-cuff', x, eye, 120, 232, { flip: side > 0 });
      }
      if (s.dodged) {
        ward(mid, eye, 170, 250, 250);
        sparks(mid - 70, eye, t - 260, 3);
        sparks(mid + 70, eye, t - 260, 29);
        ring(mid, eye, 260, 300);
        flash(260, 0.55);
      } else {
        const drop = run(300, 470);
        if (drop > 0) put('blow-lock', mid + snap, -70 + (eye + 70) * drop * drop, 92, 108);
        scrap(mid, eye, 260, 26, 260);
        light(mid, eye, 300 * (1 - run(470, 900)), run(440, 480) * (1 - run(480, 900)));
        ring(mid, eye, 260, 260);
        ring(mid, eye, 470, 380);
        flash(260, 0.5);
        flash(470, 0.35);
      }
    } else if (s.kind === 1) {
      // Falling Chains: five of them, one after another; blocked, one stroke goes through all of them.
      const sever = s.dodged ? run(470, 1200) : 0;
      for (const [i, x] of [52, 424, 146, 330, 240].entries()) {
        const at = i * 90, fall = run(at, at + 240) ** 2, hit = at + 240;
        if (fall <= 0) continue;
        const foot = -40 + (H - 20 + 40) * fall, dx = quake(hit, 5), side = x < mid ? -1 : 1;
        if (sever <= 0) {
          put('blow-chain', x + dx, foot - 180, 46, 300);
          put('blow-weight', x + dx, foot - 20, 80, 86);
        } else {
          // Above the cut the chain whips up and away; below it the rest tumbles.
          put('blow-chain', x + side * sever * 40, 20 - sever * 230, 46, 150, { angle: side * sever * 0.8, alpha: fade * (1 - sever) });
          put('blow-chain', x + side * sever * 90, 195 + sever * sever * 130, 46, 130, { angle: side * sever * 2.6, alpha: fade * (1 - sever) });
          put('blow-weight', x + side * sever * 170, H - 40 - Math.sin(sever * Math.PI) * 90 + sever * sever * 60, 80, 86, { angle: side * sever * 5, alpha: fade * (1 - sever) });
          sparks(x, 120, t - 480 - i * 20, i * 7 + 1);
        }
        if (!s.dodged && full) {
          ring(x, H - 14, hit, 110);
          scrap(x, H - 24, hit, 9, 90);
          for (let d = 0; d < 6; d++) {
            const p = run(hit, hit + 500);
            if (p > 0 && p < 1) light(x + (chance(i * 9 + d) - 0.5) * 120 * p, H - 14 - Math.sin(p * Math.PI) * 40 * chance(d + i), 26 * (1 - p * 0.5), 1 - p);
          }
          flash(hit, 0.18);
        }
      }
      if (s.dodged) {
        ward(58, H - 40, 190, 120, 420);
        cut(mid, 122, 560, 44, -0.05, 430);
        flash(470, 0.5);
        ring(mid, 122, 470, 360);
      }
    } else if (s.kind === 2) {
      // Final Sentence: the cage comes down over everything and is locked; blocked, it is cloven in two.
      const fall = run(0, 320) ** 2, y = -190 + (eye + 190) * fall, slam = quake(320, 12);
      if (!s.dodged) {
        for (const [i, angle] of [0.52, -0.52].entries()) {
          const grow = run(520 + i * 70, 700 + i * 70);
          if (grow > 0) for (let k = -2; k <= 2; k++) put('blow-chain', mid + Math.sin(angle) * k * -115 * grow, eye + Math.cos(angle) * k * 115 * grow, 34, 140, { angle, alpha: fade * grow });
        }
        put('blow-cage', mid + slam, y + 4, 360, 290);
        const shut = run(620, 780) ** 2;
        if (shut > 0) put('blow-lock', mid + quake(780, 7), eye + 6, 130 + (1 - shut) * 260, 154 + (1 - shut) * 308, { alpha: fade * shut });
        light(mid, eye, 460 * (1 - run(800, 1400)), run(770, 800) * (1 - run(800, 1400)));
        ring(mid, H - 22, 320, 380);
        ring(mid, eye, 780, 420);
        scrap(mid - 110, H - 30, 320, 14, 150);
        scrap(mid + 110, H - 30, 320, 14, 150);
        flash(320, 0.45);
        flash(780, 0.65);
      } else {
        const part = run(520, 1300), img = place3('blow-cage');
        if (part <= 0) put('blow-cage', mid + slam, y + 4, 360, 290);
        else if (img) for (const side of [-1, 1]) {
          const half = img.naturalWidth / 2;
          add(img, mid - 180 + (side > 0 ? 180 : 0) + side * part * 170, y + 4 - 145 + part * part * 90, 180, 290, { from: [side > 0 ? half : 0, 0, half, img.naturalHeight], angle: side * part * 0.9, alpha: fade * (1 - part) });
        }
        ward(mid, H - 20, 300, 150, 300);
        cut(mid, eye, 420, 52, Math.PI / 2 - 0.08, 470);
        burst('blow-lock', mid, eye + 6, 100, 118, run(540, 1200));
        for (let i = 0; i < 4; i++) sparks(mid + (i % 2 ? 14 : -14), 60 + i * 50, t - 520 - i * 35, i * 11 + 2);
        ring(mid, eye, 520, 420);
        flash(520, 0.6);
      }
    } else {
      // Portal Rend: the world tears and hands of the void reach out; blocked, the wound is struck shut.
      const open = run(0, 260), shut = s.dodged ? run(640, 900) : run(1250, 1600);
      const tall = 250 * open * (1 - shut), pulse = full ? 1 + 0.05 * Math.sin(time / 60) : 1;
      for (let i = 0; i < 9; i++) light(40 + i * 50, 122 + Math.sin(i * 2.3) * 16, 130 * open * (1 - shut) * pulse, 0.55);
      if (tall > 0) put('blow-rift', mid + quake(260, 8), 122, 500 * (0.4 + open * 0.6), tall * pulse);
      for (const [i, [y0, y1, x1]] of ([[96, 46, 90], [150, 236, 60], [110, 150, 30]] as const).entries()) {
        const out_ = run(230 + i * 70, 460 + i * 70), home = s.dodged ? run(560, 800) : run(950, 1300);
        const reach_ = out_ * (1 - home), from = 250 + i * 40;
        if (reach_ <= 0) continue;
        const x = from + ((s.dodged ? 110 + i * 24 : x1) - from) * reach_, yy = y0 + (y1 - y0) * reach_;
        put('blow-claw', x, yy, 150 * (0.6 + reach_ * 0.8), 90 * (0.6 + reach_ * 0.8), { angle: (y0 - y1) * 0.004 });
        if (s.dodged) sparks(105 + i * 24, yy, t - 450 - i * 70, i * 13 + 5);
      }
      flash(250, s.dodged ? 0.3 : 0.6);
      if (s.dodged) {
        ward(70, H - 60, 200, 180, 380);
        cut(mid, 122, 600, 50, -0.14, 600);
        cut(mid, 122, 600, 34, 0.14, 690);
        ring(mid, 122, 880, 460);
        ring(mid, 122, 960, 300);
        sparks(mid, 122, t - 880, 41);
        flash(880, 0.7);
      } else {
        ring(mid, 122, 260, 420);
        ring(mid, 122, 520, 320);
        scrap(mid, 122, 300, 30, 320);
        flash(520, 0.35);
      }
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

  /** The deep's own places, where the ossuary has its forest and its gate. */
  const below = () => {
    const keeping = look.view === 'keeper' || look.view === 'opening';
    add(place2(STRETCHES[keeping ? 2 : look.stretch]!), 0, 0);
    if (look.view === 'fight') figure(DEEP_MONSTERS[look.monster % DEEP_MONSTERS.length]!, 'monsters/festering');
    if (look.view === 'keeper') {
      add(place('shade'), 0, 0, W, H, { alpha: 0.4 });
      // The room follows once the new shape stands.
      const changing = look.turned && !calm && time - look.turned < TURN / 2;
      figure(SHEPHERDS[changing ? look.phase - 1 : look.phase]!, 'monsters/festering');
      blast();
    }
    if (look.view === 'fallen') add(place('rage'), 0, 0);
  };

  /** The abyss: its stretches, the arena before the portal, and what lies beyond once its keeper has fallen. */
  const above = () => {
    add(place3(look.view === 'keeper' ? 'arena' : look.view === 'opening' ? 'opened' : HEIGHTS[look.stretch]!), 0, 0);
    if (look.view === 'fight') figure(ABYSS_MONSTERS[look.monster % ABYSS_MONSTERS.length]!, 'monsters/abyss');
    if (look.view === 'keeper') {
      add(place('shade'), 0, 0, W, H, { alpha: 0.35 });
      if (shifting !== null) drawChange({ out, strip: (name) => image(`monsters/abyss/${name}`), k, left, top, width, height }, look.phase, shifting, time, full);
      else {
        // The arena sinks into the dark behind what was inside him.
        if (look.phase === 3) add(place('shade'), 0, 0, W, H, { alpha: 0.6 });
        figure(JAILERS[look.phase]!, 'monsters/abyss');
      }
    }
    if (look.view === 'fallen') add(place('rage'), 0, 0);
  };

  const own = look.land > 0 && look.view !== 'camp' && look.view !== 'shop' && look.view !== 'shady';
  if (own) (look.land === 2 ? above : below)();
  else switch (look.view) {
    case 'camp':
      add(look.land === 2 ? place3('abysscamp') : look.land ? place2('deepcamp') : place('camp'), 0, 0);
            flame('campfire', 200, FLOOR + 20, 56, 68);
      break;
    case 'shady':
      add(look.land === 2 ? place3('abyssshady') : look.land ? place2('deepshady') : place('shady'), 0, 0);
      break;
    case 'shop': {
      // The Apothecary's beak does not move when they talk.
      if (look.land === 2) {
        add(place3('abyssshop'), 0, 0);
        break;
      }
      if (look.land === 1) {
        add(place2('deepshop'), 0, 0);
        break;
      }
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

  // Spores rise through the deep and sparks through the abyss, in two sheets that pass one another.
  // Nothing drifts through the black before what was inside the Jailer comes out.
  const black = shifting !== null && look.phase === 3 && shifting >= 2.6 && shifting < 4.5;
  if (look.land && look.view !== 'shop' && !black) {
    const rise = (speed: number, sway: number, alpha: number) => {
      const up = calm ? 0 : Math.floor((time / speed) % 270);
      add(look.land === 2 ? place3('motes') : place2('spores'), 0, 0, W, H, { from: [calm ? 0 : Math.floor(Math.sin(time / 1900 + speed) * sway), Math.floor(up * S), Math.ceil(W * S), Math.ceil(H * S)], tile: true, alpha });
    };
    rise(120, 10, 1);
    if (motion.level === 'full') rise(70, 18, 0.7);
  }
  // Ash falls over everything out of doors.
  else if (!look.land && look.view !== 'shop') {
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
  if (look.land === 0) smite();
  // In the last phase the portal tears open all about the screen. It turns only where nothing is held still.
  if (look.land === 2 && look.view === 'keeper' && look.phase === 3 && !look.died && (shifting === null || shifting > 6)) {
    if (time - vortex.seen > 500) vortex.from = time;
    vortex.seen = time;
    out.push({ image: vortexSheet(), x: 0, y: 0, w: width, h: height, from: vortexFrame(full ? time / 1000 : 0), alpha: calm ? 1 : clamp((time - vortex.from) / 1200) });
  }
  if (look.land === 2 && look.view === 'keeper') sentence();
  return out;
}
