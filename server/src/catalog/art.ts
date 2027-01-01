import sharp from 'sharp';
import { ApiError } from '../errors.ts';

/**
 * Catalogue artwork at the size a screen shows it. AniList hands out a cover at its full size,
 * often half a megabyte, where a card needs a tenth of that. So covers and banners are fetched
 * here, made smaller, and passed on as WebP.
 */

/** A fixed set of widths, so what is kept stays bounded: blurred covers, small ones, sharp ones (460 is as wide as AniList keeps them), banners. */
export const ART_WIDTHS = [160, 230, 460, 1920] as const;
/** AniList keeps every cover at 230 pixels wide as well, which is a third as much to fetch. Where that is enough, the picture is made from it. */
const closest = (address: string, width: number) => (width <= 230 ? address.replace('/cover/large/', '/cover/medium/') : address);

const TIMEOUT_MS = 8_000;
const MAX_BYTES = 12 * 1024 * 1024;
// shortcut: made pictures are kept in memory only, so a restart makes each one again; keep them on disk if that shows.
const MAX_KEPT = 600;

const kept = new Map<string, Buffer>();
const inFlight = new Map<string, Promise<Buffer>>();

/** Only AniList's own picture hosts are ever fetched from, whatever address is asked for. */
export function isArtAddress(address: string): boolean {
  try {
    const url = new URL(address);
    return url.protocol === 'https:' && /(^|\.)anilist\.co$/.test(url.hostname);
  } catch {
    return false;
  }
}

const unavailable = () => new ApiError('CATALOG_UNAVAILABLE', 'That picture could not be loaded.');

/** Where to load a cover that is held back from: small, and so blurred that only its colours are left. */
export const blurredArt = (address: string) => `/api/catalog/art?w=160&blur=1&src=${encodeURIComponent(address)}`;

/** A picture no wider than `width`, as WebP. One that is already narrower keeps its size. */
export function shrink(bytes: Buffer, width: number, blur = false): Promise<Buffer> {
  const picture = sharp(bytes).resize({ width, withoutEnlargement: true });
  return (blur ? picture.blur(24) : picture).webp({ quality: 75 }).toBuffer();
}

async function make(address: string, width: number, blur: boolean, from = closest(address, width)): Promise<Buffer> {
  const response = await fetch(from, { signal: AbortSignal.timeout(TIMEOUT_MS), redirect: 'error' });
  if (!response.ok || Number(response.headers.get('content-length') ?? 0) > MAX_BYTES) {
    void response.body?.cancel();
    // No small file after all: the full one will do.
    if (from !== address) return make(address, width, blur, address);
    throw unavailable();
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length > MAX_BYTES) throw unavailable();
  return shrink(bytes, width, blur);
}

/** The picture at `address`, `width` pixels wide at most. Callers check the address with `isArtAddress` first. */
export function art(address: string, width: number, blur = false): Promise<Buffer> {
  const key = `${width}${blur ? ' blurred' : ''}:${address}`;
  const hit = kept.get(key);
  if (hit) return Promise.resolve(hit);
  const running = inFlight.get(key);
  if (running) return running;

  const task = make(address, width, blur)
    .then(
      (picture) => {
        kept.set(key, picture);
        if (kept.size > MAX_KEPT) kept.delete(kept.keys().next().value as string);
        return picture;
      },
      (error: unknown) => {
        throw error instanceof ApiError ? error : unavailable();
      },
    )
    .finally(() => inFlight.delete(key));
  inFlight.set(key, task);
  return task;
}
