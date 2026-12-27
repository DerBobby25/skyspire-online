// The painter without a graphics card. It is only asked for still pictures, so it need not be quick.
import type { Painter } from './scene';

export function flatPainter(canvas: HTMLCanvasElement): Painter {
  const context = canvas.getContext('2d')!;
  return {
    paint(sprites, width, height, ratio) {
      const w = Math.round(width * ratio), h = Math.round(height * ratio);
      if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, w, h);
      for (const { image, x, y, w: wide, h: high, from, tile, smooth, alpha = 1, angle, hue, flip, clip } of sprites) {
        context.save();
        context.scale(ratio, ratio);
        context.globalAlpha = alpha;
        context.imageSmoothingEnabled = !!smooth;
        if (hue) context.filter = `hue-rotate(${hue}rad)`;
        if (clip) {
          context.beginPath();
          for (let i = 0; i < clip.length; i += 2) context[i ? 'lineTo' : 'moveTo'](clip[i]!, clip[i + 1]!);
          context.clip();
        }
        if (angle) {
          context.translate(x + wide / 2, y + high / 2);
          context.rotate(angle);
          context.translate(-x - wide / 2, -y - high / 2);
        }
        if (flip) {
          context.translate(x * 2 + wide, 0);
          context.scale(-1, 1);
        }
        const [sx, sy, sw, sh] = from ?? [0, 0, image.width, image.height];
        if (tile) {
          const pattern = context.createPattern(image, 'repeat')!;
          context.translate(x, y);
          context.scale(wide / sw, high / sh);
          context.translate(-sx, -sy);
          context.fillStyle = pattern;
          context.fillRect(sx, sy, sw, sh);
        } else context.drawImage(image, sx, sy, sw, sh, x, y, wide, high);
        context.restore();
      }
    },
    destroy() {},
  };
}
