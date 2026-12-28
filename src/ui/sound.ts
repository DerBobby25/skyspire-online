/** Short effects synthesized with Web Audio, so there are no audio files. */

const KEY = 'skyspire-sound';
const VOLUME_KEY = 'skyspire-volume';
const VOLUME = 0.25;

let context: AudioContext | undefined;
let master: GainNode;
/** One volume control for each channel, between its sounds and `master`. */
let channels: Record<Channel, GainNode>;
/** Where the sound being made goes: the control of its channel. */
let output: GainNode;
let noiseBuffer: AudioBuffer;
export const CHANNELS = [
  { id: 'ui', name: 'Interface', text: 'Buying, selling, learning, level-ups' },
  { id: 'combat', name: 'Combat', text: 'Hits, misses, heals, bosses' },
  { id: 'loot', name: 'Relic drops', text: 'A chime for each rarity' },
  { id: 'death', name: 'Death', text: 'When you are defeated' },
] as const;

export type Channel = (typeof CHANNELS)[number]['id'];

function load(): Record<Channel, boolean> {
  const stored = localStorage.getItem(KEY);
  const all = { ui: true, combat: true, loot: true, death: true };
  // The single switch from before stored just "on" or "off".
  if (stored === 'off') return { ui: false, combat: false, loot: false, death: false };
  try {
    return { ...all, ...JSON.parse(stored ?? '{}') };
  } catch {
    return all;
  }
}

const enabled = load();

/** Per channel, from 0 to 1; 1 is as loud as the game gets. */
function loadVolumes(): Record<Channel, number> {
  const all = { ui: 1, combat: 1, loot: 1, death: 1 };
  try {
    return { ...all, ...JSON.parse(localStorage.getItem(VOLUME_KEY) ?? '{}') };
  } catch {
    return all;
  }
}

const volumes = loadVolumes();
/** Loudness is heard unevenly, so the middle of a slider should sound about half as loud. */
const gainOf = (volume: number) => volume * volume;
const lastPlayed: Partial<Record<Sound, number>> = {};

export const soundSettings = () => ({ ...enabled });
export const soundVolumes = () => ({ ...volumes });

export function setVolume(channel: Channel, volume: number): void {
  volumes[channel] = volume;
  localStorage.setItem(VOLUME_KEY, JSON.stringify(volumes));
  if (channels) channels[channel].gain.value = gainOf(volume);
}

export function setSoundOn(channel: Channel, on: boolean): void {
  enabled[channel] = on;
  localStorage.setItem(KEY, JSON.stringify(enabled));
}

