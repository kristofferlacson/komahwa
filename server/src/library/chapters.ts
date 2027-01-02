import { randomUUID } from 'node:crypto';
import type { ChapterDetail, Format } from '../../../shared/contract.ts';
import { prisma } from '../db.ts';
import { notFound } from '../errors.ts';
import { chapterPages } from '../source/index.ts';
import { removeStoredFiles } from '../storage/index.ts';
import { scrollRatioForPage } from './progress.ts';
import type { ProgressData } from './schemas.ts';
import { toPageRef, toSourcePages } from './serialize.ts';
import { readFrom } from './source.ts';
import { pageFileKeys } from './titles.ts';

interface ChapterRow {
  id: string;
  number: number;
  name: string | null;
  sourceId: string | null;
  titleId: string;
  titleName: string;
  format: Format;
  catalogId: number | null;
  source: string | null;
  pageIndex: number | null;
  scrollRatio: number;
  prevChapterId: string | null;
  nextChapterId: string | null;
  /** Only a chapter from before 2027 has pages stored here. */
  stored: { id: string; index: number; width: number; height: number }[];
}

/** A chapter of a title in the reader's library. Like the library itself, it is read in one statement. */
export async function getChapterDetail(userId: string, chapterId: string): Promise<ChapterDetail> {
  const [chapter] = await prisma.$queryRaw<ChapterRow[]>`
    SELECT
      c.id, c.number, c.name, c."sourceId", t.id AS "titleId", COALESCE(e.edits ->> 'name', t.name) AS "titleName", COALESCE(e.edits ->> 'format', t.format::text) AS format,
      t."catalogId", e.source, p."pageIndex", p."scrollRatio",
      (SELECT id FROM "Chapter" WHERE "titleId" = t.id AND number < c.number ORDER BY number DESC LIMIT 1) AS "prevChapterId",
      (SELECT id FROM "Chapter" WHERE "titleId" = t.id AND number > c.number ORDER BY number LIMIT 1) AS "nextChapterId",
      (SELECT COALESCE(json_agg(json_build_object('id', id, 'index', index, 'width', width, 'height', height) ORDER BY index), '[]') FROM "Page" WHERE "chapterId" = c.id) AS stored
    FROM "Chapter" c
    JOIN "Title" t ON t.id = c."titleId"
    JOIN "LibraryEntry" e ON e."titleId" = t.id AND e."userId" = ${userId}
    LEFT JOIN "ReadingProgress" p ON p."chapterId" = c.id AND p."userId" = e."userId"
    WHERE c.id = ${chapterId}`;
  if (!chapter) throw notFound('That chapter');

  let pages = chapter.stored.map(toPageRef);
  // Pages stored here win; a chapter without any is read from the source.
  if (pages.length === 0 && chapter.sourceId) {
    const sourceId = await readFrom({ ...chapter, sourceId: chapter.sourceId });
    pages = toSourcePages(chapter.id, sourceId, await chapterPages(sourceId));
  }
  return {
    id: chapter.id,
    number: chapter.number,
    name: chapter.name,
    titleId: chapter.titleId,
    titleName: chapter.titleName,
    format: chapter.format,
    pages,
    prevChapterId: chapter.prevChapterId,
    nextChapterId: chapter.nextChapterId,
    position: chapter.pageIndex === null ? null : { pageIndex: chapter.pageIndex, scrollRatio: chapter.scrollRatio },
  };
}

/** Deletes a chapter whose pages are stored here. One of a shared series belongs to everyone, and stays. */
export async function deleteChapter(userId: string, chapterId: string): Promise<void> {
  const files = await pageFileKeys({ userId, chapterId });
  const { count } = await prisma.chapter.deleteMany({ where: { id: chapterId, title: { ownerId: userId } } });
  if (count === 0) throw notFound('That chapter');
  await removeStoredFiles(files);
}

/** Saves the reader's place. This happens every few seconds while they read, so it is one statement too. */
export async function saveProgress(userId: string, chapterId: string, input: ProgressData): Promise<void> {
  const { pageCount = null, completed = false, secondsDelta = 0 } = input;
  const pageIndex = pageCount === null ? input.pageIndex : Math.min(input.pageIndex, pageCount - 1);
  const scrollRatio = input.scrollRatio ?? scrollRatioForPage(pageIndex, pageCount ?? 0);
  const now = new Date();
  const [{ saved }] = await prisma.$queryRaw<[{ saved: number }]>`
    WITH mark AS (
      INSERT INTO "ReadingProgress" AS p (id, "userId", "titleId", "chapterId", "pageIndex", "pageCount", "scrollRatio", "completedAt", "secondsRead", "createdAt", "updatedAt")
      SELECT ${randomUUID()}, e."userId", e."titleId", c.id, ${pageIndex}, ${pageCount}, ${scrollRatio}, ${completed ? now : null}, ${Math.round(secondsDelta)}, ${now}, ${now}
      FROM "Chapter" c JOIN "LibraryEntry" e ON e."titleId" = c."titleId" AND e."userId" = ${userId}
      WHERE c.id = ${chapterId}
      ON CONFLICT ("userId", "chapterId") DO UPDATE SET
        "pageIndex" = EXCLUDED."pageIndex", "pageCount" = COALESCE(EXCLUDED."pageCount", p."pageCount"), "scrollRatio" = EXCLUDED."scrollRatio",
        -- Finishing a chapter sticks: reading it again does not un-finish it.
        "completedAt" = COALESCE(p."completedAt", EXCLUDED."completedAt"),
        "secondsRead" = p."secondsRead" + EXCLUDED."secondsRead", "updatedAt" = EXCLUDED."updatedAt"
      -- A row that was only just made has no older version: that is what xmax says.
      RETURNING "titleId", xmax = 0 AS opened
    ), shelved AS (
      -- Opening a chapter for the first time means the title is no longer only planned. The other shelves are the reader's own decision.
      UPDATE "LibraryEntry" e SET shelf = 'READING', "updatedAt" = ${now} FROM mark
      WHERE mark.opened AND e."userId" = ${userId} AND e."titleId" = mark."titleId" AND e.shelf = 'PLAN_TO_READ'
    )
    SELECT count(*)::int AS saved FROM mark`;
  if (saved === 0) throw notFound('That chapter');
}
