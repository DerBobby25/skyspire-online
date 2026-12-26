// Cuts an outline, which may bend inwards, into triangles.

const known = new WeakMap<readonly number[], number[]>();

/** `points` holds x and y in turn and does not cross itself. Returns the corners of the triangles, three by three. */
export function triangles(points: readonly number[]): number[] {
  const found = known.get(points);
  if (found) return found;
  const count = points.length / 2;
  const x = (i: number) => points[i * 2]!, y = (i: number) => points[i * 2 + 1]!;
  /** Twice the area of the triangle, with the sign of the way round it goes. */
  const turn = (a: number, b: number, c: number) => (x(b) - x(a)) * (y(c) - y(a)) - (y(b) - y(a)) * (x(c) - x(a));
  let area = 0;
  for (let i = 0; i < count; i++) area += x(i) * y((i + 1) % count) - x((i + 1) % count) * y(i);
  const way = Math.sign(area);
  const left = Array.from({ length: count }, (_, i) => i);
  const out: number[] = [];
  // Again and again a corner is cut off that points outwards and holds no other corner.
  while (left.length > 2) {
    const ear = left.findIndex((b, i) => {
      const a = left[(i + left.length - 1) % left.length]!, c = left[(i + 1) % left.length]!;
      return turn(a, b, c) * way > 0 && !left.some((p) => p !== a && p !== b && p !== c && turn(a, b, p) * way >= 0 && turn(b, c, p) * way >= 0 && turn(c, a, p) * way >= 0);
    });
    // Only corners in a straight line or on one spot are left.
    const i = Math.max(0, ear);
    if (ear >= 0) out.push(left[(i + left.length - 1) % left.length]!, left[i]!, left[(i + 1) % left.length]!);
    left.splice(i, 1);
  }
  known.set(points, out);
  return out;
}
