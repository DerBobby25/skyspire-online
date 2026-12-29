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
  { id: 'combat', name: 'Combat', text: 'Hits, misses, heals, bosses in the tower and dungeons' },
  { id: 'loot', name: 'Relic drops', text: 'A chime for each rarity' },
  { id: 'death', name: 'Death', text: 'When you are defeated' },
  { id: 'raidfx', name: 'Raid effects', text: 'Places, footsteps, chests, traders and their voices' },
  { id: 'raidcombat', name: 'Raid combat', text: 'Hits, monsters, the gatekeeper and the warnings' },
  { id: 'raidmusic', name: 'Raid music', text: 'The music of the way and of the fights' },
] as const;

export type Channel = (typeof CHANNELS)[number]['id'];

/** The same value for every channel. */
function every<T>(value: T): Record<Channel, T> {
  return Object.fromEntries(CHANNELS.map(({ id }) => [id, value])) as Record<Channel, T>;
}

function load(): Record<Channel, boolean> {
  const stored = localStorage.getItem(KEY);
  const all = every(true);
  // The single switch from before stored just "on" or "off".
  if (stored === 'off') return every(false);
  try {
    return { ...all, ...JSON.parse(stored ?? '{}') };
  } catch {
    return all;
  }
}

const enabled = load();

