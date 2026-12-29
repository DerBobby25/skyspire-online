/**
 * The portal's maelstrom about the screen: a rim of purple arms that turns, with motes drawn into it. It is a short loop
 * of small pictures side by side on one sheet, painted once; the scene behind the fight shows one after another. Layers
 * of its own, as large as the screen, cost most of the frame rate.
 */
export const VORTEX = { width: 320, height: 180, frames: 64, columns: 8, seconds: 2.2 };
const SHADES = [[26, 4, 52], [58, 12, 104], [104, 30, 176], [160, 68, 232], [220, 160, 255]] as const;
const MOTES = 40;
/** A fixed scatter, so that the grain is the same at every visit. */
const grain = (x: number, y: number) => (((x * 374761393 + y * 668265263) ^ ((x * y) << 5)) >>> 3) % 97 / 97;

function paint(): ImageData[] {
  const { width, height, frames } = VORTEX;
  const loop = Array.from({ length: frames }, () => new ImageData(width, height));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      // As a circle drawn out to the screen's shape: 1 is the middle of an edge.
      const dx = ((x + 0.5) / width - 0.5) * 2, dy = ((y + 0.5) / height - 0.5) * 2;
      const r = Math.hypot(dx, dy), angle = Math.atan2(dy, dx);
      const near = Math.min(1, (r - 0.62) / 0.68);
      if (near <= 0) continue;
      // Arms wound inward, broken up so that no two look alike.
      const bent = angle * 5 + Math.log(r) * 9 + Math.sin(angle * 3 + r * 7) * 1.3, other = bent * 2 + angle * 5 - r * 11;
      const dither = grain(x, y) - 0.5;
      loop.forEach(({ data }, i) => {
        const turned = (i / frames) * Math.PI * 2;
        const wave = 0.5 + 0.34 * Math.sin(bent + turned) + 0.16 * Math.sin(other - turned);
        const shade = SHADES[Math.max(0, Math.min(4, Math.floor(wave * 5 + dither * 0.9)))]!;
        data.set([...shade, Math.round(Math.min(1, near * (0.3 + wave)) * 7 + dither) * 36], (y * width + x) * 4);
      });
    }
  }
  // The motes set off at the rim and fade on their way in, each once in the loop.
  for (let n = 0; n < MOTES; n++) {
    const angle = n * 2.4, size = 1 + (n % 2);
    loop.forEach(({ data }, i) => {
      const gone = (i / frames + n / MOTES) % 1;
      const reach = 1.25 - 0.45 * gone * gone, bend = angle + gone * 0.5;
      const left = Math.round(width / 2 * (1 + Math.cos(bend) * reach)), top = Math.round(height / 2 * (1 + Math.sin(bend) * reach));
      const alpha = Math.round(Math.sin(gone * Math.PI) * 255);
      for (let y = top; y < top + size; y++) {
        for (let x = left; x < left + size; x++) {
          if (x >= 0 && x < width && y >= 0 && y < height && alpha > data[(y * width + x) * 4 + 3]! / 2) data.set([226, 180, 255, alpha], (y * width + x) * 4);
        }
      }
    });
  }
  return loop;
}

let sheet: HTMLCanvasElement | undefined;
export function vortexSheet(): HTMLCanvasElement {
  if (sheet) return sheet;
  const { width, height, frames, columns } = VORTEX;
  sheet = document.createElement('canvas');
  sheet.width = width * columns;
  sheet.height = height * Math.ceil(frames / columns);
  const context = sheet.getContext('2d')!;
  paint().forEach((picture, i) => context.putImageData(picture, (i % columns) * width, Math.floor(i / columns) * height));
  return sheet;
}

/** The part of the sheet that shows the maelstrom after `seconds`. */
export function vortexFrame(seconds: number): [number, number, number, number] {
  const { width, height, frames, columns, seconds: long } = VORTEX;
  const i = Math.floor((seconds / long) * frames) % frames;
  return [(i % columns) * width, Math.floor(i / columns) * height, width, height];
}
