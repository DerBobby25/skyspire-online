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

/** A voice without a body: two saws apart, shaking, through a mouth that opens and shuts. */
function wail(at: number, [from, peak, to]: [number, number, number], length: number, volume: number): void {
  const start = context!.currentTime + at;
  const mouth = context!.createBiquadFilter();
  mouth.type = 'bandpass';
  mouth.Q.value = 3;
  mouth.frequency.setValueAtTime(from * 2, start);
  mouth.frequency.exponentialRampToValueAtTime(peak * 2.4, start + length * 0.35);
  mouth.frequency.exponentialRampToValueAtTime(to * 2, start + length);
  mouth.connect(swell(output, start, length, volume * 2, length * 0.2));
  const shake = context!.createOscillator();
  const depth = context!.createGain();
  shake.frequency.value = 9 + Math.random() * 4;
  depth.gain.value = peak * 0.045;
  shake.connect(depth);
  shake.start(start);
  shake.stop(start + length);
  for (const apart of [1, 1.021]) {
    const osc = context!.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(from * apart, start);
    osc.frequency.exponentialRampToValueAtTime(peak * apart, start + length * 0.3);
    osc.frequency.exponentialRampToValueAtTime(to * apart, start + length);
    depth.connect(osc.frequency);
    osc.connect(mouth);
    osc.start(start);
    osc.stop(start + length);
  }
}

/** Air rushing out: noise in a narrow band that slides. */
function hiss(at: number, from: number, to: number, length: number, volume: number): void {
  const start = context!.currentTime + at;
  const source = context!.createBufferSource();
  source.buffer = noiseBuffer;
  source.loop = true;
  const band = context!.createBiquadFilter();
  band.type = 'bandpass';
  band.Q.value = 2.5;
  band.frequency.setValueAtTime(from, start);
  band.frequency.exponentialRampToValueAtTime(to, start + length);
  source.connect(band).connect(swell(output, start, length, volume, length * 0.15));
  source.start(start);
  source.stop(start + length);
}

/** The scream of the Bellwarden: the higher the rage, the higher, rougher and longer. */
function scream(at: number, rage: 0 | 1 | 2): void {
  const before = output;
  output = voiceBus();
  const up = 1 + rage * 0.22, length = 1.6 + rage * 0.4;
  dread(output, 49 * up, at, length, 0.4, 900 + rage * 500, 0.1, 16 + rage * 9);
  roar(output, 300, 2400 + rage * 900, at, length, 0.45 + rage * 0.12, length * 0.25);
  wail(at + 0.05, [150 * up, 420 * up, 95 * up], length, 0.17 + rage * 0.04);
  wail(at + 0.12, [226 * up, 610 * up, 140 * up], length * 0.9, 0.08 + rage * 0.05);
  hiss(at, 2600 * up, 600, length, 0.18 + rage * 0.08);
  if (rage === 2) wail(at + 0.4, [520, 1150, 300], 1.6, 0.11);
  output = before;
}

// ---- the sound of a place, for as long as one is there ----

export type Ambience = 'wild' | 'camp' | 'shop' | 'gate';
let place: { kind: Ambience; out: GainNode; wind: AudioScheduledSourceNode[]; next: number } | undefined;

/** Wind that never stops, rising and falling. */
function startPlace(kind: Ambience): NonNullable<typeof place> {
  const now = context!.currentTime;
  const out = context!.createGain();
  out.gain.setValueAtTime(0.001, now);
  out.gain.exponentialRampToValueAtTime(1, now + 1.5);
  out.connect(channels.combat);
  const source = context!.createBufferSource();
  source.buffer = noiseBuffer;
  source.loop = true;
  const band = context!.createBiquadFilter();
  band.type = 'bandpass';
  band.Q.value = 1.6;
  band.frequency.value = kind === 'gate' ? 190 : 420;
  const level = context!.createGain();
  level.gain.value = kind === 'camp' ? 0.07 : kind === 'shop' ? 0.09 : 0.2;
  source.connect(band).connect(level).connect(out);
  const wind: AudioScheduledSourceNode[] = [source];
  for (const [speed, depth, target] of [[0.11, band.frequency.value * 0.45, band.frequency], [0.07, level.gain.value * 0.6, level.gain]] as const) {
    const lfo = context!.createOscillator();
    const amount = context!.createGain();
    lfo.frequency.value = speed;
    amount.gain.value = depth;
    lfo.connect(amount).connect(target);
    wind.push(lfo);
  }
  for (const node of wind) node.start(now);
  return { kind, out, wind, next: now + 0.5 };
}

/** A cricket's chirp: a few short strokes of one high note. */
function cricket(at: number, f: number, volume: number): void {
  for (let i = 0; i < 4; i++) tone('sine', f, f * 0.99, 0.028, volume, at + i * 0.042);
}

/** Call it several times a second while a place is shown, and with null on leaving. */
export function setAmbience(kind: Ambience | null): void {
  const on = kind && enabled.combat && !document.hidden && context?.state === 'running';
  if (place && (!on || place.kind !== kind)) {
    const now = context!.currentTime;
    place.out.gain.cancelScheduledValues(now);
    place.out.gain.setValueAtTime(place.out.gain.value, now);
    place.out.gain.linearRampToValueAtTime(0, now + 0.6);
    for (const node of place.wind) node.stop(now + 0.6);
    place = undefined;
  }
  if (!on) return;
  place ??= startPlace(kind);
  const now = context!.currentTime;
  if (now < place.next) return;
  output = place.out;
  const chance = Math.random();
  if (kind === 'camp') {
    // The fire snaps softly, now and then a little louder, and crickets answer one another.
    for (let i = 0; i < 5; i++) noise('highpass', 2200 + Math.random() * 3000, 0.015 + Math.random() * 0.03, 0.05 + Math.random() ** 3 * 0.32, Math.random() * 0.4);
    roar(output, 500, 350, 0, 0.6, 0.07, 0.3);
    if (chance < 0.6) cricket(Math.random() * 0.2, 4300, 0.03);
    if (chance > 0.75) cricket(0.15 + Math.random() * 0.2, 5100, 0.018);
    place.next = now + 0.4;
  } else if (kind === 'shop') {
    // Coins and glass now and then; the trader's voice comes with its mouth, from the screen.
    for (let i = 0; i < 2; i++) noise('highpass', 3500, 0.02, 0.07, Math.random() * 2);
    place.next = now + 2 + Math.random() * 3;
  } else {
    // Out in the ash: bones that shift, a bell or a voice very far off.
    if (chance < 0.35) bell(146.8 * (chance < 0.15 ? 0.75 : 1), 0, 0.035, 2.5);
    else if (chance < 0.55) wail(0, [260, 420, 190], 2.2, 0.018);
    else for (let i = 0; i < 4; i++) noise('bandpass', 900 + Math.random() * 1200, 0.03, 0.09, i * 0.07 + Math.random() * 0.05);
    place.next = now + 3 + Math.random() * 5;
  }
}

// Hidden tabs run timers rarely, so the place falls silent at once.
document.addEventListener('visibilitychange', () => document.hidden && setAmbience(null));

/** The deep shaking of the ground. */
function rumble(at: number, length: number, volume: number): void {
  dread(output, 31, at, length, volume, 260, length * 0.35, 7);
  roar(output, 90, 220, at, length, volume, length * 0.4);
  const start = context!.currentTime + at;
  const sub = context!.createOscillator();
  sub.frequency.value = 36;
  sub.connect(swell(output, start, length, volume * 0.8, length * 0.3));
  sub.start(start);
  sub.stop(start + length);
}

