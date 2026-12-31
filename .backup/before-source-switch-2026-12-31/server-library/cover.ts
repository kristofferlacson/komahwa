import sharp from 'sharp';
import { storage, storageKeys } from '../storage/index.ts';

const COVER_WIDTH = 600;
const COVER_HEIGHT = 900;

/**
 * Makes a 2:3 WebP cover from a page image and stores it under a new key. A page that is not
 * 2:3 (a tall manhwa strip, a wide spread) is cropped from the top to fill the frame.
 */
export async function storeCoverFromImage(userId: string, image: Buffer): Promise<string> {
  const cover = await sharp(image)
    .autoOrient()
    .resize(COVER_WIDTH, COVER_HEIGHT, { fit: 'cover', position: 'top' })
    .webp({ quality: 82 })
    .toBuffer();
  const key = storageKeys.cover(userId);
  await storage.put(key, cover, 'image/webp');
  return key;
}

/** Same, starting from a stored page. */
export async function storeCoverFromPage(userId: string, page: { storageKey: string }): Promise<string> {
  return storeCoverFromImage(userId, await storage.read(page.storageKey));
}
