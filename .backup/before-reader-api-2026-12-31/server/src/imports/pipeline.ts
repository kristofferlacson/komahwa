import fs from 'node:fs/promises';
import path from 'node:path';
import type { ApiErrorCode } from '../../../shared/contract.ts';
import { prisma } from '../db.ts';
import { dirs } from '../env.ts';
import { ApiError } from '../errors.ts';
import { forEachConcurrent } from '../lib/async.ts';
import { pageFileKeys } from '../library/titles.ts';
import { removeStoredFiles } from '../storage/index.ts';
import { decideKind, verifyContent } from './detect.ts';
import { openPdf, openRar } from './features.ts';
import { openImages } from './sources/images.ts';
import { openZip } from './sources/zip.ts';
import { storePage } from './store-page.ts';
import { suggestFormat, suggestFromNames } from './suggest.ts';
import type { Container, PageSource, UploadedFile } from './types.ts';

/** How many pages are decoded and stored at once. */
const PAGE_CONCURRENCY = 4;

interface Job {
  controller: AbortController;
  done: Promise<void>;
}

/** Imports being processed by this server process, by import id. */
const jobs = new Map<string, Job>();

export async function removeTempFiles(files: UploadedFile[]): Promise<void> {
  await Promise.all(files.map((file) => fs.rm(file.path, { force: true })));
}

/** Deletes the staged pages of an import, rows and files. */
export async function discardStagedPages(importId: string): Promise<void> {
  const files = await pageFileKeys({ importId });
  await prisma.page.deleteMany({ where: { importId } });
  await removeStoredFiles(files);
}

function openSource(container: Container, files: UploadedFile[]): Promise<PageSource> {
  const [file] = files;
  if (container === 'images' || !file) return openImages(files);
  if (container === 'zip') return openZip(file);
  const open = container === 'rar' ? openRar : openPdf;
  // verifyContent only reports a container whose library loaded, so this is a programming error.
  if (!open) throw new Error(`No reader is loaded for ${container} uploads.`);
  return open(file);
}

/** What to record on the import when processing fails. Unknown errors are logged and reported as INTERNAL. */
function describeFailure(importId: string, error: unknown): { errorCode: ApiErrorCode; errorMessage: string } {
  if (error instanceof ApiError) return { errorCode: error.code, errorMessage: error.message };
  console.error(`[imports] Import ${importId} failed:`, error);
  return {
    errorCode: 'INTERNAL',
    errorMessage: 'Something went wrong on the server while reading this upload. Try uploading it again.',
  };
}

/** The background half of an import: scan, store every page, then mark the import READY or FAILED. */
async function runImport(
  importId: string,
  userId: string,
  container: Container,
  files: UploadedFile[],
  signal: AbortSignal,
): Promise<void> {
  let source: PageSource | null = null;
  try {
    source = await openSource(container, files);
    signal.throwIfAborted();
    await prisma.importedFile.update({ where: { id: importId }, data: { totalPages: source.totalPages } });

    const shapes: number[] = [];
    await forEachConcurrent(source.pages(), PAGE_CONCURRENCY, async (page) => {
      signal.throwIfAborted();
      const stored = await storePage(userId, page.name, page.data);
      try {
        await prisma.$transaction([
          prisma.page.create({ data: { ...stored, userId, importId, index: page.index, originalName: page.name.slice(0, 255) } }),
          prisma.importedFile.update({ where: { id: importId }, data: { processedPages: { increment: 1 } } }),
        ]);
      } catch (error) {
        await removeStoredFiles([stored.storageKey, stored.thumbKey]);
        throw error;
      }
      shapes.push(stored.height / stored.width);
    });

    signal.throwIfAborted();
    await prisma.importedFile.update({
      where: { id: importId },
      data: { status: 'READY', suggestedFormat: suggestFormat(shapes) },
    });
  } catch (error) {
    // Cancelled by DELETE /api/imports/:id, which removes the staged pages and the row itself.
    if (signal.aborted) return;
    await discardStagedPages(importId);
    await prisma.importedFile.update({
      where: { id: importId },
      data: { status: 'FAILED', processedPages: 0, ...describeFailure(importId, error) },
    });
  } finally {
    await source?.close().catch((error: unknown) => console.error(`[imports] Could not close the source of import ${importId}:`, error));
  }
}

/**
 * Accepts an upload: checks it, records the import as PROCESSING, and starts the background work.
 * Throws a contract error (and removes the temp files) if the upload is refused outright.
 */
export async function startImport(userId: string, files: UploadedFile[]): Promise<string> {
  let importId: string;
  let container: Container;
  try {
    const kind = decideKind(files);
    container = await verifyContent(kind, files);
    const fileNames = files.map((file) => file.name);
    const suggestion = suggestFromNames(fileNames);
    const created = await prisma.importedFile.create({
      data: {
        userId,
        kind,
        fileNames,
        bytes: files.reduce((sum, file) => sum + file.size, 0),
        suggestedName: suggestion.name,
        suggestedChapterNumber: suggestion.chapterNumber,
      },
      select: { id: true },
    });
    importId = created.id;
  } catch (error) {
    await removeTempFiles(files);
    throw error;
  }

  const controller = new AbortController();
  const done = runImport(importId, userId, container, files, controller.signal)
    .catch((error: unknown) => console.error(`[imports] Import ${importId} could not be finished:`, error))
    .finally(() => {
      jobs.delete(importId);
      return removeTempFiles(files);
    });
  jobs.set(importId, { controller, done });
  return importId;
}

/** Stops the background work of an import, if any, and waits until it has let go of its files. */
export async function cancelImportJob(importId: string): Promise<void> {
  const job = jobs.get(importId);
  if (!job) return;
  job.controller.abort();
  await job.done;
}

/**
 * Run once at startup. Imports are processed inside the server process, so a restart loses the
 * ones in flight: they are marked FAILED with a message asking for a new upload, and whatever
 * they left in the temp folder is removed.
 */
export async function recoverInterruptedImports(): Promise<void> {
  const interrupted = await prisma.importedFile.findMany({ where: { status: 'PROCESSING' }, select: { id: true } });
  for (const { id } of interrupted) {
    await discardStagedPages(id);
    await prisma.importedFile.update({
      where: { id },
      data: {
        status: 'FAILED',
        processedPages: 0,
        errorCode: 'INTERNAL' satisfies ApiErrorCode,
        errorMessage: 'The server restarted while this upload was being processed. Upload it again.',
      },
    });
  }
  if (interrupted.length > 0) console.log(`[imports] Marked ${interrupted.length} interrupted import(s) as failed.`);

  await fs.mkdir(dirs.tmp, { recursive: true });
  const leftovers = await fs.readdir(dirs.tmp);
  await Promise.all(leftovers.map((name) => fs.rm(path.join(dirs.tmp, name), { recursive: true, force: true })));
}
