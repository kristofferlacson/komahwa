import type { ChapterDetail, ChapterSummary, PageRef } from '../../../shared/contract.ts';
import { isUniqueViolation, prisma } from '../db.ts';
import { ApiError, notFound } from '../errors.ts';
import { chapterPages } from '../source/mangadex.ts';
import { removeStoredFiles } from '../storage/index.ts';
import { scrollRatioForPage } from './progress.ts';
import type { ChapterPatchData, ProgressData } from './schemas.ts';
import { toChapterSummary, toPageRef } from './serialize.ts';
import { pageFileKeys } from './titles.ts';

/** "Chapter 12 already exists" as a CONFLICT that points at the field the person has to change. */
export function duplicateChapterNumber(field: string, number: number): ApiError {
  const message = `This title already has a chapter ${number}. Choose a different chapter number.`;
  return new ApiError('CONFLICT', message, { [field]: message });
}

/** Pages of a chapter that lives at the source. Their size is not known until the browser has loaded them. */
async function sourcePages(chapter: { id: string; sourceId: string; pageCount: number }): Promise<PageRef[]> {
  const urls = await chapterPages(chapter.sourceId);
  // The source's own count can be off by a page; progress is measured against what is really there.
  if (urls.length !== chapter.pageCount) await prisma.chapter.update({ where: { id: chapter.id }, data: { pageCount: urls.length } });
  return urls.map((url, index) => ({ id: `${chapter.id}-${index}`, index, width: 0, height: 0, url, thumbUrl: url }));
}

/** A chapter counts as the caller's when its title is theirs. */
const ownedChapter = (userId: string, chapterId: string) => ({ id: chapterId, title: { ownerId: userId } });

export async function getChapterDetail(userId: string, chapterId: string): Promise<ChapterDetail> {
  const chapter = await prisma.chapter.findFirst({
    where: ownedChapter(userId, chapterId),
    include: {
      title: { select: { id: true, name: true, format: true } },
      pages: { orderBy: { index: 'asc' } },
      progress: { where: { userId } },
    },
  });
  if (!chapter) throw notFound('That chapter');

  const siblings = await prisma.chapter.findMany({
    where: { titleId: chapter.titleId },
    orderBy: { number: 'asc' },
    select: { id: true },
  });
  const here = siblings.findIndex((sibling) => sibling.id === chapter.id);
  const mark = chapter.progress[0];
  const { sourceId } = chapter;
  // Pages stored here win; a chapter without any is read from the source.
  const pages = chapter.pages.length > 0 || !sourceId ? chapter.pages.map(toPageRef) : await sourcePages({ ...chapter, sourceId });

  return {
    id: chapter.id,
    number: chapter.number,
    name: chapter.name,
    titleId: chapter.title.id,
    titleName: chapter.title.name,
    format: chapter.title.format,
    pages,
    prevChapterId: siblings[here - 1]?.id ?? null,
    nextChapterId: siblings[here + 1]?.id ?? null,
    position: mark ? { pageIndex: mark.pageIndex, scrollRatio: mark.scrollRatio } : null,
  };
}

export async function updateChapter(userId: string, chapterId: string, patch: ChapterPatchData): Promise<ChapterSummary> {
  const existing = await prisma.chapter.findFirst({ where: ownedChapter(userId, chapterId), select: { id: true } });
  if (!existing) throw notFound('That chapter');

  try {
    const chapter = await prisma.chapter.update({
      where: { id: chapterId },
      data: { number: patch.number, name: patch.name },
      include: {
        pages: { orderBy: { index: 'asc' }, take: 1, select: { id: true } },
        progress: { where: { userId } },
      },
    });
    return toChapterSummary(chapter, chapter.progress[0]);
  } catch (error) {
    if (patch.number !== undefined && isUniqueViolation(error)) throw duplicateChapterNumber('number', patch.number);
    throw error;
  }
}

export async function deleteChapter(userId: string, chapterId: string): Promise<void> {
  const existing = await prisma.chapter.findFirst({ where: ownedChapter(userId, chapterId), select: { id: true } });
  if (!existing) throw notFound('That chapter');

  const files = await pageFileKeys({ userId, chapterId });
  await prisma.chapter.delete({ where: { id: chapterId } });
  await removeStoredFiles(files);
}

export async function saveProgress(userId: string, chapterId: string, input: ProgressData): Promise<void> {
  const chapter = await prisma.chapter.findFirst({
    where: ownedChapter(userId, chapterId),
    select: { id: true, titleId: true, pageCount: true },
  });
  if (!chapter) throw notFound('That chapter');

  // A page number past the end (the chapter may have changed since the reader loaded it) lands on the last page.
  const pageIndex = Math.min(input.pageIndex, Math.max(0, chapter.pageCount - 1));
  const scrollRatio = input.scrollRatio ?? scrollRatioForPage(pageIndex, chapter.pageCount);
  const seconds = Math.round(input.secondsDelta ?? 0);
  const now = new Date();

  const existing = await prisma.readingProgress.findUnique({
    where: { userId_chapterId: { userId, chapterId } },
    select: { completedAt: true },
  });
  // Finishing a chapter sticks: reading it again does not un-finish it.
  const completedAt = existing?.completedAt ?? (input.completed ? now : null);

  await prisma.readingProgress.upsert({
    where: { userId_chapterId: { userId, chapterId } },
    create: { userId, chapterId, titleId: chapter.titleId, pageIndex, scrollRatio, completedAt, secondsRead: seconds },
    // updatedAt is set explicitly so the row counts as "read now" even when nothing else changed.
    update: { pageIndex, scrollRatio, completedAt, secondsRead: { increment: seconds }, updatedAt: now },
  });

  // Opening a chapter for the first time means the title is no longer only planned. Other shelves
  // (on hold, dropped, completed) are the reader's own decision and are left as they are.
  if (!existing) {
    await prisma.libraryEntry.updateMany({
      where: { userId, titleId: chapter.titleId, shelf: 'PLAN_TO_READ' },
      data: { shelf: 'READING' },
    });
  }
}
