import type {
  HomeResponse,
  MatureLevel,
  ShelfCounts,
  TitleDetail,
  TitleListResponse,
  TitleSort,
  TitleSummary,
} from '../../../shared/contract.ts';
import { getCatalogTitle } from '../catalog/catalog.ts';
import { MATURE_WORD, shows } from '../catalog/maturity.ts';
import { prisma } from '../db.ts';
import { invalidField, notFound } from '../errors.ts';
import type { Prisma } from '../generated/prisma/client.ts';
import { removeStoredFiles } from '../storage/index.ts';
import { storeCoverFromPage } from './cover.ts';
import { BRIEF_GENRES } from './genres.ts';
import type { TitlePatchData, TitleQueryData } from './schemas.ts';
import { syncSourceChapters } from './source.ts';
import { detailInclude, summaryInclude, toTitleDetail, toTitleSummary, type TitleRecord } from './serialize.ts';

const CONTINUE_READING_MAX = 8;
const RECENTLY_ADDED_MAX = 12;

const nameOrder = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
const byName = (a: TitleSummary, b: TitleSummary) => nameOrder.compare(a.name, b.name);
/** Newest first. ISO dates sort correctly as plain strings. */
const newestFirst = (a: string, b: string) => (a < b ? 1 : a > b ? -1 : 0);
const lastActivity = (title: TitleSummary) => title.lastReadAt ?? title.createdAt;

const sorters: Record<TitleSort, (a: TitleSummary, b: TitleSummary) => number> = {
  recent: (a, b) => newestFirst(lastActivity(a), lastActivity(b)) || byName(a, b),
  added: (a, b) => newestFirst(a.createdAt, b.createdAt) || byName(a, b),
  name: byName,
  rating: (a, b) => (b.rating ?? 0) - (a.rating ?? 0) || byName(a, b),
  progress: (a, b) => (b.position?.percent ?? 0) - (a.position?.percent ?? 0) || byName(a, b),
};

const sameText = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

function matchesSearch(title: TitleRecord, needle: string): boolean {
  const haystack = [title.name, title.author, title.artist, ...title.genres, ...title.tags];
  return haystack.some((value) => value?.toLowerCase().includes(needle));
}

function countShelves(titles: TitleSummary[]): ShelfCounts {
  const counts: ShelfCounts = { all: titles.length, READING: 0, PLAN_TO_READ: 0, COMPLETED: 0, ON_HOLD: 0, DROPPED: 0, favorites: 0 };
  for (const title of titles) {
    counts[title.shelf] += 1;
    if (title.favorite) counts.favorites += 1;
  }
  return counts;
}

/** Every title of one account, with its summary. A personal library is small enough to filter and sort in memory. */
async function loadLibrary(userId: string): Promise<{ record: TitleRecord; summary: TitleSummary }[]> {
  const records = await prisma.title.findMany({ where: { ownerId: userId }, include: summaryInclude(userId) });
  return records.map((record) => ({ record, summary: toTitleSummary(record) }));
}

export async function listTitles(userId: string, query: TitleQueryData): Promise<TitleListResponse> {
  const library = await loadLibrary(userId);
  const needle = query.q?.toLowerCase();
  const genre = query.genre;

  const titles = library
    .filter(({ record, summary }) => {
      if (query.shelf && summary.shelf !== query.shelf) return false;
      if (query.favorite && !summary.favorite) return false;
      if (query.format && summary.format !== query.format) return false;
      if (genre && !summary.genres.some((value) => sameText(value, genre))) return false;
      if (needle && !matchesSearch(record, needle)) return false;
      return true;
    })
    .map(({ summary }) => summary)
    .sort(sorters[query.sort ?? 'recent']);

  return { titles, counts: countShelves(library.map(({ summary }) => summary)) };
}

/** The reader's own side of Home. Its lists leave out titles more mature than they chose to see; those stay in the library. */
export async function getHome(userId: string, mature: MatureLevel | undefined): Promise<HomeResponse> {
  const library = await loadLibrary(userId);
  const summaries = library.map(({ summary }) => summary);
  const shown = summaries.filter((title) => shows(mature, title.maturity));

  const opened = shown
    .filter((title) => title.position !== null)
    .sort((a, b) => newestFirst(a.lastReadAt ?? '', b.lastReadAt ?? ''));
  // "Continue reading" is for titles with something left to read that the reader has not set aside.
  const unfinished = opened.filter(
    (title) => title.shelf !== 'COMPLETED' && title.shelf !== 'DROPPED' && title.chaptersRead < title.chapterCount,
  );
  const added = [...shown].sort(sorters.added);
  const lead = unfinished[0] ?? opened[0] ?? added[0];

  return {
    featured: lead ? await getTitleDetail(userId, lead.id) : null,
    continueReading: unfinished.slice(0, CONTINUE_READING_MAX),
    recentlyAdded: added.slice(0, RECENTLY_ADDED_MAX),
    overview: {
      totalTitles: summaries.length,
      completed: summaries.filter((title) => title.shelf === 'COMPLETED').length,
      reading: summaries.filter((title) => title.shelf === 'READING').length,
      chaptersRead: summaries.reduce((sum, title) => sum + title.chaptersRead, 0),
      secondsRead: library.reduce((sum, { record }) => sum + record.progress.reduce((s, mark) => s + mark.secondsRead, 0), 0),
    },
    genres: BRIEF_GENRES.map((name) => ({
      name,
      count: summaries.filter((title) => title.genres.some((value) => sameText(value, name))).length,
    })),
  };
}