let voice: GainNode | undefined;
/**
 * The way of the gatekeeper's voice: driven hard into a soft ceiling, so it is as loud as the game can be without
 * crackling, and the rumble below it cannot push it down.
 */
function voiceBus(): GainNode {
  if (voice) return voice;
  voice = context!.createGain();
  voice.gain.value = 3;
  const low = context!.createBiquadFilter();
  low.type = 'highpass';
  low.frequency.value = 130;
  const ceiling = context!.createWaveShaper();
  ceiling.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 2.5));
  const level = context!.createGain();
  level.gain.value = 2.7;
  voice.connect(low).connect(ceiling).connect(level).connect(channels.combat);
  return voice;
}

// ---- the gatekeeper's theme, for as long as the fight lasts ----

/** A way into `into` that tears at whatever goes through it: the voices of the theme that mean harm. */
function grit(into: AudioNode): GainNode {
  const drive = context!.createGain();
  drive.gain.value = 2.4;
  const bite = context!.createWaveShaper();
  bite.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 1.8));
  const level = context!.createGain();
  level.gain.value = 0.44;
  drive.connect(bite).connect(level).connect(into);
  return drive;
}

/** Two blows of the whole band on the root and the note that must not be struck with it. */
function stab(into: AudioNode, root: number, at: number, gap: number, volume: number): void {
  for (const [delay, share] of [[0, 0.7], [gap, 1]] as const) {
    for (const f of [root, root * 1.414, root * 2]) dread(into, f, at + delay, 0.13, volume * share, 2200, 0.004);
    impact(output, at + delay, volume * share * 1.4);
  }
}

/** A bow dragged across high strings: two notes a half step apart, trembling. */
function screech(f: number, at: number, length: number, volume: number): void {
  const start = context!.currentTime + at;
  const tremble = context!.createGain();
  tremble.gain.value = 0.6;
  const fast = context!.createOscillator();
  const depth = context!.createGain();
  fast.frequency.value = 17;
  depth.gain.value = 0.4;
  fast.connect(depth).connect(tremble.gain);
  tremble.connect(swell(output, start, length, volume, length * 0.7));
  const thin = context!.createBiquadFilter();
  thin.type = 'highpass';
  thin.frequency.value = 900;
  thin.connect(tremble);
  for (const [apart, to] of [[1, 1.04], [1.06, 1.12]] as const) {
    const osc = context!.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(f * apart, start);
    osc.frequency.linearRampToValueAtTime(f * to, start + length);
    osc.connect(thin);
    osc.start(start);
    osc.stop(start + length);
  }
  fast.start(start);
  fast.stop(start + length);
}

/** The chords under the dance: D minor, its flat second, a diminished one, G minor and the A that leads back. */
const DM = [146.8, 220, 293.7, 349.2], EB = [155.6, 233.1, 311.1, 392], CIS = [138.6, 196, 277.2, 329.6], GM = [196, 233.1, 293.7, 392], A = [110, 220, 277.2, 329.6];
/** Twelve bars of eight notes each for the bones; 0 is a rest. The first three are the theme as it arrives. */
const BARS: readonly [chord: number[], notes: number[]][] = [
  [DM, [587, 440, 587, 698, 659, 587, 554, 659]],
  [EB, [622, 466, 622, 784, 698, 622, 587, 698]],
  [CIS, [554, 659, 784, 932, 880, 784, 659, 554]],
  [DM, [587, 0, 440, 0, 587, 698, 880, 0]],
  [GM, [784, 587, 784, 932, 880, 784, 740, 880]],
  [DM, [698, 587, 698, 880, 784, 698, 659, 587]],
  [EB, [622, 784, 932, 784, 622, 784, 932, 1109]],
  [A, [880, 0, 831, 0, 784, 740, 698, 659]],
  [DM, [1175, 880, 1175, 1397, 1319, 1175, 1109, 1319]],
  [EB, [1245, 932, 1245, 1568, 1397, 1245, 1175, 1397]],
  [CIS, [1109, 1319, 1568, 1865, 1760, 1568, 1319, 1109]],
  [A, [440, 554, 659, 880, 784, 659, 554, 440]],
];
/** Seconds between two notes in each of the three phases: the angrier, the faster. */
const PACE = [0.205, 0.168, 0.136];
/** What a high voice sings over each bar from the second phase on: two long notes. */
const SONG = new Map<number[], [number, number]>([[DM, [880, 698.5]], [EB, [932.3, 784]], [CIS, [659.3, 784]], [GM, [932.3, 784]], [A, [880, 830.6]]]);

/** One note of a voice that is not there: it swells, sways, and is gone. */
function sing(f: number, at: number, length: number, volume: number): void {
  const start = context!.currentTime + at;
  const sway = context!.createOscillator();
  const depth = context!.createGain();
  sway.frequency.value = 5.5;
  depth.gain.value = f * 0.012;
  sway.connect(depth);
  sway.start(start);
  sway.stop(start + length);
  const level = swell(output, start, length, volume, length * 0.25);
  // An open "ah": two resonances.
  const mouths = [800, 1200].map((formant) => {
    const mouth = context!.createBiquadFilter();
    mouth.type = 'bandpass';
    mouth.Q.value = 3;
    mouth.frequency.value = formant;
    mouth.connect(level);
    return mouth;
  });
  for (const apart of [0.996, 1.004]) {
    const osc = context!.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = f * apart;
    depth.connect(osc.frequency);
    for (const mouth of mouths) osc.connect(mouth);
    osc.start(start);
    osc.stop(start + length);
  }
}

/** A second spirit, in the third phase: it slides up into each note, pure and shaking, and echoes away. */
function howl(f: number, at: number, length: number, volume: number): void {
  for (const [late, share] of [[0, 1], [0.22, 0.45], [0.44, 0.22]] as const) {
    const start = context!.currentTime + at + late;
    const sway = context!.createOscillator();
    const depth = context!.createGain();
    sway.frequency.value = 6.5;
    depth.gain.setValueAtTime(f * 0.004, start);
    depth.gain.linearRampToValueAtTime(f * 0.03, start + length);
    sway.connect(depth);
    sway.start(start);
    sway.stop(start + length);
    const level = swell(output, start, length, volume * share * 0.6, length * 0.3);
    for (const [type, ratio] of [['sine', 1], ['triangle', 1.003]] as const) {
      const osc = context!.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(f * ratio * 0.89, start);
      osc.frequency.exponentialRampToValueAtTime(f * ratio, start + length * 0.3);
      osc.frequency.exponentialRampToValueAtTime(f * ratio * 0.97, start + length);
      depth.connect(osc.frequency);
      osc.connect(level);
      osc.start(start);
      osc.stop(start + length);
    }
  }
  hiss(at, f * 2.2, f * 1.8, length, volume * 0.35);
}

/** The third phase's run beneath it all: a harpsichord as in an old crypt, plucked and bright, up and down the chord. */
function harpsichord(chord: number[], at: number, step: number): void {
  for (let i = 0; i < 16; i++) {
    const f = chord[[0, 1, 2, 3, 2, 1, 2, 3][i % 8]!]! * (i < 8 ? 2 : 4), when = at + i * step / 2;
    // A plucked string: its overtones die away faster than its note.
    for (const [ratio, volume, lasts] of [[1, 0.05, 0.35], [2, 0.0275, 0.22], [3, 0.019, 0.15], [5, 0.008, 0.08]] as const) tone('sawtooth', f * ratio, f * ratio, lasts, volume, when);
    noise('highpass', 5000, 0.012, 0.09, when);
  }
}

