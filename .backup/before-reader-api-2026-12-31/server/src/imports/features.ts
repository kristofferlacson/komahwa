import { listWords } from '../lib/format.ts';
import { IMAGE_EXTENSIONS, isImageExtension } from './image-types.ts';
import type { PageSource, UploadedFile } from './types.ts';

type Opener = (file: UploadedFile) => Promise<PageSource>;

/**
 * CBR and PDF depend on heavier libraries (a WebAssembly unrar, pdf.js with a native canvas).
 * They are loaded here, once, at startup. A format whose library cannot load on this machine is
 * switched off and left out of GET /api/config, instead of taking the server down.
 *
 * This module waits for those imports while it loads, so nothing under ./sources may import it.
 */
async function load(format: string, importer: () => Promise<Opener>): Promise<Opener | null> {
  try {
    return await importer();
  } catch (error) {
    console.warn(`[imports] ${format} import is switched off because its library did not load:`, error);
    return null;
  }
}

export const openRar = await load('CBR', async () => (await import('./sources/rar.ts')).openRar);
export const openPdf = await load('PDF', async () => (await import('./sources/pdf.ts')).openPdf);

export const features = { cbr: openRar !== null, pdf: openPdf !== null } as const;

/** Lower-case, with the dot. Only formats that work on this server. */
export const acceptedExtensions: string[] = [
  '.cbz',
  '.zip',
  ...(features.cbr ? ['.cbr'] : []),
  ...(features.pdf ? ['.pdf'] : []),
  ...IMAGE_EXTENSIONS,
];

/** One sentence naming everything POST /api/imports takes, for error messages. */
export function acceptedSummary(): string {
  const single = acceptedExtensions.filter((extension) => !isImageExtension(extension));
  return `Upload one ${listWords(single, 'or')} file, or one or more ${listWords(IMAGE_EXTENSIONS, 'or')} images.`;
}
