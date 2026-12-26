// Every picture the game has loaded, by its address: fetched once and held on to.

const kept = new Map<string, HTMLImageElement>();

export function fetched(url: string): HTMLImageElement {
  let image = kept.get(url);
  if (!image) {
    image = new Image();
    kept.set(url, image);
    image.src = url;
  }
  return image;
}

/** After a failure, so that it is tried again the next time. */
export const forget = (url: string) => void kept.delete(url);

/** The picture if it has arrived, for painting; otherwise it is on its way. */
export function picture(url: string): HTMLImageElement | null {
  const image = fetched(url);
  return image.complete && image.naturalWidth ? image : null;
}

const painted = new Map<string, HTMLCanvasElement>();

/** A picture the game paints itself, once for each `key`. */
export function paintedOnce(key: string, width: number, height: number, paint: (c: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  let canvas = painted.get(key);
  if (!canvas) {
    painted.set(key, (canvas = Object.assign(document.createElement('canvas'), { width, height })));
    paint(canvas.getContext('2d')!);
  }
  return canvas;
}