/** A great choir and horns behind the gatekeeper's music: the chord, held wide and swelling. */
function host(chord: readonly number[], at: number, length: number, volume: number): void {
  for (const note of chord.slice(0, 3)) sing(note, at, length + 0.25, volume);
  // Horns on the root and its fifth.
  for (const note of [chord[0]!, chord[0]! * 1.498]) dread(output, note, at, length + 0.15, volume * 0.9, 1500, length * 0.3, 4);
}

/** A cymbal that rises out of nothing for `rise` seconds, strikes, and rings off. */
function cymbal(at: number, rise: number, volume: number): void {
  const start = context!.currentTime + at;
  const source = context!.createBufferSource();
  source.buffer = noiseBuffer;
  source.loop = true;
  const thin = context!.createBiquadFilter();
  thin.type = 'highpass';
  thin.frequency.value = 5200;
  const level = context!.createGain();
  level.gain.setValueAtTime(0.001, start);
  level.gain.exponentialRampToValueAtTime(volume * 0.5, start + rise);
  level.gain.linearRampToValueAtTime(volume, start + rise + 0.02);
  level.gain.exponentialRampToValueAtTime(0.001, start + rise + 1.4);
  source.connect(thin).connect(level).connect(output);
  source.start(start);
  source.stop(start + rise + 1.4);
}

/** How loud it plays in each phase: the fire and the fighting grow too, and it has to stay over them. */
const SWELL = [1.7, 2.1, 2.5];
let battle: { out: GainNode; bar: number; next: number } | undefined;

/**
 * Call it several times a second while the fight with the gatekeeper is on, with its phase, and with null otherwise.
 * It writes the music a bar ahead, so a new phase takes hold with the next one.
 */
export function setBattleTheme(rage: number | null): void {
  const on = rage !== null && enabled.combat && !document.hidden && context?.state === 'running';
  if (battle && !on) {
    const now = context!.currentTime;
    battle.out.gain.cancelScheduledValues(now);
    battle.out.gain.setValueAtTime(battle.out.gain.value, now);
    battle.out.gain.linearRampToValueAtTime(0, now + 0.8);
    battle = undefined;
  }
  if (!on) return;
  const now = context!.currentTime;
  if (!battle) {
    const out = context!.createGain();
    out.gain.value = SWELL[rage]!;
    out.connect(lifted('combat', 1.8));
    battle = { out, bar: 0, next: now + 0.1 };
  }
  battle.out.gain.setTargetAtTime(SWELL[rage]!, now, 0.6);
  // After a stall it takes up from now, not from where it should have been.
  battle.next = Math.max(battle.next, now);
  if (battle.next - now > 0.35) return;
  const step = PACE[rage]!, at = battle.next - now, length = step * 8;
  const [chord, melody] = BARS[battle.bar % BARS.length]!;
  output = battle.out;
  for (const f of chord) {
    shimmer(f, length * 1.25, 0.05, at);
    tone('triangle', f / 2, f / 2, length, 0.045, at);
  }
  host(chord, at, length, 0.11 + rage * 0.015);
  if (battle.bar % 4 === 3) cymbal(at + length - 0.9, 0.9, 0.11 + rage * 0.02);
  const harsh = grit(output);
  dread(harsh, chord[0]! / 2, at, length + 0.1, 0.16, 800 + rage * 250, 0.08, 11 + rage * 3);
  // Every other bar the half step above creeps in against it.
  if (battle.bar % 2 === 1) dread(output, (chord[0]! / 2) * 1.06, at + length / 2, length / 2, 0.07, 600, length * 0.2);
  impact(output, at, 0.2 + rage * 0.05);
  melody.forEach((f, i) => {
    const t = at + i * step;
    if (f) {
      tone('triangle', f * 2, f * 2, 0.1, 0.08, t);
      tone('sine', f, f * 0.97, 0.17, 0.09, t);
      // Short and biting, not held.
      dread(harsh, f / 2, t, step * 0.72, 0.1, 1900 + rage * 350, 0.003);
      noise('bandpass', 2600, 0.022, 0.13, t);
    }
    // A drum like a heart; it beats twice as often from the second phase.
    if (i % (rage > 0 ? 2 : 4) === 0) tone('sine', 120, 42, 0.16, 0.4, t);
  });
  // Each phase lays one more voice over the tune. From the second, something sings above it...
  if (rage >= 1) SONG.get(chord)!.forEach((f, i) => {
    const when = at + i * length / 2, long = length / 2 + 0.12;
    if (rage === 1) sing(f, when, long, 0.2);
    else {
      // ...and in the third a second spirit joins the first.
      sing(f, when, long, 0.18);
      howl(f, when, long, 0.18);
    }
  });
  if (rage === 2) harpsichord(chord, at, step);
  // A blow just before the next bar, like a gallop.
  tone('sine', 140, 40, 0.14, 0.34, at + step * 7.5);
  // Every other bar it lunges; where the tune turns dark, the strings shriek.
  if (battle.bar % 2 === 1) stab(harsh, chord[0]! / 2, at + step * 6, step, 0.16 + rage * 0.02);
  if (chord === CIS || chord === A) screech(chord[3]! * 3, at, length, 0.05 + rage * 0.015);
  if (battle.bar % 4 === 0) bell(73.4, at, 0.16, 2.4);
  battle.bar += 1;
  battle.next += length;
}

document.addEventListener('visibilitychange', () => document.hidden && setBattleTheme(null));

// ---- the quieter music of the way through a raid ----

/** Each bar: a chord from its root up, and what a pipe plays over it, two long notes or nothing. */
const STROLL: [chord: number[], pipe: [number, number] | null][] = [
  [[146.8, 220, 293.7, 349.2], null], [[116.5, 174.6, 233.1, 293.7], null], [[174.6, 220, 261.6, 349.2], [440, 523.3]], [[130.8, 196, 261.6, 329.6], [392, 329.6]],
  [[146.8, 220, 293.7, 349.2], [349.2, 440]], [[98, 196, 233.1, 293.7], [466.2, 392]], [[116.5, 174.6, 233.1, 293.7], [349.2, 293.7]], [[110, 164.8, 220, 277.2], [329.6, 277.2]],
];
/** By the fire: warm chords that come to rest, and a pipe that takes its time. */
const HEARTH: [chord: number[], pipe: [number, number] | null][] = [
  [[174.6, 220, 261.6, 349.2], [440, 523.3]], [[110, 220, 261.6, 329.6], [493.9, 440]], [[116.5, 174.6, 233.1, 293.7], [466.2, 349.2]], [[130.8, 196, 261.6, 329.6], [392, 392]],
  [[146.8, 220, 293.7, 349.2], [440, 349.2]], [[116.5, 174.6, 233.1, 293.7], [293.7, 349.2]], [[130.8, 196, 261.6, 329.6], [392, 329.6]], [[174.6, 220, 261.6, 349.2], [349.2, 349.2]],
];
/** The fight against a monster has a tune of its own: each bar the root of its chord and eight notes of the horn. */
const SKIRMISH: [root: number, horn: number[]][] = [
  [73.4, [587, 0, 440, 587, 622, 0, 587, 440]], [73.4, [415, 0, 0, 415, 440, 622, 587, 440]],
  [77.8, [622, 0, 587, 622, 0, 466, 392, 0]], [73.4, [587, 0, 622, 740, 0, 622, 587, 523]],
  [73.4, [587, 0, 440, 587, 698, 0, 831, 880]], [58.3, [932, 880, 698, 622, 587, 0, 466, 0]],
  [69.3, [554, 0, 659, 784, 932, 0, 784, 659]], [55, [554, 0, 523, 554, 880, 0, 831, 880]],
];
/** Seconds between two notes: unhurried on the way, driving in a fight. */
const AMBLE = { camp: 0.5, calm: 0.4, fight: 0.2 };
export type Mood = keyof typeof AMBLE;

