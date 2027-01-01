import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** The `server/` folder, whichever directory the process was started from. */
export const serverDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const projectRoot = path.resolve(serverDir, '..');

/**
 * Reads `server/.env` into `process.env`. Variables that are already set win, so real
 * environment variables override the file. A missing file is fine: production sets them directly.
 */
export function loadDotEnv(): void {
  try {
    process.loadEnvFile(path.join(serverDir, '.env'));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
}

/** Where runtime data lives: `pg/` (development database), `storage/` (page files and covers kept here), `answers/` (see `lib/kept.ts`). */
export function dataDir(): string {
  const custom = process.env.DATA_DIR?.trim();
  return custom ? path.resolve(serverDir, custom) : path.join(projectRoot, '.data');
}
