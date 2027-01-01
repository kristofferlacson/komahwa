import type {
  ChapterSummary,
  PageRef,
  ReadingPosition,
  TitleDetail,
  TitleSummary,
} from '../../../shared/contract.ts';
import type { Prisma } from '../generated/prisma/client.ts';
import { mostUsedSource } from '../source/index.ts';
import { maturityIn } from './genres.ts';
import { chapterFraction, toPercent, type ProgressMark } from './progress.ts';

/* ------------------------------------------------------------------ urls */

export const pageUrl = (pageId: string) => `/api/files/pages/${pageId}`;
export const pageThumbUrl = (pageId: string) => `/api/files/pages/${pageId}?variant=thumb`;

/** Cover keys end in a random id, so a slice of it makes a cache-busting version. */
export function coverUrl(titleId: string, coverKey: string | null): string | null {
  if (!coverKey) return null;
  const version = coverKey.slice(coverKey.lastIndexOf('/') + 1, coverKey.lastIndexOf('.')).slice(0, 8);
  return `/api/files/cover/${titleId}?v=${version}`;
}

/** One page of a chapter that lives at the chapter source, as this server passes it on. */
export const sourcePageUrl = (sourceChapterId: string, index: number) => `/api/catalog/pages/${encodeURIComponent(sourceChapterId)}/${index}`;

/**
 * Pages that live at the chapter source. The browser gets each one through this server. Their
 * size is passed on when the source gives it; otherwise it is not known until the page has loaded.
 */
export const toSourcePages = (key: string, sourceChapterId: string, pages: { width: number; height: number }[]): PageRef[] =>
  pages.map(({ width, height }, index) => {
    const url = sourcePageUrl(sourceChapterId, index);
    return { id: `${key}-${index}`, index, width, height, url, thumbUrl: url };
  });

export function toPageRef(page: { id: string; index: number; width: number; height: number }): PageRef {
  return {
    id: page.id,
    index: page.index,
    width: page.width,
    height: page.height,
    url: pageUrl(page.id),
    thumbUrl: pageThumbUrl(page.id),
  };
}

/* --------------------------------------------------------------- queries */

/** What a TitleSummary is built from. Always scoped to one account's shelf entry and progress. */
export const summaryInclude = (userId: string) =>
  ({
    libraryEntries: { where: { userId } },
    progress: { where: { userId } },
    chapters: { orderBy: { number: 'asc' }, select: { id: true, number: true, name: true, pageCount: true } },
  }) satisfies Prisma.TitleInclude;

/** What a TitleDetail is built from: the same, plus each chapter's dates and first page. */
export const detailInclude = (userId: string) =>
  ({
    libraryEntries: { where: { userId } },
    progress: { where: { userId } },
    chapters: {
      orderBy: { number: 'asc' },
      include: { pages: { orderBy: { index: 'asc' }, take: 1, select: { id: true } } },
    },
  }) satisfies Prisma.TitleInclude;

export type TitleRecord = Prisma.TitleGetPayload<{ include: ReturnType<typeof summaryInclude> }>;
export type TitleDetailRecord = Prisma.TitleGetPayload<{ include: ReturnType<typeof detailInclude> }>;
type ChapterRecord = TitleDetailRecord['chapters'][number];

/* ----------------------------------------------------------- serializers */

const latestOf = (a: Date, b: Date) => (a > b ? a : b);

export function toTitleSummary(title: TitleRecord): TitleSummary {
  const entry = title.libraryEntries[0];
  const marks = new Map(title.progress.map((mark) => [mark.chapterId, mark]));
  const chapterCount = title.chapters.length;
  const chaptersRead = title.chapters.filter((chapter) => marks.get(chapter.id)?.completedAt).length;

  // The reader's place is the chapter they touched last.
  const latest = title.progress.reduce<TitleRecord['progress'][number] | null>(
    (newest, mark) => (!newest || mark.updatedAt > newest.updatedAt ? mark : newest),
    null,
  );
  const touched = latest ? title.chapters.findIndex((chapter) => chapter.id === latest.chapterId) : -1;

  let position: ReadingPosition | null = null;
  if (latest && touched >= 0) {
    // Having finished that chapter, the place to pick up is the next one that is not finished.
    // If nothing is left, the place stays at the end of the last chapter read.
    const upNext = latest.completedAt
      ? title.chapters.find((chapter, index) => index > touched && !marks.get(chapter.id)?.completedAt)
      : undefined;
    const current = upNext ?? title.chapters[touched]!;
    const mark = marks.get(current.id);
    // Finished chapters, plus how far into the current one if it is not finished yet.
    const partial = mark?.completedAt ? 0 : chapterFraction(mark, current.pageCount);
    position = {
      chapterId: current.id,
      chapterNumber: current.number,
      chapterName: current.name,
      pageIndex: mark ? Math.min(mark.pageIndex, Math.max(0, current.pageCount - 1)) : 0,
      pageCount: current.pageCount,
      percent: toPercent((chaptersRead + partial) / chapterCount),
      updatedAt: latest.updatedAt.toISOString(),
    };
  }

  return {
    id: title.id,
    name: title.name,
    format: title.format,
    author: title.author,
    genres: title.genres,
    maturity: maturityIn(title.genres),
    publicationStatus: title.publicationStatus,
    // The reader's own cover wins; a title added from the catalogue falls back to the catalogue's image.
    coverUrl: coverUrl(title.id, title.coverKey) ?? title.externalCoverUrl,
    catalogId: title.catalogId,
    isSample: title.isSample,
    shelf: entry?.shelf ?? 'PLAN_TO_READ',
    favorite: entry?.favorite ?? false,
    rating: entry?.rating ?? null,
    chapterCount,
    chaptersRead,
    position,
    createdAt: title.createdAt.toISOString(),
    updatedAt: (entry ? latestOf(title.updatedAt, entry.updatedAt) : title.updatedAt).toISOString(),
    lastReadAt: latest ? latest.updatedAt.toISOString() : null,
  };
}

export function toChapterSummary(chapter: ChapterRecord, mark: ProgressMark | undefined): ChapterSummary {
  const firstPage = chapter.pages[0];
  return {
    id: chapter.id,
    number: chapter.number,
    name: chapter.name,
    pageCount: chapter.pageCount,
    createdAt: chapter.createdAt.toISOString(),
    read: Boolean(mark?.completedAt),
    percent: toPercent(chapterFraction(mark, chapter.pageCount)),
    thumbUrl: firstPage ? pageThumbUrl(firstPage.id) : null,
    fromSource: chapter.sourceId !== null,
  };
}

export function toTitleDetail(title: TitleDetailRecord): TitleDetail {
  const marks = new Map(title.progress.map((mark) => [mark.chapterId, mark]));
  return {
    ...toTitleSummary(title),
    artist: title.artist,
    description: title.description,
    tags: title.tags,
    releaseYear: title.releaseYear,
    notes: title.libraryEntries[0]?.notes ?? null,
    chapters: title.chapters.map((chapter) => toChapterSummary(chapter, marks.get(chapter.id))),
    source: mostUsedSource(title.chapters.map((chapter) => chapter.sourceId)),
  };
}