/** A wooden pipe: a plain note with a slow sway and a little breath. */
function pipe(f: number, at: number, length: number, volume: number): void {
  const start = context!.currentTime + at;
  const sway = context!.createOscillator();
  const depth = context!.createGain();
  sway.frequency.value = 4.5;
  depth.gain.value = f * 0.008;
  sway.connect(depth);
  sway.start(start);
  sway.stop(start + length);
  const level = swell(output, start, length, volume, length * 0.3);
  const osc = context!.createOscillator();
  osc.frequency.value = f;
  depth.connect(osc.frequency);
  osc.connect(level);
  osc.start(start);
  osc.stop(start + length);
  noise('bandpass', f * 2, length * 0.6, volume * 0.12, at);
}

let stroll: { out: GainNode; next: number; mood: Mood } | undefined;
/** One bar of the fight: galloping low strings, drums, and a horn that calls over them. */
function skirmish(root: number, horn: number[], at: number, step: number, last: boolean): void {
  // The bass never rests: it is what drives.
  const harsh = grit(output);
  [1, 1, 2, 1, 1, 2, 1.414, 1.059].forEach((ratio, i) => dread(harsh, root * ratio, at + i * step, step * 0.8, i % 4 === 0 ? 0.2 : 0.14, 1000, 0.008, 11));
  // A low growl under the whole bar.
  dread(output, root / 2, at, step * 8.4, 0.12, 380, step * 2, 9);
  // Short brass strokes open the bar and answer in its middle.
  for (const [when, long] of [[0, 1.6], [3, 0.8], [6, 0.8]] as const) {
    for (const ratio of [2, 2.828, 4]) dread(harsh, root * ratio, at + when * step, step * long, 0.05, 2400, 0.01);
  }
  horn.forEach((note, i) => {
    if (!note) return;
    const long = horn[i + 1] === 0 ? step * 1.8 : step * 0.95;
    dread(harsh, note / 2, at + i * step, long, 0.11, 2800, 0.012);
    tone('square', note, note, long * 0.8, 0.022, at + i * step);
  });
  for (let i = 0; i < 8; i++) {
    const when = at + i * step;
    if (i % 2 === 0) tone('sine', 140, 45, 0.16, 0.36, when);
    // A dry drum on two and four, and a roll into the eighth bar's end.
    if (i % 4 === 2 || (last && i > 4)) {
      noise('bandpass', 1800, 0.1, 0.3, when);
      tone('triangle', 220, 140, 0.09, 0.14, when);
    }
    noise('highpass', 6500, 0.03, i % 2 ? 0.05 : 0.08, when);
  }
}

/** A ghost that giggles somewhere off in the dark, and its echo after it. */
function titter(at: number, pitch: number): void {
  for (const [late, share] of [[0, 1], [0.27, 0.4]] as const) {
    [1, 1.12, 0.97, 0.86, 0.74].forEach((step, i) => syllable(at + late + i * 0.12, i === 4 ? 0.26 : 0.09, pitch * step, pitch * step * 0.88, i < 3 ? HEE : HA, 0.075 * share));
  }
}

/** Where the tune has got to: a change of mood goes on from there. */
let strolled = 0;

/** Call it several times a second on the way through a raid: how it should sound, or null for silence. */
export function setWildTheme(mood: Mood | null): void {
  // By a fire the tune begins anew.
  if (mood === 'camp' && stroll?.mood !== 'camp') strolled = 0;
  const on = mood !== null && enabled.combat && !document.hidden && context?.state === 'running';
  // One mood gives way to the other at once: what is left of the old bar fades under the new one.
  if (stroll && (!on || stroll.mood !== mood)) {
    const now = context!.currentTime;
    stroll.out.gain.cancelScheduledValues(now);
    stroll.out.gain.setValueAtTime(stroll.out.gain.value, now);
    stroll.out.gain.linearRampToValueAtTime(0, now + (on ? 0.6 : 1.5));
    stroll = undefined;
  }
  if (!on) return;
  const now = context!.currentTime;
  if (!stroll) {
    const out = context!.createGain();
    out.gain.setValueAtTime(0.001, now);
    out.gain.linearRampToValueAtTime(mood === 'fight' ? 1.35 : 1.8, now + 0.8);
    out.connect(lifted('combat', 1.8));
    stroll = { out, next: now + 0.1, mood };
  }
  stroll.next = Math.max(stroll.next, now);
  if (stroll.next - now > 0.35) return;
  const step = AMBLE[mood], at = stroll.next - now, length = step * 8;
  output = stroll.out;
  if (mood === 'fight') {
    const [root, horn] = SKIRMISH[strolled % SKIRMISH.length]!;
    skirmish(root, horn, at, step, strolled % SKIRMISH.length === SKIRMISH.length - 1);
    // Twice in the eight bars one of them laughs, a high one and a lower one.
    if (strolled % SKIRMISH.length === 1) titter(at + step * 4, 720);
    if (strolled % SKIRMISH.length === 5) titter(at + step * 5, 520);
    // Every fourth bar something shrieks over it.
    if (strolled % 4 === 3) screech(1109, at, length, 0.035);
    strolled += 1;
    stroll.next += length;
    return;
  }
  const tunes = mood === 'camp' ? HEARTH : STROLL;
  const [chord, melody] = tunes[strolled % tunes.length]!;
  // A soft floor of held notes...
  for (const f of chord.slice(0, 3)) shimmer(f, length * 1.3, 0.07, at);
  tone('sine', chord[0]! / 2, chord[0]! / 2, length, 0.09, at);
  // ...a harp that climbs through the chord and comes down again...
  [0, 1, 2, 3, 2, 3, 2, 1].forEach((n, i) => {
    const f = chord[n]! * 2, when = at + i * step;
    tone('triangle', f, f, mood === 'camp' ? 1.3 : 0.9, i === 0 ? 0.13 : 0.09, when);
    tone('sine', f * 2, f * 2, 0.35, 0.03, when);
  });
  // ...and now and then the pipe.
  melody?.forEach((f, i) => pipe(f, at + i * length / 2, length / 2 + 0.2, 0.11));
  strolled += 1;
  stroll.next += length;
}

document.addEventListener('visibilitychange', () => document.hidden && setWildTheme(null));

// ---- the flames of the gatekeeper, for as long as they burn ----

let fire: { out: GainNode; band: BiquadFilterNode; level: GainNode; flicker: OscillatorNode; sources: AudioScheduledSourceNode[] } | undefined;

