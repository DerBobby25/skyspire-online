/**
 * Remembers what a curve gives for a whole number, such as a floor or a level. The stamp names the numbers the curve
 * is made of, so changing one of them starts over.
 */
export function memo<T>(stamp: () => number, curve: (at: number) => T): (at: number) => T {
  let made = NaN;
  let known = new Map<number, T>();
  return (at) => {
    const now = stamp();
    if (now !== made) {
      made = now;
      known = new Map();
    }
    let value = known.get(at);
    if (value === undefined) known.set(at, (value = curve(at)));
    return value;
  };
}
