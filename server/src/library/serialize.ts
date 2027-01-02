import type { ChapterSummary, PageRef, PublicationStatus, Shelf, Format, TitleDetail, TitleSummary } from '../../../shared/contract.ts';
import { Prisma } from '../generated/prisma/client.ts';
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

/** What a TitleSummary is built from. */
interface TitleRow {
  id: string;
  name: string;
  format: Format;
  publicationStatus: PublicationStatus;
  author: string | null;
  artist: string | null;
  genres: string[];
  tags: string[];
  coverKey: string | null;
  externalCoverUrl: string | null;
  catalogId: number | null;
  isSample: boolean;
  /** The details above and below that the reader changed. */
  edits: object;
  shelf: Shelf;
  favorite: boolean;
  rating: number | null;
  createdAt: Date;
  chapterCount: number;
  chaptersRead: number;
  secondsRead: number;
  /** Null when the reader never opened the title. */
  lastReadAt: Date | null;
  /** The chapter to open next, and how far the reader is in it. */
  nextId: string | null;
  nextNumber: number;
  nextName: string | null;
  nextPages: number;
  pageIndex: number | null;
  scrollRatio: number;
  read: boolean;
}

/** What a TitleDetail is built from: the same and more. */
export interface TitleDetailRow extends TitleRow {
  description: string | null;
  releaseYear: number | null;
  notes: string | null;
  source: string | null;
  chapters: { id: string; number: number; name: string | null; pageCount: number; sourceId: string | null; pageIndex: number | null; scrollRatio: number; read: boolean }[];
}

/** For `titlesOf`: what only a title shown in full needs. */
const IN_FULL = Prisma.sql`,
  t.description, t."releaseYear", e.notes, e.source,
  (
    SELECT COALESCE(json_agg(json_build_object(
      'id', c.id, 'number', c.number, 'name', c.name, 'pageCount', COALESCE(p."pageCount", c."pageCount"), 'sourceId', c."sourceId",
      'pageIndex', p."pageIndex", 'scrollRatio', p."scrollRatio", 'read', p."completedAt" IS NOT NULL
    ) ORDER BY c.number), '[]')
    FROM "Chapter" c LEFT JOIN "ReadingProgress" p ON p."chapterId" = c.id AND p."userId" = e."userId"
    WHERE c."titleId" = t.id
  ) AS chapters`;

/**
 * Library titles with everything shown about them, in one statement: the database can be far away, and
 * each question to it is a trip there and back. `entries` says which: a SELECT of library entries, or a
 * change to one that hands it back (RETURNING), which shows the title as it is after the change.
 *
 * The reader's place is the chapter they touched last. Having finished that one, it is the next one
 * they have not finished, or still the last one read when nothing is left. A title they never opened
 * starts at its first chapter.
 */
