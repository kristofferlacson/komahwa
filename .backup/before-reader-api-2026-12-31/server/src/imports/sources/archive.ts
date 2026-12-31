import path from 'node:path';
import { limits } from '../../env.ts';
import { ApiError } from '../../errors.ts';
import { formatBytes } from '../../lib/format.ts';
import { compareNatural } from '../../lib/natural.ts';
import { isImageExtension } from '../image-types.ts';

/** One entry of a ZIP or RAR archive, reduced to what the import needs to judge it. */
export interface ArchiveEntry<Handle> {
  /** Path inside the archive. Only ever shown to the person and used for ordering. */
  name: string;
  /** Unpacked size the archive declares. */
  size: number;
  encrypted: boolean;
  handle: Handle;
}

/** Archives with more entries than this are refused before their entries are even listed. */
export const MAX_ARCHIVE_ENTRIES = 50_000;

const normalise = (entryName: string) => entryName.replaceAll('\\', '/');

/** A page is an image file that is not hidden and not in a macOS resource folder. Folders may nest freely. */
function isPage(entryName: string): boolean {
  const parts = normalise(entryName).split('/').filter(Boolean);
  const fileName = parts.at(-1);
  if (!fileName) return false;
  if (parts.some((part) => part.startsWith('.') || part === '__MACOSX')) return false;
  return isImageExtension(path.posix.extname(fileName));
}

/**
 * Picks the page images out of an archive listing, applies the limits, and puts them in natural
 * reading order. Throws the contract error that explains the first problem found.
 */
export function selectPages<Handle>(archiveName: string, entries: ArchiveEntry<Handle>[]): ArchiveEntry<Handle>[] {
  const pages = entries.filter((entry) => isPage(entry.name)).map((entry) => ({ ...entry, name: normalise(entry.name) }));

  if (pages.length === 0) {
    throw new ApiError(
      'NO_PAGES_FOUND',
      `No JPG, PNG, or WebP images were found in "${archiveName}". Check that the archive holds the page images and upload it again.`,
    );
  }
  if (pages.length > limits.maxPagesPerChapter) {
    throw new ApiError(
      'TOO_MANY_PAGES',
      `"${archiveName}" holds ${pages.length} pages. A chapter can have at most ${limits.maxPagesPerChapter}, so split it into smaller archives.`,
    );
  }
  if (pages.some((page) => page.encrypted)) {
    throw new ApiError(
      'UNSUPPORTED_FILE',
      `"${archiveName}" is password-protected. Repack it without a password and upload it again.`,
    );
  }
  const oversized = pages.find((page) => page.size > limits.maxImageBytes);
  if (oversized) {
    throw new ApiError(
      'FILE_TOO_LARGE',
      `"${oversized.name}" in "${archiveName}" is ${formatBytes(oversized.size)}. A single image can be at most ${formatBytes(limits.maxImageBytes)}.`,
    );
  }
  const unpacked = pages.reduce((sum, page) => sum + page.size, 0);
  if (unpacked > limits.maxUncompressedBytes) {
    throw new ApiError(
      'FILE_TOO_LARGE',
      `"${archiveName}" unpacks to ${formatBytes(unpacked)}. The most this server unpacks from one archive is ${formatBytes(limits.maxUncompressedBytes)}, so split it into smaller archives.`,
    );
  }

  return pages.sort((a, b) => compareNatural(a.name, b.name));
}

export const corruptArchive = (archiveName: string) =>
  new ApiError(
    'CORRUPT_FILE',
    `"${archiveName}" is damaged and could not be opened. Create the archive again, or download a fresh copy, and upload that.`,
  );

export const tooManyEntries = (archiveName: string, count: number) =>
  new ApiError(
    'TOO_MANY_PAGES',
    `"${archiveName}" holds ${count} files, far more than a chapter needs. Split it into one archive per chapter.`,
  );
