import sharp from 'sharp';
import { ApiError } from '../errors.ts';
import { allowed } from './color.ts';

/**
 * Catalogue artwork at the size a screen shows it. AniList hands out a cover at its full size,
 * often half a megabyte, where a card needs a tenth of that. So covers and banners are fetched
 * here, made smaller, and passed on as WebP.
 */

/** A fixed set of widths, so what is kept stays bounded: small pictures, cards, a title's own cover, banners. */
export const ART_WIDTHS = [160, 360, 720, 1920] as const;

const TIMEOUT_MS = 8_000;
const MAX_BYTES = 12 * 1024 * 1024;
// shortcut: made pictures are kept in memory only, so a restart makes each one again; keep them on disk if that shows.
const MAX_KEPT = 600;

const kept = new Map<string, Buffer>();
const inFlight = new Map<string, Promise<Buffer>>();

/** Only AniList's own picture hosts are ever fetched from, whatever address is asked for. */
export const isArtAddress = allowed;

const unavailable = () => new ApiError('CATALOG_UNAVAILABLE', 'That picture could not be loaded.');

/** A picture no wider than `width`, as WebP. One that is already narrower keeps its size. */
export function shrink(bytes: Buffer, width: number): Promise<Buffer> {
  return sharp(bytes).resize({ width, withoutEnlargement: true }).webp({ quality: 75 }).toBuffer();
}

async function make(address: string, width: number): Promise<Buffer> {
  const response = await fetch(address, { signal: AbortSignal.timeout(TIMEOUT_MS), redirect: 'error' });
  if (!response.ok || Number(response.headers.get('content-length') ?? 0) > MAX_BYTES) {
    void response.body?.cancel();
    throw unavailable();
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length > MAX_BYTES) throw unavailable();
  return shrink(bytes, width);
}

/** The picture at `address`, `width` pixels wide at most. Callers check the address with `isArtAddress` first. */
export function art(address: string, width: number): Promise<Buffer> {
  const key = `${width}:${address}`;
  const hit = kept.get(key);
  if (hit) return Promise.resolve(hit);
  const running = inFlight.get(key);
  if (running) return running;

  const task = make(address, width)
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