function startFire(): NonNullable<typeof fire> {
  const now = context!.currentTime;
  const out = context!.createGain();
  out.gain.setValueAtTime(0.001, now);
  out.gain.exponentialRampToValueAtTime(1, now + 1.2);
  out.connect(channels.combat);
  const source = context!.createBufferSource();
  source.buffer = noiseBuffer;
  source.loop = true;
  const band = context!.createBiquadFilter();
  band.type = 'lowpass';
  band.frequency.value = 500;
  const level = context!.createGain();
  level.gain.value = 0.35;
  // The roar is never even: it wavers.
  const flicker = context!.createOscillator();
  const depth = context!.createGain();
  flicker.frequency.value = 3;
  depth.gain.value = 0.14;
  flicker.connect(depth).connect(level.gain);
  source.connect(band).connect(level).connect(out);
  source.start(now);
  flicker.start(now);
  return { out, band, level, flicker, sources: [source, flicker] };
}

/**
 * Call it several times a second while the gatekeeper's flames burn, with its phase, and with null when they are out.
 * The angrier, the louder and wilder.
 */
export function setFire(rage: number | null): void {
  const on = rage !== null && enabled.combat && !document.hidden && context?.state === 'running';
  if (fire && !on) {
    const now = context!.currentTime;
    fire.out.gain.cancelScheduledValues(now);
    fire.out.gain.setValueAtTime(fire.out.gain.value, now);
    fire.out.gain.linearRampToValueAtTime(0, now + 0.8);
    for (const node of fire.sources) node.stop(now + 0.8);
    fire = undefined;
  }
  if (!on) return;
  fire ??= startFire();
  const now = context!.currentTime;
  fire.band.frequency.setTargetAtTime(500 + rage * 450, now, 0.8);
  fire.level.gain.setTargetAtTime([0.35, 0.55, 0.8][rage]!, now, 0.8);
  fire.flicker.frequency.setTargetAtTime(3 + rage * 3.5, now, 0.8);
  // The snapping of it.
  output = fire.out;
  for (let i = 0; i < 1 + rage * 2; i++) {
    if (Math.random() < 0.18) noise('highpass', 1500 + Math.random() * 2500, 0.012 + Math.random() * 0.025, 0.1 + Math.random() ** 3 * (0.3 + rage * 0.15), Math.random() * 0.12);
  }
  // Now and then a tongue of flame leaps up with a rush.
  if (Math.random() < [0.008, 0.025, 0.05][rage]!) roar(output, 250, 1600 + rage * 700, 0, 0.8, 0.14 + rage * 0.1, 0.3);
}

document.addEventListener('visibilitychange', () => document.hidden && setFire(null));

/** One syllable of laughter: a buzzing throat behind the two or three resonances that make its vowel. */
function syllable(at: number, length: number, from: number, to: number, formants: readonly number[], volume: number): void {
  const start = context!.currentTime + at;
  const throat = [-22, 0, 27].map((detune) => {
    const osc = context!.createOscillator();
    osc.type = 'sawtooth';
    osc.detune.value = detune;
    osc.frequency.setValueAtTime(from, start);
    // A yelp: up first, then it drops away.
    osc.frequency.exponentialRampToValueAtTime(from * 1.18, start + length * 0.3);
    osc.frequency.exponentialRampToValueAtTime(to, start + length);
    osc.start(start);
    osc.stop(start + length);
    return osc;
  });
  formants.forEach((formant, i) => {
    const mouth = context!.createBiquadFilter();
    mouth.type = 'bandpass';
    mouth.Q.value = 6;
    mouth.frequency.value = formant;
    mouth.connect(swell(output, start, length, volume * (1 - i * 0.22), 0.015));
    for (const osc of throat) osc.connect(mouth);
  });
}

const HEE = [420, 2100, 2900], HA = [760, 1250, 2650], HO = [480, 900, 2500];

/**
 * A mad laugh: a wheezing breath in, a giggle that hurries higher, a cackle that cannot hold its pitch, and a long
 * shriek with a second, deeper voice under it. The angrier, the higher, faster and longer. `brief` is only the giggle.
 */
function laugh(at: number, rage: 0 | 1 | 2, brief = false, loud = 1): void {
  const before = output;
  output = voiceBus();
  const base = 135 + rage * 30, volume = (0.3 + rage * 0.05) * loud;
  let when = at;
  if (!brief) {
    hiss(when, 700, 3400, 0.4, 0.5 * loud);
    when += 0.34;
  }
  const giggles = brief ? 5 : 5 + rage * 2;
  for (let i = 0; i < giggles; i++) {
    const pitch = base * (1.5 + (i / giggles) * 0.9) * (0.95 + Math.random() * 0.1);
    syllable(when, 0.085, pitch, pitch * 0.85, HEE, volume * 0.8);
    noise('bandpass', 2200, 0.03, volume * 0.5, when);
    when += 0.14 - (i / giggles) * 0.05;
  }
  if (!brief) {
    when += 0.1;
    const cackles = 7 + rage * 3;
    for (let i = 0; i < cackles; i++) {
      // It leaps up and down as it pleases.
      const pitch = base * (i % 3 === 1 ? 2.7 : i % 3 === 2 ? 1.5 : 2) * (0.88 + Math.random() * 0.26) * (1 - i * 0.015);
      const length = 0.1 + Math.random() * 0.07;
      syllable(when, length, pitch, pitch * 0.66, i % 4 === 3 ? HO : HA, volume);
      dread(output, pitch / 4, when, length, volume * 0.6, 900, 0.01, 45);
      when += length + 0.015 + Math.random() * 0.05;
    }
    // ...and then it throws its head back.
    const length = 1.1 + rage * 0.45, start = context!.currentTime + when;
    const shake = context!.createOscillator();
    const depth = context!.createGain();
    shake.frequency.setValueAtTime(8, start);
    shake.frequency.linearRampToValueAtTime(17 + rage * 3, start + length);
    depth.gain.value = base * 0.28;
    shake.connect(depth);
    shake.start(start);
    shake.stop(start + length);
    HA.forEach((formant, i) => {
      const mouth = context!.createBiquadFilter();
      mouth.type = 'bandpass';
      mouth.Q.value = 4;
      mouth.frequency.value = formant;
      mouth.connect(swell(output, start, length, volume * (1.1 - i * 0.25), 0.08));
      for (const apart of [1, 1.035]) {
        const osc = context!.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(base * 2 * apart, start);
        osc.frequency.exponentialRampToValueAtTime(base * (3.2 + rage * 0.4) * apart, start + length * 0.35);
        osc.frequency.exponentialRampToValueAtTime(base * 1.1 * apart, start + length);
        depth.connect(osc.frequency);
        osc.connect(mouth);
        osc.start(start);
        osc.stop(start + length);
      }
    });
    dread(output, base / 2, when, length, volume * 1.1, 800, 0.1, 13 + rage * 5);
  }
  output = before;
}

/** A short, pleased laugh: a titter and a few deep barks. */
function gloat(rage: 0 | 1 | 2): void {
  laugh(0.35, rage, true, 0.4);
  const before = output;
  output = voiceBus();
  const base = 135 + rage * 30;
  for (let i = 0; i < 4 + rage; i++) syllable(1.05 + i * 0.17, 0.13, base * (2 - i * 0.14), base * (1.3 - i * 0.09), i % 2 ? HO : HA, 0.13);
  output = before;
}

/** The trader talks: one muttered syllable for each, at its moment in seconds. */
export function speak(syllables: [at: number, length: number][]): void {
  if (!enabled.combat || document.hidden || context?.state !== 'running') return;
  output = channels.combat;
  for (const [at, length] of syllables) dread(output, 92 + Math.random() * 50, at, length, 0.16, 500 + Math.random() * 900, 0.02);
}