/** A title in full. Chapters that are new at the source are added first, unless `sync` is off. */
export async function getTitleDetail(userId: string, titleId: string, sync = true, pick?: string | null): Promise<TitleDetail> {
  const record = await prisma.title.findFirst({ where: { id: titleId, ownerId: userId }, include: detailInclude(userId) });
  if (!record) throw notFound('That title');
  // New chapters become rows, then the title is read once more with them in it.
  if (sync && (await syncSourceChapters(record, pick))) return getTitleDetail(userId, titleId, false);
  return toTitleDetail(record);
}

/** The reader's library title for a catalogue entry, or null when they have not added it. `pick` is the chapter source they chose for it, if any. */
export async function findByCatalogId(userId: string, catalogId: number, pick?: string | null): Promise<TitleDetail | null> {
  const record = await prisma.title.findFirst({
    where: { ownerId: userId, catalogId },
    // Always the same row, should two ever exist for a moment.
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    include: detailInclude(userId),
  });
  if (!record) return null;
  return (await syncSourceChapters(record, pick)) ? getTitleDetail(userId, record.id, false) : toTitleDetail(record);
}

/**
 * Adds a catalogue title to the reader's library. The details are read from the catalogue here on
 * the server, never taken from the request. Adding the same entry twice returns the first one.
 */
export async function addFromCatalog(userId: string, catalogId: number, pick?: string | null): Promise<{ title: TitleDetail; created: boolean }> {
  const existing = await findByCatalogId(userId, catalogId, pick);
  if (existing) return { title: existing, created: false };

  // Adding is done from the title's page, which a mature title only has for a reader who chose to see it.
  const entry = await getCatalogTitle(catalogId, 'explicit');
  const created = await prisma.title.create({
    data: {
      ownerId: userId,
      name: entry.name.slice(0, 200),
      format: entry.format,
      publicationStatus: entry.publicationStatus,
      author: entry.author?.slice(0, 120),
      artist: entry.artist?.slice(0, 120),
      description: entry.description?.slice(0, 5000),
      genres: [...entry.genres.slice(0, 19), ...(entry.maturity === 'general' ? [] : [MATURE_WORD[entry.maturity]])],
      tags: entry.tags.slice(0, 30),
      releaseYear: entry.releaseYear,
      catalogId,
      externalCoverUrl: entry.coverUrl,
      libraryEntries: { create: { userId, shelf: 'PLAN_TO_READ' } },
    },
    select: { id: true },
  });

  // Two presses at once can both get this far. The older row stays and the newer one is removed,
  // so the library never shows the same catalogue title twice.
  const first = await findByCatalogId(userId, catalogId);
  if (first && first.id !== created.id) {
    await prisma.title.deleteMany({ where: { id: created.id, ownerId: userId } });
    return { title: first, created: false };
  }
  return { title: await getTitleDetail(userId, created.id, true, pick), created: true };
}

export async function updateTitle(userId: string, titleId: string, patch: TitlePatchData): Promise<TitleDetail> {
  const title = await prisma.title.findFirst({ where: { id: titleId, ownerId: userId }, select: { id: true, coverKey: true } });
  if (!title) throw notFound('That title');

  let coverKey: string | undefined;
  if (patch.coverPageId) {
    const page = await prisma.page.findFirst({
      where: { id: patch.coverPageId, userId, chapter: { titleId } },
      select: { storageKey: true },
    });
    if (!page) throw invalidField('coverPageId', 'That page is not part of this title. Choose a page from one of its chapters.');
    coverKey = await storeCoverFromPage(userId, page);
  }

  const entry = { shelf: patch.shelf, favorite: patch.favorite, rating: patch.rating, notes: patch.notes };
  try {
    await prisma.$transaction([
      // Fields left out of the patch are undefined here, which Prisma leaves untouched.
      prisma.title.update({
        where: { id: titleId },
        data: {
          name: patch.name,
          format: patch.format,
          publicationStatus: patch.publicationStatus,
          author: patch.author,
          artist: patch.artist,
          description: patch.description,
          genres: patch.genres,
          tags: patch.tags,
          releaseYear: patch.releaseYear,
          coverKey,
        },
      }),
      prisma.libraryEntry.upsert({
        where: { userId_titleId: { userId, titleId } },
        update: entry,
        create: { userId, titleId, ...entry },
      }),
    ]);
  } catch (error) {
    await removeStoredFiles([coverKey]);
    throw error;
  }
  if (coverKey) await removeStoredFiles([title.coverKey]);

  return getTitleDetail(userId, titleId);
}

/** Storage keys of every page under a title or a chapter, for cleaning up after a delete. */
export async function pageFileKeys(where: Prisma.PageWhereInput): Promise<string[]> {
  const pages = await prisma.page.findMany({ where, select: { storageKey: true, thumbKey: true } });
  return pages.flatMap((page) => [page.storageKey, page.thumbKey]);
}

/** Deletes titles with everything under them: chapters, pages, progress, shelf entries, and the stored files. */
export async function deleteTitles(userId: string, where: Prisma.TitleWhereInput): Promise<number> {
  const titles = await prisma.title.findMany({ where: { ...where, ownerId: userId }, select: { id: true, coverKey: true } });
  if (titles.length === 0) return 0;
  const ids = titles.map((title) => title.id);
  const files = await pageFileKeys({ userId, chapter: { titleId: { in: ids } } });
  await prisma.title.deleteMany({ where: { id: { in: ids }, ownerId: userId } });
  await removeStoredFiles([...files, ...titles.map((title) => title.coverKey)]);
  return titles.length;
}

export async function deleteTitle(userId: string, titleId: string): Promise<void> {
  const deleted = await deleteTitles(userId, { id: titleId });
  if (deleted === 0) throw notFound('That title');
}
