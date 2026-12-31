import yauzl, { type Entry, type ZipFile } from 'yauzl';
import { ApiError } from '../../errors.ts';
import type { PageSource, UploadedFile } from '../types.ts';
import { corruptArchive, MAX_ARCHIVE_ENTRIES, selectPages, tooManyEntries } from './archive.ts';

function openZipFile(filePath: string): Promise<ZipFile> {
  return new Promise((resolve, reject) => {
    // lazyEntries: entries are read on demand. autoClose off: the file stays open until every page is read.
    yauzl.open(filePath, { lazyEntries: true, autoClose: false }, (error, zip) => (error ? reject(error) : resolve(zip)));
  });
}

function listEntries(zip: ZipFile): Promise<Entry[]> {
  return new Promise((resolve, reject) => {
    const entries: Entry[] = [];
    zip.on('entry', (entry: Entry) => {
      entries.push(entry);
      zip.readEntry();
    });
    zip.once('end', () => resolve(entries));
    zip.once('error', reject);
    zip.readEntry();
  });
}

/** Unpacks one entry into memory. yauzl fails the stream if it yields more bytes than the entry declared. */
function readEntry(zip: ZipFile, entry: Entry): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    zip.openReadStream(entry, (error, stream) => {
      if (error) {
        reject(error);
        return;
      }
      const chunks: Buffer[] = [];
      stream.on('data', (chunk: Buffer) => chunks.push(chunk));
      stream.once('end', () => resolve(Buffer.concat(chunks)));
      stream.once('error', reject);
    });
  });
}

/** CBZ and ZIP: read through yauzl, one entry at a time, straight from the uploaded file. */
export async function openZip(file: UploadedFile): Promise<PageSource> {
  let zip: ZipFile;
  try {
    zip = await openZipFile(file.path);
  } catch {
    throw corruptArchive(file.name);
  }

  try {
    if (zip.entryCount > MAX_ARCHIVE_ENTRIES) throw tooManyEntries(file.name, zip.entryCount);
    const entries = await listEntries(zip).catch(() => {
      throw corruptArchive(file.name);
    });
    const pages = selectPages(
      file.name,
      entries.map((entry) => ({ name: entry.fileName, size: entry.uncompressedSize, encrypted: entry.isEncrypted(), handle: entry })),
    );

    return {
      totalPages: pages.length,
      async *pages() {
        for (const [index, page] of pages.entries()) {
          const data = await readEntry(zip, page.handle).catch(() => {
            throw new ApiError(
              'CORRUPT_FILE',
              `"${page.name}" in "${file.name}" is damaged and could not be unpacked. Create the archive again and upload the new copy.`,
            );
          });
          yield { index, name: page.name, data };
        }
      },
      close: async () => zip.close(),
    };
  } catch (error) {
    zip.close();
    throw error;
  }
}