export const titlesOf = (entries: Prisma.Sql, inFull = false) => Prisma.sql`
  WITH e AS (${entries})
  SELECT
    t.id, t.name, t.format, t."publicationStatus", t.author, t.artist, t.genres, t.tags, t."coverKey", t."externalCoverUrl", t."catalogId", t."isSample",
    e.edits, e.shelf, e.favorite, e.rating, e."createdAt",
    (SELECT count(*)::int FROM "Chapter" c WHERE c."titleId" = t.id) AS "chapterCount", so_far."chaptersRead", so_far."secondsRead", last."updatedAt" AS "lastReadAt",
    next.id AS "nextId", next.number AS "nextNumber", next.name AS "nextName", COALESCE(mark."pageCount", next."pageCount") AS "nextPages",
    mark."pageIndex", mark."scrollRatio", mark."completedAt" IS NOT NULL AS read
    ${inFull ? IN_FULL : Prisma.empty}
  FROM e
  JOIN "Title" t ON t.id = e."titleId"
  CROSS JOIN LATERAL (
    SELECT count("completedAt")::int AS "chaptersRead", COALESCE(sum("secondsRead"), 0)::int AS "secondsRead"
    FROM "ReadingProgress" p WHERE p."userId" = e."userId" AND p."titleId" = t.id
  ) so_far
  LEFT JOIN LATERAL (
    SELECT c.id, c.number, p."completedAt", p."updatedAt"
    FROM "ReadingProgress" p JOIN "Chapter" c ON c.id = p."chapterId"
    WHERE p."userId" = e."userId" AND p."titleId" = t.id
    ORDER BY p."updatedAt" DESC LIMIT 1
  ) last ON true
  LEFT JOIN LATERAL (
    SELECT c.id FROM "Chapter" c
    WHERE c."titleId" = t.id AND (last.id IS NULL OR (last."completedAt" IS NOT NULL AND c.number > last.number))
      AND NOT EXISTS (SELECT 1 FROM "ReadingProgress" p WHERE p."userId" = e."userId" AND p."chapterId" = c.id AND p."completedAt" IS NOT NULL)
    ORDER BY c.number LIMIT 1
  ) unread ON true
  LEFT JOIN "Chapter" next ON next.id = COALESCE(unread.id, last.id)
  LEFT JOIN "ReadingProgress" mark ON mark."chapterId" = next.id AND mark."userId" = e."userId"`;

/* ----------------------------------------------------------- serializers */

export function toTitleSummary(row: TitleRow): TitleSummary {
  const title = { ...row, ...row.edits };
  const mark = progressMark(row);
  return {
    id: title.id,
    name: title.name,
    format: title.format,
    author: title.author,
    artist: title.artist,
    genres: title.genres,
    tags: title.tags,
    // The series' own mark counts, whatever genres the reader wrote down.
    maturity: maturityIn(row.genres),
    publicationStatus: title.publicationStatus,
    coverUrl: coverUrl(title.id, title.coverKey) ?? title.externalCoverUrl,
    catalogId: title.catalogId,
    isSample: title.isSample,
    shelf: title.shelf,
    favorite: title.favorite,
    rating: title.rating,
    chapterCount: title.chapterCount,
    chaptersRead: title.chaptersRead,
    secondsRead: title.secondsRead,
    position:
      title.nextId && title.lastReadAt
        ? {
            chapterId: title.nextId,
            chapterNumber: title.nextNumber,
            chapterName: title.nextName,
            pageIndex: mark ? Math.min(mark.pageIndex, Math.max(0, title.nextPages - 1)) : 0,
            pageCount: title.nextPages,
            // Finished chapters, plus how far into the current one if it is not finished yet.
            percent: toPercent((title.chaptersRead + (mark?.read ? 0 : chapterFraction(mark, title.nextPages))) / title.chapterCount),
            updatedAt: title.lastReadAt.toISOString(),
          }
        : null,
    nextChapterId: title.nextId,
    createdAt: title.createdAt.toISOString(),
  };
}

const progressMark = ({ pageIndex, scrollRatio, read }: { pageIndex: number | null; scrollRatio: number; read: boolean }): ProgressMark | undefined =>
  pageIndex === null ? undefined : { pageIndex, scrollRatio, read };

function toChapterSummary({ id, number, name, pageCount, sourceId, ...chapter }: TitleDetailRow['chapters'][number]): ChapterSummary {
  return { id, number, name, pageCount, read: chapter.read, percent: toPercent(chapterFraction(progressMark(chapter), pageCount)), fromSource: sourceId !== null };
}

export function toTitleDetail(row: TitleDetailRow): TitleDetail {
  const title = { ...row, ...row.edits };
  return {
    ...toTitleSummary(row),
    description: title.description,
    releaseYear: title.releaseYear,
    notes: title.notes,
    chapters: title.chapters.map(toChapterSummary),
    source: title.source ?? mostUsedSource(title.chapters.map((chapter) => chapter.sourceId)),
  };
}
