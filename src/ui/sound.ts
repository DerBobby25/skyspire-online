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
  // The shockwave of a summit boss: a heavy blow, then its rush rolling outwards.
  wave: () => {
    tone('sine', 120, 32, 0.6, 0.9);
    tone('sawtooth', 190, 45, 0.3, 0.3);
    noise('lowpass', 320, 0.45, 0.9);
    noise('bandpass', 900, 0.6, 0.35, 0.08);
  },
  // A summit boss arrives: the gate grinds open, a horn swells and a bell tolls over thunder.
  summit: () => {
    noise('lowpass', 180, 2.6, 1);
    tone('sine', 70, 26, 2.4, 0.9);
    for (const [f, delay] of [[98, 0.25], [147, 0.3], [196, 0.35]] as const) {
      tone('sawtooth', f, f * 1.01, 1.9, 0.2, delay);
      tone('square', f / 2, f / 2, 1.9, 0.1, delay);
    }
    for (const at of [1.3, 2.2]) {
      for (const [f, volume] of [[220, 0.4], [523, 0.2], [659, 0.14], [1047, 0.08]] as const) tone('sine', f, f * 0.995, 1.8, volume, at);
    }
    noise('highpass', 3500, 0.5, 0.5, 1.3);
    [392, 466, 587, 784].forEach((f, i) => tone('triangle', f, f, 1.6, 0.18, 1.5 + i * 0.16));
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
