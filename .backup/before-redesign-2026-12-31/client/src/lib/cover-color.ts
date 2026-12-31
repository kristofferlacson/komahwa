import { useEffect, useState } from 'react';

/**
 * Reads a cover's main colour in the browser. The catalogue names a colour for most of its covers;
 * this fills in the ones it skips, and covers the reader's own titles, which never carry one.
 * It is the same reading the server does in catalog/color.ts, so both give the same answer.
 */

const SAMPLE = { width: 24, height: 36 };
const HUE_BINS = 12;

const known = new Map<string, string | null>();
const inFlight = new Map<string, Promise<string | null>>();

const hex = (value: number) => Math.round(value).toString(16).padStart(2, '0');

/**
 * The strongest hue in the picture, averaged over the pixels that carry it. Near-white, near-black
 * and grey pixels are skipped, because a page-white background says nothing about a cover. A cover
 * with almost no colour falls back to its plain average.
 */
function pick(pixels: Uint8ClampedArray): string {
  const bins = Array.from({ length: HUE_BINS }, () => ({ weight: 0, r: 0, g: 0, b: 0 }));
  const all = { r: 0, g: 0, b: 0 };
  const count = pixels.length / 4;
  let coloured = 0;

  for (let index = 0; index < pixels.length; index += 4) {
    const r = pixels[index]!;
    const g = pixels[index + 1]!;
    const b = pixels[index + 2]!;
    all.r += r;
    all.g += g;
    all.b += b;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const chroma = max - min;
    const light = (max + min) / 2;
    if (chroma < 36 || light < 30 || light > 235) continue;

    let hue: number;
    if (max === r) hue = ((g - b) / chroma + 6) % 6;
    else if (max === g) hue = (b - r) / chroma + 2;
    else hue = (r - g) / chroma + 4;

    const bin = bins[Math.min(HUE_BINS - 1, Math.floor((hue / 6) * HUE_BINS))]!;
    bin.weight += chroma;
    bin.r += r * chroma;
    bin.g += g * chroma;
    bin.b += b * chroma;
    coloured += 1;
  }

  if (coloured >= count * 0.05) {
    const best = bins.reduce((winner, bin) => (bin.weight > winner.weight ? bin : winner));
    return `#${hex(best.r / best.weight)}${hex(best.g / best.weight)}${hex(best.b / best.weight)}`;
  }
  return `#${hex(all.r / count)}${hex(all.g / count)}${hex(all.b / count)}`;
}

function read(src: string): Promise<string | null> {
  return new Promise((resolve) => {
    const image = new Image();
    // Asked for with CORS, so the pixels may be read. A host that does not allow it just fails.
    image.crossOrigin = 'anonymous';
    image.referrerPolicy = 'no-referrer';
    image.decoding = 'async';
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = SAMPLE.width;
        canvas.height = SAMPLE.height;
        const context = canvas.getContext('2d', { willReadFrequently: true });
        if (!context) return resolve(null);
        // Fill the sample the way a cover fills its frame: scaled to cover it, centred.
        const scale = Math.max(SAMPLE.width / image.naturalWidth, SAMPLE.height / image.naturalHeight);
        const width = image.naturalWidth * scale;
        const height = image.naturalHeight * scale;
        context.drawImage(image, (SAMPLE.width - width) / 2, (SAMPLE.height - height) / 2, width, height);
        resolve(pick(context.getImageData(0, 0, SAMPLE.width, SAMPLE.height).data));
      } catch {
        resolve(null);
      }
    };
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

function coverColor(src: string): Promise<string | null> {
  if (known.has(src)) return Promise.resolve(known.get(src) ?? null);
  const running = inFlight.get(src);
  if (running) return running;
  const task = read(src).then((color) => {
    known.set(src, color);
    inFlight.delete(src);
    return color;
  });
  inFlight.set(src, task);
  return task;
}

/**
 * A cover's main colour as #rrggbb. Pass the colour the catalogue gave, when it gave one, and
 * nothing is read. Null until the cover has been read, and for a cover that cannot be.
 */
export function useCoverColor(src: string | null, given: string | null = null): string | null {
  const [found, setFound] = useState<{ src: string; color: string | null } | null>(null);

  useEffect(() => {
    if (given || !src || known.has(src)) return;
    let live = true;
    void coverColor(src).then((color) => {
      if (live) setFound({ src, color });
    });
    return () => {
      live = false;
    };
  }, [src, given]);

  if (given) return given;
  if (!src) return null;
  return known.get(src) ?? (found?.src === src ? found.color : null);
}