/** Per channel, from 0 to 1; 1 is as loud as the game gets. */
function loadVolumes(): Record<Channel, number> {
  const all = every(1);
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

export type Ambience = 'wild' | 'camp' | 'shop' | 'gate' | 'deep' | 'deepcamp' | 'abyss' | 'abysscamp' | 'portal';
let place: { kind: Ambience; out: GainNode; wind: AudioScheduledSourceNode[]; next: number } | undefined;

/** Wind that never stops, rising and falling. */
function startPlace(kind: Ambience): NonNullable<typeof place> {
  const now = context!.currentTime;
  const out = context!.createGain();
  out.gain.setValueAtTime(0.001, now);
  out.gain.exponentialRampToValueAtTime(1, now + 1.5);
  out.connect(channels.raidfx);
  const source = context!.createBufferSource();
  source.buffer = noiseBuffer;
  source.loop = true;
  const band = context!.createBiquadFilter();
  band.type = 'bandpass';
  band.Q.value = 1.6;
  band.frequency.value = kind === 'gate' ? 190 : kind === 'deep' ? 240 : 420;
  const level = context!.createGain();
  level.gain.value = kind === 'camp' || kind === 'deepcamp' ? 0.07 : kind === 'shop' ? 0.09 : 0.2;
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
  const on = kind && enabled.raidfx && !document.hidden && context?.state === 'running';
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
  if (kind === 'abyss' || kind === 'abysscamp' || kind === 'portal') {
    // The wind out of the depth never stops.
    roar(output, kind === 'abysscamp' ? 180 : 300, kind === 'abysscamp' ? 260 : 130, 0, 4.4, kind === 'abysscamp' ? 0.05 : 0.1, 1.8);
    if (kind === 'portal') {
      rift([164.8, 207.7, 246.9][Math.floor(chance * 3)]!, 0, 4.4, 0.09);
      dread(output, 55, 0, 4.4, 0.08, 260, 2, 5);
      for (let i = 0; i < 4; i++) glass(1300 + Math.random() * 1800, Math.random() * 3.5, 1.2, 0.025);
    } else if (kind === 'abysscamp') {
      for (let i = 0; i < 26; i++) noise('highpass', 2000 + Math.random() * 3500, 0.02, 0.09, Math.random() * 3.4);
      if (chance < 0.45) for (let i = 0; i < 3; i++) anvil(0.6 + i * 0.55, 0.05 - i * 0.008, 0.9);
      else if (chance < 0.65) chain(1, 1, 0.025, 9);
    } else if (chance < 0.35) chain(Math.random() * 2, 1.4, 0.035, 12);
    else if (chance < 0.55) strain(0.5, 2.2, 0.025, 50, 68);
    else if (chance < 0.68) wail(1, [240, 300, 170], 1.8, 0.012);
    else if (chance < 0.8) lock(Math.random() * 2, 0.05);
    place.next = now + 3 + Math.random() * 1.5;
  } else if (kind === 'camp' || kind === 'deepcamp') {
    // The fire snaps softly, now and then a little louder; above ground crickets answer one another.
    for (let i = 0; i < 5; i++) noise('highpass', 2200 + Math.random() * 3000, 0.015 + Math.random() * 0.03, 0.05 + Math.random() ** 3 * 0.32, Math.random() * 0.4);
    roar(output, 500, 350, 0, 0.6, 0.07, 0.3);
    if (kind === 'deepcamp') {
      // In the deep the spring drips beside it.
      if (chance < 0.45) drip(Math.random() * 0.3, 0.07);
    } else {
      if (chance < 0.6) cricket(Math.random() * 0.2, 4300, 0.03);
      if (chance > 0.75) cricket(0.15 + Math.random() * 0.2, 5100, 0.018);
    }
    place.next = now + 0.4;
  } else if (kind === 'deep') {
    // Water that drips, the cave breathing, and now and then something that scuttles. No humming: it would clash with
    // the music.
    drip(Math.random() * 1.2, 0.09);
    if (chance < 0.3) roar(output, 160, 300, 0, 2.6, 0.1, 1.2);
    else if (chance < 0.6) for (let i = 0; i < 8; i++) noise('bandpass', 3200 + Math.random() * 900, 0.02, 0.05, i * 0.05);
    place.next = now + 2 + Math.random() * 4;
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

/** A drop falling into still water. */
function drip(at: number, volume: number): void {
  const f = 900 + Math.random() * 900;
  tone('sine', f, f * 1.9, 0.07, volume, at);
  tone('sine', f * 1.5, f * 2.4, 0.05, volume * 0.35, at + 0.11);
}

/** The Shepherd's lullaby, as notes and their lengths in beats: a tune that rocks and never quite comes to rest. */
const LULLABY: [f: number, beats: number][] = [[440, 1.5], [523.3, 0.5], [493.9, 1], [440, 1.5], [329.6, 1.5], [392, 0.5], [440, 1], [415.3, 2]];
/** How long one beat of it lasts, in seconds. */
const BEAT = 0.42;
/**
 * When the Shepherd sings, so that the picture opens its mouth with him: seconds after they begin to appear and after
 * they begin to change shape, and in milliseconds where each note of the lullaby starts and where it ends.
 */
export const SHEPHERD_SONG = {
  arrive: 4.1,
  change: 2.3,
  notes: LULLABY.map((_, i) => LULLABY.slice(0, i).reduce((sum, [, beats]) => sum + beats, 0) * BEAT * 1000),
  length: LULLABY.reduce((sum, [, beats]) => sum + beats, 0) * BEAT * 1000,
};
/** Hummed with closed lips: soft, a little unsteady, the first `count` notes of it. `off` pulls it out of tune. */
function lull(at: number, volume: number, count = LULLABY.length, off = 1, octave = 0.5): void {
  let when = at;
  for (const [f, beats] of LULLABY.slice(0, count)) {
    const length = beats * BEAT, start = context!.currentTime + when;
    const gain = swell(output, start, length + 0.25, volume * 3, length * 0.3);
    const muffle = context!.createBiquadFilter();
    muffle.type = 'lowpass';
    muffle.frequency.value = 900;
    muffle.connect(gain);
    const waver = context!.createOscillator(), depth = context!.createGain();
    waver.frequency.value = 4.6;
    depth.gain.value = f * octave * 0.012;
    waver.connect(depth);
    waver.start(start);
    waver.stop(start + length + 0.25);
    for (const [type, ratio] of [['triangle', 1], ['sine', 1.006]] as const) {
      const osc = context!.createOscillator();
      osc.type = type;
      osc.frequency.value = f * octave * off * ratio;
      depth.connect(osc.frequency);
      osc.connect(muffle);
      osc.start(start);
      osc.stop(start + length + 0.25);
    }
    when += length;
  }
}
/** A finger to the lips: a long hush. */
function shhh(at: number, volume: number): void {
  roar(output, 5200, 4200, at, 1.3, volume, 0.25);
  noise('highpass', 6000, 0.9, volume * 0.35, at + 0.1);
}
/** Something wet that moves. */
function squelch(at: number, volume: number): void {
  for (let i = 0; i < 4; i++) tone('sine', 260 - i * 30, 80, 0.09, volume, at + i * 0.07 + Math.random() * 0.03);
  noise('lowpass', 900, 0.18, volume, at);
}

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
let softVoice: GainNode | undefined;
/**
 * The way of the gatekeeper's voice: driven hard into a soft ceiling, so it is as loud as the game can be without
 * crackling, and the rumble below it cannot push it down.
 */
function voiceBus(by = 1): GainNode {
  if (by === 1 && voice) return voice;
  if (by !== 1 && softVoice) return softVoice;
  const voiceIn = context!.createGain();
  if (by === 1) voice = voiceIn;
  else softVoice = voiceIn;
  voiceIn.gain.value = 3;
  const low = context!.createBiquadFilter();
  low.type = 'highpass';
  low.frequency.value = 130;
  const ceiling = context!.createWaveShaper();
  ceiling.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 2.5));
  const level = context!.createGain();
  level.gain.value = 2.7 * by;
  voiceIn.connect(low).connect(ceiling).connect(level).connect(channels.raidcombat);
  return voiceIn;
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

/** A deep, broad choir: seven singers to a note, an "Ah" sung low in the chest, there from the first instant. */
function hymn(f: number, at: number, length: number, volume: number): void {
  const start = context!.currentTime + at;
  // The lower the note, the more it is lifted: the ear and the mouth both lose the deep ones.
  const level = swell(output, start, length, volume * Math.max(1, (260 / f) ** 0.75), 0.05);
  const mouths = ([[350, 3, 0.8], [600, 3, 1.3], [1000, 4, 0.85], [2500, 7, 0.24]] as const).map(([formant, q, share]) => {
    const mouth = context!.createBiquadFilter(), part = context!.createGain();
    mouth.type = 'bandpass';
    mouth.Q.value = q;
    mouth.frequency.value = formant;
    part.gain.value = share;
    mouth.connect(part).connect(level);
    return mouth;
  });
  // The body of the voices, which the mouth alone would swallow in the low notes.
  const chest = context!.createBiquadFilter(), body = context!.createGain();
  chest.type = 'lowpass';
  chest.frequency.value = 520;
  body.gain.value = 0.5;
  chest.connect(body).connect(level);
  for (const [detune, speed] of [[-21, 4.3], [-14, 4.6], [-6, 5.3], [0, 5.8], [7, 4.9], [15, 5.5], [23, 6.1]] as const) {
    const osc = context!.createOscillator(), sway = context!.createOscillator(), depth = context!.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = f;
    osc.detune.value = detune;
    sway.frequency.value = speed;
    depth.gain.value = f * 0.009;
    sway.connect(depth).connect(osc.frequency);
    for (const mouth of mouths) osc.connect(mouth);
    osc.connect(chest);
    osc.start(start);
    sway.start(start);
    osc.stop(start + length);
    sway.stop(start + length);
  }
}

/** A tune of its own for a voice: each note with how many eighths it lasts, one row for each bar of the DIRGE. */
type Line = readonly (readonly [f: number, eighths: number])[];
const [A3, CIS4, D4, E4, F4, G4, A4, B4, C5] = [220, 277.2, 293.7, 329.6, 349.2, 392, 440, 466.2, 523.3];
/** What the second choir sings from the second phase on, and the third one above it in the last. */
const SECOND: Line[] = [
  [[A3, 4], [D4, 2], [E4, 2]], [[F4, 4], [E4, 2], [D4, 2]], [[D4, 4], [F4, 4]], [[E4, 2], [F4, 2], [A4, 4]],
  [[G4, 4], [D4, 4]], [[F4, 4], [E4, 2], [D4, 2]], [[D4, 4], [G4, 4]], [[E4, 4], [CIS4, 4]],
];
const THIRD: Line[] = [
  [[F4, 4], [A4, 4]], [[A4, 4], [G4, 4]], [[F4, 4], [B4, 4]], [[G4, 4], [C5, 4]],
  [[B4, 4], [G4, 4]], [[A4, 4], [F4, 4]], [[G4, 4], [B4, 4]], [[A4, 4], [E4, 4]],
];
/** Seconds between two eighths in each of the three phases: the angrier, the faster. */
const PACE = [0.25, 0.217, 0.19];
/** How loud each phase's loop plays: each louder than the one before. */
const SWELL = [0.75, 0.85, 1.05];
/** How strong the Shepherd's loops are made, to stand beside the Bellwarden's. */
const HEFT = [0.42, 0.7, 0.82];

/** A blow of the great drum. */
function boom(at: number, loud: number): void {
  tone('sine', 100, 30, 0.55, 0.42 * loud, at);
  noise('lowpass', 300, 0.3, 0.26 * loud, at);
}

/**
 * One bar of the fight with the gatekeeper: choirs and great blows over a charge that never breaks off. The first
 * phase is lean, so that what each of the others brings is plain to hear.
 */
function assault(rage: number, bar: number, step: number): void {
  const [chord, lament] = DIRGE[bar % DIRGE.length]!;
  const length = step * 8, root = chord[1]!, last = bar % DIRGE.length === DIRGE.length - 1;
  const line = (up: number, volume: number, open: number) => lament.forEach((note, i) => bow(note * up, i * length / 2, length / 2 + 0.25, volume, open));
  const harsh = grit(output);

  // Phase 1: one choir, the gallop, the drums, the lament in the low strings. Menacing, with room to grow.
  dread(output, chord[0]! / 2, 0, length * 1.05, 0.18, 300, step, 6);
  for (const [from, long] of bar % 4 === 3 ? [[0, 0.48], [0.5, 0.26], [0.75, 0.3]] as const : [[0, 1.18]] as const) {
    hymn(root, length * from, length * long, 0.15);
    hymn(root / 2, length * from, length * long, 0.14);
  }
  bow(chord[0]!, 0, length * 1.05, 0.11, 700);
  for (let beat = 0; beat < 4; beat++) {
    const f = beat === 3 ? root * 1.189 : root;
    for (const [off, long, loud] of [[0, 0.5, 0.75], [0.5, 0.5, 0.65], [1, 0.95, 1]] as const) {
      const when = (beat * 2 + off) * step;
      bow(f, when, step * long * 0.95, 0.09 * loud, 1800);
      dread(harsh, f / 2, when, step * long * 0.85, 0.12 * loud, 950, 0.005, 16);
      tone('sine', 130, 48, 0.14, 0.24 * loud, when);
      noise('lowpass', 500, 0.07, 0.14 * loud, when);
    }
  }
  for (const when of [2, 6]) { noise('bandpass', 1900, 0.16, 0.3, when * step); tone('triangle', 230, 120, 0.11, 0.15, when * step) };
  line(1, 0.06, 2200);
  boom(0, 1.1); impact(output, 0, 0.4);
  if (bar % 4 === 0) bell(73.4, 0, 0.19, 3);

  if (rage >= 1) {
    // Phase 2: the great choir shouts with its blows, a second choir with its own tune, the strings start to run,
    // a kick on every beat, and the lament an octave higher.
    for (const [when, long, loud] of [[0, 2.4, 1], [3, 0.9, 0.85], [4, 3, 1]] as const) {
      const t = when * step;
      for (const v of chord.slice(1)) { sing(v * 2, t, step * long, 0.095); sing(v * 4, t, step * long, 0.045); dread(harsh, v * 2, t, step * long * 0.7, 0.05, 2800, 0.008) };
      boom(t, 1.2 * loud); impact(output, t, 0.5 * loud); noise('highpass', 3800, 0.4 * loud, 0.13 * loud, t);
    }
    let gone = 0;
    for (const [f, eighths] of SECOND[bar % SECOND.length]!) { hymn(f, gone * step, eighths * step * 1.12, 0.22); gone += eighths };
    ;[1, 1, 1.189, 1, 1, 1.335, 1, 1, 1.498, 1, 1, 1.335, 1.189, 1, 1.189, 1.059].forEach((ratio, i) =>
      bow(root * ratio * 2, i * step / 2, step * 0.42, [0, 3, 6, 8, 11, 14].includes(i) ? 0.085 : 0.05, 2800));
    for (let i = 0; i < 8; i++) {
      if (i % 2 === 0) { tone('sine', 120, 40, 0.22, 0.34, i * step); noise('lowpass', 420, 0.09, 0.2, i * step) };
      noise('highpass', 6500, 0.035, 0.11, i * step); noise('highpass', 7500, 0.025, 0.07, (i + 0.5) * step);
    }
    line(2, 0.055, 3400);
    if (bar % 2 === 0) cymbal(0, 1.2, 0.14);
    roar(output, 150, 2600, length - step * 2, step * 2, 0.22, 0.6);
  }

  if (rage >= 2) {
    // Phase 3: everything breaks loose. The gatekeeper's bells ring a whole peal, a third choir climbs above the others
    // and a lone voice screams the lament, drums without a gap, strings shaking high overhead.
    const peal = [chord[3]! * 4, chord[2]! * 4, chord[1]! * 4, chord[3]! * 2];
    for (let i = 0; i < 8; i++) bell((bar % 2 ? [...peal].reverse() : peal)[i % 4]!, i * step, i % 4 === 0 ? 0.14 : 0.1, 1.5);
    let gone = 0;
    for (const [f, eighths] of THIRD[bar % THIRD.length]!) { hymn(f, gone * step, eighths * step * 1.12, 0.2); hymn(f * 2, gone * step, eighths * step * 1.12, 0.07); gone += eighths };
    lament.forEach((note, i) => sing(note * 4, i * length / 2, length / 2 + 0.2, 0.13));
    for (let i = 0; i < 32; i++) bow(lament[i < 16 ? 0 : 1] * 4, i * step / 4, step * 0.24, 0.035 + (i % 8) * 0.003, 4600);
    for (let i = 0; i < 16; i++) tone('sine', 90, 38, 0.13, i % 4 === 0 ? 0.3 : 0.2, i * step / 2);
    for (const when of [1, 3, 5, 7]) { noise('bandpass', 1700, 0.11, 0.24, when * step); tone('triangle', 200, 110, 0.09, 0.14, when * step) };
    cymbal(0, 0.9, 0.16);
    screech(chord[3]! * 6, length / 2, length / 2, 0.06);
    bell(55, length / 2, 0.2, 2.5);
  }
  if (last || bar % 4 === 3) for (let i = 0; i < 8; i++) { noise('bandpass', 1300, 0.07, 0.08 + i * 0.035, (6 + i * 0.25) * step); boom((6 + i * 0.25) * step, 0.2 + i * 0.09) };
}

// ---- the music of the deep ----
// The second raid has its own: everything in A minor and rocking like a cradle, grown from the Shepherd's lullaby.

/** One held note hummed with closed lips. `off` pulls it out of tune. */
function croon(f: number, at: number, length: number, volume: number, off = 1): void {
  const start = context!.currentTime + at;
  const muffle = context!.createBiquadFilter();
  muffle.type = 'lowpass';
  muffle.frequency.value = 900;
  muffle.connect(swell(output, start, length + 0.25, volume * 3, length * 0.3));
  const waver = context!.createOscillator(), depth = context!.createGain();
  waver.frequency.value = 4.6;
  depth.gain.value = f * 0.012;
  waver.connect(depth);
  waver.start(start);
  waver.stop(start + length + 0.25);
  for (const [type, ratio] of [['triangle', 1], ['sine', 1.006]] as const) {
    const osc = context!.createOscillator();
    osc.type = type;
    osc.frequency.value = f * off * ratio;
    depth.connect(osc.frequency);
    osc.connect(muffle);
    osc.start(start);
    osc.stop(start + length + 0.25);
  }
}

/** A note of a little music box: clear, small, and gone quickly. */
function chime(f: number, at: number, volume: number): void {
  tone('sine', f, f, 1.3, volume, at);
  tone('sine', f * 3, f * 3, 0.25, volume * 0.22, at);
  tone('sine', f * 4.2, f * 4.2, 0.09, volume * 0.12, at);
}

/** Eight bars of six eighths, each its chord and the lullaby over it. */
const CRADLE: [chord: number[], tune: Line][] = [
  [[55, 110, 130.8, 164.8], [[440, 3], [523.3, 1], [493.9, 2]]],
  [[55, 110, 130.8, 164.8], [[440, 3], [329.6, 3]]],
  [[41.2, 82.4, 103.8, 123.5], [[392, 1], [440, 2], [415.3, 3]]],
  [[55, 110, 130.8, 164.8], [[440, 6]]],
  [[43.65, 87.3, 110, 130.8], [[523.3, 3], [659.3, 1], [587.3, 2]]],
  [[73.4, 146.8, 174.6, 220], [[523.3, 3], [440, 3]]],
  [[58.3, 116.5, 146.8, 174.6], [[493.9, 1], [523.3, 2], [493.9, 3]]],
  [[41.2, 82.4, 103.8, 123.5], [[415.3, 3], [329.6, 3]]],
];
// The Shepherd's fight and what leads into it are voiced by the cave itself: a pipe organ, closed throats, his shawm,
// glass, stone and gongs. None of the Bellwarden's choirs and strings.

/** A great pipe organ, all drawbars out: one wave that holds every pipe, an octave under the note and up. */
let pipes: PeriodicWave | undefined;
function organ(f: number, at: number, length: number, volume: number): void {
  const start = context!.currentTime + at;
  if (!pipes) {
    const real = new Float32Array(17), imag = new Float32Array(17);
    for (const [harmonic, share] of [[1, 0.6], [2, 1], [4, 0.6], [6, 0.4], [8, 0.3], [12, 0.16], [16, 0.1]] as const) imag[harmonic] = share;
    pipes = context!.createPeriodicWave(real, imag, { disableNormalization: true });
  }
  const osc = context!.createOscillator(), sway = context!.createOscillator(), depth = context!.createGain();
  osc.setPeriodicWave(pipes);
  osc.frequency.value = f / 2;
  sway.frequency.value = 3.2;
  depth.gain.value = f * 0.003;
  sway.connect(depth).connect(osc.frequency);
  osc.connect(swell(output, start, length, volume, 0.12));
  osc.start(start);
  sway.start(start);
  osc.stop(start + length);
  sway.stop(start + length);
  noise('bandpass', f * 4, 0.12, volume * 0.25, at);
}

/** Many closed throats, low and hollow, a little apart from one another. */
function throats(f: number, at: number, length: number, volume: number): void {
  const start = context!.currentTime + at, level = swell(output, start, length, volume, length * 0.2);
  for (const [ratio, share] of [[0.993, 0.7], [1, 1], [1.008, 0.7], [2.004, 0.25]] as const) {
    const osc = context!.createOscillator(), part = context!.createGain();
    osc.type = 'triangle';
    osc.frequency.value = f * ratio;
    part.gain.value = share;
    osc.connect(part).connect(level);
    osc.start(start);
    osc.stop(start + length);
  }
}

/** A shepherd's shawm: a reed, nasal and crooked, that scoops up to its note. */
function shawm(f: number, at: number, length: number, volume: number): void {
  const start = context!.currentTime + at;
  const nose = context!.createBiquadFilter();
  nose.type = 'bandpass';
  nose.frequency.value = 1500;
  nose.Q.value = 1.4;
  nose.connect(swell(output, start, length + 0.1, volume, 0.06));
  const osc = context!.createOscillator(), sway = context!.createOscillator(), depth = context!.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(f * 0.94, start);
  osc.frequency.linearRampToValueAtTime(f, start + 0.09);
  sway.frequency.value = 5.8;
  depth.gain.value = f * 0.014;
  sway.connect(depth).connect(osc.frequency);
  osc.connect(nose);
  osc.start(start);
  sway.start(start);
  osc.stop(start + length + 0.1);
  sway.stop(start + length + 0.1);
}

/** Glass struck: one tone bent by another, bright and cold. */
function glass(f: number, at: number, length: number, volume: number): void {
  const start = context!.currentTime + at;
  const osc = context!.createOscillator(), bend = context!.createOscillator(), depth = context!.createGain(), level = context!.createGain();
  osc.frequency.value = f;
  bend.frequency.value = f * 3.51;
  depth.gain.setValueAtTime(f * 2, start);
  depth.gain.exponentialRampToValueAtTime(f * 0.05, start + length);
  level.gain.setValueAtTime(volume, start);
  level.gain.exponentialRampToValueAtTime(0.001, start + length);
  bend.connect(depth).connect(osc.frequency);
  osc.connect(level).connect(output);
  osc.start(start);
  bend.start(start);
  osc.stop(start + length);
  bend.stop(start + length);
}

/** A slab of stone struck in a cave. */
function stone(at: number, loud: number): void {
  tone('sine', 72, 36, 1.1, 0.6 * loud, at);
  tone('sine', 218, 205, 0.18, 0.22 * loud, at);
  noise('bandpass', 320, 0.3, 0.3 * loud, at);
  noise('lowpass', 160, 0.7, 0.3 * loud, at);
}

/** A gong: partials that fit nowhere, ringing on. */
function gong(f: number, at: number, length: number, volume: number): void {
  for (const [ratio, share] of [[1, 1], [1.41, 0.7], [1.93, 0.55], [2.57, 0.4], [3.34, 0.25], [4.71, 0.14]] as const) {
    tone('sine', f * ratio, f * ratio * 0.99, length * (1.1 - share * 0.2), volume * share, at);
  }
}

const CAVE_AM = [55, 110, 130.8, 164.8], CAVE_F = [43.65, 87.3, 110, 130.8], CAVE_DM = [73.4, 146.8, 174.6, 220], CAVE_BB = [58.3, 116.5, 146.8, 174.6], CAVE_E = [41.2, 82.4, 103.8, 123.5];
/** The lullaby in broad bars of eight, for the fight. */
const BROAD: [chord: number[], tune: Line][] = [
  [CAVE_AM, [[440, 3], [523.3, 1], [493.9, 4]]], [CAVE_AM, [[440, 4], [329.6, 4]]], [CAVE_E, [[392, 2], [440, 2], [415.3, 4]]], [CAVE_AM, [[440, 8]]],
  [CAVE_F, [[523.3, 3], [659.3, 1], [587.3, 4]]], [CAVE_DM, [[523.3, 4], [440, 4]]], [CAVE_BB, [[493.9, 2], [523.3, 2], [493.9, 4]]], [CAVE_E, [[415.3, 4], [329.6, 4]]],
];
/** Seconds between two eighths in the three phases of the Shepherd's fight. */
const SWAY = [0.29, 0.262, 0.238];

/** Each note of a bar with when it starts and how long it holds. */
function phrase(tune: Line, step: number, play: (f: number, at: number, length: number) => void): void {
  let gone = 0;
  for (const [f, eighths] of tune) { play(f, gone * step, eighths * step); gone += eighths };
}

/**
 * One bar of the fight with the Shepherd: the cave storming. Stone at a gallop, the organ pumping and the throats
 * shouting from the first bar on; each later phase brings more on top.
 */
function lullstorm(rage: number, bar: number, step: number): void {
  const [chord, tune] = BROAD[bar % BROAD.length]!;
  const length = step * 8, root = chord[1]!;

  // The floor: organ and throats held under the lullaby.
  organ(chord[0]!, 0, length * 1.08, 0.1);
  organ(root, 0, length * 1.08, 0.06);
  for (const f of chord.slice(1)) throats(f, 0, length * 1.15, 0.07);
  phrase(tune, step, (f, at, long) => { throats(f / 2, at, long * 1.15, 0.17); organ(f, at, long + 0.2, 0.05); shawm(f / 2, at, long, 0.07) });
  stone(0, 1.1); stone(4 * step, 0.6);
  if (bar % 2 === 0) gong(root, 0, 4, 0.11);
  for (let i = 0; i < 3; i++) drip(Math.random() * length, 0.06);
  // The storm.
  for (let i = 0; i < 8; i++) {
    organ(root * (i === 3 || i === 7 ? 1.189 : 1), i * step, step * 0.6, i % 2 === 0 ? 0.11 : 0.07);
    stone(i * step, [0.9, 0.3, 0.35, 0.6, 0.85, 0.3, 0.6, 0.45][i]!);
    noise('bandpass', 2400, 0.04, 0.1, (i + 0.5) * step);
  }
  for (const [when, long] of [[0, 1.4], [3, 0.8], [4, 2]] as const) {
    for (const f of chord.slice(1)) { throats(f * 2, when * step, long * step, 0.09); organ(f * 2, when * step, long * step * 0.8, 0.03) }
  }
  impact(output, 0, 0.5);
  gong(chord[0]! * 2, 0, 2.2, 0.08);
  if (bar % 2 === 1) cymbal(length - 1, 1, 0.1);

  if (rage >= 1) {
    // Phase 2: the organ opens up, the shawm climbs, glass runs over everything.
    for (const f of chord.slice(1)) organ(f * 2, 0, length * 1.08, 0.035);
    phrase(tune, step, (f, at, long) => { shawm(f, at, long, 0.1); glass(f * 2, at, long + 0.8, 0.07) });
    for (let i = 0; i < 24; i++) glass(chord[1 + [0, 1, 2, 1][i % 4]!]! * 8, i * step / 3, 0.5, i % 3 === 0 ? 0.03 : 0.018);
    for (const i of [0, 3, 4, 6, 7]) stone(i * step, i === 0 ? 0.8 : 0.55);
    roar(output, 150, 1800, length - step * 3, step * 3, 0.22, 0.6);
  }

  if (rage >= 2) {
    // Phase 3: the whole fold, a voice that is not quite in tune, stone without a gap, and now and then his hush.
    phrase(tune, step, (f, at, long) => { organ(f * 2, at, long + 0.2, 0.06); shawm(f * 2, at + 0.04, long, 0.05); throats(f, at, long * 1.15, 0.14); throats(f * 1.189, at + 0.08, long, 0.05) });
    for (let i = 0; i < 16; i++) stone(i * step / 2, i % 4 === 0 ? 0.7 : 0.25);
    for (let i = 0; i < 8; i++) {
      const f = chord[[3, 2, 1, 3][i % 4]!]! * 8;
      tone('sine', f, f, 0.7, 0.05, i * step);
      noise('highpass', 6000, 0.05, 0.08, (i + 0.5) * step);
    }
    gong(chord[0]! * 2, 4 * step, 3, 0.14);
    cymbal(4 * step, 0.9, 0.1);
    if (bar % 2) shhh(length - 0.6, 0.12);
  }
  if (bar % 4 === 3) for (let i = 0; i < 6; i++) stone((5 + i * 0.5) * step, 0.3 + i * 0.13);
}

/** A fight along the way down: something scuttling, a lurching drum, and the lullaby chased through the low strings. */
function scuttle(at: number, step: number, bar: number): void {
  const [chord, tune] = CRADLE[bar % CRADLE.length]!;
  const length = step * 8, root = chord[1]!;
  const harsh = grit(output);
  [1, 1, 1.059, 1, 1.189, 1, 1.059, 1, 1, 1, 1.059, 1, 1.335, 1.189, 1.059, 0.944].forEach((ratio, i) =>
    bow(root * ratio * 2, at + i * step / 2, step * 0.42, i % 6 === 0 ? 0.07 : 0.04, 1800));
  for (const i of [0, 3, 6]) { boom(at + i * step, i ? 0.6 : 0.85); dread(harsh, root / 2, at + i * step, step * 1.4, 0.14, 700, 0.01, 11) };
  for (let i = 0; i < 16; i++) noise('bandpass', 2600 + (i % 3) * 700, 0.025, i % 3 === 0 ? 0.07 : 0.035, at + i * step / 2 + Math.random() * 0.012);
  // The tune, spread over the longer bar.
  phrase(tune, step * 4 / 3, (f, when, long) => { bow(f, at + when, long + 0.2, 0.065, 2600); croon(f / 2, at + when, long, 0.035) });
  for (const f of chord.slice(1)) sing(f * 2, at, length, 0.035);
  squelch(at + step * (bar % 2 ? 5 : 2), 0.07);
  if (bar % 4 === 0) bell(392, at, 0.14, 2.4);
  if (bar % 4 === 3) { screech(chord[3]! * 8, at, length, 0.03); cymbal(at + length - 0.8, 0.8, 0.11) };
}

/**
 * One slow bar while the Shepherd rises and speaks: the organ's deepest pipe, stone like a heart that quickens, his
 * throats climbing by half steps and the shawm calling crookedly from somewhere in the cave.
 */
function vigil(at: number, step: number, bar: number): void {
  const length = step * 8, turn = bar % 4;
  const chord = [CAVE_AM, CAVE_AM, CAVE_BB, CAVE_E][turn]!;
  organ(chord[0]!, at, length * 1.15, 0.12);
  organ(chord[1]!, at + step, length, 0.035);
  for (const f of chord.slice(1)) throats(f, at, length * 1.3, 0.06);
  // Two beats of a heart, and in the last bar of the four it races.
  for (const when of turn === 3 ? [0, 2, 4, 5, 6, 7] : [0, 4]) { stone(at + when * step, 0.55); stone(at + when * step + 0.3, 0.3) };
  // The throats climb and do not come down.
  const rise = [220, 233.1, 246.9, 261.6][turn]!;
  throats(rise / 2, at + length / 2, length * 0.6, 0.09);
  throats(rise * 1.189 / 2, at + length * 0.75, length * 0.4, 0.06);
  if (turn % 2 === 1) phrase([[440, 3], [523.3, 1], [493.9, 2]], step * 0.7, (f, when, long) => shawm(f, at + step * 2 + when, long * 1.1, 0.035));
  if (turn % 2 === 0) gong(chord[1]!, at, 4.5, 0.09);
  for (const [i, f] of [chord[3]! * 8, chord[2]! * 8].entries()) glass(f, at + step * (3 + i * 3), 1.6, 0.018);
  if (turn === 3) { roar(output, 90, 1100, at + length / 2, length / 2, 0.09, length * 0.45); shhh(at + step * 6.5, 0.08) };
  for (let i = 0; i < 3; i++) drip(at + Math.random() * length, 0.06);
}

/** The way down, and its camp: each bar a chord and what a pipe plays over it. */
const DEEP_STROLL: [chord: number[], pipe: [number, number] | null][] = [
  [[110, 220, 261.6, 329.6], null], [[87.3, 174.6, 220, 261.6], null], [[73.4, 146.8, 174.6, 220], [349.2, 329.6]], [[82.4, 164.8, 207.7, 246.9], null],
  [[110, 220, 261.6, 329.6], null], [[116.5, 174.6, 233.1, 293.7], [349.2, 293.7]], [[87.3, 174.6, 220, 261.6], null], [[82.4, 164.8, 207.7, 246.9], [329.6, 311.1]],
];
const DEEP_HEARTH: [chord: number[], pipe: [number, number] | null][] = [
  [[110, 220, 261.6, 329.6], [440, 523.3]], [[87.3, 174.6, 220, 261.6], [493.9, 440]], [[130.8, 196, 261.6, 329.6], [392, 329.6]], [[98, 196, 246.9, 293.7], [392, 440]],
  [[87.3, 174.6, 220, 261.6], [523.3, 440]], [[130.8, 196, 261.6, 329.6], [392, 392]], [[73.4, 146.8, 174.6, 220], [349.2, 440]], [[82.4, 164.8, 207.7, 246.9], [415.3, 415.3]],
];

/** One unhurried bar in the deep: held notes, drops of water, and now and then a music box that remembers the tune. */
function seep(camp: boolean, at: number, step: number, bar: number): void {
  const length = step * 8;
  const [chord, melody] = (camp ? DEEP_HEARTH : DEEP_STROLL)[bar % 8]!;
  for (const f of chord.slice(1)) shimmer(f, length * 1.3, camp ? 0.065 : 0.05, at);
  tone('sine', chord[0]! / 2, chord[0]! / 2, length, 0.1, at);
  if (camp) {
    [1, 2, 3, 2].forEach((n, i) => tone('triangle', chord[n]! * 2, chord[n]! * 2, 1.4, i ? 0.07 : 0.1, at + i * step * 2));
  } else {
    dread(output, chord[0]! / 2, at, length * 1.1, 0.06, 260, length * 0.4, 3);
    ;[1, 3, 2].forEach((n, i) => chime(chord[n]! * 4, at + [0, 3, 5][i]! * step, 0.035));
    for (let i = 0; i < 2; i++) drip(at + Math.random() * length, 0.04);
  }
  melody?.forEach((f, i) => pipe(f, at + i * length / 2, length / 2 + 0.2, camp ? 0.1 : 0.05));
  // Two bars in eight, the box plays a line of the lullaby.
  if (bar % 8 === (camp ? 1 : 3) || bar % 8 === (camp ? 5 : 7)) phrase(CRADLE[bar % 8 > 4 ? 1 : 0]![1], length / 6, (f, when) => chime(f * 2, at + when, camp ? 0.075 : 0.055));
}

// ---- the music of the abyss ----
// The Jailer's fight is a requiem: a tune one can hum, sung in words by a choir of four parts in a great stone room. In
// its last phase the tune only ever falls, half step by half step, over chords with no way out.

const VOWELS = { a: [800, 1150, 2900], o: [470, 820, 2800], e: [430, 1700, 2600], i: [320, 2200, 2950], u: [350, 720, 2700] } as const;
type Vowel = keyof typeof VOWELS;

/** One section of a choir singing one syllable: a handful of singers, each a little off, through the shape of a mouth. */
function voices(f: number, at: number, length: number, volume: number, vowel: Vowel = 'a'): void {
  const start = context!.currentTime + at, men = f < 330 ? 0.82 : 1;
  const level = context!.createGain();
  level.gain.setValueAtTime(0.001, start);
  level.gain.exponentialRampToValueAtTime(volume, start + Math.min(0.07, length * 0.3));
  level.gain.setValueAtTime(volume, start + length * 0.8);
  level.gain.exponentialRampToValueAtTime(0.001, start + length + 0.12);
  level.connect(output);
  const mouths = VOWELS[vowel].map((formant, i) => {
    const mouth = context!.createBiquadFilter(), part = context!.createGain();
    mouth.type = 'bandpass';
    mouth.Q.value = [5, 8, 10][i]!;
    mouth.frequency.value = formant * men;
    part.gain.value = [3.2, 2, 0.8][i]!;
    mouth.connect(part).connect(level);
    return mouth;
  });
  const chest = context!.createBiquadFilter(), body = context!.createGain();
  chest.type = 'lowpass';
  chest.frequency.value = f * 2;
  body.gain.value = 0.35;
  chest.connect(body).connect(level);
  for (const [cents, speed] of [[-16, 4.7], [-7, 5.4], [0, 5.9], [8, 5.1], [17, 6.2]] as const) {
    const osc = context!.createOscillator(), sway = context!.createOscillator(), depth = context!.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = f;
    osc.detune.value = cents;
    sway.frequency.value = speed;
    // The sway only comes once the note is taken.
    depth.gain.setValueAtTime(0, start);
    depth.gain.linearRampToValueAtTime(f * 0.011, start + Math.min(0.45, length));
    sway.connect(depth).connect(osc.frequency);
    for (const mouth of mouths) osc.connect(mouth);
    osc.connect(chest);
    osc.start(start + Math.random() * 0.025);
    sway.start(start);
    osc.stop(start + length + 0.15);
    sway.stop(start + length + 0.15);
  }
  noise('bandpass', 2600, 0.035, volume * 1.2, at);
}

/** A sound that starts at once and dies away over its length, through a lowpass that closes. */
function struck(into: AudioNode, at: number, length: number, volume: number, from: number, to: number, hold: number, parts: readonly (readonly [ratio: number, cents: number])[], f: number): void {
  const start = context!.currentTime + at;
  const soft = context!.createBiquadFilter();
  soft.type = 'lowpass';
  soft.frequency.setValueAtTime(from, start);
  soft.frequency.exponentialRampToValueAtTime(to, start + length);
  const level = context!.createGain();
  level.gain.setValueAtTime(0.001, start);
  level.gain.exponentialRampToValueAtTime(volume, start + 0.012);
  level.gain.setValueAtTime(volume, start + Math.max(0.012, length * hold));
  level.gain.exponentialRampToValueAtTime(0.001, start + length);
  soft.connect(level).connect(into);
  for (const [ratio, cents] of parts) {
    const osc = context!.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = f * ratio;
    osc.detune.value = cents;
    osc.connect(soft);
    osc.start(start);
    osc.stop(start + length);
  }
}
/** Low strings struck short and hard. */
const saw = (f: number, at: number, length: number, volume: number): void =>
  struck(output, at, length, volume, 2800, 600, 0, [[1, -9], [1, 8], [0.5, 0]], f);
/** A torn power chord: root, fifth and octave. */
const chug = (f: number, at: number, length: number, volume: number): void =>
  struck(grit(output), at, length, volume, 2600, 500, 0.6, [[1, -8], [1, 9], [1.498, 0], [2, 4]], f);

/** Low brass: saws through a mouth that bursts open and closes. */
function brass(f: number, at: number, length: number, volume: number): void {
  const start = context!.currentTime + at;
  const open = context!.createBiquadFilter();
  open.type = 'lowpass';
  open.Q.value = 2;
  open.frequency.setValueAtTime(f * 1.5, start);
  open.frequency.exponentialRampToValueAtTime(f * 9, start + Math.min(0.14, length * 0.4));
  open.frequency.exponentialRampToValueAtTime(f * 3, start + length);
  open.connect(swell(output, start, length + 0.08, volume, 0.04));
  for (const detune of [-11, 0, 9]) {
    const osc = context!.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = f;
    osc.detune.value = detune;
    osc.connect(open);
    osc.start(start);
    osc.stop(start + length + 0.08);
  }
}

function timpani(f: number, at: number, loud: number): void {
  tone('sine', f * 1.06, f, 1.1, 0.6 * loud, at);
  tone('sine', f * 1.5, f * 1.48, 0.5, 0.2 * loud, at);
  noise('lowpass', 500, 0.12, 0.35 * loud, at);
}
/** A war drum of hide and iron. */
function wardrum(at: number, loud: number): void {
  tone('sine', 115, 38, 0.6, 0.75 * loud, at);
  noise('lowpass', 420, 0.22, 0.45 * loud, at);
  noise('bandpass', 1500, 0.04, 0.2 * loud, at);
}
function snare(at: number, loud: number): void {
  noise('bandpass', 1800, 0.16, 0.55 * loud, at);
  noise('highpass', 4000, 0.1, 0.25 * loud, at);
  tone('triangle', 230, 140, 0.1, 0.3 * loud, at);
}
function kick(at: number, loud: number): void {
  tone('sine', 165, 40, 0.24, 0.9 * loud, at);
  noise('lowpass', 2500, 0.015, 0.4 * loud, at);
}
/** An anvil: hard partials that fit nowhere, very bright, ringing. */
function anvil(at: number, volume: number, pitch = 1): void {
  for (const [f, share, long] of [[523, 0.7, 1.4], [1187, 1, 1], [1790, 0.6, 0.8], [2650, 0.45, 0.5], [3870, 0.25, 0.3]] as const) tone('sine', f * pitch, f * pitch * 0.998, long, volume * share, at);
  noise('highpass', 3500, 0.05, volume * 2, at);
}
/** One link of a chain striking another. */
function link(at: number, volume: number): void {
  const f = 1400 + Math.random() * 2200;
  tone('square', f, f * 0.93, 0.045, volume * 0.35, at);
  tone('sine', f * 1.47, f * 1.46, 0.12, volume * 0.5, at);
  noise('bandpass', f * 1.8, 0.035, volume, at);
}
/** A chain that runs: so many links in `length` seconds. */
function chain(at: number, length: number, volume: number, links = Math.round(length * 26)): void {
  for (let i = 0; i < links; i++) link(at + (i / links) * length + Math.random() * 0.03, volume * (0.5 + Math.random() * 0.7));
}
/** Metal under strain: a groan that climbs. */
function strain(at: number, length: number, volume: number, from = 90, to = 260): void {
  const start = context!.currentTime + at, bite = context!.createBiquadFilter();
  bite.type = 'bandpass';
  bite.Q.value = 9;
  bite.frequency.setValueAtTime(from * 6, start);
  bite.frequency.exponentialRampToValueAtTime(to * 6, start + length);
  bite.connect(swell(output, start, length, volume * 3, length * 0.5));
  for (const apart of [1, 1.013, 1.5]) {
    const osc = context!.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(from * apart, start);
    osc.frequency.exponentialRampToValueAtTime(to * apart, start + length);
    osc.connect(bite);
    osc.start(start);
    osc.stop(start + length);
  }
}
/** A lock that snaps shut, or open. */
function lock(at: number, volume: number): void {
  noise('highpass', 2200, 0.03, volume * 1.4, at);
  tone('square', 1900, 900, 0.04, volume * 0.5, at);
  noise('bandpass', 900, 0.09, volume, at + 0.07);
  tone('sine', 320, 290, 0.25, volume, at + 0.07);
}
/** The voice of the portal: glassy tones that bend around one another. */
function rift(f: number, at: number, length: number, volume: number): void {
  shimmer(f, length, volume, at);
  shimmer(f * 1.498, length * 0.85, volume * 0.5, at + length * 0.1);
  glass(f * 4, at + length * 0.25, length * 0.6, volume * 0.25);
}
/** The Jailer's voice: huge throats a fifth apart, under iron. */
function judge(at: number, f: number, length: number, volume: number, loud = 1): void {
  const before = output;
  output = voiceBus(loud);
  dread(output, f, at, length, volume, 800, length * 0.18, 9);
  dread(output, f * 1.5, at + 0.05, length, volume * 0.5, 600, length * 0.25);
  wail(at, [f * 3.2, f * 3.6, f * 2.4], length, volume * 0.3);
  hiss(at, 1400, 500, length, volume * 0.25);
  output = before;
}
/** A siren that is no machine: many throats sliding from one pitch to another. */
function siren(at: number, length: number, from: number, to: number, volume: number): void {
  const start = context!.currentTime + at, level = swell(output, start, length, volume, length * 0.8);
  for (const ratio of [1, 1.012, 1.414]) {
    const osc = context!.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(from * ratio, start);
    osc.frequency.exponentialRampToValueAtTime(to * ratio, start + length);
    osc.connect(level);
    osc.start(start);
    osc.stop(start + length);
  }
}
/** A stone hall, as deep as a church. */
function hall(into: AudioNode): GainNode {
  const long = RATE * 2.2, echo = context!.createBuffer(1, long, RATE), data = echo.getChannelData(0);
  for (let k = 0; k < long; k++) data[k] = (Math.random() * 2 - 1) * (1 - k / long) ** 2.6;
  const room = context!.createConvolver(), wet = context!.createGain(), dry = context!.createGain(), way = context!.createGain();
  room.buffer = echo;
  wet.gain.value = 0.75;
  dry.gain.value = 0.85;
  way.connect(dry).connect(into);
  way.connect(room).connect(wet).connect(into);
  return way;
}

/** Each bar: the root, the two inner voices, and the tune with a syllable to every note. */
type Verse = readonly [root: number, inner: readonly [number, number], tune: readonly (readonly [f: number, beats: number, vowel: Vowel])[]];
const REQUIEM: Verse[] = [
  [82.4, [196, 246.9], [[659.3, 2, 'a'], [622.3, 1, 'e'], [659.3, 1, 'i']]],
  [65.4, [196, 261.6], [[784, 3, 'o'], [659.3, 1, 'e']]],
  [110, [261.6, 329.6], [[880, 2, 'a'], [784, 1, 'i'], [740, 1, 'e']]],
  [61.7, [246.9, 311.1], [[740, 2, 'o'], [622.3, 2, 'a']]],
  [82.4, [246.9, 329.6], [[659.3, 1, 'e'], [784, 1, 'i'], [987.8, 2, 'a']]],
  [65.4, [261.6, 329.6], [[1046.5, 3, 'a'], [987.8, 1, 'e']]],
  [87.3, [261.6, 349.2], [[880, 1, 'o'], [784, 1, 'e'], [698.5, 2, 'a']]],
  [61.7, [246.9, 311.1], [[740, 2, 'i'], [493.9, 1, 'e'], [622.3, 1, 'a']]],
];
const DEATH: Verse[] = ([
  [82.4, [[659.3, 2, 'o'], [622.3, 2, 'o']]], [82.4, [[587.3, 2, 'o'], [554.4, 2, 'o']]], [87.3, [[698.5, 3, 'a'], [659.3, 1, 'o']]], [82.4, [[659.3, 4, 'o']]],
  [82.4, [[523.3, 2, 'o'], [493.9, 2, 'u']]], [87.3, [[466.2, 2, 'o'], [440, 2, 'u']]], [58.3, [[466.2, 3, 'a'], [440, 1, 'o']]], [61.7, [[415.3, 4, 'u']]],
] as const).map(([root, tune]) => [root, [root * 2 * 1.189, root * 2 * 1.414], tune]);
/** The torn riff that runs under the last phase, as steps of its root; 0 rests. */
const RIFF = [1, 0, 0, 1, 0, 0, 1, 0, 1, 1.0595, 0, 1, 0, 1.414, 1.335, 0];
/** Seconds between two beats in the four phases: the last one does not hurry, it comes. */
const TREAD = [0.44, 0.42, 0.4, 0.41];

/** One bar of the fight with the Jailer. Each phase brings more on top. */
function requiem(rage: number, bar: number, step: number): void {
  const last = rage === 3, [root, inner, tune] = (last ? DEATH : REQUIEM)[bar % 8]!;
  const length = step * 4;
  const sung = (play: (f: number, at: number, long: number, vowel: Vowel) => void) => {
    let gone = 0;
    for (const [f, beats, vowel] of tune) { play(f, gone * step, beats * step, vowel); gone += beats; }
  };
  // The motor: low strings in eighths, three and three and two.
  for (let i = 0; i < 8; i++) saw(root * 2 * (i === 7 ? 1.0595 : 1), i * step / 2, step * 0.48, i === 0 || i === 3 || i === 6 ? 0.13 : 0.06);
  timpani(root, 0, last ? 0.4 : 1);
  timpani(root, 1.5 * step, last ? 0.4 : 0.6);
  if (bar % 2) timpani(root * 1.5, 3 * step, 0.55);
  organ(root * 2, 0, length * 1.05, 0.05);
  // The men carry the tune from the first bar, an octave down, over their own bass.
  sung((f, at, long, vowel) => voices(f / 2, at, long, 0.1, vowel));
  voices(root * 2, 0, length, 0.07, 'o');
  if (bar === 0) {
    if (!last) impact(output, 0, 0.55);
    gong(root * 2, 0, 3.5, 0.09);
  }
  if (rage >= 1) {
    // Phase 2: the women take it up above them, and the inner voices fill the room.
    sung((f, at, long, vowel) => voices(f, at, long, last ? 0.055 : 0.09, vowel));
    for (const f of inner) voices(f, 0, length, 0.05, 'a');
    timpani(root, 2 * step, 0.8);
    if (bar % 4 === 0) bell(root * 4, 0, 0.12, 2.4);
  }
  if (rage >= 2) {
    // Phase 3: brass under the tune, and the altos hammering short words between the long ones.
    sung((f, at, long) => { brass(f / 2, at, long, 0.075); brass(f / 4, at, long, 0.07); });
    for (let i = 0; i < 8; i++) voices(inner[1] * 2, i * step / 2, step * 0.36, i === 0 || i === 3 || i === 6 ? 0.085 : 0.04, i % 2 ? 'e' : 'a');
    for (let i = 0; i < 16; i++) saw(root * (last ? 2 : 8) * [1, 1.189, last ? 1.414 : 1.498, 1.189][i % 4]!, i * step / 4, step * 0.22, last ? 0.05 : 0.028);
    if (bar % 4 === 3) {
      cymbal(length - 1.2, 1.2, 0.12);
      for (let i = 0; i < 8; i++) timpani(root * (last ? 1.414 : 1.5), 2 * step + i * step / 4, 0.25 + i * 0.09);
    }
    // And under all of it the floor fills up: a held deep choir and organ, stone, anvil, chains and drums.
    hymn(root, 0, length * 1.15, 0.1);
    hymn(root * 2, 0, length * 1.15, 0.075);
    throats(root, 0, length * 1.15, 0.09);
    organ(root * 4, 0, length * 1.1, 0.05);
    impact(output, 0, last ? 0.25 : 0.4);
    wardrum(0, last ? 0.55 : 1);
    wardrum(2 * step, 0.9);
    wardrum(3.5 * step, 0.45);
    anvil(step, 0.07, 0.7);
    anvil(3 * step, 0.09, 0.7);
    chain(2 * step, step * 2, 0.05, 14);
    if (bar % 2 === 0) gong(root * 2, 0, 3.5, 0.08);
    for (const i of [0, 1.5, 2, 2.5]) kick(i * step, i % 2 === 0 ? 0.85 : 0.5);
    for (const i of [1, 3]) snare(i * step, 0.75);
    for (let i = 0; i < 8; i++) noise('highpass', 7000, 0.05, i % 2 ? 0.1 : 0.06, i * step / 2);
    if (bar % 2 === 1) for (let i = 0; i < 4; i++) wardrum(3 * step + i * step / 4, 0.4 + i * 0.15);
  }
  // In the third phase, where the tune comes round: a stroke on each of the choir's two "Ah"s.
  if (rage === 2 && (bar % 8 === 7 || bar % 8 === 0)) {
    const at = bar % 8 === 7 ? 3 * step : 0;
    timpani(root, at, 1);
    wardrum(at, 0.95);
    tone('sine', 70, 30, 0.7, 0.45, at);
  }
  if (!last) return;
  // Phase 4: everything at once, and all of it goes down.
  for (let i = 0; i < 16; i++) { if (RIFF[i]) chug(root * 2 * RIFF[i]!, i * step / 4, step * 0.34, 0.1); }
  for (let i = 0; i < 16; i++) kick(i * step / 4, i % 4 === 0 ? 0.75 : i % 2 ? 0.25 : 0.45);
  for (const i of [1, 3]) { snare(i * step, 0.8); wardrum(i * step, 0.8); }
  for (let i = 0; i < 8; i++) noise('highpass', 6000, 0.09, 0.11, i * step / 2);
  // The whole choir strikes the words, three and three and two, over low brass a half step apart.
  for (const i of [0, 3, 6]) {
    for (const f of inner) voices(f * 2, i * step / 2, step * 0.55, 0.07, i === 6 ? 'o' : 'a');
    brass(root * 2, i * step / 2, step * 0.5, 0.1);
    brass(root * 2 * 1.0595, i * step / 2, step * 0.5, 0.07);
  }
  organ(root, 0, length * 1.1, 0.1);
  organ(root * 2.828, 0, length * 1.1, 0.03);
  dread(output, root / 2, 0, length, 0.2, 500, step, 13);
  cymbal(0, 0.02, bar % 2 ? 0.07 : 0.13);
  if (bar % 4 === 3) {
    cymbal(length - 1.4, 1.4, 0.16);
    for (let i = 0; i < 16; i++) {
      snare(2 * step + i * step / 8, 0.15 + i * 0.05);
      timpani(root * (i < 8 ? 1.414 : 1.0595), 2 * step + i * step / 8, 0.15 + i * 0.04);
    }
  }
  if (bar % 8 === 0) { impact(output, 0, 0.3); gong(root, 0, 5, 0.09); }
  for (let i = 0; i < 16; i++) link(i * step / 4, i % 4 === 0 ? 0.08 : 0.04);
  hymn(root * 2.828, 0, length * 1.1, 0.045);
  if (bar % 2) siren(2 * step, 2 * step, root * 8, root * 2, 0.05);
  sung((f, at, long) => { voices(f / 4, at, long, 0.13, 'o'); voices(f / 2 * 1.0595, at, long, 0.035, 'u'); brass(f / 4, at, long, 0.1); });
  if (bar % 2 === 0) { bell(root * 2, 0, 0.3, 3); bell(root * 2.828, 2 * step, 0.16, 2.5); }
  for (let i = 0; i < 4; i++) timpani(i === 3 ? root * 1.0595 : root, i * step, i === 0 ? 0.3 : 0.65);
  if (bar % 2) cymbal(length - 1, 1, 0.1);
}

// The music is far too much to make while it plays: each phase is worked out once, ahead of time, as a loop of its
// eight bars, and that is played like a recording.
const RATE = 48_000;
/** For each raid its phases: three, and four for the keeper of the portal. */
const loops: AudioBuffer[][] = [[], [], []];
let preparing: Promise<void> | undefined;

async function renderPhase(raid: number, rage: number): Promise<AudioBuffer> {
  const step = [PACE, SWAY, TREAD][raid]![rage]!, bar = step * (raid === 2 ? 4 : 8), whole = new Float32Array(Math.round(bar * DIRGE.length * RATE));
  const parts: Promise<AudioBuffer>[] = [];
  for (let i = 0; i < DIRGE.length; i++) {
    // Bar by bar, with room for what rings on; the makers of sounds play into whatever `context` and `output` are.
    const offline = new OfflineAudioContext(1, Math.round((bar + 4.5) * RATE), RATE);
    const live = context, into = output;
    context = offline as unknown as AudioContext;
    if (!noiseBuffer) {
      noiseBuffer = offline.createBuffer(1, RATE / 2, RATE);
      const data = noiseBuffer.getChannelData(0);
      for (let k = 0; k < data.length; k++) data[k] = Math.random() * 2 - 1;
    }
    if (raid === 2) output = hall(offline.destination);
    else {
      output = offline.createGain();
      output.connect(offline.destination);
    }
    [assault, lullstorm, requiem][raid]!(rage, i, step);
    context = live;
    output = into;
    parts.push(offline.startRendering());
    // A breath between the bars, so that the page stays alive.
    await new Promise((next) => setTimeout(next));
  }
  (await Promise.all(parts)).forEach((part, i) => {
    const data = part.getChannelData(0), from = Math.round(i * bar * RATE);
    // What rings past the end belongs to the start of the loop.
    for (let k = 0; k < data.length; k++) whole[(from + k) % whole.length]! += data[k]!;
  });
  if (raid === 2) {
    // Each phase a step louder than the last, but never driven far into the ceiling, however loud it wants to be.
    const rms = Math.sqrt(whole.reduce((sum, v) => sum + v * v, 0) / whole.length);
    const peak = whole.reduce((most, v) => Math.max(most, Math.abs(v)), 0);
    const by = Math.min([0.3, 0.36, 0.45, 0.54][rage]! / rms, [2.2, 2.2, 2.4, 2.8][rage]! / peak);
    for (let k = 0; k < whole.length; k++) whole[k] = 0.85 * Math.tanh(whole[k]! * by);
  } else if (raid) {
    // Brought to one strength, however the pipes and stones happen to add up.
    const by = HEFT[rage]! / Math.sqrt(whole.reduce((sum, v) => sum + v * v, 0) / whole.length);
    for (let k = 0; k < whole.length; k++) whole[k]! *= by;
  }
  const loop = new AudioBuffer({ length: whole.length, sampleRate: RATE });
  loop.copyToChannel(whole, 0);
  return loop;
}

/** The fight along the abyss, as a loop: its full choir is too much to sing live. */
let gang: AudioBuffer | undefined;
async function renderGang(): Promise<AudioBuffer> {
  const step = PACES.fight, bar = step * 8, whole = new Float32Array(Math.round(bar * GANG.length * RATE));
  const parts: Promise<AudioBuffer>[] = [];
  for (let i = 0; i < GANG.length; i++) {
    const offline = new OfflineAudioContext(1, Math.round((bar + 3) * RATE), RATE);
    const live = context, into = output;
    context = offline as unknown as AudioContext;
    if (!noiseBuffer) {
      noiseBuffer = offline.createBuffer(1, RATE / 2, RATE);
      const data = noiseBuffer.getChannelData(0);
      for (let k = 0; k < data.length; k++) data[k] = Math.random() * 2 - 1;
    }
    output = offline.createGain();
    output.connect(offline.destination);
    abyssBar('fight', 0, step, i);
    context = live;
    output = into;
    parts.push(offline.startRendering());
    await new Promise((next) => setTimeout(next));
  }
  (await Promise.all(parts)).forEach((part, i) => {
    const data = part.getChannelData(0), from = Math.round(i * bar * RATE);
    // What rings past the end belongs to the start of the loop.
    for (let k = 0; k < data.length; k++) whole[(from + k) % whole.length]! += data[k]!;
  });
  const loop = new AudioBuffer({ length: whole.length, sampleRate: RATE });
  loop.copyToChannel(whole, 0);
  return loop;
}

/** Works out the music of all keepers and of the fight along the abyss; cheap to call again. */
export function prepareBossTheme(): Promise<void> {
  preparing ??= (async () => {
    gang ??= await renderGang();
    fanfare ??= await renderFanfare();
    for (const [raid, own] of loops.slice(0, 2).entries()) for (let rage = 0; rage < PACE.length; rage++) own[rage] ??= await renderPhase(raid, rage);
    // The Jailer's four are worked out side by side, or the loading screen would wait too long for them.
    await Promise.all(TREAD.map(async (_, rage) => { loops[2]![rage] ??= await renderPhase(2, rage); }));
  })().catch(() => {
    // Tried again the next time it is asked for.
    preparing = undefined;
  });
  return preparing;
}

let battle: { out: GainNode; source: AudioBufferSourceNode; raid: number; rage: number; from: number } | undefined;

function fadeBattle(length: number): void {
  if (!battle) return;
  const now = context!.currentTime;
  battle.out.gain.cancelScheduledValues(now);
  battle.out.gain.setValueAtTime(battle.out.gain.value, now);
  battle.out.gain.linearRampToValueAtTime(0, now + length);
  battle.source.stop(now + length);
  battle = undefined;
}

/**
 * Call it several times a second while the fight with the gatekeeper is on, with its phase, and with null otherwise.
 * A new phase takes over at the same place in the tune.
 */
export function setBattleTheme(rage: number | null, raid = 0): void {
  const on = rage !== null && enabled.raidmusic && !document.hidden && context?.state === 'running';
  if (!on) return fadeBattle(0.8);
  if (battle?.rage === rage && battle.raid === raid) return;
  const buffer = loops[raid]![rage];
  if (!buffer) return void prepareBossTheme();
  const now = context!.currentTime;
  const share = battle ? ((now - battle.from) / battle.source.buffer!.duration) % 1 : 0;
  fadeBattle(0.5);
  const source = context!.createBufferSource(), out = context!.createGain(), hold = context!.createDynamicsCompressor();
  source.buffer = buffer;
  source.loop = true;
  out.gain.setValueAtTime(0.001, now);
  out.gain.linearRampToValueAtTime((raid === 2 ? [2.1, 2.55, 2.94, 3.63] : SWELL)[rage]!, now + (share ? 0.5 : 0.1));
  // Held together, so that the loudest bars do not crack.
  hold.threshold.value = -3;
  hold.ratio.value = 6;
  hold.attack.value = 0.004;
  hold.release.value = 0.25;
  // The requiem is pressed together already: it goes straight in.
  if (raid === 2) source.connect(out).connect(channels.raidmusic);
  else source.connect(out).connect(hold).connect(lifted('raidmusic', 1.8));
  source.start(now, share * buffer.duration);
  battle = { out, source, raid, rage, from: now - share * buffer.duration };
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
/** Eight bars in D minor, each its chord and the two long notes of the lament over it. */
const DIRGE: [chord: number[], lament: [number, number]][] = [
  [[73.4, 146.8, 174.6, 220], [440, 349.2]], [[73.4, 146.8, 174.6, 220], [329.6, 293.7]],
  [[58.3, 116.5, 146.8, 174.6], [349.2, 466.2]], [[87.3, 130.8, 174.6, 220], [440, 392]],
  [[49, 116.5, 146.8, 196], [466.2, 440]], [[73.4, 146.8, 174.6, 220], [392, 349.2]],
  [[58.3, 116.5, 146.8, 196], [329.6, 392]], [[55, 110, 138.6, 164.8], [329.6, 277.2]],
];
/** Seconds between two notes: unhurried on the way, driving in a fight. */
const AMBLE = { camp: 0.5, calm: 0.4, fight: 0.24, omen: 0.62 };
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

let stroll: { out: GainNode; next: number; mood: Mood; raid: number; loop?: AudioBufferSourceNode } | undefined;
/** A bowed string: two saws a little apart, softened, that swell and sway. */
function bow(f: number, at: number, length: number, volume: number, open = 1600): void {
  const start = context!.currentTime + at;
  const soft = context!.createBiquadFilter();
  soft.type = 'lowpass';
  soft.frequency.value = open;
  soft.connect(swell(output, start, length, volume, Math.min(0.25, length * 0.3)));
  const sway = context!.createOscillator();
  const depth = context!.createGain();
  sway.frequency.value = 5;
  depth.gain.value = f * 0.006;
  sway.connect(depth);
  sway.start(start);
  sway.stop(start + length);
  for (const detune of [-7, 7]) {
    const osc = context!.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = f;
    osc.detune.value = detune;
    depth.connect(osc.frequency);
    osc.connect(soft);
    osc.start(start);
    osc.stop(start + length);
  }
}

/**
 * One bar of a fight along the way: the lament chased. Low strings in double time, a drum on every other beat and a
 * voice behind it.
 */
function storm(chord: number[], lament: [number, number], at: number, step: number, bar: number): void {
  const length = step * 8, root = chord[1]!, last = bar % DIRGE.length === DIRGE.length - 1;
  const harsh = grit(output);
  [1, 1, 1.189, 1, 1.498, 1, 1.189, 1, 1, 1, 1.189, 1, 1.587, 1.498, 1.189, 1.059].forEach((ratio, i) =>
    bow(root * ratio * 2, at + i * step / 2, step * 0.45, i % 4 === 0 ? 0.07 : 0.042, 2000));
  for (let i = 0; i < 8; i++) dread(harsh, root / (i % 2 ? 1 : 2), at + i * step, step * 0.7, i % 4 === 0 ? 0.16 : 0.09, 900, 0.008, 12);
  for (const f of chord.slice(1)) sing(f * 2, at, length, 0.045);
  lament.forEach((note, i) => {
    bow(note, at + i * length / 2, length / 2 + 0.25, 0.07, 3000);
    bow(note / 2, at + i * length / 2, length / 2 + 0.25, 0.045, 3200);
  });
  for (let i = 0; i < 8; i++) {
    const when = at + i * step;
    if (i % 2 === 0) boom(when, i % 4 === 0 ? 0.9 : 0.55);
    if (i % 4 === 2) {
      noise('bandpass', 1700, 0.13, 0.28, when);
      tone('triangle', 200, 120, 0.1, 0.13, when);
    }
    noise('highpass', 6000, 0.035, 0.05, when);
  }
  if (bar % 4 === 3) {
    screech(chord[3]! * 6, at, length, 0.035);
    cymbal(at + length - 0.8, 0.8, 0.13);
  }
  if (bar % 4 === 0) bell(73.4, at, 0.18, 2.6);
  // Into the next round the drums gather.
  if (last) for (let i = 0; i < 8; i++) noise('bandpass', 1200, 0.07, 0.08 + i * 0.03, at + (6 + i * 0.25) * step);
}

/**
 * One slow bar while the gatekeeper rises and speaks: next to nothing, and all of it wrong. A deep drone, a slow
 * heart, one low voice with a thin choir over it, and now and then a far bell or a thin note that does not belong.
 */
function omen(at: number, step: number, bar: number): void {
  const length = step * 8;
  dread(output, 36.7, at, length * 1.15, 0.22, 240, length * 0.4, 2.5);
  // The voice sinks by a half step and comes back.
  hymn([73.4, 73.4, 77.8, 69.3][bar % 4]!, at, length * 1.1, 0.035);
  // A thin choir sings on above it, two voices alone, each bar still fading as the next one rises.
  for (const f of [[146.8, 220], [146.8, 220], [155.6, 233.1], [138.6, 207.7]][bar % 4]!) sing(f * 2, at, length * 1.45, 0.045);
  for (const [when, loud] of [[0, 0.4], [0.7, 0.22]] as const) boom(at + when, loud);
  if (bar % 2 === 1) bell(73.4, at + length / 2, 0.09, 3.6);
  if (bar % 4 === 2) bow(622.3, at + step * 2, step * 5, 0.012, 1800);
  if (bar % 4 === 3) roar(output, 90, 700, at + step * 4, step * 4, 0.07, 0.6);
}

/** Where the tune has got to: a change of mood goes on from there. */
let strolled = 0;

/** Call it several times a second on the way through a raid: how it should sound, or null for silence. */
export function setWildTheme(mood: Mood | null, raid = 0): void {
  // By a fire the tune begins anew.
  if (mood === 'camp' && stroll?.mood !== 'camp') strolled = 0;
  const on = mood !== null && enabled.raidmusic && !document.hidden && context?.state === 'running';
  // One mood gives way to the other at once: what is left of the old bar fades under the new one.
  if (stroll && (!on || stroll.mood !== mood || stroll.raid !== raid)) {
    const now = context!.currentTime;
    stroll.out.gain.cancelScheduledValues(now);
    stroll.out.gain.setValueAtTime(stroll.out.gain.value, now);
    stroll.out.gain.linearRampToValueAtTime(0, now + (on ? 0.6 : 1.5));
    stroll.loop?.stop(now + (on ? 0.6 : 1.5));
    stroll = undefined;
  }
  if (!on) return;
  const now = context!.currentTime;
  if (!stroll) {
    const out = context!.createGain();
    out.gain.setValueAtTime(0.001, now);
    out.gain.linearRampToValueAtTime(1.8, now + 0.8);
    out.connect(lifted('raidmusic', 1.8));
    stroll = { out, next: now + 0.1, mood, raid };
  }
  // Worked out ahead, it runs by itself. Until then it is sung bar by bar.
  if (raid === 2 && mood === 'fight') {
    if (stroll.loop) return;
    if (gang) {
      stroll.loop = context!.createBufferSource();
      stroll.loop.buffer = gang;
      stroll.loop.loop = true;
      stroll.loop.connect(stroll.out);
      stroll.loop.start(Math.max(stroll.next, now));
      return;
    }
    void prepareBossTheme();
  }
  stroll.next = Math.max(stroll.next, now);
  if (stroll.next - now > 0.35) return;
  const step = AMBLE[mood], at = stroll.next - now, length = step * 8;
  output = stroll.out;
  if (raid === 2) {
    abyssBar(mood, at, PACES[mood], strolled);
    strolled += 1;
    stroll.next += PACES[mood] * 8;
    return;
  }
  if (raid === 1) {
    if (mood === 'fight') scuttle(at, step, strolled);
    else if (mood === 'omen') vigil(at, step, strolled);
    else seep(mood === 'camp', at, step, strolled);
    strolled += 1;
    stroll.next += length;
    return;
  }
  if (mood === 'fight') {
    const [chord, lament] = DIRGE[strolled % DIRGE.length]!;
    storm(chord, lament, at, step, strolled);
    strolled += 1;
    stroll.next += length;
    return;
  }
  if (mood === 'omen') {
    omen(at, step, strolled);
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

/** The trader talks: one muttered syllable for each, at its moment in seconds; `beaked` for one who speaks out of a mask. */
export function speak(syllables: [at: number, length: number][], beaked = false): void {
  if (!enabled.raidfx || document.hidden || context?.state !== 'running') return;
  output = channels.raidfx;
  for (const [at, length] of syllables) {
    dread(output, beaked ? 130 + Math.random() * 30 : 92 + Math.random() * 50, at, length, 0.16, beaked ? 320 + Math.random() * 200 : 500 + Math.random() * 900, 0.02);
    if (beaked) noise('bandpass', 700, length * 0.6, 0.06, at);
  }
}

/** One syllable of the game master's voice, as letters were voiced in old role-playing games; `deep` for one who speaks. */
export function blip(deep = false): void {
  if (!enabled.raidfx || document.hidden || context?.state !== 'running') return;
  // Lifted as the music is, or it would be lost under it.
  output = lifted('raidfx', 3);
  const note = (deep ? 110 : 260) * (1 + (Math.random() - 0.5) * 0.16);
  tone('square', note, note * 0.92, deep ? 0.06 : 0.04, deep ? 0.11 : 0.07);
}

/** The sound of the deed itself, by the choice made. */
const DEEDS: Record<string, (o: GainNode) => void> = {
  // The abyss's own deeds.
  'Strike off his irons': () => { anvil(0, 0.12, 1.3); chain(0.1, 0.8, 0.14); },
  'Take his bread': () => { for (let i = 0; i < 4; i++) noise('bandpass', 1400, 0.07, 0.22, i * 0.17); },
  'Take a finished key': () => { keys(0, 0.16, 6); lock(0.45, 0.3); },
  'Open the strongbox': () => { lock(0, 0.35); strain(0.15, 0.6, 0.05, 120, 260); keys(0.7, 0.1, 8); },
  'Let the light out': () => { lock(0, 0.2); rift(330, 0.1, 1.4, 0.12); },
  'Warm your hands': (o) => { roar(o, 500, 900, 0, 1.2, 0.12, 0.6); shimmer(220, 1.2, 0.08, 0.2); },
  'Count the days': () => { for (let i = 0; i < 9; i++) tone('square', 900, 700, 0.03, 0.05, i * 0.1); },
  'Scratch out a line': (o) => { roar(o, 6000, 3000, 0, 0.35, 0.16, 0.7); },
  'Lie down a while': () => { strain(0, 1, 0.04, 60, 80); lull(0.3, 0.06, 3); },
  'Search the straw': (o) => { for (const at of [0, 0.22, 0.44]) roar(o, 2600, 1400, at, 0.12, 0.16, 1); },
  'Drink the wine': () => { for (let i = 0; i < 3; i++) tone('sine', 420, 200, 0.14, 0.18, i * 0.2); },
  'Pocket the coins': () => { for (let i = 0; i < 6; i++) bell(1500 + Math.random() * 600, i * 0.08, 0.06, 0.25); },
  'Temper your blade': () => { for (let i = 0; i < 3; i++) anvil(i * 0.3, 0.14, 1); noise('highpass', 4500, 0.5, 0.18, 0.95); },
  'Rake the embers': () => { for (let i = 0; i < 14; i++) noise('highpass', 2000 + Math.random() * 3000, 0.02, 0.12, Math.random() * 0.8); },
  'Lay your hand in the pan': () => { anvil(0, 0.05, 2); anvil(0.35, 0.04, 1.8); chain(0, 0.5, 0.06); },
  'Take a weight': (o) => { impact(o, 0.2, 0.35); anvil(0.2, 0.08, 0.6); },
  'Take their hand': (o) => { dread(o, 70, 0, 1, 0.14, 300, 0.4, 3); shimmer(392, 1.2, 0.08, 0.3); },
  'Take the satchel': (o) => { roar(o, 1800, 700, 0, 0.3, 0.2, 1); lock(0.35, 0.15); },
  'Haul it up': () => { for (let i = 0; i < 3; i++) { strain(i * 0.3, 0.25, 0.06, 90, 150); chain(i * 0.3, 0.25, 0.1, 6); } },
  'Climb down a way': () => { chain(0, 1.2, 0.1, 18); strain(0.6, 0.6, 0.05, 80, 120); },
  'Reach through': () => { rift(220, 0, 1.2, 0.16); },
  'Listen at it': () => { rift(440, 0, 1.4, 0.07); for (const at of [0.4, 0.55, 1]) tone('sine', 2600, 3400, 0.09, 0.05, at); },
  'Take the silver key': () => { keys(0, 0.14, 4); },
  'Ring them': () => { keys(0, 0.16, 12); keys(0.6, 0.1, 8); },
  // The deep's own deeds.
  'Wake him': (o) => { roar(o, 700, 300, 0, 0.7, 0.14, 1); wail(0.5, [220, 260, 180], 0.7, 0.04); },
  'Take his medicine': () => { bell(1046, 0, 0.1, 0.4); for (let i = 0; i < 3; i++) tone('sine', 420, 200, 0.14, 0.18, 0.25 + i * 0.2); },
  'Cut it open': (o) => { roar(o, 6000, 1200, 0, 0.45, 0.22, 0.6); squelch(0.4, 0.2); },
  'Search below it': (o) => { for (const at of [0, 0.25, 0.5]) roar(o, 1600, 700, at, 0.1, 0.2, 1); drip(0.75, 0.15); },
  'Take the offering': () => { for (let i = 0; i < 6; i++) bell(1400 + Math.random() * 500, i * 0.07, 0.06, 0.25); },
  'Leave an offering': () => { for (const at of [0, 0.18, 0.36]) bell(1760, at, 0.07, 0.3); lull(0.6, 0.05, 3); },
  'Burst it': (o) => { impact(o, 0.05, 0.5); roar(o, 3000, 300, 0.08, 1, 0.3, 0.05); },
  'Cut a slice': (o) => { roar(o, 2600, 1100, 0, 0.25, 0.18, 1); for (let i = 0; i < 4; i++) noise('bandpass', 1200, 0.06, 0.2, 0.4 + i * 0.14); },
  'Let her tend you': () => { lull(0, 0.06, 4, 1, 1); },
  'Search her basket': () => { for (let i = 0; i < 5; i++) bell(900 + Math.random() * 900, i * 0.12, 0.06, 0.3); },
  'Touch the eye': (o) => { squelch(0, 0.2); shimmer(196, 1.8, 0.1, 0.2); shimmer(207.7, 1.8, 0.1, 0.3); dread(o, 50, 0.2, 1.2, 0.16, 300, 0.3, 4); },
  'Cut it out': (o) => { roar(o, 4000, 900, 0, 0.3, 0.22, 0.8); squelch(0.25, 0.3); wail(0.3, [400, 700, 200], 0.6, 0.07); },
  'Follow the lamb': () => { for (const at of [0, 0.35, 0.7]) { bell(1568, at, 0.09, 0.3); wail(at + 0.1, [620, 700, 560], 0.2, 0.03); } },
  'Take its bell': () => { for (const at of [0, 0.14, 0.4]) bell(1568, at, 0.14, 0.6); wail(0.2, [700, 900, 500], 0.4, 0.05); },
  'Search the cabinet': (o) => { dread(o, 180, 0, 0.5, 0.1, 1800, 0.05, 30); for (let i = 0; i < 6; i++) bell(1100 + Math.random() * 900, 0.45 + i * 0.09, 0.05, 0.25); },
  'Read the journal': (o) => { for (const at of [0, 0.35, 0.7]) roar(o, 5000, 2500, at, 0.14, 0.12, 1); },
  'Fish it out': () => { squelch(0, 0.22); noise('highpass', 4500, 0.8, 0.1, 0.1); },
  'Wash off the dust': (o) => { roar(o, 1500, 500, 0, 0.8, 0.25, 0.3); noise('highpass', 4500, 0.9, 0.12, 0.15); for (let i = 0; i < 5; i++) drip(0.6 + i * 0.13, 0.1); },
  'Ring it gently': () => { bell(784, 0, 0.16, 2); lull(0.35, 0.05, 3); },
  'Cut it down': (o) => { roar(o, 3000, 900, 0, 0.3, 0.22, 0.8); bell(523, 0.35, 0.2, 0.5); impact(o, 0.45, 0.3); },
  'Listen to the song': () => { lull(0, 0.09); },
  'Drop a stone': (o) => { tone('sine', 700, 180, 0.6, 0.12); impact(o, 0.85, 0.3); drip(1, 0.12); },
  'Raid the nest': () => { for (let i = 0; i < 9; i++) tone('square', 2200 + Math.random() * 1200, 1800, 0.035, 0.05, i * 0.06 + Math.random() * 0.03); },
  'Burn the nest': (o) => { roar(o, 600, 2400, 0, 1.2, 0.25, 0.4); for (let i = 0; i < 12; i++) noise('highpass', 2500 + Math.random() * 2500, 0.02, 0.15, Math.random() * 1.1); for (let i = 0; i < 4; i++) tone('square', 2600, 1500, 0.08, 0.05, 0.3 + i * 0.17); },
  'Pick the blue caps': (o) => { for (const at of [0, 0.25, 0.5]) roar(o, 2500, 800, at, 0.07, 0.18, 1); },
  'Smoke the herbs': (o) => { roar(o, 900, 1800, 0, 1.4, 0.16, 0.7); shimmer(330, 1.4, 0.06, 0.3); },
  'Open the coffin': (o) => { dread(o, 90, 0, 0.9, 0.22, 700, 0.15, 16); impact(o, 1, 0.4); },
  'Read the names': () => { for (const f of [196, 233.1, 293.7]) sing(f, 0, 2.2, 0.09); bell(392, 0.3, 0.07, 1.8); },
  'Ring it': () => { for (const at of [0, 0.55, 1.1, 1.65]) bell(880, at, 0.22, 1.4); },
  'Strip the silver': () => { bell(1318, 0, 0.14, 0.7); for (const at of [0.3, 0.42]) tone('square', 2400, 1800, 0.05, 0.05, at); },
  'Break the lock': (o) => { for (let i = 0; i < 4; i++) roar(o, 3000, 900, i * 0.13, 0.09, 0.2, 1); impact(o, 0.6, 0.5); },
  'Dig it up': (o) => { for (const at of [0, 0.4, 0.8]) roar(o, 900, 200, at, 0.22, 0.3, 0.8); dread(o, 55, 1.1, 1.2, 0.2, 300, 0.2, 4); },
  'Pay your respects': () => { for (const f of [220, 277.2, 329.6]) sing(f, 0, 2.2, 0.09); },
  'Taste it': () => { for (let i = 0; i < 7; i++) tone('sine', 160 + Math.random() * 120, 420 + Math.random() * 200, 0.09, 0.16, i * 0.11); },
  'Fill a flask': () => { for (let i = 0; i < 10; i++) tone('sine', 300 + i * 60, 420 + i * 70, 0.07, 0.11, i * 0.09); },
  Drink: () => { for (let i = 0; i < 3; i++) tone('sine', 420, 180, 0.16, 0.2, i * 0.24); },
  'Search the bottom': (o) => { roar(o, 1800, 300, 0, 0.6, 0.3, 0.7); tone('sine', 500, 150, 0.3, 0.14, 0.1); },
  'Roll the dice': () => { for (let i = 0; i < 9; i++) tone('square', 900 + Math.random() * 700, 500, 0.03, 0.09, i * 0.07 + Math.random() * 0.03); },
  'Feed it': () => { for (const at of [0, 0.3]) tone('sawtooth', 760, 420, 0.18, 0.09, at); },
  'Snatch the trinket': () => { for (const at of [0, 0.16, 0.34, 0.6]) tone('sawtooth', 900, 500, 0.13, 0.08, at); },
  'Follow the light': () => { [659, 784, 988, 1175].forEach((f, i) => tone('triangle', f, f, 0.7, 0.09, i * 0.28)); },
  'Look into it': () => { shimmer(220, 2, 0.1, 0); shimmer(233.1, 2, 0.1, 0.1); },
  'Break the glass': (o) => { roar(o, 9000, 3000, 0, 0.35, 0.3, 0.8); for (let i = 0; i < 12; i++) tone('triangle', 2000 + Math.random() * 2500, 1500, 0.12, 0.06, 0.03 + Math.random() * 0.4); },
  'Step inside': () => { [523, 659, 784, 880, 1047, 880].forEach((f, i) => tone('triangle', f, f, 0.4, 0.09, i * 0.17)); },
  'Pick a few': (o) => { for (const at of [0, 0.25, 0.5]) roar(o, 2500, 800, at, 0.07, 0.18, 1); },
  'Search the cart': (o) => { for (const at of [0, 0.35]) dread(o, 70, at, 0.3, 0.22, 500, 0.04, 14); impact(o, 0.7, 0.4); },
  'Tend their wounds': (o) => { roar(o, 2600, 1200, 0, 0.4, 0.14, 1); tone('triangle', 330, 392, 0.8, 0.09, 0.4); },
  'Take their flask': () => { bell(1046, 0, 0.1, 0.5); tone('triangle', 196, 147, 0.9, 0.11, 0.2); },
  'Help her': () => { for (let i = 0; i < 6; i++) tone('square', 620 - i * 30, 480 - i * 30, 0.07, 0.05, i * 0.1); },
  'Open the pack': (o) => { for (const at of [0, 0.2, 0.45]) roar(o, 1400, 600, at, 0.12, 0.2, 1); },
  'Take the purse': () => { for (let i = 0; i < 6; i++) bell(1400 + Math.random() * 500, i * 0.06, 0.06, 0.25); },
  'Draw the blade': (o) => { roar(o, 2000, 7000, 0, 0.5, 0.16, 2); bell(740, 0.45, 0.2, 1.6); },
  'Kneel at the stone': () => { for (const f of [146.8, 220, 293.7]) sing(f, 0, 2.4, 0.1); },
  'Open it': (o) => { dread(o, 80, 0, 0.7, 0.2, 700, 0.1, 18); impact(o, 0.75, 0.45); },
  'Take the left way': (o) => { roar(o, 300, 900, 0, 1.4, 0.16, 2); },
  'Take the right way': (o) => { roar(o, 900, 300, 0, 1.4, 0.16, 2); },
};

/** What is heard as the outcome of a choice is shown: the deed, and then what came of it. */
export function playFate(deed: string, fate: string): void {
  if (!enabled.raidfx || document.hidden || context?.state !== 'running') return;
  output = lifted('raidfx', 2.5);
  // Walking on: nothing but steps that fade.
  if (!deed) {
    for (let i = 0; i < 5; i++) roar(output, 700, 250, i * 0.32, 0.12, 0.2 * (1 - i / 6), 0.8);
    return;
  }
  DEEDS[deed]?.(output);
  const at = 0.95;
  if (fate === 'glint') for (let i = 0; i < 12; i++) bell(1500 + Math.random() * 900, at + i * 0.07, 0.07, 0.3);
  if (fate === 'potion') [587, 784, 988, 1175].forEach((f, i) => tone('triangle', f, f, 0.45, 0.12, at + i * 0.11));
  if (fate === 'boon') { [392, 494, 587, 784].forEach((f, i) => tone('triangle', f, f, 1.1, 0.12, at + i * 0.13)); for (const f of [196, 246.9, 293.7]) sing(f, at, 1.8, 0.07); }
  if (fate === 'heal') [440, 554, 659].forEach((f, i) => tone('sine', f, f * 1.01, 1.4, 0.11, at + i * 0.2));
  if (fate === 'curse') { wail(at, [520, 390, 260], 1.8, 0.07); dread(output, 49, at, 1.8, 0.24, 280, 0.3, 5); }
  if (fate === 'hurt') { impact(output, at, 0.6); tone('sawtooth', 220, 90, 0.35, 0.16, at); }
  if (fate === 'fight') { dread(output, 62, at - 0.3, 1.6, 0.3, 500, 0.6, 22); impact(output, at + 0.5, 0.65); wail(at + 0.2, [300, 620, 240], 1.2, 0.06); }
  if (fate === 'nothing') tone('triangle', 196, 185, 0.7, 0.1, at);
}

/** A struck bell: a hum below the note and a few partials that do not quite fit, each dying at its own pace. */
function bell(note: number, at: number, volume: number, length: number): void {
  for (const [ratio, share, lasts] of [[0.5, 0.6, 1], [1, 1, 0.8], [1.19, 0.55, 0.6], [1.5, 0.35, 0.45], [2, 0.3, 0.35], [2.74, 0.18, 0.2]] as const) {
    tone('sine', note * ratio, note * ratio * 0.997, length * lasts, volume * share, at);
  }
}

// ---- the abyss: what is heard on the way, of its monsters, its keeper and its chains ----

/** A ring of keys. */
function keys(at: number, volume: number, many = 8): void {
  for (let i = 0; i < many; i++) {
    const f = 2300 + Math.random() * 2400;
    tone('sine', f, f * 0.99, 0.16, volume * 0.4, at + i * 0.045 + Math.random() * 0.03);
  }
}
const ABYSS_EM = [41.2, 82.4, 98, 123.5], ABYSS_C = [65.4, 130.8, 164.8, 196], ABYSS_G = [49, 98, 123.5, 146.8], ABYSS_F = [43.65, 87.3, 110, 130.8], ABYSS_DM = [73.4, 146.8, 174.6, 220], ABYSS_B = [61.7, 123.5, 155.6, 185]
/** A plucked string: two saws whose brightness dies at once. */
function pluck(f: number, at: number, length: number, volume: number, bright: number): void {
  const start = context!.currentTime + at, soft = context!.createBiquadFilter(), level = context!.createGain();
  soft.type = 'lowpass';
  soft.Q.value = 3;
  soft.frequency.setValueAtTime(bright, start);
  soft.frequency.exponentialRampToValueAtTime(Math.max(120, f * 1.5), start + length * 0.5);
  level.gain.setValueAtTime(volume, start);
  level.gain.exponentialRampToValueAtTime(0.001, start + length);
  soft.connect(level).connect(output);
  for (const detune of [-5, 6]) {
    const osc = context!.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = f;
    osc.detune.value = detune;
    osc.connect(soft);
    osc.start(start);
    osc.stop(start + length);
  }
}
/** The sharp stroke at the rim of a frame drum. */
function rim(at: number, loud: number): void {
  noise('bandpass', 3200, 0.05, 0.3 * loud, at);
  tone('triangle', 620, 480, 0.04, 0.12 * loud, at);
}

/**
 * The way through the abyss is the song of the chained: men who work the chains, one calling and the others answering,
 * while hammer and chain keep time. Each bar its ground, the call and the answer.
 */
const GANG: [ground: [number, number], call: [number, number, number], answer: [number, number]][] = [
  [[73.4, 110], [146.8, 174.6, 196], [146.8, 130.8]], [[73.4, 110], [220, 196, 174.6], [196, 146.8]],
  [[65.4, 98], [196, 220, 261.6], [220, 196]], [[73.4, 110], [174.6, 164.8, 146.8], [130.8, 146.8]],
  [[87.3, 130.8], [220, 261.6, 293.7], [261.6, 220]], [[65.4, 98], [261.6, 246.9, 196], [220, 196]],
  [[58.3, 87.3], [233.1, 220, 174.6], [196, 174.6]], [[73.4, 110], [164.8, 174.6, 130.8], [146.8, 146.8]],
];
/** Seconds between two of the eight steps of a bar: down the chains, by the forge, in a fight, before the Jailer. */
const PACES = { calm: 0.4, camp: 0.46, fight: 0.215, omen: 0.55 };
function abyssBar(mood: Mood, at: number, step: number, bar: number): void {
  const [ground, call, answer] = GANG[bar % GANG.length]!;
  const length = step * 8, root = ground[0];
  const sung = (f: number, when: number, long: number, volume: number, vowel: Vowel) => voices(f, at + when * step, long * step, volume, vowel);
  const all = (f: number, when: number, long: number, volume: number, vowel: Vowel) => {
    sung(f, when, long, volume, vowel);
    sung(f / 2, when, long, volume * 0.9, vowel);
  };
  if (mood === 'calm') {
    sung(call[0], 0, 1, 0.05, 'o');
    sung(call[1], 1, 1, 0.05, 'o');
    sung(call[2], 2, 1.8, 0.06, 'a');
    all(answer[0], 4, 1.6, 0.045, 'o');
    all(answer[1], 6, 1.8, 0.045, 'o');
    wardrum(at, 0.55);
    anvil(at + step * 4, 0.028, 0.6);
    chain(at + step * 3.5, step * 0.5, 0.05, 5);
    chain(at + step * 7.5, step * 0.5, 0.04, 4);
    for (const f of ground) throats(f, at, length * 1.1, 0.05);
  } else if (mood === 'camp') {
    // Off the chains: they only hum, and someone plays.
    for (const f of ground) throats(f * 2, at, length * 1.25, 0.05);
    if (bar % 2 === 0) {
      sung(call[0], 0, 3, 0.028, 'u');
      sung(call[1], 3, 2, 0.028, 'u');
      sung(call[2], 5, 3, 0.032, 'u');
    }
    [ground[0] * 2, ground[1] * 2, ground[0] * 4, ground[1] * 2, ground[0] * 2, ground[1] * 2].forEach((f, i) =>
      pluck(f, at + [0, 1.5, 3, 4, 5.5, 7][i]! * step, 1.4, i ? 0.055 : 0.08, 1800));
    for (let i = 0; i < 9; i++) noise('highpass', 2500 + Math.random() * 3000, 0.02, 0.035, at + Math.random() * length);
  } else if (mood === 'fight') {
    for (const [i, deep] of [[0, true], [1, false], [3, false], [4, true], [6, false]] as const) {
      if (deep) wardrum(at + i * step, 1);
      else snare(at + i * step, 0.55);
    }
    for (const i of [2, 5, 7, 7.5]) rim(at + i * step, 0.3);
    // Sixteen strokes a bar: the gang's iron, hacked out low.
    for (let i = 0; i < 16; i++) {
      const f = root * (i % 8 === 6 ? 2.378 : i % 4 === 3 ? 3 : 2), when = at + (i * step) / 2;
      pluck(f, when, step * 0.7, i % 4 ? 0.055 : 0.095, 3000);
      bow(f, when, step * 0.4, i % 4 ? 0.022 : 0.045, 1600);
      link(when, i % 2 ? 0.022 : 0.045);
    }
    anvil(at + step * 2, 0.06, 0.7);
    anvil(at + step * 6, 0.075, 0.7);
    // The call comes pushed, ahead of the beat, and every note of it is held into the next.
    call.forEach((f, i) => all(f, [0, 0.75, 1.5][i]!, i === 2 ? 3.6 : 1.3, 0.075, 'a'));
    all(answer[0], 4, 1.3, 0.07, 'o');
    all(answer[0], 4.75, 1.3, 0.07, 'o');
    all(answer[1], 5.5, 3.6, 0.075, 'a');
    for (const i of [0, 4]) dread(output, root, at + i * step, step * 2, 0.13, 700, 0.01);
    if (bar % 4 === 3) {
      for (let i = 0; i < 8; i++) snare(at + (6 + i * 0.25) * step, 0.15 + i * 0.07);
      chain(at + step * 6, step * 2, 0.09, 16);
      cymbal(at + length - 0.7, 0.7, 0.11);
    }
  } else {
    for (const f of ground) throats(f, at, length * 1.3, 0.075);
    wardrum(at, 0.6);
    chain(at + step * 0.2, step, 0.03, 7);
    if (bar % 2 === 1) {
      sung(call[2] / 2, 2, 4, 0.05, 'o');
      anvil(at + step * 6, 0.02, 0.5);
    }
    if (bar % 4 === 3) strain(at + step * 3, step * 5, 0.035, 50, 130);
  }
}

/**
 * The arrival: one high voice alone in the dark, over glass, as what the Jailer once was; then the Sentence breaks in
 * with everything.
 */
function abyssArrival(here: AudioNode): void {
  for (const [f, at, long] of [[987.8, 0.2, 1.2], [880, 1.35, 0.5], [784, 1.8, 1], [739.99, 2.75, 0.5], [659.3, 3.2, 1.3]] as const) {
    sing(f, at, long + 0.2, 0.085);
    sing(f / 2, at + 0.04, long + 0.2, 0.04);
  }
  for (const [f, at] of [[1975.5, 0], [1318.5, 1.1], [1568, 2.3], [1174.7, 3.4]] as const) glass(f, at, 2, 0.03);
  for (const f of [164.8, 246.9]) shimmer(f, 5, 0.06, 0);
  bell(82.4, 0.1, 0.16, 4);
  strain(2.8, 1.6, 0.05, 70, 280);
  cymbal(3.2, 1.2, 0.1);
  dread(here, 41.2, 4.2, 6.8, 0.16, 280, 1, 3);
  for (const [at, long, chord] of [[4.4, 2.6, ABYSS_EM], [6.9, 1.8, ABYSS_F], [8.6, 3.2, ABYSS_EM]] as const) for (const f of chord.slice(1)) { hymn(f, at, long, 0.07); sing(f * 2, at, long + 0.3, 0.05) }
  ;[[329.6, 4.6, 1.1], [349.2, 5.7, 0.4], [329.6, 6.1, 0.9], [349.2, 7, 1.5], [329.6, 8.6, 2.8]].forEach(([f, at, long]) => { brass(f, at, long, 0.13); brass(f / 2, at, long, 0.12) })
  wardrum(4.4, 1); wardrum(6.9, 1)
  impact(here, 8.6, 0.6); anvil(8.6, 0.14); gong(82.4, 8.6, 4, 0.2)
}
/**
 * Under his banner: the first bars of his requiem with the whole house in it. It appears at 0, his name slams down at
 * 1.45, he screams from 2.2, and a second blow ends it at 5.45. Too many voices to sing live.
 */
function abyssFanfare(): void {
  const chord = (at: number, long: number, root: number, notes: number[], top: number, vowel: Vowel = 'a') => {
    organ(root * 2, at, long, 0.07);
    organ(root * 4, at, long, 0.035);
    brass(root, at, long, 0.11);
    brass(root * 2, at, long, 0.07);
    brass(root * 3, at, long, 0.045);
    for (const f of notes) voices(f, at, long, 0.045, vowel);
    voices(top, at, long, 0.085, vowel);
    voices(top / 2, at, long, 0.08, vowel);
    brass(top / 2, at, long, 0.07);
    bow(top, at, long, 0.035, 3800);
  };
  // The gathering: three notes that climb, over strings and a roll that closes in.
  for (const [f, at, long] of [[659.3, 0, 0.55], [784, 0.55, 0.45], [880, 1, 0.45]] as const) {
    for (const r of [1, 0.5]) voices(f * r, at, long + 0.1, 0.075, 'a');
    brass(f / 4, at, long, 0.12);
    brass(f / 2, at, long, 0.07);
    organ(f / 4, at, long, 0.05);
    timpani(82.4, at, 0.8);
  }
  for (let i = 0; i < 10; i++) saw(82.4 * 2 * (i % 5 === 4 ? 1.0595 : 1), i * 0.145, 0.13, 0.07 + i * 0.006);
  for (let i = 0; i < 9; i++) timpani(82.4, 0.75 + i * 0.075, 0.15 + i * 0.07);
  chain(0, 0.7, 0.08, 18);
  cymbal(0.2, 1.25, 0.13);
  // The name.
  impact(output, 1.45, 0.9);
  wardrum(1.45, 1.4);
  timpani(82.4, 1.45, 1.3);
  anvil(1.45, 0.12, 0.7);
  cymbal(1.45, 0.05, 0.18);
  bell(82.4, 1.45, 0.4, 5);
  chord(1.45, 1.9, 82.4, [164.8, 246.9, 392, 493.9], 987.8);
  chord(3.35, 1.05, 65.4, [196, 261.6, 329.6, 523.3], 1046.5);
  chord(4.4, 1.05, 61.7, [246.9, 311.1, 370, 493.9], 987.8, 'o');
  // Strings that drive under it, and drums on every change.
  for (let i = 0; i < 20; i++) {
    const at = 1.45 + i * 0.2, root = at < 3.35 ? 82.4 : at < 4.4 ? 65.4 : 61.7;
    saw(root * 2 * (i % 8 === 7 ? 1.0595 : 1), at, 0.18, i % 3 === 0 ? 0.11 : 0.055);
    if (i % 3 === 0) timpani(root, at, 0.55);
  }
  for (const at of [3.35, 4.4]) {
    wardrum(at, 1);
    cymbal(at, 0.05, 0.09);
  }
  for (let i = 0; i < 8; i++) timpani(61.7, 5 + i * 0.055, 0.2 + i * 0.09);
  // The last chord: everything, and the highest note of all.
  chord(5.45, 2.9, 82.4, [164.8, 246.9, 329.6, 493.9, 659.3], 1318.5);
  impact(output, 5.45, 0.8);
  wardrum(5.45, 1.3);
  timpani(82.4, 5.45, 1.3);
  cymbal(5.45, 0.05, 0.16);
  bell(82.4, 5.45, 0.4, 3.5);
  bell(164.8, 5.45, 0.2, 3);
}
let fanfare: AudioBuffer | undefined;
async function renderFanfare(): Promise<AudioBuffer> {
  const offline = new OfflineAudioContext(1, Math.round(10.5 * RATE), RATE);
  const live = context, into = output;
  context = offline as unknown as AudioContext;
  output = hall(offline.destination);
  abyssFanfare();
  context = live;
  output = into;
  const buffer = await offline.startRendering(), whole = buffer.getChannelData(0);
  // Nothing is driven into a ceiling: one level for all, and only the very tips rounded off.
  const rms = Math.sqrt(whole.subarray(0, RATE * 8).reduce((sum, v) => sum + v * v, 0) / (RATE * 8));
  for (let k = 0; k < whole.length; k++) {
    const v = (whole[k]! * 0.22) / rms, size = Math.abs(v);
    whole[k] = size < 0.6 ? v : Math.sign(v) * (0.6 + 0.3 * Math.tanh((size - 0.6) / 0.3));
  }
  return buffer;
}
function abyssBanner(): void {
  if (!fanfare) return void prepareBossTheme();
  const source = context!.createBufferSource(), level = context!.createGain();
  source.buffer = fanfare;
  level.gain.value = 3.8;
  // Straight to the music's volume, past the booster and its limiter, which would only crush it.
  source.connect(level).connect(channels.raidmusic);
  source.start();
}
/** The Jailer is beaten: chains fall, the portal opens, and for the first time the Sentence ends in major. */
function abyssTriumph(): void {
  output = lifted('raidmusic', 2.5)
  for (let i = 0; i < 5; i++) { lock(i * 0.22, 0.1); chain(i * 0.22, 0.6, 0.06, 10) }
  impact(output, 1.2, 0.5)
  for (const f of [164.8, 207.7, 246.9, 329.6]) { hymn(f, 1.4, 4.5, 0.1); sing(f * 2, 1.8, 4, 0.06) }
  ;[[329.6, 1.4, 0.5], [415.3, 1.95, 0.5], [493.9, 2.5, 0.5], [659.3, 3.1, 2.8]].forEach(([f, at, long]) => brass(f, at, long, 0.12))
  for (const f of [329.6, 415.3, 493.9]) rift(f, 3, 3.5, 0.06)
  for (let i = 0; i < 14; i++) chime([1318.5, 1661, 1975.5, 2637][i % 4], 3.2 + i * 0.16, 0.05)
  wardrum(1.4, 1); wardrum(3.1, 1.2); cymbal(3.1, 1.6, 0.14)
}
/** Hung up with the others: a cage shut, and the Sentence falling. */
function abyssOver(): void {
  output = lifted('raidmusic', 1.9)
  chain(0, 1.3, 0.09, 26); lock(1.4, 0.3); anvil(1.4, 0.08, 0.5); impact(output, 1.4, 0.5)
  for (const f of [82.4, 98, 123.5]) hymn(f, 1.6, 6, 0.09)
  ;[[329.6, 2, 1.1], [311.1, 3.1, 1.1], [261.6, 4.2, 1.1], [246.9, 5.3, 2.8]].forEach(([f, at, long]) => { brass(f / 2, at, long + 0.3, 0.12); sing(f, at, long + 0.4, 0.06) })
  for (let i = 0; i < 3; i++) strain(3 + i * 2, 1.4, 0.03, 70, 55)
  bell(82.4, 5.3, 0.3, 4)
}

// ---- what was inside the Jailer: nothing of iron in it, but wet, many-voiced and far too high ----

/** A scream of many throats at once, torn by a fast shudder; it breaks upward and falls. */
function shriek(at: number, f: number, length: number, volume: number): void {
  const start = context!.currentTime + at, mouth = context!.createBiquadFilter();
  mouth.type = 'highpass';
  mouth.frequency.value = 500;
  mouth.connect(swell(output, start, length, volume, 0.03));
  const shudder = context!.createOscillator(), depth = context!.createGain();
  shudder.type = 'square';
  shudder.frequency.setValueAtTime(31, start);
  shudder.frequency.linearRampToValueAtTime(67, start + length);
  depth.gain.value = f * 0.16;
  shudder.connect(depth);
  shudder.start(start);
  shudder.stop(start + length);
  // No two of the throats agree: a bad fifth, a worse second.
  for (const apart of [1, 1.06, 1.41, 1.49, 2.11]) {
    const osc = context!.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(f * apart * 0.6, start);
    osc.frequency.exponentialRampToValueAtTime(f * apart * 1.5, start + length * 0.18);
    osc.frequency.exponentialRampToValueAtTime(f * apart * 0.35, start + length);
    depth.connect(osc.frequency);
    osc.connect(mouth);
    osc.start(start);
    osc.stop(start + length);
  }
}
/** Something wet: bubbles of no fixed pitch, one over another. */
function gurgle(at: number, length: number, volume: number, count = Math.round(length * 18)): void {
  for (let i = 0; i < count; i++) {
    const when = at + (i / count) * length + Math.random() * 0.04, f = 70 + Math.random() * 260;
    tone('sine', f, f * (1.8 + Math.random()), 0.05 + Math.random() * 0.07, volume, when);
    noise('bandpass', 300 + Math.random() * 900, 0.04, volume * 0.8, when);
  }
}
/** The clicking of its throat, faster or slower from `from` to `to` a second. */
function chitter(at: number, length: number, volume: number, from: number, to = from): void {
  for (let t = 0; t < length; t += 1 / (from + ((to - from) * t) / length)) {
    noise('bandpass', 1800 + Math.random() * 1800, 0.012, volume, at + t);
    tone('square', 420, 140, 0.018, volume * 0.25, at + t);
  }
}
const heartbeat = (at: number, volume: number) => { for (const [off, part] of [[0, 1], [0.19, 0.7]] as const) { tone('sine', 72, 30, 0.22, volume * part, at + off); noise('lowpass', 160, 0.1, volume * part, at + off) } };

/** The voices of the abyss: the Jailer, the chains and its four monsters. */
const ABYSS_SOUNDS = {
  // Chains run tight from all sides, a lock, keys, and then he speaks.
  jailer: () => { chain(0, 2.2, 0.1); strain(0.3, 2, 0.08); lock(2.3, 0.35); impact(output, 2.4, 0.8); keys(2.8, 0.14, 14); judge(3.3, 55, 2.6, 0.4); anvil(3.3, 0.08, 0.6) },
  // Phase 2: the first chain on him breaks.
  jailer2: () => { strain(0, 1.6, 0.11, 80, 240); lock(1.6, 0.3); anvil(1.7, 0.2); chain(1.7, 1.2, 0.12); judge(2.4, 62, 2.4, 0.42) },
  // Phase 3: he tears himself open; fire and iron, and three strokes on the anvil.
  jailer3: () => { strain(0, 2, 0.13, 70, 300); roar(output, 300, 3500, 0.4, 2.2, 0.3, 1.6); for (const at of [2.4, 2.9, 3.4]) { anvil(at, 0.22, 0.75); impact(output, at, 0.45) } chain(2.4, 1.6, 0.13); judge(3.8, 73, 2.6, 0.45) },
  // Phase 4: the portal answers him, the bell and the lullaby rise out of it, everything breaks.
  jailer4: () => { rumble(0, 5, 0.5); for (const f of [82.4, 116.5, 164.8]) rift(f, 0, 5, 0.09); bell(146.8, 1, 0.35, 3); bell(146.8, 2.2, 0.35, 3); lull(1.4, 0.16, 6, 1.06); strain(2, 2.4, 0.14, 60, 420); for (let i = 0; i < 6; i++) lock(4.4 + i * 0.09, 0.25); impact(output, 4.5, 0.9); anvil(4.5, 0.25, 0.5); chain(4.5, 1.8, 0.16); judge(5.2, 49, 3.4, 0.5); judge(5.4, 98, 3, 0.25); cymbal(3.6, 0.9, 0.2) },
  // The chains across the whole screen: thrown, pulled tight, and locked.
  bindon: () => { for (const at of [0, 0.09, 0.18, 0.27]) { chain(at, 0.3, 0.13, 10); impact(output, at + 0.28, 0.35) } strain(0.35, 0.8, 0.1, 80, 220); lock(0.7, 0.45); anvil(0.7, 0.16, 0.7); judge(0.8, 58, 1.6, 0.3) },
  // One wrench at them; short, as they come fast.
  struggle: () => { chain(0, 0.12, 0.1, 4); noise('bandpass', 500 + Math.random() * 300, 0.08, 0.3) },
  // The last one gives way.
  bindbreak: () => { anvil(0, 0.2, 1.3); noise('highpass', 1800, 0.2, 0.8); chain(0.02, 0.9, 0.15, 28); impact(output, 0, 0.7); for (const f of [659, 988]) shimmer(f, 0.9, 0.07, 0.1) },
  // The fourth shape. Eight seconds: the souls are dragged back in while it cracks; then nothing but a heart; then it.
  horrorshift: () => {
    hiss(0, 500, 5200, 2.55, 0.4); roar(output, 120, 3800, 0.2, 2.35, 0.3, 2.3); gurgle(1, 1.5, 0.12); chitter(1.2, 1.35, 0.3, 8, 40)
    for (let i = 0; i < 7; i++) wail(0.1 + i * 0.3, [620 - i * 30, 380, 110 + i * 40], 0.5, 0.09)
    for (const [at, f] of [[0.9, 1400], [1.5, 1900], [2.05, 2500]]) noise('highpass', f, 0.09, 0.6, at)
    // Silence, but for the eye: it opens, the heart goes, it shuts.
    tone('sine', 1760, 1750, 0.5, 0.05, 2.95); heartbeat(3.15, 0.55); heartbeat(3.75, 0.7); noise('bandpass', 600, 0.05, 0.4, 4.12)
    impact(output, 4.5, 1); shriek(4.5, 620, 2.2, 0.2); shriek(4.56, 230, 2.8, 0.16); roar(output, 2600, 200, 4.5, 2.6, 0.55, 0.02); gurgle(4.7, 2.4, 0.2); noise('highpass', 3000, 0.25, 0.9, 4.5)
    dread(output, 38, 4.5, 3.4, 0.5, 700, 0.05, 27); impact(output, 5.15, 0.6); chitter(6.4, 1.3, 0.28, 34, 7)
  },
  horrorroar: () => { impact(output, 0, 0.6); shriek(0, 520, 1.7, 0.18); shriek(0.07, 190, 2.1, 0.15); roar(output, 3000, 250, 0, 1.9, 0.45, 0.03); gurgle(0.2, 1.6, 0.16); dread(output, 41, 0, 2.2, 0.4, 800, 0.05, 29) },
  horroridle: () => {
    const which = Math.floor(Math.random() * 3)
    if (which === 0) { chitter(0, 1.2, 0.3, 26, 9); gurgle(0.5, 0.9, 0.1) }
    else if (which === 1) { wail(0, [700, 880, 300], 1.4, 0.05); wail(0.1, [740, 932, 320], 1.3, 0.05); heartbeat(0.2, 0.4) }
    else { dread(output, 44, 0, 1.8, 0.3, 500, 0.6, 23); gurgle(0.3, 1.2, 0.12); chitter(1.3, 0.5, 0.2, 18) }
  },
  horrorattack: () => { hiss(0, 900, 6000, 0.22, 0.3); shriek(0.05, 760, 0.55, 0.14); impact(output, 0.24, 0.6); gurgle(0.26, 0.35, 0.22, 9); chitter(0.3, 0.3, 0.35, 40) },
  horrordie: () => { shriek(0, 700, 1.6, 0.18); shriek(1.2, 430, 1.8, 0.14); shriek(2.5, 260, 2.2, 0.11); gurgle(0.4, 4, 0.16); roar(output, 2400, 80, 0, 4.5, 0.35, 0.05); for (const at of [3.4, 4.2, 5.2]) heartbeat(at, 0.6 - (at - 3.4) * 0.2); impact(output, 4.6, 0.8) },
  // His scream under the banner, as the music holds its long note.
  jailerroar: () => {
    const by = 0.45;
    judge(2.2, 82, 2.8, 0.5, by); wail(2.2, [260, 620, 150], 2.6, 0.12 * by); wail(2.25, [390, 930, 220], 2.3, 0.07 * by)
    roar(output, 500, 2600, 2.2, 2.4, 0.34 * by, 0.9); hiss(2.2, 3200, 700, 2, 0.16 * by); impact(output, 2.2, 0.7 * by); chain(2.3, 1.8, 0.1 * by, 30)
  },
  jaileridle: () => { const which = Math.floor(Math.random() * 3); if (which === 0) { keys(0, 0.1, 10); keys(0.6, 0.07, 6) } else if (which === 1) judge(0, 52, 1.6, 0.25); else { chain(0, 1.4, 0.07); strain(0.3, 1.2, 0.05, 60, 90) } },
  jailerattack: () => { chain(0, 0.3, 0.14, 12); hiss(0, 600, 4000, 0.3, 0.25); impact(output, 0.28, 0.5); anvil(0.28, 0.1) },
  jailerdie: () => { judge(0, 65, 3, 0.45); strain(0.4, 2.4, 0.12, 300, 45); for (let i = 0; i < 9; i++) { lock(1 + i * 0.28, 0.22 - i * 0.012); chain(1 + i * 0.28, 0.5, 0.09, 9) } keys(3.6, 0.18, 24); impact(output, 4.1, 0.9); gong(41, 4.1, 5, 0.3) },
  // The chains on the hero's own powers.
  chainon: () => { chain(0, 0.4, 0.2, 16); lock(0.45, 0.45) },
  wrench: () => { strain(0, 0.5, 0.11, 110, 230); chain(0, 0.45, 0.08, 8) },
  chainbreak: () => { anvil(0, 0.14, 1.4); noise('highpass', 2000, 0.15, 0.7); chain(0.03, 0.6, 0.12, 18); impact(output, 0, 0.3) },
  chainkey: () => { keys(0, 0.18, 10); for (let i = 0; i < 5; i++) lock(0.45 + i * 0.07, 0.2); chain(0.6, 0.9, 0.1); for (const f of [659, 988, 1318]) shimmer(f, 1.2, 0.08, 0.7) },
  forge: () => { for (let i = 0; i < 3; i++) { anvil(i * 0.45, 0.2, 0.9); noise('highpass', 4000, 0.2, 0.2, i * 0.45) } chain(1.4, 0.7, 0.1); hiss(1.5, 6000, 900, 1, 0.14) },
  portalopen: () => { rumble(0, 4, 0.35); for (const f of [110, 164.8, 220]) rift(f, 0.4, 4.5, 0.11); roar(output, 100, 5000, 0.5, 2.6, 0.2, 2.2); impact(output, 3, 0.7); for (let i = 0; i < 12; i++) chime([1318.5, 1661, 1975.5][i % 3], 3.1 + i * 0.14, 0.06) },
  // Chain Ghoul: a wet throat behind a cage, and a flail.
  acry0: () => { wail(0, [180, 340, 110], 0.9, 0.13); dread(output, 68, 0, 1, 0.3, 700, 0.1, 19); chain(0.3, 0.8, 0.09, 14) },
  aattack0: () => { chain(0, 0.25, 0.14, 10); hiss(0.05, 900, 3000, 0.25, 0.25); impact(output, 0.3, 0.45); noise('bandpass', 700, 0.12, 0.5, 0.3) },
  aidle0: () => { dread(output, 74, 0, 0.6, 0.18, 500, 0.15, 22); chain(0.2, 0.5, 0.04, 6) },
  adie0: () => { wail(0, [300, 200, 60], 1.2, 0.13); chain(0.4, 1, 0.12, 22); impact(output, 1.2, 0.4) },
  // Void Warder: armour with nothing in it, and a voice from very far inside.
  acry1: () => { for (const at of [0, 0.3]) { anvil(at, 0.07, 0.45); wardrum(at, 0.6) } rift(146.8, 0.4, 1.4, 0.14); wail(0.5, [120, 160, 100], 1, 0.07) },
  aattack1: () => { rift(220, 0, 0.7, 0.16); roar(output, 200, 3000, 0, 0.45, 0.3, 0.4); impact(output, 0.45, 0.55); anvil(0.45, 0.06, 0.45) },
  aidle1: () => { anvil(0, 0.025, 0.4); rift(110, 0.1, 1.5, 0.09); strain(0.2, 0.8, 0.03, 70, 80) },
  adie1: () => { rift(330, 0, 1.6, 0.14); roar(output, 3000, 80, 0.2, 1.4, 0.25, 0.1); for (let i = 0; i < 5; i++) anvil(0.8 + i * 0.16 + Math.random() * 0.05, 0.08 - i * 0.01, 0.4 + Math.random() * 0.3) },
  // Rift Stalker: clicking, quick and high.
  acry2: () => { wail(0, [500, 1300, 700], 0.6, 0.11); for (let i = 0; i < 8; i++) tone('square', 1500 + Math.random() * 1500, 700, 0.025, 0.1, 0.5 + i * 0.06); rift(440, 0.1, 0.8, 0.08) },
  aattack2: () => { hiss(0, 1000, 6000, 0.18, 0.35); wail(0.05, [700, 1400, 500], 0.3, 0.1); noise('bandpass', 2400, 0.08, 0.7, 0.22); impact(output, 0.22, 0.25) },
  aidle2: () => { for (let i = 0; i < 6; i++) tone('square', 1800 + Math.random() * 900, 900, 0.02, 0.06, i * 0.07 + Math.random() * 0.03) },
  adie2: () => { wail(0, [1200, 800, 150], 1, 0.12); rift(330, 0.3, 1.2, 0.1); noise('highpass', 3000, 0.5, 0.15, 0.7) },
  // Iron Penitent: heavy, praying through a grille, every step a chain.
  acry3: () => { throats(110, 0, 1.8, 0.2); throats(116.5, 0.2, 1.6, 0.14); for (const at of [0.2, 0.8]) { wardrum(at, 0.9); chain(at, 0.35, 0.09, 8) } },
  aattack3: () => { strain(0, 0.4, 0.09, 80, 180); impact(output, 0.42, 0.7); anvil(0.42, 0.14, 0.55); chain(0.45, 0.4, 0.09, 10) },
  aidle3: () => { throats([98, 103.8, 92.5][Math.floor(Math.random() * 3)], 0, 1.4, 0.13); chain(0.3, 0.6, 0.03, 5) },
  adie3: () => { throats(110, 0, 1, 0.18); throats(87.3, 0.8, 1.4, 0.16); impact(output, 1.3, 0.7); anvil(1.3, 0.1, 0.4); chain(1.35, 0.9, 0.12, 20) },
}

const SOUNDS = {
  ...ABYSS_SOUNDS,
  abysstheme: abyssBanner,
  abysstriumph: abyssTriumph,
  abyssover: abyssOver,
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
  // The Bellwarden rises, in step with the picture: fire bursts from the ground, bone after bone clatters into its
  // place, faster and faster, its bells wake, and it stands with one great blow. Only then does it laugh.
  bellwarden: () => {
    rumble(0, 4, 0.5);
    roar(output, 200, 2400, 0, 1.1, 0.35, 0.2);
    for (let i = 0, at = 0.6; at < 3.3; i++, at += 0.24 - (at - 0.6) * 0.062) {
      const pitch = 700 + ((i * 7) % 11) * 140 + at * 130;
      noise('bandpass', pitch, 0.05, 0.22 + at * 0.06, at);
      tone('triangle', pitch / 4, pitch / 7, 0.07, 0.07 + at * 0.02, at);
    }
    // What holds the pieces together draws them in, higher and higher.
    dread(output, 49, 0.6, 2.9, 0.22, 700, 2.4, 11);
    roar(output, 300, 3200, 1.4, 2, 0.3, 1.9);
    bell(82.4, 1.3, 0.16, 2);
    bell(98, 2.3, 0.18, 2);
    impact(output, 3.4, 0.9);
    noise('lowpass', 900, 0.5, 0.4, 3.4);
    bell(55, 3.4, 0.34, 3);
    laugh(4.1, 0);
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
  // Under the gatekeeper's name: the fight's own music drawing its first breath. Three great blows, D minor, B flat,
  // and the chord that leans back home, and a gathering that the first bar of the fight answers.
  theme: () => {
    // Faded out before the banner leaves, so that there is a moment of silence before the fight's music sets in.
    const hush = context!.createGain(), end = context!.currentTime + 7.25;
    hush.gain.setValueAtTime(1, end - 0.45);
    hush.gain.linearRampToValueAtTime(0, end);
    hush.connect(output);
    output = hush;
    const chords = [[0, 2.5, [73.4, 146.8, 174.6, 220]], [2.4, 2, [58.3, 116.5, 146.8, 174.6]], [4.2, 3.1, [55, 110, 138.6, 164.8]]] as const;
    const harsh = grit(output);
    for (const [at, long, chord] of chords) {
      const root = chord[1];
      // The choir on the root, low to high, and the chord shouted over it.
      for (const [f, loud] of [[root / 2, 0.15], [root, 0.16], [root * 2, 0.09]] as const) hymn(f, at, long, loud);
      for (const v of chord.slice(1)) {
        sing(v * 2, at, long * 0.8, 0.075);
        dread(harsh, v * 2, at, long * 0.55, 0.045, 2800, 0.008);
      }
      bow(chord[0], at, long, 0.11, 700);
      boom(at, 1.2);
      impact(output, at, 0.55);
      noise('highpass', 3800, 0.5, 0.11, at);
    }
    // The second choir, over the blows.
    for (const [f, at, long] of [[293.7, 0.6, 1.8], [349.2, 2.4, 1.1], [293.7, 3.45, 0.8], [329.6, 4.2, 1.5], [277.2, 5.65, 1.6]] as const) hymn(f, at, long, 0.12);
    // The lament in the strings, falling.
    for (const [f, at, long] of [[440, 0, 2.45], [349.2, 2.4, 1.85], [329.6, 4.2, 1.5], [277.2, 5.65, 1.6]] as const) {
      bow(f * 2, at, long, 0.048, 3400);
      bow(f, at, long, 0.065, 2200);
    }
    // Their bells.
    for (const [at, f] of [[0, 73.4], [2.4, 55], [4.2, 73.4]] as const) bell(f, at, 0.3, 2.8);
    for (const [i, f] of [659.3, 554.4, 440, 329.6, 659.3].entries()) bell(f, 5.4 + i * 0.34, 0.09, 1.4);
    // Once the bells have spoken twice, they laugh; it is over as the fight begins.
    laugh(2.8, 0, false, 0.3);
    dread(output, 36.7, 0, 7.2, 0.3, 320, 0.8, 5);
    // The drum like a heart at first, then ever quicker until it runs into the fight.
    for (const at of [1.2, 1.45, 3.4, 3.65]) boom(at, 0.55);
    for (let at = 5.2, gap = 0.3, i = 0; at < 7.1; at += gap, gap = Math.max(0.085, gap * 0.86), i++) {
      tone('sine', 120, 42, 0.18, 0.14 + i * 0.012, at);
      noise('bandpass', 1500, 0.07, 0.07 + i * 0.012, at);
    }
    cymbal(1.3, 1.1, 0.13);
    cymbal(5.6, 1.5, 0.24);
    roar(output, 150, 2800, 5, 2.2, 0.24, 0.6);
  },
  // The Shepherd's banner: a gong, his shawm alone over a heart of stone, then the organ and the whole cave, a gallop
  // that hurries into the fight and his hush just before it.
  deeptheme: () => {
    const hush = context!.createGain(), end = context!.currentTime + 7.25;
    hush.gain.setValueAtTime(1, end - 0.45);
    hush.gain.linearRampToValueAtTime(0, end);
    hush.connect(output);
    output = hush;
    gong(55, 0, 6, 0.24);
    organ(55, 0, 2.6, 0.1);
    throats(110, 0, 2.4, 0.1);
    for (let i = 0; i < 6; i++) drip(0.3 + i * 0.3 + Math.random() * 0.2, 0.09);
    for (const [f, at, long] of [[440, 0.35, 0.75], [523.3, 1.1, 0.3], [493.9, 1.4, 0.8]] as const) shawm(f, at, long, 0.12);
    for (const at of [1.15, 1.45]) stone(at, 0.6);
    // Four blows of the full organ, and the lullaby on top of them.
    for (const [at, long, chord] of [[2.2, 1.1, CAVE_AM], [3.3, 1.1, CAVE_F], [4.4, 0.95, CAVE_BB], [5.35, 1.85, CAVE_E]] as const) {
      organ(chord[0]!, at, long + 0.1, 0.16);
      for (const f of chord.slice(1)) { organ(f * 2, at, long, 0.05); throats(f, at, long + 0.2, 0.11); throats(f * 2, at, long * 0.8, 0.07) };
      stone(at, 1.2);
      impact(output, at, 0.6);
      gong(chord[0]! * 2, at, 2, 0.09);
    }
    for (const [f, at, long] of [[440, 2.2, 1.1], [523.3, 3.3, 1.1], [493.9, 4.4, 0.95], [415.3, 5.35, 1.8]] as const) {
      shawm(f, at, long, 0.11);
      organ(f, at, long, 0.07);
      glass(f * 2, at, long + 0.8, 0.07);
    }
    for (let at = 2.5; at < 5.3; at += 0.29) stone(at, 0.35);
    for (let at = 5.35, gap = 0.27, i = 0; at < 6.7; at += gap, gap = Math.max(0.09, gap * 0.85), i++) stone(at, 0.3 + i * 0.06);
    cymbal(1.1, 1.1, 0.1);
    cymbal(4.2, 1.15, 0.2);
    roar(output, 150, 2400, 5, 1.8, 0.24, 0.6);
    shhh(5.9, 0.18);
  },
  // Fallen in the deep: the organ sinks, the throats with it, the shawm plays the lullaby to sleep, and they hush.
  deepover: () => {
    gong(55, 0, 6, 0.22);
    stone(0, 1.1);
    for (const [at, long, chord] of [[0, 1.5, CAVE_AM], [1.5, 1.5, CAVE_BB], [3, 3.2, CAVE_AM]] as const) {
      organ(chord[0]!, at, long + 0.3, 0.13);
      for (const f of chord.slice(1)) throats(f, at, long + 0.5, 0.1);
    }
    for (const [f, at, long] of [[440, 0.4, 0.8], [392, 1.2, 0.4], [349.2, 1.6, 0.9], [329.6, 2.5, 0.5], [220, 3, 2]] as const) shawm(f, at, long, 0.09);
    for (const at of [1.5, 3]) stone(at, 0.55);
    glass(880, 3.1, 2.5, 0.06);
    for (let i = 0; i < 5; i++) drip(3.6 + i * 0.45, 0.07);
    shhh(4.4, 0.16);
  },
  // The Shepherd is beaten: his tune once more, slow and at last in the major, and the little bells go quiet.
  deeptriumph: () => {
    const step = 0.27;
    const bars: [chord: number[], tune: [number, number, number][]][] = [
      [[110, 220, 261.6, 329.6], [[0, 440, 3], [3, 523.3, 1], [4, 493.9, 2]]],
      [[87.3, 174.6, 220, 261.6], [[0, 440, 3], [3, 698.5, 3]]],
      [[98, 196, 246.9, 293.7], [[0, 587.3, 1], [1, 659.3, 2], [3, 587.3, 3]]],
    ];
    bars.forEach(([chord, tune], n) => {
      const at = n * step * 6;
      for (const [when, f, long] of tune) {
        chime(f * 2, at + when * step, 0.14);
        croon(f / 2, at + when * step, long * step, 0.08);
      }
      for (const f of chord.slice(1)) { shimmer(f, step * 7, 0.08, at); sing(f * 2, at, step * 6.3, 0.04) };
      dread(output, chord[0]! / 2, at, step * 6.3, 0.13, 420, 0.3, 4);
    });
    const end = 18 * step;
    for (const [i, f] of [440, 554.4, 659.3, 880].entries()) chime(f * 2, end + i * 0.16, 0.14);
    for (const f of [220, 277.2, 329.6]) { hymn(f, end, 3.2, 0.09); shimmer(f, 3.4, 0.09, end) };
    bell(220, end, 0.2, 3.2);
    for (let i = 0; i < 6; i++) drip(end + 0.8 + i * 0.4, 0.05);
  },
  // Fallen in the ossuary: the knell, a choir sinking step by step, and from somewhere the Bellwarden's giggle.
  gameover: () => {
    for (const [at, f] of [[0, 73.4], [1.4, 69.3], [2.8, 55]] as const) { bell(f, at, 0.3, 3); boom(at, 0.9) };
    for (const [at, long, chord] of [[0, 1.6, [146.8, 174.6, 220]], [1.4, 1.6, [138.6, 164.8, 207.7]], [2.8, 3, [110, 130.8, 164.8]]] as const) {
      for (const f of chord) { hymn(f, at, long, 0.11); sing(f * 2, at, long, 0.05) }
      bow(chord[0]! / 2, at, long + 0.2, 0.1, 700);
    }
    for (const [f, at, long] of [[440, 0, 1.4], [415.3, 1.4, 1.4], [329.6, 2.8, 2.6]] as const) bow(f, at, long, 0.07, 2200);
    dread(output, 36.7, 0, 6, 0.2, 320, 0.3, 5);
    laugh(4.3, 0, true, 0.35);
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
  // The Plague Shepherd: a little bell and his lullaby, hummed alone; then a second voice a little off; then a choir.
  shepherd: () => {
    bell(784, 0, 0.3, 2.4);
    bell(784, 0.9, 0.18, 2);
    bell(784, 2.6, 0.14, 2);
    lull(SHEPHERD_SONG.arrive, 0.2);
  },
  shepherd1: () => {
    rumble(0, 2.5, 0.25);
    lull(SHEPHERD_SONG.change, 0.18);
    lull(SHEPHERD_SONG.change + 0.12, 0.14, 8, 1.035);
    bell(740, 0.2, 0.2, 2);
  },
  shepherd2: () => {
    rumble(0, 4, 0.5);
    const from = SHEPHERD_SONG.change;
    lull(from, 0.18);
    lull(from, 0.13, 8, 1.19);
    lull(from + 0.08, 0.13, 8, 1.5);
    lull(from, 0.2, 8, 1, 0.25);
    lull(from + 0.15, 0.1, 8, 1.04, 1);
    for (const at of [0.2, 1.4, 2.6, 3.8]) bell(196, at, 0.25, 2);
  },
  shush: () => shhh(0.25, 0.4),
  // Swarm, Bile Flood and Black Harvest as they come down.
  surge0: () => {
    for (let i = 0; i < 16; i++) tone('sawtooth', 190 + Math.random() * 130, 160 + Math.random() * 160, 0.16, 0.09, i * 0.045);
    noise('bandpass', 3000, 0.6, 0.25, 0.1);
  },
  surge1: () => {
    roar(output, 2000, 200, 0, 0.9, 0.5, 0.05);
    squelch(0.2, 0.4);
    noise('highpass', 4000, 0.9, 0.2, 0.3);
  },
  surge2: () => {
    roar(output, 400, 5000, 0, 0.35, 0.3, 0.3);
    impact(output, 0.3, 0.8);
    bell(98, 0.3, 0.45, 2);
    dread(output, 41, 0.3, 1.4, 0.35, 320, 0.1, 6);
  },
  shepherdidle: () => {
    // No humming between their blows: it would clash with the fight's music.
    if (Math.random() < 0.5) { bell(784, 0, 0.1, 1.2); bell(784, 0.45, 0.07, 1); } else { dread(output, 52, 0, 1.4, 0.25, 500, 0.4, 7); squelch(0.6, 0.18); }
  },
  shepherdattack: () => {
    roar(output, 3000, 300, 0, 0.35, 0.35, 0.02);
    bell(392, 0.15, 0.14, 0.6);
    impact(output, 0.18, 0.4);
  },
  // His song breaks off note by note, and the little bell falls.
  shepherddie: () => {
    lull(0, 0.2, 4);
    lull(2, 0.15, 3, 0.94);
    wail(1.6, [330, 260, 60], 2.6, 0.12);
    rumble(0.5, 3.2, 0.5);
    for (const [at, f] of [[3.4, 784], [3.75, 659], [4.2, 523]] as const) bell(f, at, 0.22, 1.4);
    impact(output, 3.3, 0.8);
  },
  // The deep's monsters: brute, crawler, priest and mother, as each rises, strikes, waits and falls.
  dcry0: () => { dread(output, 58, 0, 1.2, 0.45, 600, 0.2, 11); hiss(0.6, 1800, 500, 0.9, 0.2); squelch(0.2, 0.3); },
  dcry1: () => { for (let i = 0; i < 12; i++) noise('bandpass', 2600 + Math.random() * 1800, 0.035, 0.32, i * 0.05); wail(0.35, [600, 1300, 300], 0.9, 0.12); },
  dcry2: () => { wail(0, [300, 360, 250], 1.6, 0.12); wail(0.2, [318, 381, 266], 1.4, 0.1); bell(415, 0.1, 0.12, 1.2); },
  dcry3: () => { wail(0, [500, 1100, 260], 1.3, 0.14); for (let i = 0; i < 14; i++) tone('sine', 900 + Math.random() * 900, 1600, 0.05, 0.08, 0.5 + i * 0.06); },
  dattack0: () => { tone('sine', 110, 34, 0.35, 0.6); squelch(0.02, 0.4); noise('lowpass', 600, 0.25, 0.4); },
  dattack1: () => { for (const at of [0, 0.14]) { noise('highpass', 3000, 0.05, 0.45, at); tone('sawtooth', 500, 120, 0.1, 0.22, at); } },
  dattack2: () => { wail(0, [700, 500, 200], 0.4, 0.09); shimmer(311, 0.6, 0.18); shimmer(329.6, 0.6, 0.18, 0.04); },
  dattack3: () => { squelch(0, 0.35); for (let i = 0; i < 9; i++) noise('bandpass', 3500, 0.025, 0.25, 0.1 + i * 0.03); },
  didle0: () => { dread(output, 52, 0, 0.9, 0.28, 500, 0.3, 8); if (Math.random() < 0.6) squelch(0.4, 0.15); },
  didle1: () => { for (let i = 0; i < 8; i++) noise('highpass', 2800, 0.025, 0.24, i * 0.07 + Math.random() * 0.04); if (Math.random() < 0.5) hiss(0.5, 4000, 1500, 0.4, 0.14); },
  didle2: () => { wail(0, [240, 270, 220], 1.2, 0.05); if (Math.random() < 0.5) bell(415, 0.5, 0.06, 0.8); },
  didle3: () => { for (let i = 0; i < 6; i++) tone('sine', 700 + Math.random() * 800, 1300, 0.05, 0.08, i * 0.11); squelch(0.3, 0.14); },
  ddie0: () => { dread(output, 60, 0, 1.3, 0.4, 600, 0.05, 9); squelch(0.7, 0.4); impact(output, 0.9, 0.55); roar(output, 1800, 300, 1, 0.8, 0.2, 0.1); },
  ddie1: () => { wail(0, [1100, 800, 120], 1.1, 0.14); for (let i = 0; i < 18; i++) noise('bandpass', 2000 + Math.random() * 2000, 0.035, 0.25, 0.4 + i * 0.05); },
  ddie2: () => { wail(0, [360, 300, 70], 2, 0.14); bell(415, 0.6, 0.14, 1); bell(207, 1.1, 0.16, 1.4); },
  ddie3: () => { wail(0, [900, 1400, 180], 1.6, 0.14); squelch(0.8, 0.4); for (let i = 0; i < 20; i++) tone('sine', 800 + Math.random() * 1200, 500, 0.05, 0.07, 0.9 + i * 0.045); },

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
  // The Jailer's blows, each stroke on the moment its picture strikes (see `sentence` in gfx/raid/ossuary.ts).
  // Shackle: the jaws snap shut, then the lock drops on them.
  sentence0: () => {
    chain(0, 0.25, 0.2, 14);
    lock(0.19, 0.5);
    impact(output, 0.26, 0.4);
    hiss(0.3, 4000, 600, 0.17, 0.2);
    lock(0.4, 0.55);
    impact(output, 0.47, 0.45);
    anvil(0.47, 0.12, 0.8);
  },
  // Falling Chains: five weights, one after another.
  sentence1: () => {
    hiss(0, 5000, 300, 0.6, 0.22);
    chain(0, 0.55, 0.16, 30);
    [0.24, 0.33, 0.42, 0.51, 0.6].forEach((at, i) => {
      impact(output, at, 0.32);
      anvil(at, 0.09, 0.7 + i * 0.08);
    });
  },
  // Final Sentence: the cage crashes down, chains cross it, the lock shuts and he speaks.
  sentence2: () => {
    hiss(0, 3000, 200, 0.32, 0.25);
    impact(output, 0.32, 0.7);
    anvil(0.32, 0.2, 0.6);
    chain(0.5, 0.28, 0.14, 12);
    lock(0.71, 0.55);
    bell(82.4, 0.78, 0.45, 2.4);
    anvil(0.78, 0.3, 0.5);
    impact(output, 0.78, 0.9);
    judge(0.86, 41, 1.4, 0.35);
  },
  // Portal Rend: the world is torn open, and hands come out of it.
  sentence3: () => {
    for (const f of [185, 233.1, 370]) rift(f, 0, 1.5, 0.13);
    roar(output, 80, 8000, 0, 0.28, 0.35, 0.24);
    impact(output, 0.26, 0.8);
    for (let i = 0; i < 14; i++) glass(1200 + Math.random() * 3000, 0.26 + Math.random() * 0.3, 0.5, 0.07);
    for (const at of [0.46, 0.53, 0.6]) noise('bandpass', 700, 0.14, 0.45, at);
    impact(output, 0.52, 0.45);
  },
  // The same four, turned aside: the jaws burst on the ward.
  turned0: () => {
    chain(0, 0.25, 0.14, 12);
    anvil(0.26, 0.26, 1.5);
    impact(output, 0.26, 0.4);
    noise('highpass', 2500, 0.3, 0.35, 0.26);
    chain(0.3, 0.55, 0.17, 20);
    shimmer(988, 0.9, 0.08, 0.27);
  },
  // One stroke goes through all the chains, and the weights drop.
  turned1: () => {
    chain(0, 0.42, 0.13, 20);
    hiss(0.4, 600, 9000, 0.12, 0.35);
    anvil(0.47, 0.24, 1.7);
    chain(0.48, 0.7, 0.17, 28);
    impact(output, 0.47, 0.3);
    for (const at of [1, 1.09, 1.17]) impact(output, at, 0.14);
  },
  // The cage comes down, and is cloven in two.
  turned2: () => {
    hiss(0, 3000, 200, 0.32, 0.2);
    impact(output, 0.32, 0.55);
    hiss(0.42, 500, 9000, 0.12, 0.38);
    anvil(0.52, 0.3, 1.33);
    lock(0.54, 0.4);
    chain(0.6, 0.65, 0.12, 18);
    bell(392, 0.52, 0.2, 1.6);
    impact(output, 1.25, 0.3);
  },
  // The wound opens, two strokes cross it, and it slams shut.
  turned3: () => {
    for (const f of [185, 370]) rift(f, 0, 0.85, 0.12);
    roar(output, 80, 6000, 0, 0.28, 0.25, 0.24);
    impact(output, 0.26, 0.35);
    for (const [at, pitch] of [[0.6, 1.5], [0.69, 1.78]] as const) {
      hiss(at - 0.05, 600, 9000, 0.1, 0.32);
      anvil(at, 0.18, pitch);
    }
    roar(output, 5000, 80, 0.64, 0.26, 0.35, 0.2);
    impact(output, 0.88, 0.85);
    anvil(0.88, 0.3, 0.67);
    shimmer(659, 1.2, 0.08, 0.9);
    shimmer(988, 1.2, 0.07, 0.9);
  },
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
  // Sage catches in the fire: it crackles and hisses, and something lets go with a rising sigh.
  cleanse: () => {
    noise('highpass', 2600, 0.7, 0.16);
    for (let i = 0; i < 9; i++) noise('bandpass', 1800 + i * 230, 0.03, 0.25, i * 0.07);
    for (const [at, pitch] of [[0.35, 520], [0.5, 660], [0.65, 880]] as const) tone('sine', pitch, pitch * 1.06, 0.7, 0.07, at);
  },
  // A long coat is thrown open, and everything hung inside it clinks together.
  coat: () => {
    noise('bandpass', 500, 0.22, 0.5);
    noise('bandpass', 1100, 0.14, 0.3, 0.06);
    for (const [at, pitch] of [[0.16, 2100], [0.22, 1650], [0.27, 2600], [0.36, 1850], [0.47, 2350]] as const) tone('triangle', pitch, pitch * 0.98, 0.12, 0.09, at);
  },
  // A bottle is tipped on its shelf: the glass clicks against the wood, and what is in it sloshes and bubbles.
  slosh: () => {
    tone('sine', 2300, 2240, 0.09, 0.12);
    noise('lowpass', 700, 0.16, 0.2, 0.02);
    for (const [at, from] of [[0.04, 340], [0.11, 460], [0.17, 390], [0.24, 520]] as const) tone('sine', from, from * 1.9, 0.055, 0.2, at);
  },
};

export type Sound = keyof typeof SOUNDS;

/** Sounds only a raid makes, by their channel. */
const RAID_MUSIC: readonly Sound[] = ['theme', 'triumph', 'deeptheme', 'deeptriumph', 'gameover', 'deepover', 'abysstheme', 'abysstriumph', 'abyssover'];
const RAID_EFFECTS: readonly Sound[] = ['steps', 'rest', 'creak', 'thud', 'coat', 'slosh', 'cleanse', 'gate', 'chainkey', 'forge', 'portalopen'];
const RAID_COMBAT = /^(bellwarden|phase\d|keeper\w+|shepherd\w*|shush|surge\d|[ad]?(cry|die|attack|idle)\d|jailer\w*|horror\w+|chain(on|break)|wrench|smite\d|sentence\d|turned\d|gloat\d|parry|balk|tolls|toll)$/;
/** Sounds of fighting that the tower and a raid share: in a raid they are the raid's. */
const SHARED: readonly Sound[] = ['hit', 'crit', 'miss', 'hurt', 'heal', 'arrive', 'overlord', 'boss'];
let raiding = false;
/** Told by the raid screen while it is shown. */
export const setRaiding = (on: boolean): void => void (raiding = on);

function channelOf(sound: Sound): Channel {
  if (sound.startsWith('relic')) return 'loot';
  if (sound === 'death') return 'death';
  if (RAID_MUSIC.includes(sound)) return 'raidmusic';
  if (RAID_EFFECTS.includes(sound)) return 'raidfx';
  if (RAID_COMBAT.test(sound) || (raiding && SHARED.includes(sound))) return 'raidcombat';
  return sound === 'buy' || sound === 'sell' || sound === 'learn' || sound === 'level' ? 'ui' : 'combat';
}

/** How much louder than they are written the voices of the raid sound, to carry over the fighting. */
const LIFT: Partial<Record<Sound, number>> = {
  cry0: 2.4, cry1: 2.4, cry2: 2.2, cry3: 2.2, die0: 2.4, die1: 2.4, die2: 2.2, die3: 2.2,
  attack0: 2.4, attack1: 2.8, attack2: 2.2, attack3: 2.2, idle0: 3, idle1: 3.6, idle2: 2.8, idle3: 2.8,
  dcry0: 2.2, dcry1: 2.4, dcry2: 2.4, dcry3: 2.4, ddie0: 2.2, ddie1: 2.4, ddie2: 2.4, ddie3: 2.4,
  dattack0: 1.8, dattack1: 2.4, dattack2: 2.4, dattack3: 2.4, didle0: 2.8, didle1: 3, didle2: 3, didle3: 3,
  shepherd: 1.6, shepherd1: 1.4, shepherd2: 1.2, shush: 2, surge0: 2.2, surge1: 1.4, surge2: 1.2, shepherdidle: 2, shepherdattack: 1.3, shepherddie: 2,
  bellwarden: 1, phase1: 0.75, phase2: 0.65, keeperidle: 1.9, keeperattack: 1.2, keeperdie: 3, triumph: 3.4, theme: 2.2, deeptriumph: 3.4, deeptheme: 2.2, gameover: 2.6, deepover: 2.2, parry: 2.2, balk: 2.4, smite0: 1.6, smite1: 2.2, smite2: 1.5,
  jailer: 1.3, jailer2: 1.2, jailer3: 1, jailer4: 0.9, jailerroar: 1.2, horrorshift: 1.2, horrorroar: 1.8, horroridle: 3, horrorattack: 1.6, horrordie: 2, jaileridle: 2, jailerattack: 1.4, jailerdie: 1.6, chainon: 1.6, wrench: 4, chainbreak: 1.5, chainkey: 1.6, forge: 1.5, portalopen: 1.4, acry0: 1.8, aattack0: 1.8, aidle0: 2.6, adie0: 1.8, acry1: 1.8, aattack1: 1.8, aidle1: 4.5, adie1: 2.8, acry2: 3.2, aattack2: 1.8, aidle2: 6, adie2: 2.8, acry3: 1.8, aattack3: 1.8, aidle3: 4.5, adie3: 1.8, abysstheme: 2.2, abysstriumph: 2.5, abyssover: 1.9,
  sentence0: 1.8, sentence1: 1.8, sentence2: 1, sentence3: 1.8, turned0: 1.8, turned1: 1.8, turned2: 1.8, turned3: 1.8,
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
 * The way of a warning: past the combat channel and louder than it, so that it cuts through the music and the fight
 * without anything having to step back. It keeps to the volume set for combat.
 */
function warning(): GainNode {
  if (!alarm) {
    const into = context!.createGain();
    into.gain.value = 7;
    const limit = context!.createDynamicsCompressor();
    limit.threshold.value = -10;
    limit.ratio.value = 14;
    const level = context!.createGain();
    into.connect(limit).connect(level).connect(master);
    alarm = { into, level };
  }
  alarm.level.gain.value = gainOf(volumes.raidcombat);
  return alarm.into;
}

let ringing: GainNode | undefined;

/**
 * A gatekeeper's blow told ahead as a rhythm: a sharp stroke to look up, then one on each moment to press. The three
 * blows sound apart: bells, knocks from below the ground, and the deep knell.
 */
export function ringBlow(kind: number, beats: readonly number[]): void {
  if (!enabled.raidcombat || document.hidden || context?.state !== 'running') return;
  ringing = context.createGain();
  ringing.connect(warning());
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

/** A monster draws back for its special attack: a sharp sting of steel, then a tick on each moment to press. */
export function warnBlow(beats: readonly number[]): void {
  if (!enabled.raidcombat || document.hidden || context?.state !== 'running') return;
  ringing = context.createGain();
  ringing.connect(warning());
  output = ringing;
  tone('sawtooth', 320, 960, 0.16, 0.22);
  noise('highpass', 2500, 0.12, 0.35);
  for (const at of beats) {
    noise('highpass', 3200, 0.04, 0.45, at);
    tone('triangle', 660, 620, 0.14, 0.4, at);
  }
}

/**
 * The Jailer's blow told ahead as it is to be answered: iron to look up, a stroke on the anvil for each tap, two for a
 * double, and for a hold a chain that winds tighter from the moment to take the key up to the moment to let it go.
 */
export function announceBlow(kind: number, beats: readonly number[], holds: readonly number[]): void {
  if (!enabled.raidcombat || document.hidden || context?.state !== 'running') return;
  ringing = context.createGain();
  // The anvil is loud by itself: held back, so that it does not crackle.
  ringing.gain.value = 0.5;
  ringing.connect(warning());
  output = ringing;
  const pitch = [1, 1.33, 0.67, 1.78][kind]!;
  lock(0, 0.3);
  anvil(0, 0.07, pitch);
  beats.forEach((at, i) => {
    const before = beats[i - 1] ?? 0.15;
    if (holds.includes(i)) {
      const long = Math.max(0.2, at - before - 0.05);
      lock(before, 0.25);
      strain(before + 0.05, long, 0.06, [110, 90, 60, 150][kind]!, [330, 300, 260, 500][kind]!);
      for (let t = before + 0.2; t < at - 0.15; t += 0.2) link(t, 0.1);
      anvil(at, 0.28, pitch);
      wardrum(at, 0.9);
    } else {
      // The second stroke of a double rings higher.
      const second = i > 0 && at - before <= 0.3;
      noise('highpass', 3200, 0.04, 0.35, at);
      anvil(at, 0.17, pitch * (second ? 1.19 : 1));
      wardrum(at, 0.6);
    }
    if (kind === 2 && i === beats.length - 1) bell(98, at, 0.4, 1.4);
  });
}

/** The answer is lost: what was still to ring stays silent. */
export function hushBlow(): void {
  if (!ringing) return;
  ringing.gain.setTargetAtTime(0, context!.currentTime, 0.02);
  ringing = undefined;
}

let vista: GainNode | undefined;

/**
 * The theme of the first area, as it is first seen: wind over dead ground, a far bell, a choir that rises out of it, a
 * lonely pipe, and the knell of what waits at the gate.
 */
export function playVista(raid = 0): void {
  if (!enabled.raidmusic || document.hidden || context?.state !== 'running') return;
  hushVista();
  vista = context.createGain();
  vista.connect(lifted('raidmusic', 2));
  output = vista;
  if (raid === 2) return abyssArrival(vista);
  // The deep: drips, the cave breathing, voices far below, his bell, and his lullaby in a music box and then hummed.
  if (raid === 1) {
    dread(output, 41, 0, 10.5, 0.12, 280, 2.5, 4);
    roar(output, 160, 380, 0, 6, 0.08, 2.5);
    for (let i = 0; i < 9; i++) drip(0.6 + i * 1.1 + Math.random() * 0.6, 0.06);
    bell(784, 0.6, 0.2, 2.6);
    for (const [at, long, chord] of [[0.8, 3.4, [110, 220, 261.6, 329.6]], [4.2, 2.6, [87.3, 174.6, 220, 261.6]], [6.8, 3.6, [82.4, 164.8, 207.7, 246.9]]] as const) {
      for (const f of chord.slice(1)) { sing(f, at, long + 0.4, 0.05); shimmer(f, long + 0.6, 0.06, at) };
    }
    ;[[440, 1.2], [523.3, 1.9], [493.9, 2.15], [440, 2.6], [329.6, 3.3]].forEach(([f, at]) => chime(f! * 2, at!, 0.09));
    lull(3.8, 0.12);
    lull(5.6, 0.06, 5, 1.02, 1);
    bell(392, 9, 0.2, 2.5);
    return;
  }
  // Wind, and the ground that never quite rests.
  roar(output, 250, 600, 0, 6, 0.09, 2.5);
  roar(output, 500, 200, 5, 6, 0.07, 2);
  dread(output, 36.7, 0, 10.5, 0.17, 300, 2.5, 5);
  // Far off, then nearer: the bells of the Bellwarden.
  bell(146.8, 0.2, 0.2, 3);
  bell(146.8, 2.6, 0.26, 3);
  // The dead sing: D minor, a shadow of a half step, and back.
  for (const [at, long, chord] of [[1.2, 3, [146.8, 220, 293.7, 349.2]], [4.1, 2.4, [116.5, 174.6, 233.1, 293.7]], [6.4, 1.8, [155.6, 233.1, 311.1, 392]], [8.1, 3, [146.8, 220, 293.7, 440]]] as const) {
    for (const f of chord) sing(f, at, long + 0.3, 0.09);
    for (const f of chord.slice(0, 3)) shimmer(f, long + 0.6, 0.06, at);
  }
  // Over it one pipe, and a harp that steps toward the gate.
  for (const [at, f, long] of [[2.2, 440, 0.8], [3, 587.3, 0.5], [3.5, 523.3, 0.5], [4, 466.2, 1.2], [5.3, 349.2, 0.6], [5.9, 392, 0.5], [6.4, 622.3, 1.1], [7.5, 587.3, 0.6], [8.1, 440, 2.4]] as const) pipe(f, at, long + 0.1, 0.19);
  [146.8, 220, 293.7, 349.2, 440, 349.2, 293.7, 220].forEach((f, i) => {
    for (const from of [1.4, 5]) tone('triangle', f * 2, f * 2, 0.8, 0.075, from + i * 0.42);
  });
  // Green lights flit, something cries out, and the knell.
  for (let i = 0; i < 9; i++) tone('sine', [1174.7, 1396.9, 1760][i % 3]!, [1174.7, 1396.9, 1760][i % 3]!, 0.4, 0.025, 3.4 + i * 0.63);
  wail(6.8, [420, 640, 330], 2.2, 0.03);
  impact(output, 8.1, 0.55);
  bell(73.4, 8.1, 0.5, 3.4);
  bell(146.8, 8.15, 0.25, 3);
}

/** Moving on: the theme dies away. */
export function hushVista(): void {
  if (!vista) return;
  vista.gain.setTargetAtTime(0, context!.currentTime, 0.2);
  vista = undefined;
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
