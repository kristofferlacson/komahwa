import { createReadStream } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { Storage, StoredObject } from './types.ts';

const SAFE_KEY = /^[A-Za-z0-9_-]+(?:[./][A-Za-z0-9_-]+)*$/;
const REMOVE_BATCH = 32;

const isMissing = (error: unknown) => (error as NodeJS.ErrnoException).code === 'ENOENT';

/** Keeps objects as plain files under one folder. The content type is not stored; callers keep it in the database. */
export class LocalDiskStorage implements Storage {
  private readonly root: string;

  constructor(root: string) {
    this.root = path.resolve(root);
  }

  private resolve(key: string): string {
    if (!SAFE_KEY.test(key)) throw new Error(`Refusing storage key "${key}".`);
    return path.join(this.root, ...key.split('/'));
  }

  async put(key: string, data: Buffer): Promise<void> {
    const file = this.resolve(key);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, data);
  }

  read(key: string): Promise<Buffer> {
    return fs.readFile(this.resolve(key));
  }

  async open(key: string): Promise<StoredObject | null> {
    const file = this.resolve(key);
    try {
      const { size } = await fs.stat(file);
      return { stream: createReadStream(file), size };
    } catch (error) {
      if (isMissing(error)) return null;
      throw error;
    }
  }

  async remove(keys: string[]): Promise<void> {
    for (let start = 0; start < keys.length; start += REMOVE_BATCH) {
      const batch = keys.slice(start, start + REMOVE_BATCH);
      await Promise.all(batch.map((key) => fs.rm(this.resolve(key), { force: true })));
    }
  }
}
