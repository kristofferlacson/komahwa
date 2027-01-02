import { randomUUID } from 'node:crypto';
import { prisma } from '../db.ts';
import type { Prisma } from '../generated/prisma/client.ts';
import { forEachConcurrent } from '../lib/async.ts';
import { storeCoverFromImage } from '../library/cover.ts';
import { scrollRatioForPage } from '../library/progress.ts';
import { deleteTitles } from '../library/titles.ts';
import { removeStoredFiles } from '../storage/index.ts';
import { SAMPLE_TITLES, type SampleTitle } from './catalog.ts';
import { renderSampleCover } from './cover-art.ts';
import { storePage, type StoredPage } from './store-page.ts';
import { renderMangaPage } from './manga-art.ts';
import { renderManhwaStrip } from './manhwa-art.ts';

/** How many pages are drawn and stored at once. */
const PAGE_CONCURRENCY = 6;
const HOUR = 60 * 60 * 1000;

interface PageJob {
  chapterNumber: number;
  index: number;
}

function drawPage(title: SampleTitle, job: PageJob): Promise<Buffer> {
  const seed = `${title.key}:${job.chapterNumber}:${job.index}`;
  return title.format === 'MANGA'
    ? renderMangaPage(seed, job.index + 1)
    : renderManhwaStrip(seed, title.palette, title.darkGutters === true);
}

/** Draws and stores every page and the cover of one demo title, then writes its rows in one transaction. */
async function createSampleTitle(userId: string, title: SampleTitle): Promise<void> {
  const written: string[] = [];
  try {
    const jobs = title.chapters.flatMap((chapter) =>
      Array.from({ length: chapter.pages }, (_, index): PageJob => ({ chapterNumber: chapter.number, index })),
    );
    const stored = new Map<PageJob, StoredPage>();
    await forEachConcurrent(jobs, PAGE_CONCURRENCY, async (job) => {
      const page = await storePage(userId, `${title.name} ${job.chapterNumber}-${job.index + 1}`, await drawPage(title, job));
      written.push(page.storageKey, page.thumbKey);
      stored.set(job, page);
    });
    const coverKey = await storeCoverFromImage(userId, await renderSampleCover(title));
    written.push(coverKey);

    const now = Date.now();
    const chapters = title.chapters.map((chapter) => ({ ...chapter, id: randomUUID() }));
    const pagesOf = (chapterNumber: number): Prisma.PageUncheckedCreateWithoutChapterInput[] =>
      jobs
        .filter((job) => job.chapterNumber === chapterNumber)
        .flatMap((job) => {
          const page = stored.get(job);
          return page ? [{ ...page, userId, index: job.index, originalName: `page-${String(job.index + 1).padStart(3, '0')}.webp` }] : [];
        });

    const titleId = randomUUID();
    const addedAt = new Date(now - title.addedDaysAgo * 24 * HOUR);
    await prisma.$transaction([
      prisma.title.create({
        data: {
          id: titleId,
          ownerId: userId,
          isSample: true,
          sampleKey: title.key,
          name: title.name,
          format: title.format,
          publicationStatus: title.publicationStatus,
          author: title.author,
          artist: title.artist,
          description: title.description,
          genres: title.genres,
          tags: title.tags,
          releaseYear: title.releaseYear,
          coverKey,
          createdAt: addedAt,
          libraryEntries: {
            create: { userId, shelf: title.shelf, favorite: title.favorite, rating: title.rating, notes: title.notes, createdAt: addedAt },
          },
          chapters: {
            create: chapters.map((chapter) => ({
              id: chapter.id,
              number: chapter.number,
              name: chapter.name,
              pageCount: chapter.pages,
              createdAt: addedAt,
              pages: { create: pagesOf(chapter.number) },
            })),
          },
        },
      }),
      // Reading history, so "continue reading" and the overview have something real to show.
      prisma.readingProgress.createMany({
        data: title.reading.flatMap((mark) => {
          const chapter = chapters.find((candidate) => candidate.number === mark.chapter);
          if (!chapter) return [];
          const readAt = new Date(now - mark.hoursAgo * HOUR);
          const pageIndex = mark.completed ? chapter.pages - 1 : (mark.pageIndex ?? 0);
          return [
            {
              userId,
              titleId,
              chapterId: chapter.id,
              pageIndex,
              scrollRatio: scrollRatioForPage(pageIndex, chapter.pages),
              completedAt: mark.completed ? readAt : null,
              secondsRead: mark.secondsRead,
              createdAt: readAt,
              updatedAt: readAt,
            },
          ];
        }),
      }),
    ]);
  } catch (error) {
    await removeStoredFiles(written);
    throw error;
  }
}

/** Creations in progress, one per account, so a double click cannot draw everything twice. */
const creating = new Map<string, Promise<void>>();

async function createMissing(userId: string): Promise<void> {
  const existing = await prisma.title.findMany({ where: { ownerId: userId, isSample: true }, select: { sampleKey: true } });
  const present = new Set(existing.map((title) => title.sampleKey));
  for (const title of SAMPLE_TITLES) {
    if (!present.has(title.key)) await createSampleTitle(userId, title);
  }
}

const countSampleTitles = (userId: string) => prisma.title.count({ where: { ownerId: userId, isSample: true } });

/** Creates whichever demo titles the account does not have yet. Returns how many it has afterwards. */
export async function createSampleTitles(userId: string): Promise<number> {
  let running = creating.get(userId);
  if (!running) {
    running = createMissing(userId).finally(() => creating.delete(userId));
    creating.set(userId, running);
  }
  await running;
  return countSampleTitles(userId);
}

/** Removes the account's demo titles and their stored files. Returns how many are left (zero). */
export async function removeSampleTitles(userId: string): Promise<number> {
  // Let a creation that is still drawing finish first, so nothing is left half-made.
  await creating.get(userId)?.catch(() => undefined);
  await deleteTitles(userId, { isSample: true });
  return countSampleTitles(userId);
}