/** A struck bell: a hum below the note and a few partials that do not quite fit, each dying at its own pace. */
function bell(note: number, at: number, volume: number, length: number): void {
  for (const [ratio, share, lasts] of [[0.5, 0.6, 1], [1, 1, 0.8], [1.19, 0.55, 0.6], [1.5, 0.35, 0.45], [2, 0.3, 0.35], [2.74, 0.18, 0.2]] as const) {
    tone('sine', note * ratio, note * ratio * 0.997, length * lasts, volume * share, at);
  }
}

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
  // The Bellwarden arrives: the ground rumbles, its bells strike, and it laughs.
  bellwarden: () => {
    rumble(0, 4.2, 0.55);
    bell(82.4, 0.4, 0.25, 2.4);
    bell(65.4, 1.2, 0.28, 3);
    laugh(0.6, 0);
  },
  // At each new phase it laughs again, faster, rougher and louder.
  phase1: () => {
    rumble(0, 4, 0.65);
    scream(0.2, 0);
    impact(output, 2, 0.9);
    bell(73.4, 2, 0.35, 2.5);
    laugh(2.3, 1);
  },
  phase2: () => {
    rumble(0, 5, 0.8);
    scream(0.1, 2);
    impact(output, 2, 1);
    bell(73.4, 2, 0.38, 2.5);
    bell(77.8, 2.12, 0.32, 2.5);
    laugh(2.3, 2);
  },
  // Its theme, while its name stands: a dance of bones in D minor over ghostly chords and a funeral bell.
  theme: () => {
    const chords = [[0, 2, [146.8, 220, 293.7, 349.2]], [2, 1.7, [155.6, 233.1, 311.1, 392]], [3.7, 1.7, [138.6, 196, 277.2, 329.6]], [5.4, 1.8, [146.8, 220, 293.7, 349.2, 587.3]]] as const;
    for (const [at, length, notes_] of chords) for (const f of notes_) {
      // A choir of the dead: two voices a little apart on each note.
      shimmer(f, length + 0.5, 0.085, at);
      tone('triangle', f / 2, f / 2, length, 0.07, at);
    }
    // Low brass on the root of each chord, snarling, with the half step above it rubbing against it.
    const harsh = grit(output);
    for (const [at, length, notes_] of chords) {
      dread(harsh, notes_[0] / 2, at, length + 0.2, 0.3, 1100, 0.12, 11);
      dread(output, notes_[0] / 2 * 1.06, at + length * 0.45, length * 0.6, 0.1, 700, 0.3);
      impact(output, at, 0.45);
      host(notes_, at, length, 0.13);
    }
    for (const [at, rise] of [[0.9, 1.1], [2.8, 0.9], [4, 1.4]] as const) cymbal(at, rise, at === 4 ? 0.32 : 0.16);
    dread(output, 36.7, 0, 7.2, 0.34, 320, 0.8, 5);
    // Bones played like a xylophone: a dry knock on each note.
    const bones = [587, 440, 587, 698, 659, 587, 554, 659, 622, 466, 622, 784, 698, 622, 587, 698, 554, 659, 784, 932, 880, 784, 659, 554];
    bones.forEach((f, i) => {
      const at = 0.35 + i * 0.205;
      tone('triangle', f * 2, f * 2, 0.11, 0.18, at);
      tone('sine', f, f * 0.97, 0.2, 0.2, at);
      // The same tune an octave down, harsh.
      dread(harsh, f / 2, at, 0.15, 0.17, 2000, 0.003);
      noise('bandpass', 2600, 0.025, 0.3, at);
    });
    for (const [at, f] of [[0, 73.4], [2, 77.8], [3.7, 69.3]] as const) bell(f, at, 0.3, 2.6);
    // It lunges before each change, and the strings shriek toward the end.
    for (const [at, root] of [[1.7, 73.4], [3.4, 77.8], [5.1, 69.3]] as const) stab(harsh, root, at, 0.14, 0.24);
    screech(1109, 3.7, 1.7, 0.09);
    wail(1.2, [520, 700, 430], 1.8, 0.03);
    wail(3.9, [620, 930, 500], 1.5, 0.04);
    // The last stroke.
    impact(output, 5.4, 0.8);
    bell(73.4, 5.4, 0.45, 1.8);
    bell(146.8, 5.45, 0.25, 1.6);
    for (let i = 0; i < 10; i++) noise('bandpass', 1200 + Math.random() * 1800, 0.04, 0.25, 5.4 + i * 0.05);
  },
  // The gatekeeper is beaten: a short song. It sets out in the minor, as the place is, climbs and ends in the major.
  triumph: () => {
    const step = 0.24, bar = step * 8;
    // Each bar: its chord, and the tune as [eighth, note, eighths held].
    const bars: [chord: number[], tune: [number, number, number][]][] = [
      [[146.8, 220, 293.7, 349.2], [[0, 440, 2], [2, 587.3, 2], [4, 698.5, 1], [5, 659.3, 1], [6, 587.3, 2]]],
      [[116.5, 174.6, 233.1, 293.7], [[0, 698.5, 3], [3, 587.3, 1], [4, 932.3, 2], [6, 880, 2]]],
      [[130.8, 196, 261.6, 329.6], [[0, 784, 2], [2, 659.3, 1], [3, 784, 1], [4, 880, 2], [6, 1046.5, 2]]],
    ];
    bars.forEach(([chord, tune], n) => {
      const at = n * bar;
      // Bells carry the tune, a pipe doubles it below.
      for (const [when, f, long] of tune) {
        bell(f, at + when * step, 0.17, long * step + 0.5);
        pipe(f / 2, at + when * step, long * step + 0.08, 0.16);
      }
      // A harp runs through the chord beneath, over held voices and a deep floor.
      [0, 1, 2, 3, 2, 3, 2, 1].forEach((k, i) => tone('triangle', chord[k]! * 2, chord[k]! * 2, 0.5, 0.08, at + i * step));
      for (const f of chord.slice(1)) sing(f, at, bar + 0.15, 0.06);
      dread(output, chord[0]! / 2, at, bar + 0.2, 0.14, 500, 0.3, 5);
      // It steps out: a soft drum on each half.
      for (const i of [0, 4]) tone('sine', 130, 45, 0.2, 0.3, at + i * step);
    });
    // The last chord, turned to major, rings long.
    const end = 3 * bar;
    for (const [i, f] of [587.3, 740, 880, 1174.7].entries()) {
      bell(f, end + i * 0.09, 0.2, 2.8);
      tone('triangle', f / 2, f / 2, 2.4, 0.11, end + i * 0.09);
    }
    for (const f of [293.7, 370, 440]) sing(f, end, 3, 0.12);
    for (const f of [146.8, 220, 370]) shimmer(f, 3.2, 0.09, end);
    dread(output, 36.7, end, 3, 0.2, 400, 0.2, 5);
    tone('sine', 130, 40, 0.5, 0.5, end);
    // Glitter of the green fire, and a far voice: the place is not done with anyone.
    for (let i = 0; i < 10; i++) {
      const f = [1174.7, 1480, 1760, 2349][i % 4]!;
      tone('sine', f, f, 0.3, 0.045, end + 0.3 + i * 0.12);
    }
    wail(end + 0.9, [520, 660, 390], 2.2, 0.025);
  },
  // Its noises between the blows.
  keeperidle: () => {
    const which = Math.floor(Math.random() * 3);
    if (which === 0) {
      dread(output, 46, 0, 1.4, 0.3, 700, 0.3, 13);
      roar(output, 200, 700, 0, 1.4, 0.2, 0.5);
    } else if (which === 1) {
      for (let i = 0; i < 9; i++) noise('bandpass', 1800 + Math.random() * 2200, 0.07, 0.2, i * 0.08 + Math.random() * 0.04);
      bell(196 + Math.random() * 60, 0.2, 0.08, 1.2);
    } else laugh(0, 0, true, 0.35);
  },
  keeperattack: () => {
    dread(output, 62, 0, 0.45, 0.35, 1400, 0.03, 30);
    roar(output, 2400, 200, 0.1, 0.4, 0.35, 0.02);
    impact(output, 0.18, 0.4);
  },
  // Its death: a last scream that sinks, the bells fall one by one.
  keeperdie: () => {
    scream(0, 2);
    wail(0.8, [420, 300, 45], 2.4, 0.2);
    rumble(0.3, 3.4, 0.7);
    [196, 146.8, 110, 82.4, 55].forEach((f, i) => bell(f, 1 + i * 0.42, 0.22, 1.8));
    impact(output, 2.9, 0.9);
  },
  // Each monster of the Ashen Ossuary as it rises: a soul that hisses and shrieks its way out of the bones.
  // The reaver rattles, then shrieks.
  cry0: () => {
    for (let i = 0; i < 9; i++) noise('bandpass', 1400 + Math.random() * 900, 0.04, 0.3, i * 0.045);
    wail(0.25, [420, 880, 240], 1, 0.16);
    hiss(0.2, 5200, 1400, 1.1, 0.22);
  },
  // The wraith is all breath, high and long.
  cry1: () => {
    wail(0, [700, 1450, 520], 1.5, 0.09);
    wail(0.12, [740, 1520, 490], 1.4, 0.07);
    hiss(0, 7000, 900, 1.7, 0.3);
  },
  // The hound snarls low and ends in a yelp.
  cry2: () => {
    dread(output, 82, 0, 0.7, 0.35, 900, 0.05, 28);
    wail(0.5, [300, 760, 180], 0.75, 0.2);
    hiss(0.45, 3200, 700, 0.8, 0.2);
  },
  // The executioner groans from deep in its chest.
  cry3: () => {
    dread(output, 55, 0, 1.3, 0.4, 700, 0.15, 14);
    wail(0.15, [190, 300, 90], 1.2, 0.18);
    hiss(0.3, 1800, 400, 1.2, 0.18);
  },
  // The blows of each monster, its noises while it waits and its death.
  attack0: () => {
    noise('bandpass', 1100, 0.2, 0.45);
    tone('sawtooth', 260, 70, 0.25, 0.2);
    for (let i = 0; i < 4; i++) noise('highpass', 2600, 0.025, 0.25, 0.05 + i * 0.035);
  },
  attack1: () => {
    hiss(0, 900, 6000, 0.35, 0.35);
    wail(0, [500, 900, 300], 0.45, 0.07);
  },
  attack2: () => {
    dread(output, 120, 0, 0.3, 0.4, 1600, 0.02, 40);
    noise('bandpass', 2000, 0.06, 0.5, 0.18);
    noise('bandpass', 1500, 0.08, 0.5, 0.23);
  },
  attack3: () => {
    hiss(0, 400, 2200, 0.3, 0.3);
    tone('sine', 140, 40, 0.3, 0.55, 0.22);
    noise('highpass', 3000, 0.18, 0.3, 0.22);
  },
  idle0: () => {
    for (let i = 0; i < 6; i++) noise('bandpass', 1300 + Math.random() * 1000, 0.035, 0.22, i * 0.06 + Math.random() * 0.03);
    if (Math.random() < 0.5) wail(0.3, [300, 380, 220], 0.6, 0.05);
  },
  idle1: () => {
    hiss(0, 2600 + Math.random() * 2000, 800, 1.2, 0.16);
    if (Math.random() < 0.6) wail(0.1, [600, 780, 520], 1.1, 0.035);
  },
  idle2: () => {
    dread(output, 70 + Math.random() * 20, 0, 0.8, 0.28, 800, 0.2, 24);
    if (Math.random() < 0.4) hiss(0.6, 3000, 1500, 0.3, 0.15);
  },
  idle3: () => {
    dread(output, 48, 0, 0.9, 0.3, 500, 0.3, 9);
    for (let i = 0; i < 5; i++) noise('bandpass', 2400 + Math.random() * 1500, 0.08, 0.14, 0.2 + i * 0.1);
  },
  die0: () => {
    wail(0, [700, 500, 90], 1.3, 0.16);
    for (let i = 0; i < 22; i++) noise('bandpass', 700 + Math.random() * 1800, 0.05, 0.3, 0.6 + i * 0.05 + Math.random() * 0.05);
  },
  die1: () => {
    wail(0, [900, 1600, 200], 1.8, 0.1);
    wail(0.1, [950, 1500, 240], 1.6, 0.07);
    hiss(0.2, 800, 8000, 1.7, 0.3);
  },
  die2: () => {
    wail(0, [520, 880, 140], 0.9, 0.2);
    dread(output, 70, 0.4, 1, 0.3, 700, 0.05, 20);
    for (let i = 0; i < 14; i++) noise('bandpass', 800 + Math.random() * 1500, 0.05, 0.25, 0.9 + i * 0.06);
  },
  die3: () => {
    dread(output, 66, 0, 1.6, 0.4, 900, 0.05, 11);
    wail(0, [240, 200, 60], 1.5, 0.15);
    impact(output, 1.2, 0.6);
    for (let i = 0; i < 6; i++) noise('highpass', 2200, 0.05, 0.2, 1.3 + i * 0.07);
  },
  // The chest lands.
  thud: () => {
    hiss(0, 3000, 600, 0.55, 0.12);
    tone('sine', 110, 35, 0.3, 0.7, 0.55);
    noise('lowpass', 500, 0.3, 0.7, 0.55);
    for (let i = 0; i < 4; i++) noise('highpass', 3500, 0.03, 0.15, 0.62 + i * 0.05);
  },
  // Footsteps over ash and bone.
  steps: () => {
    for (let i = 0; i < 4; i++) {
      noise('lowpass', 420, 0.13, 0.55, i * 0.32);
      noise('bandpass', 1700 + Math.random() * 900, 0.07, 0.16, i * 0.32 + 0.03);
    }
  },
  // Rest by the fire: warm chords that rise and a deep breath out.
  rest: () => {
    [261.6, 329.6, 392, 523.3].forEach((f, i) => shimmer(f, 2.2, 0.1, i * 0.22));
    hiss(0.3, 700, 350, 1.4, 0.1);
    for (let i = 0; i < 5; i++) noise('highpass', 2500, 0.02, 0.2, Math.random() * 1.6);
  },
  // Its heavy blow, told ahead: the third stroke falls at the moment to answer (see RAID.windUp).
  tolls: () => {
    // Look here: a sharp stroke at once, two as it nears, and the one that means now.
    bell(880, 0, 0.3, 0.45);
    bell(622, 0.07, 0.22, 0.4);
    for (const at of [0.6, 1.2]) { bell(440, at, 0.34, 0.5); bell(220, at, 0.3, 0.6); noise('highpass', 3000, 0.04, 0.4, at); }
    bell(587.3, 1.8, 0.45, 1.1);
    bell(293.7, 1.8, 0.4, 1.4);
  },
  // Its three blows landing: the great bell, the floor breaking open, the knell of death.
  smite0: () => {
    impact(output, 0.2, 1);
    for (const f of [65.4, 98, 196]) bell(f, 0.22, 0.45, 2.2);
    roar(output, 3000, 200, 0.2, 0.6, 0.6, 0.02);
  },
  smite1: () => {
    rumble(0, 1.6, 0.6);
    impact(output, 0.05, 0.9);
    for (let i = 0; i < 16; i++) noise('bandpass', 900 + Math.random() * 2000, 0.06, 0.6, i * 0.03 + Math.random() * 0.03);
  },
  smite2: () => {
    impact(output, 0.1, 0.9);
    bell(73.4, 0, 0.5, 2.4);
    bell(77.8, 0.1, 0.4, 2.2);
    scream(0, 1);
  },
  // A blow turned aside: bright steel, a glittering after it, and an angry growl from the one who missed.
  parry: () => {
    for (const f of [880, 1318.5, 1760]) bell(f, 0, 0.3, 0.9);
    noise('highpass', 5000, 0.12, 0.7);
    notes([1047, 1319, 1568, 2093], 0.06, 'triangle', 0.22);
    hiss(0, 6000, 1500, 0.35, 0.4);
  },
  balk: () => {
    dread(output, 58, 0.5, 0.9, 0.45, 1100, 0.08, 24);
    wail(0.55, [180, 260, 80], 0.8, 0.22);
  },
  // And it laughs at whoever it hit.
  gloat0: () => gloat(0),
  gloat1: () => gloat(1),
  gloat2: () => gloat(2),
  toll: () => bell(73.4, 0, 0.4, 3),
  // The doors of a gate: stone grinding on stone, then they stop.
  gate: () => {
    roar(output, 60, 420, 0.4, 2.8, 0.7, 1.2);
    roar(output, 900, 300, 0.6, 2.4, 0.15, 1);
    impact(output, 3.2, 0.8);
    bell(49, 3.2, 0.3, 3);
  },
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
  // A chest opens: old hinges, the lid thuds back, and something glitters.
  creak: () => {
    tone('sawtooth', 110, 240, 0.3, 0.12);
    noise('bandpass', 700, 0.3, 0.25);
    tone('sine', 120, 45, 0.25, 0.5, 0.3);
    notes([1047, 1319, 1568, 2093], 0.07, 'triangle', 0.16);
  },
  sell: () => notes([1319, 988], 0.05, 'triangle', 0.3),
  learn: () => notes([440, 660], 0.06, 'triangle', 0.35),
};

