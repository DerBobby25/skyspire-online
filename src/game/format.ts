import Decimal from 'break_infinity.js';

const SUFFIXES = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];

/** Like `format`, but keeps one decimal for small values such as rates. */
export const formatRate = (value: Decimal): string =>
  value.lt(10) && !value.eq(value.floor()) ? value.toNumber().toFixed(1) : format(value);

/** Points such as evasion: at most one decimal. */
export const formatStat = (value: number): string =>
  value < 1000 ? String(Math.round(value * 10) / 10) : format(value);

export function format(value: Decimal | number): string {
  const d = new Decimal(value);
  if (d.lt(1000)) return String(Math.floor(d.toNumber()));
  let group = Math.floor(d.exponent / 3);
  let scaled = d.mantissa * 10 ** (d.exponent % 3);
  // 999.999K would round to "1000K"; show it as 1.00M.
  if (scaled >= 999.5) {
    scaled /= 1000;
    group += 1;
  }
  const suffix = SUFFIXES[group];
  if (suffix === undefined) return `${d.mantissa.toFixed(2)}e${d.exponent}`;
  // Set apart so that it reads more easily, by half a space that no line breaks at.
  return `${scaled.toFixed(scaled < 10 ? 2 : scaled < 100 ? 1 : 0)}\u202f${suffix}`;
}

/** Rounded up, so anything still alive never reads as 0 HP. */
export const formatHp = (value: Decimal): string => format(value.max(0).ceil());
