import { randomUUID } from 'node:crypto';
import { dirs } from '../env.ts';
import { LocalDiskStorage } from './local.ts';
import type { Storage } from './types.ts';

export type { Storage, StoredObject } from './types.ts';

/** The storage every module uses. Swap the driver here to move files to Supabase Storage or S3. */
export const storage: Storage = new LocalDiskStorage(dirs.storage);

/** Keys are built from ids the server generated, never from uploaded file names. */
export const storageKeys = {
  page: (userId: string, pageId: string, extension: string) => `u/${userId}/p/${pageId}.${extension}`,
  thumb: (userId: string, pageId: string) => `u/${userId}/p/${pageId}.thumb.webp`,
  /** A new key for every cover, so a changed cover never collides with a cached one. */
  cover: (userId: string) => `u/${userId}/c/${randomUUID()}.webp`,
};

/** Removes stored files after their rows are gone. A failure is logged, not raised: the rows are the source of truth. */
export async function removeStoredFiles(keys: (string | null | undefined)[]): Promise<void> {
  const present = keys.filter((key): key is string => Boolean(key));
  if (present.length === 0) return;
  try {
    await storage.remove(present);
  } catch (error) {
    console.error(`[storage] Could not remove ${present.length} file(s):`, error);
  }
}
