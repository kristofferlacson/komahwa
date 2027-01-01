import type { Bookmark } from '../../../shared/contract.ts';
import { prisma } from '../db.ts';
import { invalidField, notFound } from '../errors.ts';
import { ownedChapter } from './chapters.ts';
import { maturityIn } from './genres.ts';
import { pageThumbUrl, sourcePageUrl } from './serialize.ts';

/** Every page the account has marked, the newest first, each with the picture of its page. */
export async function listBookmarks(userId: string): Promise<Bookmark[]> {
  const marks = await prisma.bookmark.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    include: {
      chapter: {
        select: {
          number: true,
          name: true,
          pageCount: true,
          sourceId: true,
          title: { select: { id: true, name: true, genres: true } },
          // Only chapters whose pages are stored here have any (the samples); they are short.
          pages: { select: { id: true, index: true } },
        },
      },
    },
  });
  return marks.map(({ id, chapterId, pageIndex, createdAt, chapter }) => {
    const stored = chapter.pages.find((page) => page.index === pageIndex);
    return {
      id,
      chapterId,
      chapterNumber: chapter.number,
      chapterName: chapter.name,
      titleId: chapter.title.id,
      titleName: chapter.title.name,
      maturity: maturityIn(chapter.title.genres),
      pageIndex,
      // Pages stored here win, as they do in the reader; otherwise the page is at the source.
      imageUrl: stored ? pageThumbUrl(stored.id) : chapter.sourceId ? sourcePageUrl(chapter.sourceId, pageIndex) : null,
      createdAt: createdAt.toISOString(),
    };
  });
}

/** Marks a page of one of the account's chapters. Marking it twice changes nothing. */
export async function addBookmark(userId: string, chapterId: string, pageIndex: number): Promise<void> {
  const chapter = await prisma.chapter.findFirst({ where: ownedChapter(userId, chapterId), select: { pageCount: true } });
  if (!chapter) throw notFound('That chapter');
  if (pageIndex >= chapter.pageCount) throw invalidField('pageIndex', 'That page is past the end of the chapter.');
  await prisma.bookmark.upsert({
    where: { userId_chapterId_pageIndex: { userId, chapterId, pageIndex } },
    create: { userId, chapterId, pageIndex },
    update: {},
  });
}

/** Unmarks a page. A page that was not marked is left as it is. */
export async function removeBookmark(userId: string, chapterId: string, pageIndex: number): Promise<void> {
  await prisma.bookmark.deleteMany({ where: { userId, chapterId, pageIndex } });
}
