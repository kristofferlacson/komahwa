import { randomUUID } from 'node:crypto';
import type { CatalogTitleDetail, TitleDetail, TitleSummary } from '../../../shared/contract.ts';
import { getCatalogTitle } from '../catalog/catalog.ts';
import { MATURE_WORD } from '../catalog/maturity.ts';
import { prisma } from '../db.ts';
import { notFound } from '../errors.ts';
import { Prisma } from '../generated/prisma/client.ts';
import type { SourceChapter } from '../source/shared.ts';
import { removeStoredFiles } from '../storage/index.ts';
import type { TitlePatchData } from './schemas.ts';
import { titlesOf, toTitleDetail, toTitleSummary, type TitleDetailRow } from './serialize.ts';
import { addChapters, addNewChapters, listChapters } from './source.ts';

/** Every title in the reader's library. */
export async function listTitles(userId: string): Promise<TitleSummary[]> {
  const rows = await prisma.$queryRaw<TitleDetailRow[]>(titlesOf(Prisma.sql`SELECT * FROM "LibraryEntry" WHERE "userId" = ${userId}`));
  return rows.map(toTitleSummary);
}

/** The one title `entry` stands for (see `titlesOf`), or undefined when the reader does not have it. */
async function readTitle(entry: Prisma.Sql): Promise<TitleDetailRow | undefined> {
  return (await prisma.$queryRaw<TitleDetailRow[]>(titlesOf(entry, true)))[0];
}

/** A title in full. Chapters that are new at the sources are added first, and then it is read once more. */
export async function getTitleDetail(userId: string, titleId: string): Promise<TitleDetail> {
  const entry = Prisma.sql`SELECT * FROM "LibraryEntry" WHERE "userId" = ${userId} AND "titleId" = ${titleId}`;
  let title = await readTitle(entry);
  if (title && (await addNewChapters(title))) title = await readTitle(entry);
  if (!title) throw notFound('That title');
  return toTitleDetail(title);
}

/** Keeps a series and its chapters for everyone, and returns its id. One that is here already gets the details the catalogue has now. */
async function shareSeries(entry: CatalogTitleDetail, chapters: SourceChapter[]): Promise<string> {
  const details = {
    name: entry.name.slice(0, 200),
    format: entry.format,
    publicationStatus: entry.publicationStatus,
    author: entry.author?.slice(0, 120) ?? null,
    artist: entry.artist?.slice(0, 120) ?? null,
    description: entry.description?.slice(0, 5000) ?? null,
    genres: [...entry.genres.slice(0, 19), ...(entry.maturity === 'general' ? [] : [MATURE_WORD[entry.maturity]])],
    tags: entry.tags.slice(0, 30),
    releaseYear: entry.releaseYear,
    externalCoverUrl: entry.coverUrl,
  };
  const { id } = await prisma.title.upsert({ where: { catalogId: entry.id }, create: { catalogId: entry.id, ...details }, update: details, select: { id: true } });
  await addChapters(id, chapters);
  return id;
}

/**
 * Adds a catalogue title to the reader's library. Adding one twice changes nothing. The details are
 * read from the catalogue each time, never taken from the request or from what is here: that is also
 * what turns away a title that may not be listed. A chapter list that has yet to be fetched is not
 * waited for. It is kept when the title is next looked at.
 */
export async function addFromCatalog(userId: string, catalogId: number, source?: string): Promise<TitleDetail> {
  const [entry, chapters] = await Promise.all([
    // Adding is done from the title's page, which a mature title only has for a reader who chose to see it.
    getCatalogTitle(catalogId, 'explicit'),
    listChapters(catalogId),
  ]);
  const titleId = await shareSeries(entry, chapters);
  const now = new Date();
  const title = await readTitle(Prisma.sql`
    INSERT INTO "LibraryEntry" (id, "userId", "titleId", source, "createdAt", "updatedAt")
    VALUES (${randomUUID()}, ${userId}, ${titleId}, ${source ?? null}, ${now}, ${now})
    ON CONFLICT ("userId", "titleId") DO UPDATE SET source = COALESCE(EXCLUDED.source, "LibraryEntry".source)
    RETURNING *`);
  return toTitleDetail(title!);
}

/** Changes what the reader keeps about a title. Changed details are kept with their entry as well: nobody else sees them. */
export async function updateTitle(userId: string, titleId: string, patch: TitlePatchData): Promise<TitleDetail> {
  const { shelf, favorite, rating, notes, source, ...details } = patch;
  // Fields left out of the patch are undefined, so they are not in this text, and keep what they had.
  const own = JSON.stringify({ shelf, favorite, rating, notes, source, updatedAt: new Date() });
  const title = await readTitle(Prisma.sql`
    UPDATE "LibraryEntry" e SET
      (shelf, favorite, rating, notes, source, "updatedAt") = (SELECT n.shelf, n.favorite, n.rating, n.notes, n.source, n."updatedAt" FROM jsonb_populate_record(e, ${own}::jsonb) n),
      -- A detail that is the same as the series' own is not the reader's: it goes on following the series.
      edits = (SELECT COALESCE(jsonb_object_agg(key, value), '{}') FROM jsonb_each(e.edits || ${JSON.stringify(details)}::jsonb) WHERE value IS DISTINCT FROM to_jsonb(t) -> key)
    FROM "Title" t
    WHERE t.id = e."titleId" AND e."userId" = ${userId} AND e."titleId" = ${titleId}
    RETURNING e.*`);
  if (!title) throw notFound('That title');
  return toTitleDetail(title);
}

/** Storage keys of every page under a title or a chapter, for cleaning up after a delete. */
export async function pageFileKeys(where: Prisma.PageWhereInput): Promise<string[]> {
  const pages = await prisma.page.findMany({ where, select: { storageKey: true, thumbKey: true } });
  return pages.flatMap((page) => [page.storageKey, page.thumbKey]);
}

/** Takes titles out of the reader's library, with their places in them. A shared series stays for everyone else; a private one goes, with the files stored for it. */
export async function deleteTitles(userId: string, where: Prisma.TitleWhereInput): Promise<number> {
  const { count } = await prisma.libraryEntry.deleteMany({ where: { userId, title: { ...where, ownerId: null } } });
  const own = await prisma.title.findMany({ where: { ...where, ownerId: userId }, select: { id: true, coverKey: true } });
  if (own.length === 0) return count;
  const ids = own.map((title) => title.id);
  const files = await pageFileKeys({ userId, chapter: { titleId: { in: ids } } });
  await prisma.title.deleteMany({ where: { id: { in: ids }, ownerId: userId } });
  await removeStoredFiles([...files, ...own.map((title) => title.coverKey)]);
  return count + own.length;
}

export async function deleteTitle(userId: string, titleId: string): Promise<void> {
  if ((await deleteTitles(userId, { id: titleId })) === 0) throw notFound('That title');
}
