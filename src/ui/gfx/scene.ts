// A scene is a list of pictures with their places, painted in order. It is described once; either of two painters
// draws it, so every graphic of the game is only ever built in one way.

export type Picture = HTMLImageElement | HTMLCanvasElement;

export type Sprite = {
  image: Picture;
  /** Counted up when a picture the game paints is painted anew. */
  version?: number;
  /** Where it goes, in CSS pixels of the canvas. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** The part of the picture that is shown, in its own pixels: [left, top, width, height]. All of it if not given. */
  from?: readonly [number, number, number, number];
  /** The picture is repeated where `from` reaches beyond it. */
  tile?: boolean;
  /** Smooth edges when scaled. Pixel art is left hard. */
  smooth?: boolean;
  alpha?: number;
  /** Mirrored from left to right. */
  flip?: boolean;
  /** Turned about its middle, in radians. */
  angle?: number;
  /** Colours turned about the grey axis, in radians. */
  hue?: number;
  /** Only what lies within this convex outline is shown: x and y in turn, in the canvas's pixels. */
  clip?: readonly number[];
};

export type Painter = {
  /** `width` and `height` are the canvas's size in CSS pixels, `ratio` the screen's pixels to each of those. */
  paint(sprites: readonly Sprite[], width: number, height: number, ratio: number): void;
  destroy(): void;
};
