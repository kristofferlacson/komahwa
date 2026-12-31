import fs from 'node:fs/promises';
import path from 'node:path';
import type { ImportKind } from '../../../shared/contract.ts';
import { limits } from '../env.ts';
import { ApiError, invalidField } from '../errors.ts';
import { formatBytes } from '../lib/format.ts';
import { acceptedSummary, features } from './features.ts';
import { isImageExtension } from './image-types.ts';
import type { Container, UploadedFile } from './types.ts';

type Signature = 'zip' | 'rar' | 'pdf' | 'jpeg' | 'png' | 'webp' | 'unknown';

const extensionOf = (file: UploadedFile) => path.extname(file.name).toLowerCase();

/** Identifies a file by its first bytes. */
function signatureOf(head: Buffer): Signature {
  const startsWith = (...bytes: number[]) => bytes.every((byte, i) => head[i] === byte);
  // "PK" followed by a local header (03 04), an empty archive (05 06), or a spanned marker (07 08).
  if (startsWith(0x50, 0x4b) && [0x03, 0x05, 0x07].includes(head[2] ?? -1)) return 'zip';
  if (head.subarray(0, 6).toString('latin1') === 'Rar!\x1a\x07') return 'rar';
  if (startsWith(0xff, 0xd8, 0xff)) return 'jpeg';
  if (startsWith(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return 'png';
  if (head.subarray(0, 4).toString('latin1') === 'RIFF' && head.subarray(8, 12).toString('latin1') === 'WEBP') return 'webp';
  // The PDF header may follow a few stray bytes, so look a little way in.
  if (head.includes('%PDF-', 0, 'latin1')) return 'pdf';
  return 'unknown';
}

async function readSignature(file: UploadedFile): Promise<Signature> {
  const handle = await fs.open(file.path, 'r');
  try {
    const { buffer, bytesRead } = await handle.read(Buffer.alloc(1024), 0, 1024, 0);
    return signatureOf(buffer.subarray(0, bytesRead));
  } finally {
    await handle.close();
  }
}

function tooLarge(file: UploadedFile, limit: number, what: string): ApiError {
  return new ApiError(
    'FILE_TOO_LARGE',
    `"${file.name}" is ${formatBytes(file.size)}. The largest ${what} this server accepts is ${formatBytes(limit)}.`,
  );
}

const unsupported = (reason: string) => new ApiError('UNSUPPORTED_FILE', `${reason} ${acceptedSummary()}`);

const ARCHIVE_KINDS: Record<string, ImportKind> = { '.cbz': 'CBZ', '.zip': 'ZIP', '.cbr': 'CBR', '.pdf': 'PDF' };

/**
 * Decides what an upload is from its file names: one archive, one PDF, or a set of images.
 * Anything else, including a mix, is refused with a message that names what is accepted.
 */
export function decideKind(files: UploadedFile[]): ImportKind {
  const [first] = files;
  if (!first) throw invalidField('files', 'Choose at least one file to import.');

  if (files.every((file) => isImageExtension(extensionOf(file)))) {
    const oversized = files.find((file) => file.size > limits.maxImageBytes);
    if (oversized) throw tooLarge(oversized, limits.maxImageBytes, 'single image');
    return 'IMAGES';
  }

  if (files.length > 1) {
    const allKnown = files.every((file) => isImageExtension(extensionOf(file)) || extensionOf(file) in ARCHIVE_KINDS);
    throw unsupported(
      allKnown
        ? 'Archives and PDFs are imported one at a time, and images are imported on their own.'
        : 'Some of these files are not a supported type.',
    );
  }

  const extension = extensionOf(first);
  const kind = ARCHIVE_KINDS[extension];
  if (!kind) throw unsupported(`"${first.name}" is not a supported file type.`);
  if (kind === 'CBR' && !features.cbr) throw unsupported('CBR archives cannot be opened on this server.');
  if (kind === 'PDF' && !features.pdf) throw unsupported('PDF files cannot be opened on this server.');
  if (first.size > limits.maxArchiveBytes) throw tooLarge(first, limits.maxArchiveBytes, kind === 'PDF' ? 'PDF' : 'archive');
  return kind;
}

/**
 * Checks the first bytes of each file against what its name claims, and reports the real container.
 * Comic archives are often mislabelled (a .cbr that is really a ZIP, or the reverse), so for
 * archives the content decides how the file is opened.
 */
export async function verifyContent(kind: ImportKind, files: UploadedFile[]): Promise<Container> {
  if (kind === 'IMAGES') {
    for (const file of files) {
      const signature = await readSignature(file);
      if (signature !== 'jpeg' && signature !== 'png' && signature !== 'webp') {
        throw new ApiError(
          'CORRUPT_FILE',
          `"${file.name}" is not a readable JPG, PNG, or WebP image. It may be damaged, or another kind of file with an image name. Export it again and upload the new copy.`,
        );
      }
    }
    return 'images';
  }

  const [file] = files as [UploadedFile];
  const signature = await readSignature(file);

  if (kind === 'PDF') {
    if (signature === 'pdf') return 'pdf';
    throw new ApiError(
      'CORRUPT_FILE',
      `"${file.name}" is not a readable PDF. It may be damaged, or another kind of file with a .pdf name. Export it again and upload the new copy.`,
    );
  }

  if (signature === 'zip') return 'zip';
  if (signature === 'rar') {
    if (features.cbr) return 'rar';
    throw unsupported(`"${file.name}" is a RAR archive, which cannot be opened on this server. Repack it as a ZIP or CBZ.`);
  }
  throw new ApiError(
    'CORRUPT_FILE',
    `"${file.name}" is not a readable archive. It may be damaged, or another kind of file with an archive name. Create the archive again and upload the new copy.`,
  );
}
