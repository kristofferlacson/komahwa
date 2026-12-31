import fs from 'node:fs/promises';
import { compareNatural } from '../../lib/natural.ts';
import type { PageSource, UploadedFile } from '../types.ts';

/** Loose images: every uploaded file is one page, in natural order of the file names. */
export async function openImages(files: UploadedFile[]): Promise<PageSource> {
  const ordered = [...files].sort((a, b) => compareNatural(a.name, b.name));
  return {
    totalPages: ordered.length,
    async *pages() {
      for (const [index, file] of ordered.entries()) {
        yield { index, name: file.name, data: await fs.readFile(file.path) };
      }
    },
    close: async () => {},
  };
}
