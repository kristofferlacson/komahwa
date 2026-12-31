import sharp from 'sharp';

/**
 * AniList names a colour for most covers, but not for all of them. For the ones it skips, the
 * colour is read from the cover itself, so a title shown on a tinted panel always brings one.
 */

const TIMEOUT_MS = 1_500;
const MAX_BYTES = 4 * 1024 * 1024;
const MAX_REMEMBERED = 2_000;
/** A cover that could not be read is not asked for again until this much time has passed. */
const RETRY_AFTER_MS = 5 * 60_000;
/** Covers are judged from a thumbnail this size. Colour survives; detail is not needed. */
const SAMPLE = { width: 24, height: 36 };
const HUE_BINS = 12;

interface Remembered {
  color: string | null;
  /** Set for failures only: when to try again. */
  retryAt?: number;
}

const remembered = new Map<string, Remembered>();
const inFlight = new Map<string, Promise<string | null>>();

/** Images are only ever fetched from AniList's own hosts, whatever address a response names. */
export function allowed(address: string): boolean {
  try {
    const url = new URL(address);
    return url.protocol === 'https:' && /(^|\.)anilist\.co$/.test(url.hostname);
  } catch {
    return false;
  }
}

const hex = (value: number) => Math.round(value).toString(16).padStart(2, '0');

/**
 * The strongest hue in the picture, averaged over the pixels that carry it. Near-white, near-black
 * and grey pixels are skipped, because a page-white background says nothing about a cover. A cover
 * with almost no colour falls back to its plain average.
 */
function pick(pixels: Buffer): string {
  const bins = Array.from({ length: HUE_BINS }, () => ({ weight: 0, r: 0, g: 0, b: 0 }));
  const all = { r: 0, g: 0, b: 0 };
  const count = pixels.length / 3;
  let coloured = 0;

  for (let index = 0; index < pixels.length; index += 3) {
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

async function read(address: string): Promise<string | null> {
  const response = await fetch(address, { signal: AbortSignal.timeout(TIMEOUT_MS), redirect: 'error' });
  if (!response.ok) return null;
  if (Number(response.headers.get('content-length') ?? 0) > MAX_BYTES) return null;
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length > MAX_BYTES) return null;

  const pixels = await sharp(bytes)
    .resize(SAMPLE.width, SAMPLE.height, { fit: 'cover' })
    .removeAlpha()
    .toColourspace('srgb')
    .raw()
    .toBuffer();
  return pick(pixels);
}

function remember(address: string, entry: Remembered) {
  remembered.delete(address);
  remembered.set(address, entry);
  if (remembered.size > MAX_REMEMBERED) {
    const oldest = remembered.keys().next().value;
    if (oldest !== undefined) remembered.delete(oldest);
  }
}

/**
 * A cover's colour as #rrggbb, or null when the cover cannot be read. Never throws: a missing
 * colour only means a neutral panel.
 */
export async function coverColor(address: string | null): Promise<string | null> {
  if (!address || !allowed(address)) return null;

  const known = remembered.get(address);
  if (known && (known.color !== null || (known.retryAt ?? 0) > Date.now())) return known.color;

  const running = inFlight.get(address);
  if (running) return running;

  const task = read(address)
    .catch(() => null)
    .then((color) => {
      remember(address, color ? { color } : { color: null, retryAt: Date.now() + RETRY_AFTER_MS });
      return color;
    })
    .finally(() => inFlight.delete(address));
  inFlight.set(address, task);
  return task;
}