/** Browsers only allow audio after the player has clicked or pressed a key. */
export function unlockSound(): void {
  if (!context) {
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = VOLUME;
    master.connect(context.destination);
    channels = {} as typeof channels;
    for (const { id } of CHANNELS) {
      channels[id] = context.createGain();
      channels[id].gain.value = gainOf(volumes[id]);
      channels[id].connect(master);
    }
    output = channels.ui;
    noiseBuffer = context.createBuffer(1, context.sampleRate / 2, context.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (context.state === 'suspended') void context.resume();
}

/** Fades a source out over `length` seconds, starting `delay` seconds from now. */
function shape(source: AudioScheduledSourceNode, target: AudioNode, volume: number, length: number, delay: number): void {
  const start = context!.currentTime + delay;
  const gain = context!.createGain();
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + length);
  target.connect(gain).connect(output);
  source.start(start);
  source.stop(start + length);
}

function tone(type: OscillatorType, from: number, to: number, length: number, volume: number, delay = 0): void {
  const osc = context!.createOscillator();
  const start = context!.currentTime + delay;
  osc.type = type;
  osc.frequency.setValueAtTime(from, start);
  osc.frequency.exponentialRampToValueAtTime(to, start + length);
  shape(osc, osc, volume, length, delay);
}

function noise(filter: BiquadFilterType, frequency: number, length: number, volume: number, delay = 0): void {
  const source = context!.createBufferSource();
  source.buffer = noiseBuffer;
  const band = context!.createBiquadFilter();
  band.type = filter;
  band.frequency.value = frequency;
  source.connect(band);
  shape(source, band, volume, length, delay);
}

const notes = (frequencies: number[], step: number, type: OscillatorType, volume: number) =>
  frequencies.forEach((f, i) => tone(type, f, f, step * 2, volume, i * step));

/** A glassy, floating voice: two slightly detuned sines that beat against each other, swell in and drift away. */
function shimmer(frequency: number, length: number, volume: number, delay = 0): void {
  const start = context!.currentTime + delay;
  const gain = context!.createGain();
  gain.gain.setValueAtTime(0.001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + length * 0.35);
  gain.gain.exponentialRampToValueAtTime(0.001, start + length);
  gain.connect(output);
  for (const detune of [-9, 9]) {
    const osc = context!.createOscillator();
    osc.type = 'sine';
    osc.detune.value = detune;
    // The pitch bends up and settles back, like something passing through.
    osc.frequency.setValueAtTime(frequency * 0.94, start);
    osc.frequency.exponentialRampToValueAtTime(frequency * 1.03, start + length * 0.45);
    osc.frequency.exponentialRampToValueAtTime(frequency * 0.98, start + length);
    osc.connect(gain);
    osc.start(start);
    osc.stop(start + length);
  }
}

// ---- the arrival of a summit boss ----

/** Swells to `volume` over `attack` seconds, holds, and fades out by the end. */
function swell(target: AudioNode, start: number, length: number, volume: number, attack: number): GainNode {
  const gain = context!.createGain();
  gain.gain.setValueAtTime(0.001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + attack);
  gain.gain.setValueAtTime(volume, Math.max(start + attack, start + length * 0.7));
  gain.gain.exponentialRampToValueAtTime(0.001, start + length);
  gain.connect(target);
  return gain;
}

/** A snarling low voice: detuned saws through a filter that opens. `growl` makes it shudder that often a second. */
function dread(out: AudioNode, frequency: number, delay: number, length: number, volume: number, open: number, attack = 0.06, growl = 0): void {
  const start = context!.currentTime + delay;
  const filter = context!.createBiquadFilter();
  filter.type = 'lowpass';
  filter.Q.value = 6;
  filter.frequency.setValueAtTime(90, start);
  filter.frequency.exponentialRampToValueAtTime(open, start + length * 0.5);
  filter.frequency.exponentialRampToValueAtTime(120, start + length);
  const level = swell(out, start, length, volume, attack);
  let input: AudioNode = level;
  if (growl) {
    const shudder = context!.createGain();
    shudder.gain.value = 0.6;
    const lfo = context!.createOscillator();
    const depth = context!.createGain();
    lfo.frequency.value = growl;
    depth.gain.value = 0.4;
    lfo.connect(depth).connect(shudder.gain);
    lfo.start(start);
    lfo.stop(start + length);
    shudder.connect(level);
    input = shudder;
  }
  filter.connect(input);
  for (const detune of [-14, 0, 12]) {
    const osc = context!.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = frequency;
    osc.detune.value = detune;
    osc.connect(filter);
    osc.start(start);
    osc.stop(start + length);
  }
}

/** Long noise whose tone moves from `from` to `to`. */
function roar(out: AudioNode, from: number, to: number, delay: number, length: number, volume: number, attack: number): void {
  const start = context!.currentTime + delay;
  const source = context!.createBufferSource();
  source.buffer = noiseBuffer;
  source.loop = true;
  const filter = context!.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(from, start);
  filter.frequency.exponentialRampToValueAtTime(to, start + length);
  source.connect(filter).connect(swell(out, start, length, volume, attack));
  source.start(start);
  source.stop(start + length);
}

/** A huge blow: a falling sub tone and the crash on top of it. */
function impact(out: AudioNode, delay: number, volume: number): void {
  const start = context!.currentTime + delay;
  const osc = context!.createOscillator();
  osc.frequency.setValueAtTime(110, start);
  osc.frequency.exponentialRampToValueAtTime(24, start + 0.9);
  osc.connect(swell(out, start, 1.3, volume, 0.01));
  osc.start(start);
  osc.stop(start + 1.3);
  roar(out, 1800, 90, delay, 0.9, volume * 0.8, 0.01);
}

// ---- the hum under a summit fight ----

/** Seconds between two echoes of the arrival melody. */
const PHRASE_EVERY = 9;
let drone: { out: GainNode; sources: OscillatorNode[]; nextPhrase: number } | undefined;

function startDrone(): NonNullable<typeof drone> {
  const now = context!.currentTime;
  const out = context!.createGain();
  out.gain.setValueAtTime(0.001, now);
  out.gain.exponentialRampToValueAtTime(1, now + 2);
  out.connect(channels.combat);
  // The two upper saws are slightly apart, so the hum slowly beats.
  const filter = context!.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 210;
  filter.connect(out);
  const breath = context!.createOscillator();
  const depth = context!.createGain();
  breath.frequency.value = 0.12;
  depth.gain.value = 80;
  breath.connect(depth).connect(filter.frequency);
  breath.start(now);
  const sources = [breath];
  for (const [type, frequency, volume, target] of [
    ['sine', 36.7, 0.4, out], ['sine', 55, 0.14, out], ['sawtooth', 73.4, 0.13, filter], ['sawtooth', 74, 0.13, filter],
  ] as const) {
    const osc = context!.createOscillator();
    const level = context!.createGain();
    osc.type = type;
    osc.frequency.value = frequency;
    level.gain.value = volume;
    osc.connect(level).connect(target);
    osc.start(now);
    sources.push(osc);
  }
  return { out, sources, nextPhrase: now + 3 };
}

/** Keeps the hum of a summit fight going while `on`. Call it regularly: it also places the echoes of the melody. */
export function setDrone(on: boolean): void {
  if (!on || !enabled.combat || document.hidden || context?.state !== 'running') {
    if (!drone) return;
    const now = context!.currentTime;
    drone.out.gain.cancelScheduledValues(now);
    drone.out.gain.setValueAtTime(drone.out.gain.value, now);
    drone.out.gain.linearRampToValueAtTime(0, now + 1);
    for (const source of drone.sources) source.stop(now + 1);
    drone = undefined;
    return;
  }
  drone ??= startDrone();
  if (context.currentTime < drone.nextPhrase) return;
  drone.nextPhrase = context.currentTime + PHRASE_EVERY;
  // The three brass calls of the arrival, far off.
  for (const [f, at, length] of [[73.4, 0, 1.3], [77.8, 1.4, 1.3], [73.4, 2.8, 0.7], [103.8, 3.6, 1.8]] as const) {
    dread(drone.out, f * 2, at, length, 0.13, 750, length * 0.35);
  }
}

// Hidden tabs run timers rarely, so the hum is cut at once.
document.addEventListener('visibilitychange', () => document.hidden && setDrone(false));

const SOUNDS = {
  hit: () => {
    noise('bandpass', 1800, 0.07, 0.5);
    tone('triangle', 220, 90, 0.08, 0.35);
  },
  // Heard over and over with fast attacks, so it is deep and round rather than sharp. A heavier blow than a plain
  // hit with two soft bells after it, the second higher, tells the two apart and sounds pleased about it.
  crit: () => {
    // A little higher or lower each time, so that a run of them does not drone on one note.
    const pitch = 0.94 + Math.random() * 0.12;
    noise('bandpass', 750, 0.09, 0.45);
    tone('triangle', 160 * pitch, 52, 0.16, 0.5);
    // Up a major third, from C to E: the small step that sounds cheerful.
    tone('sine', 523 * pitch, 523 * pitch, 0.1, 0.1, 0.015);
    tone('sine', 659 * pitch, 659 * pitch, 0.2, 0.12, 0.07);
    tone('sine', 1318 * pitch, 1318 * pitch, 0.12, 0.025, 0.07);
  },
  miss: () => noise('highpass', 5000, 0.12, 0.2),
  hurt: () => tone('sawtooth', 150, 60, 0.12, 0.25),
  heal: () => notes([520, 780], 0.07, 'sine', 0.3),
  // One per rarity, each richer than the last.
  relic0: () => {
    tone('triangle', 1250, 1200, 0.09, 0.3);
    tone('sine', 620, 600, 0.12, 0.2);
  },
  relic1: () => notes([784, 1175], 0.08, 'triangle', 0.35),
  relic2: () => {
    notes([880, 1109, 1319], 0.08, 'sine', 0.4);
    tone('sine', 2637, 2637, 0.5, 0.12, 0.24);
    noise('highpass', 7000, 0.35, 0.12, 0.2);
  },
  relic3: () => {
    tone('sine', 140, 55, 0.45, 0.6);
    notes([587, 740, 880, 1175, 1480], 0.09, 'triangle', 0.35);
    for (const f of [1175, 1480, 1760]) tone('sine', f, f, 0.8, 0.14, 0.45);
    noise('highpass', 6000, 0.7, 0.18, 0.4);
  },
  relic4: () => {
    // A deep hit, a rising run, then a held chord with glitter on top.
    tone('sine', 110, 35, 0.9, 0.8);
    noise('lowpass', 500, 0.5, 0.6);
    [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone('square', f, f, 0.2, 0.14, 0.15 + i * 0.09));
    for (const f of [523, 659, 784, 1047]) {
      tone('triangle', f, f, 1.8, 0.22, 0.72);
      tone('sine', f * 2, f * 2, 1.6, 0.1, 0.72);
    }
    for (let i = 0; i < 10; i++) tone('sine', 2093 + ((i * 397) % 1600), 2093 + ((i * 397) % 1600), 0.16, 0.1, 0.8 + i * 0.12);
    noise('highpass', 6500, 1.4, 0.15, 0.7);
  },
  // Mythic: the legendary fanfare, crowned with a rising run of glass and a long bright chord.
  relic5: () => {
    SOUNDS.relic4();
    [1047, 1319, 1568, 2093, 2637, 3136].forEach((f, i) => tone('sine', f, f, 0.5, 0.2, 1.7 + i * 0.1));
    for (const f of [523, 784, 1047, 1319, 1568, 2093]) tone('triangle', f, f * 1.002, 2.4, 0.14, 2.35);
    tone('sine', 65, 40, 1.4, 0.7, 2.35);
  },
  // A boss steps up: a dull thud and two short, low calls, the second a half step down. Short and held back, since
  // with Auto-advance it is heard often.
  arrive: () => {
    tone('sine', 95, 38, 0.3, 0.55);
    noise('lowpass', 400, 0.18, 0.35);
    dread(output, 110, 0.05, 0.22, 0.2, 900, 0.02);
    dread(output, 103.8, 0.26, 0.45, 0.24, 800, 0.03);
  },
  // The lord at the end of an area: a horn that answers itself over two heavy blows. Longer and darker than any other
  // boss, well short of a summit.
  overlord: () => {
    impact(output, 0, 0.55);
    roar(output, 120, 900, 0, 0.7, 0.3, 0.4);
    for (const [f, at, length] of [[73.4, 0.08, 0.45], [110, 0.5, 0.4], [69.3, 0.86, 0.95]] as const) {
      dread(output, f, at, length, 0.26, 1100, 0.04);
      dread(output, f * 2, at, length, 0.1, 1600, 0.04);
    }
    impact(output, 0.86, 0.5);
    for (const f of [587.3, 622.3]) shimmer(f, 1.1, 0.035, 0.9);
  },
  boss: () => notes([523, 659, 784, 1047], 0.1, 'square', 0.2),
  // The shockwave of a summit boss: an otherworldly chord that swells past and echoes away.
  wave: () => {
    const chord = [146.8, 440, 659.3, 880];
    chord.forEach((f, i) => shimmer(f, 1.3, i === 0 ? 0.32 : 0.17 / i ** 0.5, i * 0.05));
    // Two fading echoes give it space.
    for (const [delay, volume] of [[0.28, 0.06], [0.52, 0.03]] as const) {
      shimmer(880, 0.8, volume, delay);
      shimmer(1318.5, 0.8, volume * 0.6, delay + 0.04);
    }
  },
  // A summit boss arrives: six seconds of looming menace.
  summit: () => {
    // Its own limiter, so the many layers stay loud without crackling.
    const bus = context!.createDynamicsCompressor();
    bus.threshold.value = -16;
    bus.ratio.value = 8;
    bus.connect(output);
    // The ground wakes: a rumble and a drone on D that rubs against the note above it.
    roar(bus, 70, 240, 0, 4.2, 1.1, 2.5);
    dread(bus, 36.7, 0, 4.3, 0.5, 260, 1.6, 7);
    dread(bus, 38.9, 1, 3.3, 0.3, 300, 1.5);
    // A heartbeat that grows faster.
    for (const at of [0.3, 1.25, 2.05, 2.7, 3.2, 3.55, 3.85]) {
      impact(bus, at, 0.35);
      impact(bus, at + 0.14, 0.22);
    }
    // Three slow calls of low brass, each ending a half step up, where it does not belong.
    for (const [f, at, length] of [[73.4, 0.5, 0.9], [77.8, 1.5, 0.9], [73.4, 2.5, 0.5], [103.8, 3.05, 0.95]] as const) {
      dread(bus, f, at, length, 0.34, 1300);
      dread(bus, f * 2, at, length, 0.14, 1800);
    }
    // Everything is drawn in for a breath...
    roar(bus, 200, 6000, 2.9, 1.15, 0.5, 1.1);
    // ...and then it stands there.
    impact(bus, 4.15, 1.2);
    for (const f of [36.7, 73.4, 77.8, 103.8, 146.8]) dread(bus, f, 4.15, 2.1, 0.26, 1600, 0.04, 11);
    for (const [f, volume] of [[587.3, 0.07], [622.3, 0.06], [880, 0.04]] as const) {
      const start = context!.currentTime + 4.15;
      const osc = context!.createOscillator();
      osc.frequency.setValueAtTime(f, start);
      osc.frequency.exponentialRampToValueAtTime(f * 0.94, start + 2);
      osc.connect(swell(bus, start, 2, volume, 0.3));
      osc.start(start);
      osc.stop(start + 2);
    }
  },
  death: () => notes([330, 247, 196, 131], 0.16, 'sawtooth', 0.25),
  level: () => notes([659, 880, 1319], 0.08, 'triangle', 0.3),
  buy: () => notes([988, 1319], 0.06, 'square', 0.18),
  sell: () => notes([1319, 988], 0.05, 'triangle', 0.3),
  learn: () => notes([440, 660], 0.06, 'triangle', 0.35),
};

export type Sound = keyof typeof SOUNDS;

const channelOf = (sound: Sound): Channel =>
  sound.startsWith('relic') ? 'loot' : sound === 'death' ? 'death' : sound === 'buy' || sound === 'sell' || sound === 'learn' || sound === 'level' ? 'ui' : 'combat';

/** The least milliseconds between two of the same sound, where the usual 60 are too few. */
const APART: Partial<Record<Sound, number>> = { crit: 140 };

export function play(sound: Sound): void {
  if (!enabled[channelOf(sound)] || document.hidden || context?.state !== 'running') return;
  // Several events in the same instant would only add up to a loud click.
  const now = performance.now();
  if (now - (lastPlayed[sound] ?? -1000) < (APART[sound] ?? 60)) return;
  lastPlayed[sound] = now;
  output = channels[channelOf(sound)];
  SOUNDS[sound]();
}
