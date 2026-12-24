/** Short effects synthesized with Web Audio, so there are no audio files. */

const KEY = 'skyspire-sound';
const VOLUME = 0.25;

let context: AudioContext | undefined;
let master: GainNode;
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
const lastPlayed: Partial<Record<Sound, number>> = {};

export const soundSettings = () => ({ ...enabled });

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
  target.connect(gain).connect(master);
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
  gain.connect(master);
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

/** A note that holds its volume before it fades, for music rather than effects. */
function hold(type: OscillatorType, frequency: number, length: number, volume: number, delay: number): void {
  const osc = context!.createOscillator();
  const gain = context!.createGain();
  const start = context!.currentTime + delay;
  osc.type = type;
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(0.001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.05);
  gain.gain.setValueAtTime(volume, start + length - Math.min(0.3, length / 2));
  gain.gain.exponentialRampToValueAtTime(0.001, start + length);
  osc.connect(gain).connect(master);
  osc.start(start);
  osc.stop(start + length);
}

const SOUNDS = {
  hit: () => {
    noise('bandpass', 1800, 0.07, 0.5);
    tone('triangle', 220, 90, 0.08, 0.35);
  },
  crit: () => {
    noise('highpass', 2500, 0.15, 0.6);
    tone('square', 520, 110, 0.18, 0.3);
    tone('sine', 1500, 1200, 0.2, 0.2);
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
  boss: () => notes([523, 659, 784, 1047], 0.1, 'square', 0.2),
  // The shockwave of a summit boss: an otherworldly chord that swells past and echoes away.
  wave: () => {
    const chord = [220, 659.3, 987.8, 1318.5];
    chord.forEach((f, i) => shimmer(f, 1.2, i === 0 ? 0.5 : 0.28 / i ** 0.5, i * 0.05));
    // Two fading echoes give it space.
    for (const [delay, volume] of [[0.28, 0.1], [0.52, 0.05]] as const) {
      shimmer(1318.5, 0.8, volume, delay);
      shimmer(1975.5, 0.8, volume * 0.6, delay + 0.04);
    }
  },
  // A summit boss arrives: five seconds of dark fanfare in D minor.
  summit: () => {
    // The gate grinds open.
    noise('lowpass', 180, 1.6, 0.9);
    tone('sine', 70, 26, 1.5, 0.8);
    // War drums, closing in before the last chord.
    for (const at of [0.2, 0.8, 1.4, 2, 2.6, 3, 3.3, 3.5]) {
      tone('sine', 130, 40, 0.35, 0.8, at);
      noise('lowpass', 420, 0.2, 0.5, at);
    }
    // The bass walks D, B flat, C and comes home to D.
    for (const [f, at, length] of [[73.4, 0.2, 1.25], [58.3, 1.4, 1.25], [65.4, 2.6, 1.15], [73.4, 3.7, 1.5]] as const) {
      hold('sawtooth', f, length, 0.16, at);
      hold('square', f * 2, length, 0.07, at);
    }
    // Horns carry the melody.
    for (const [f, at, length] of [
      [293.7, 0.2, 0.55], [349.2, 0.8, 0.55], [440, 1.4, 0.85], [466.2, 2.3, 0.45],
      [392, 2.75, 0.45], [523.3, 3.2, 0.5], [587.3, 3.7, 1.5],
    ] as const) {
      hold('sawtooth', f, length, 0.14, at);
      hold('triangle', f * 1.005, length, 0.22, at);
    }
    // The final chord, with bells and a cymbal.
    for (const f of [293.7, 349.2, 440]) hold('triangle', f, 1.5, 0.15, 3.7);
    for (const [f, volume] of [[1174.7, 0.14], [1760, 0.08], [2349.3, 0.05]] as const) tone('sine', f, f * 0.998, 1.5, volume, 3.7);
    noise('highpass', 5000, 1.4, 0.3, 3.7);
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

export function play(sound: Sound): void {
  if (!enabled[channelOf(sound)] || document.hidden || context?.state !== 'running') return;
  // Several events in the same instant would only add up to a loud click.
  const now = performance.now();
  if (now - (lastPlayed[sound] ?? -1000) < 60) return;
  lastPlayed[sound] = now;
  SOUNDS[sound]();
}
