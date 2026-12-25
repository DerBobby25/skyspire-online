import type { Canvas } from './paint.mjs';

/** Small painted pictures of one size, side by side, as an image address. Big loops go through the worker. */
export function toUrl(frames: Canvas[]): string {
  const { w, h } = frames[0]!;
  const element = document.createElement('canvas');
  element.width = w * frames.length;
  element.height = h;
  const context = element.getContext('2d')!;
  frames.forEach((frame, i) => context.putImageData(new ImageData(new Uint8ClampedArray(frame.px), w, h), i * w, 0));
  return element.toDataURL();
}
