import type { ImportCommitResponse } from '../../../shared/contract.ts';
import { isUniqueViolation, prisma } from '../db.ts';
import { ApiError, invalidField, notFound } from '../errors.ts';
import { duplicateChapterNumber } from '../library/chapters.ts';
import { storeCoverFromPage } from '../library/cover.ts';
import { getTitleDetail, newTitleData } from '../library/titles.ts';
import { removeStoredFiles } from '../storage/index.ts';
import type { ImportCommitData } from './schemas.ts';
import { changedMeanwhile, claimReadyImport, findImport, notReady } from './staging.ts';

/**
 * Turns a READY import into a chapter: creates the title if asked to, attaches the staged pages
 * in their current order, and sets the cover when one was chosen or the title has none yet.
 */
export async function commitImport(userId: string, importId: string, input: ImportCommitData): Promise<ImportCommitResponse> {
  const record = await findImport(userId, importId);
  if (record.status !== 'READY') throw notReady(record.status);
  const firstPage = record.pages[0];
  if (!firstPage) {
    throw new ApiError('NO_PAGES_FOUND', 'This import has no pages left to save. Delete it and upload the file again.');
  }

  let existingTitle: { id: string; coverKey: string | null; externalCoverUrl: string | null } | null = null;
  if (input.titleId) {
    existingTitle = await prisma.title.findFirst({
      where: { id: input.titleId, ownerId: userId },
      select: { id: true, coverKey: true, externalCoverUrl: true },
    });
    if (!existingTitle) throw notFound('That title');
    const taken = await prisma.chapter.findFirst({
      where: { titleId: existingTitle.id, number: input.chapterNumber },
      select: { id: true },
    });
    if (taken) throw duplicateChapterNumber('chapterNumber', input.chapterNumber);
  }

  // An explicit choice always wins; otherwise the first page becomes the cover of a title that has none.
  // A title added from the catalogue already shows the catalogue cover, so it keeps that.
  const hasCover = Boolean(existingTitle?.coverKey || existingTitle?.externalCoverUrl);
  let coverPage = hasCover ? undefined : firstPage;
  if (input.coverPageId) {
    coverPage = record.pages.find((page) => page.id === input.coverPageId);
    if (!coverPage) throw invalidField('coverPageId', 'That page is not part of this import. Choose one of its pages as the cover.');
  }
  const coverKey = coverPage ? await storeCoverFromPage(userId, coverPage) : undefined;

  let saved: { titleId: string; chapterId: string };
  try {
    saved = await prisma.$transaction(async (tx) => {
      if (!(await claimReadyImport(tx, userId, importId, 'COMMITTED'))) throw changedMeanwhile();

      let titleId = existingTitle?.id;
      if (!titleId) {
        // The request schema guarantees newTitle whenever titleId is absent; this keeps that explicit.
        if (!input.newTitle) throw invalidField('titleId', 'Choose the title this chapter belongs to, or enter the details of a new one.');
        // A title that starts life as an import is one the person is reading now.
        const created = await tx.title.create({ data: newTitleData(userId, input.newTitle, 'READING'), select: { id: true } });
        titleId = created.id;
      }
      if (coverKey) await tx.title.update({ where: { id: titleId }, data: { coverKey } });

      // Read the pages again under the lock: the order on screen is the order that gets saved.
      const pages = await tx.page.findMany({ where: { importId }, orderBy: { index: 'asc' }, select: { id: true } });
      const chapter = await tx.chapter.create({
        data: { titleId, number: input.chapterNumber, name: input.chapterName, pageCount: pages.length },
        select: { id: true },
      });
      await tx.$executeRaw`
        UPDATE "Page" AS page
        SET "index" = (position.ordinal - 1)::int, "chapterId" = ${chapter.id}, "importId" = NULL
        FROM unnest(${pages.map((page) => page.id)}::text[]) WITH ORDINALITY AS position(id, ordinal)
        WHERE page.id = position.id AND page."importId" = ${importId}`;
      await tx.importedFile.update({ where: { id: importId }, data: { chapterId: chapter.id } });

      return { titleId, chapterId: chapter.id };
    });
  } catch (error) {
    await removeStoredFiles([coverKey]);
    // Two commits raced for the same chapter number; the database's unique index settled it.
    if (isUniqueViolation(error)) throw duplicateChapterNumber('chapterNumber', input.chapterNumber);
    throw error;
  }
  if (coverKey) await removeStoredFiles([existingTitle?.coverKey]);

  return { title: await getTitleDetail(userId, saved.titleId), chapterId: saved.chapterId };
}
