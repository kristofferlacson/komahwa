import { createRequire } from 'node:module';
import path from 'node:path';
// pdf.js draws through @napi-rs/canvas. Importing it here as well means a machine without its
// native binary fails when this module loads, which switches PDF import off (see features.ts).
import { createCanvas } from '@napi-rs/canvas';
import {
  getDocument,
  InvalidPDFException,
  PasswordException,
  VerbosityLevel,
  type PDFPageProxy,
} from 'pdfjs-dist/legacy/build/pdf.mjs';
import { limits } from '../../env.ts';
import { ApiError } from '../../errors.ts';
import { breathe } from '../../lib/async.ts';
import type { PageSource, UploadedFile } from '../types.ts';

/** Pages are rendered about this wide, which stays sharp on a large screen. */
const TARGET_WIDTH = 1600;
/** A very long page is scaled down to stay within this height. */
const MAX_HEIGHT = 16_000;
const JPEG_QUALITY = 88;

/** pdf.js loads fonts, character maps, and decoders from its own package folder. It wants forward slashes and a trailing one. */
const pdfjsRoot = path.dirname(createRequire(import.meta.url).resolve('pdfjs-dist/package.json')).replaceAll('\\', '/');
const assets = {
  standardFontDataUrl: `${pdfjsRoot}/standard_fonts/`,
  cMapUrl: `${pdfjsRoot}/cmaps/`,
  wasmUrl: `${pdfjsRoot}/wasm/`,
  iccUrl: `${pdfjsRoot}/iccs/`,
};

type RenderTarget = Parameters<PDFPageProxy['render']>[0];

/** PDF: every page is rendered to a JPEG by pdf.js. */
export async function openPdf(file: UploadedFile): Promise<PageSource> {
  const task = getDocument({ url: file.path, ...assets, verbosity: VerbosityLevel.ERRORS });

  try {
    const document = await task.promise.catch((error: unknown) => {
      if (error instanceof PasswordException) {
        throw new ApiError(
          'UNSUPPORTED_FILE',
          `"${file.name}" is password-protected. Save a copy without a password and upload that.`,
        );
      }
      if (error instanceof InvalidPDFException) {
        throw new ApiError(
          'CORRUPT_FILE',
          `"${file.name}" is damaged and could not be opened. Export the PDF again, or download a fresh copy, and upload that.`,
        );
      }
      throw error;
    });

    const total = document.numPages;
    if (total === 0) {
      throw new ApiError('NO_PAGES_FOUND', `"${file.name}" has no pages. Check the file and upload it again.`);
    }
    if (total > limits.maxPagesPerChapter) {
      throw new ApiError(
        'TOO_MANY_PAGES',
        `"${file.name}" has ${total} pages. A chapter can have at most ${limits.maxPagesPerChapter}, so split it into smaller files.`,
      );
    }
    const digits = String(total).length;

    return {
      totalPages: total,
      async *pages() {
        for (let number = 1; number <= total; number += 1) {
          const page = await document.getPage(number);
          const natural = page.getViewport({ scale: 1 });
          const scale = Math.min(TARGET_WIDTH / natural.width, MAX_HEIGHT / natural.height);
          const viewport = page.getViewport({ scale });
          const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
          // pdf.js is typed for browser canvases; the napi canvas implements the same drawing API.
          await page.render({ canvas, canvasContext: canvas.getContext('2d'), viewport } as unknown as RenderTarget).promise;
          const data = await canvas.encode('jpeg', JPEG_QUALITY);
          page.cleanup();
          yield { index: number - 1, name: `Page ${String(number).padStart(digits, '0')}`, data };
          await breathe();
        }
      },
      close: async () => {
        await task.destroy();
      },
    };
  } catch (error) {
    await task.destroy();
    throw error;
  }
}