export type Sound = keyof typeof SOUNDS;

const channelOf = (sound: Sound): Channel =>
  sound.startsWith('relic') ? 'loot' : sound === 'death' ? 'death' : sound === 'buy' || sound === 'sell' || sound === 'learn' || sound === 'level' || sound === 'creak' ? 'ui' : 'combat';

/** How much louder than they are written the voices of the raid sound, to carry over the fighting. */
const LIFT: Partial<Record<Sound, number>> = {
  cry0: 2.4, cry1: 2.4, cry2: 2.2, cry3: 2.2, die0: 2.4, die1: 2.4, die2: 2.2, die3: 2.2,
  attack0: 2.4, attack1: 2.8, attack2: 2.2, attack3: 2.2, idle0: 3, idle1: 3.6, idle2: 2.8, idle3: 2.8,
  bellwarden: 1, phase1: 0.75, phase2: 0.65, keeperidle: 1.9, keeperattack: 1.2, keeperdie: 3, triumph: 3.4, theme: 2.8, parry: 2.2, balk: 2.4, smite0: 1.6, smite1: 2.2, smite2: 1.5,
};
const lifts = new Map<string, GainNode>();
/** A louder way into a channel, with a limiter so that the loud parts do not crackle. */
function lifted(channel: Channel, by: number): GainNode {
  let lift = lifts.get(`${channel} ${by}`);
  if (!lift) {
    lift = context!.createGain();
    lift.gain.value = by;
    const limit = context!.createDynamicsCompressor();
    limit.threshold.value = -6;
    limit.ratio.value = 12;
    lift.connect(limit).connect(channels[channel]);
    lifts.set(`${channel} ${by}`, lift);
  }
  return lift;
}

