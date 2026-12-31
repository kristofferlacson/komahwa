import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { ApiError } from '../errors.ts';
import { removeStoredFiles, storage, storageKeys } from '../storage/index.ts';

/** Page formats the reader shows, keyed by what sharp reports for the decoded image. */
const PAGE_FORMATS: Record<string, { mime: string; extension: string }> = {
  jpeg: { mime: 'image/jpeg', extension: 'jpg' },
  png: { mime: 'image/png', extension: 'png' },
  webp: { mime: 'image/webp', extension: 'webp' },
};

const THUMB_WIDTH = 360;
/** WebP cannot be taller than 16383px, so the preview of a very long strip is made a little narrower instead. */
const THUMB_MAX_HEIGHT = 16_000;

/** The stored files and measurements of one page: everything a Page row needs besides its place in the order. */
export interface StoredPage {
  id: string;
  storageKey: string;
  thumbKey: string;
  width: number;
  height: number;
  bytes: number;
  mime: string;
}

const unreadable = (name: string) =>
  new ApiError(
    'CORRUPT_FILE',
    `"${name}" is not a readable JPG, PNG, or WebP image. It may be damaged. Replace or remove that page and upload again.`,
  );

/**
 * Stores one page: the image exactly as it arrived, plus a small WebP preview.
 * Decoding the image for the preview is also what proves the bytes really are an image.
 */
export async function storePage(userId: string, name: string, data: Buffer): Promise<StoredPage> {
  let width: number;
  let height: number;
  let format: { mime: string; extension: string } | undefined;
  let thumb: Buffer;
  try {
    const image = sharp(data, { failOn: 'error' });
    const metadata = await image.metadata();
    format = PAGE_FORMATS[metadata.format];
    // Browsers apply EXIF rotation when they draw the image, so the recorded size is the rotated one.
    ({ width, height } = metadata.autoOrient);
    thumb = await image
      .autoOrient()
      .resize({ width: THUMB_WIDTH, height: THUMB_MAX_HEIGHT, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 74 })
      .toBuffer();
  } catch (error) {
    if (error instanceof Error && /pixel limit/i.test(error.message)) {
      throw new ApiError(
        'FILE_TOO_LARGE',
        `"${name}" has more pixels than this server can process. Split or shrink that page and upload again.`,
      );
    }
    throw unreadable(name);
  }
  if (!format || !width || !height) throw unreadable(name);

  const id = randomUUID();
  const storageKey = storageKeys.page(userId, id, format.extension);
  const thumbKey = storageKeys.thumb(userId, id);
  try {
    await storage.put(storageKey, data, format.mime);
    await storage.put(thumbKey, thumb, 'image/webp');
  } catch (error) {
    await removeStoredFiles([storageKey, thumbKey]);
    throw error;
  }

  return { id, storageKey, thumbKey, width, height, bytes: data.byteLength, mime: format.mime };
}
