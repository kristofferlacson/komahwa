import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createExtractorFromFile, UnrarError } from 'node-unrar-js';
import { dirs } from '../../env.ts';
import { ApiError } from '../../errors.ts';
import { breathe } from '../../lib/async.ts';
import type { PageSource, UploadedFile } from '../types.ts';
import { corruptArchive, MAX_ARCHIVE_ENTRIES, selectPages, tooManyEntries } from './archive.ts';

function translate(error: unknown, archiveName: string): unknown {
  if (!(error instanceof UnrarError)) return error;
  if (error.reason === 'ERAR_MISSING_PASSWORD' || error.reason === 'ERAR_BAD_PASSWORD') {
    return new ApiError(
      'UNSUPPORTED_FILE',
      `"${archiveName}" is password-protected. Repack it without a password and upload it again.`,
    );
  }
  return corruptArchive(archiveName);
}

/**
 * CBR (RAR): unpacked by node-unrar-js, the official unrar code compiled to WebAssembly.
 * It writes each file to disk as it goes, so every file gets a name generated here, inside a
 * scratch folder of its own. Names from the archive never reach the file system.
 */
export async function openRar(file: UploadedFile): Promise<PageSource> {
  const scratch = path.join(dirs.tmp, `rar-${randomUUID()}`);
  const unpackedAs = new Map<string, string>();

  try {
    const extractor = await createExtractorFromFile({
      filepath: file.path,
      targetPath: scratch,
      filenameTransform: (entryName) => {
        const generated = randomUUID();
        unpackedAs.set(entryName, generated);
        return generated;
      },
    });

    const listing = extractor.getFileList();
    if (listing.arcHeader.flags.volume) {
      throw new ApiError(
        'UNSUPPORTED_FILE',
        `"${file.name}" is one part of a multi-volume archive. Repack the chapter as a single archive and upload that.`,
      );
    }
    const headers = [];
    for (const header of listing.fileHeaders) {
      if (headers.push(header) > MAX_ARCHIVE_ENTRIES) throw tooManyEntries(file.name, headers.length);
    }
    const pages = selectPages(
      file.name,
      headers
        .filter((header) => !header.flags.directory)
        .map((header) => ({ name: header.name, size: header.unpSize, encrypted: header.flags.encrypted, handle: header.name })),
    );
    const indexOf = new Map(pages.map((page, index) => [page.handle, index]));

    return {
      totalPages: pages.length,
      // One pass in archive order: a solid archive can only be unpacked front to back.
      async *pages() {
        try {
          const unpacked = extractor.extract({ files: (header) => indexOf.has(header.name) });
          for (const { fileHeader } of unpacked.files) {
            const index = indexOf.get(fileHeader.name);
            const generated = unpackedAs.get(fileHeader.name);
            if (index === undefined || !generated) continue;
            const unpackedPath = path.join(scratch, generated);
            const data = await fs.readFile(unpackedPath);
            await fs.rm(unpackedPath, { force: true });
            yield { index, name: pages[index]?.name ?? fileHeader.name, data };
            await breathe();
          }
        } catch (error) {
          throw translate(error, file.name);
        }
      },
      close: () => fs.rm(scratch, { recursive: true, force: true }),
    };
  } catch (error) {
    await fs.rm(scratch, { recursive: true, force: true });
    throw translate(error, file.name);
  }
}