let alarm: { into: GainNode; level: GainNode } | undefined;
/**
 * The way of a warning: past the combat channel, which steps back while it sounds, so that nothing drowns it. It
 * keeps to the volume set for combat.
 */
function warning(ms = 1900): GainNode {
  if (!alarm) {
    const into = context!.createGain();
    into.gain.value = 6;
    const limit = context!.createDynamicsCompressor();
    limit.threshold.value = -10;
    limit.ratio.value = 14;
    const level = context!.createGain();
    into.connect(limit).connect(level).connect(master);
    alarm = { into, level };
  }
  const full = gainOf(volumes.combat), now = context!.currentTime;
  alarm.level.gain.value = full;
  const combat = channels.combat.gain;
  combat.cancelScheduledValues(now);
  combat.setTargetAtTime(full * 0.2, now, 0.04);
  combat.setTargetAtTime(full, now + ms / 1000, 0.15);
  return alarm.into;
}

let ringing: GainNode | undefined;

/**
 * A gatekeeper's blow told ahead as a rhythm: a sharp stroke to look up, then one on each moment to press. The three
 * blows sound apart: bells, knocks from below the ground, and the deep knell.
 */
export function ringBlow(kind: number, beats: readonly number[]): void {
  if (!enabled.combat || document.hidden || context?.state !== 'running') return;
  ringing = context.createGain();
  ringing.connect(warning((beats.at(-1)! + 0.3) * 1000));
  output = ringing;
  bell(880, 0, 0.3, 0.4);
  bell(622, 0.07, 0.22, 0.35);
  beats.forEach((at, i) => {
    const last = i === beats.length - 1;
    noise('highpass', 3000, 0.04, 0.4, at);
    if (kind === 0) {
      bell(last ? 587.3 : 440, at, 0.42, last ? 1 : 0.45);
      bell(last ? 293.7 : 220, at, 0.34, last ? 1.2 : 0.5);
    } else if (kind === 1) {
      tone('sine', 190, 50, 0.2, 0.9, at);
      noise('bandpass', 1100, 0.07, 0.7, at);
      bell(i % 2 ? 392 : 330, at, 0.26, 0.3);
    } else {
      bell(i ? 370 : 196, at, 0.45, i && !last ? 0.3 : 1.1);
      bell(i ? 392 : 98, at, 0.3, i && !last ? 0.3 : 1.1);
    }
  });
}

/** The answer is lost: what was still to ring stays silent. */
export function hushBlow(): void {
  if (!ringing) return;
  ringing.gain.setTargetAtTime(0, context!.currentTime, 0.02);
  ringing = undefined;
}

/** The least milliseconds between two of the same sound, where the usual 60 are too few. */
const APART: Partial<Record<Sound, number>> = { crit: 140 };

export function play(sound: Sound): void {
  if (!enabled[channelOf(sound)] || document.hidden || context?.state !== 'running') return;
  // Several events in the same instant would only add up to a loud click.
  const now = performance.now();
  if (now - (lastPlayed[sound] ?? -1000) < (APART[sound] ?? 60)) return;
  lastPlayed[sound] = now;
  output = sound === 'tolls' ? warning() : LIFT[sound] ? lifted(channelOf(sound), LIFT[sound]) : channels[channelOf(sound)];
  SOUNDS[sound]();
}
