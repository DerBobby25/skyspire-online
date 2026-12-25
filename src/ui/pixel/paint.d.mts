export type Ramp = number[][];
export function ramp(...colors: string[]): Ramp;
export function noise(x: number, y: number, seed?: number): number;

export interface PaintOptions {
  flat?: number;
  tex?: number;
  grain?: number;
  seed?: number;
  bias?: number;
  alpha?: number;
  edge?: boolean;
  round?: number;
  angle?: number;
}

export class Canvas {
  constructor(w: number, h: number, pad?: number);
  readonly pad: number;
  readonly w: number;
  readonly h: number;
  readonly px: Uint8Array;
  set(x: number, y: number, rgb: number[], alpha?: number): void;
  dot(x: number, y: number, color: string): void;
  ellipse(cx: number, cy: number, rx: number, ry: number, colors: Ramp, opts?: PaintOptions): void;
  tube(points: [number, number][], r0: number, r1: number, colors: Ramp, opts?: PaintOptions): void;
  poly(points: [number, number][], colors: Ramp, opts?: PaintOptions): void;
  line(x0: number, y0: number, x1: number, y1: number, color: string, alpha?: number): void;
  glow(cx: number, cy: number, r: number, color: string, strength?: number): void;
}
