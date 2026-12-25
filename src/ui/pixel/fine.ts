// Draws in the coordinates of a 100 by 140 drawing onto a canvas with several pixels to the unit, so that the figure
// keeps its measures while there is room for fine detail.
import { Canvas, type PaintOptions, type Ramp } from './paint.mjs';

export const FINE = 2;
type Points = [number, number][];

export class Fine {
  readonly canvas: Canvas;
  /** Moves everything drawn from here on down by so many units, for breathing. */
  dy = 0;
  /** Makes everything wider and taller about the middle of the ground line, such as a body under a head that
   *  is to stay as large as it is. */
  stretch = { x: 1, y: 1, ground: 0 };

  private x(x: number): number {
    return (50 + (x - 50) * this.stretch.x) * FINE;
  }
  private y(y: number): number {
    const { y: by, ground } = this.stretch;
    return (ground + (y - ground) * by + this.dy) * FINE;
  }

  constructor(pad: number) {
    this.canvas = new Canvas(100 * FINE, 140 * FINE, pad * FINE);
  }

  private options(o: PaintOptions = {}): PaintOptions {
    return { ...o, round: (o.round ?? 4) * FINE, grain: (o.grain ?? 4) * FINE };
  }
  private points(points: Points): Points {
    return points.map(([x, y]) => [this.x(x), this.y(y)]);
  }
  ellipse(x: number, y: number, rx: number, ry: number, colors: Ramp, o?: PaintOptions) {
    this.canvas.ellipse(this.x(x), this.y(y), rx * this.stretch.x * FINE, ry * this.stretch.y * FINE, colors, this.options(o));
  }
  poly(points: Points, colors: Ramp, o?: PaintOptions) {
    this.canvas.poly(this.points(points), colors, this.options(o));
  }
  tube(points: Points, r0: number, r1: number, colors: Ramp, o?: PaintOptions) {
    this.canvas.tube(this.points(points), r0 * FINE, r1 * FINE, colors, this.options(o));
  }
  /** A line `width` fine pixels thick. */
  line(x0: number, y0: number, x1: number, y1: number, color: string, alpha = 255, width = 1) {
    const flat = Math.abs(x1 - x0) >= Math.abs(y1 - y0);
    for (let k = 0; k < width; k++) {
      this.canvas.line(this.x(x0) + (flat ? 0 : k), this.y(y0) + (flat ? k : 0), this.x(x1) + (flat ? 0 : k), this.y(y1) + (flat ? k : 0), color, alpha);
    }
  }
  /** A single fine pixel. */
  dot(x: number, y: number, color: string) {
    this.canvas.dot(this.x(x), this.y(y), color);
  }
  /** A square of one unit. */
  block(x: number, y: number, rgb: number[], alpha = 255) {
    for (let v = 0; v < FINE; v++) for (let u = 0; u < FINE; u++) this.canvas.set(Math.round(this.x(x)) + u, Math.round(this.y(y)) + v, rgb, alpha);
  }
  glow(x: number, y: number, r: number, color: string, strength?: number) {
    this.canvas.glow(this.x(x), this.y(y), r * this.stretch.x * FINE, color, strength);
  }
}
