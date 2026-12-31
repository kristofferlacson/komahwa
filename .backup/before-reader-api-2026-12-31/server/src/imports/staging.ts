import type { ApiErrorCode, ImportState, ImportStatus } from '../../../shared/contract.ts';
import { prisma } from '../db.ts';
import { ApiError, invalidField, notFound } from '../errors.ts';
import type { Prisma } from '../generated/prisma/client.ts';
import { toPageRef } from '../library/serialize.ts';
import { removeStoredFiles } from '../storage/index.ts';
import { cancelImportJob, discardStagedPages } from './pipeline.ts';
import type { ImportPatchData } from './schemas.ts';

const withPages = { pages: { orderBy: { index: 'asc' } } } satisfies Prisma.ImportedFileInclude;
export type ImportRecord = Prisma.ImportedFileGetPayload<{ include: typeof withPages }>;

const NOT_READY: Record<Exclude<ImportStatus, 'READY'>, string> = {
  PROCESSING: 'This import is still being processed. Wait until it is ready, then try again.',
  FAILED: 'This import failed, so there is nothing to save. Delete it and upload the file again.',
  COMMITTED: 'This import has already been saved to your library.',
};

/** Why an import cannot be edited or committed right now. */
export const notReady = (status: Exclude<ImportStatus, 'READY'>) => new ApiError('IMPORT_NOT_READY', NOT_READY[status]);

/** Another request changed the import between this request's check and its write. */
export const changedMeanwhile = () =>
  new ApiError('IMPORT_NOT_READY', 'This import changed while you were working on it. Reload it and try again.');

export function toImportState(record: ImportRecord): ImportState {
  return {
    id: record.id,
    status: record.status,
    kind: record.kind,
    fileNames: record.fileNames,
    bytes: Number(record.bytes),
    totalPages: record.totalPages,
    processedPages: record.processedPages,
    error: record.errorCode ? { code: record.errorCode as ApiErrorCode, message: record.errorMessage ?? '' } : null,
    pages: record.pages.map((page) => ({ ...toPageRef(page), name: page.originalName })),
    suggested: {
      name: record.suggestedName,
      chapterNumber: record.suggestedChapterNumber,
      format: record.suggestedFormat,
    },
    createdAt: record.createdAt.toISOString(),
  };
}

/** An import of this account with its staged pages in reading order, or a 404. */
export async function findImport(userId: string, importId: string): Promise<ImportRecord> {
  const record = await prisma.importedFile.findFirst({ where: { id: importId, userId }, include: withPages });
  if (!record) throw notFound('That import');
  return record;
}

export async function getImportState(userId: string, importId: string): Promise<ImportState> {
  return toImportState(await findImport(userId, importId));
}

/**
 * Takes the row lock on a READY import for the rest of the transaction, so an edit and a commit
 * of the same import cannot interleave. Returns false if the import is no longer READY.
 */
export async function claimReadyImport(
  tx: Prisma.TransactionClient,
  userId: string,
  importId: string,
  status: 'READY' | 'COMMITTED',
): Promise<boolean> {
  const claimed = await tx.importedFile.updateMany({ where: { id: importId, userId, status: 'READY' }, data: { status } });
  return claimed.count === 1;
}

/** Renumbers pages 0..n-1 in the given order, in one statement. */
export async function writePageOrder(tx: Prisma.TransactionClient, importId: string, orderedPageIds: string[]): Promise<void> {
  await tx.$executeRaw`
    UPDATE "Page" AS page
    SET "index" = (position.ordinal - 1)::int
    FROM unnest(${orderedPageIds}::text[]) WITH ORDINALITY AS position(id, ordinal)
    WHERE page.id = position.id AND page."importId" = ${importId}`;
}

/** Removes and reorders staged pages. Only a READY import can be edited. */
export async function editImport(userId: string, importId: string, patch: ImportPatchData): Promise<ImportState> {
  const record = await findImport(userId, importId);
  if (record.status !== 'READY') throw notReady(record.status);

  const staged = new Map(record.pages.map((page) => [page.id, page]));
  const removing = new Set(patch.removePageIds ?? []);
  for (const pageId of removing) {
    if (!staged.has(pageId)) {
      throw invalidField('removePageIds', 'One of the pages to remove is not part of this import. Reload the import and try again.');
    }
  }
  const remaining = record.pages.filter((page) => !removing.has(page.id)).map((page) => page.id);
  if (remaining.length === 0) {
    throw invalidField('removePageIds', 'An import needs at least one page. Delete the import instead if you do not want it.');
  }

  let order = remaining;
  if (patch.order) {
    const listed = new Set(patch.order);
    const complete = patch.order.length === remaining.length && listed.size === remaining.length && remaining.every((pageId) => listed.has(pageId));
    if (!complete) {
      throw invalidField('order', 'The new order must list every remaining page exactly once. Reload the import and try again.');
    }
    order = patch.order;
  }

  await prisma.$transaction(async (tx) => {
    if (!(await claimReadyImport(tx, userId, importId, 'READY'))) throw changedMeanwhile();
    if (removing.size > 0) await tx.page.deleteMany({ where: { importId, id: { in: [...removing] } } });
    await writePageOrder(tx, importId, order);
  });
  await removeStoredFiles([...removing].flatMap((pageId) => [staged.get(pageId)?.storageKey, staged.get(pageId)?.thumbKey]));

  return getImportState(userId, importId);
}

/** Deletes an import. Staged pages and their files go with it; a committed chapter is left alone. */
export async function deleteImport(userId: string, importId: string): Promise<void> {
  const record = await prisma.importedFile.findFirst({ where: { id: importId, userId }, select: { id: true } });
  if (!record) throw notFound('That import');

  await cancelImportJob(importId);
  await discardStagedPages(importId);
  await prisma.importedFile.delete({ where: { id: importId } });
}
