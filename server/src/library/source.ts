import { prisma } from '../db.ts';
import { mostUsedSource, sourceListing } from '../source/index.ts';
import { inTime, type SourceChapter } from '../source/shared.ts';

/** As long as a list takes that is kept here already. */
const AT_HAND_MS = 250;

/**
 * Chapters are rows, one per series and number, so that places and counts work the same for every
 * title. The pages themselves stay at the source. Two readers can get here at once with the same
 * chapters; the second one's are there already.
 */
export const addChapters = (titleId: string, chapters: SourceChapter[]) =>
  prisma.chapter.createMany({
    data: chapters.map(({ id, number, name, pageCount }) => ({ titleId, number, name, pageCount, sourceId: id })),
    skipDuplicates: true,
  });

/**
 * The chapters the sources have of a series. A mature title in a library was put there by its reader, so
 * it keeps up whatever they have set since. Sources that cannot be reached count as having none, and so
 * does, unless `wait` is on, a list that has yet to be fetched.
 */
export async function listChapters(catalogId: number, source?: string | null, wait = false): Promise<SourceChapter[]> {
  const listing = sourceListing(catalogId, 'explicit', source).catch(() => null);
  return (await (wait ? listing : inTime(listing, AT_HAND_MS)))?.chapters ?? [];
}

/**
 * Adds the chapters the sources have by now and the series does not, for everyone who reads it. They
 * come from the source most of it is already read from. A chapter that is here keeps the source it
 * was found at. Returns true when there were any.
 *
 * A title that has chapters to show does not wait for a list that has yet to be fetched: the next
 * look at it finds the new ones.
 */
export async function addNewChapters(title: { id: string; catalogId: number | null; chapters: { number: number; sourceId: string | null }[] }): Promise<boolean> {
  if (title.catalogId === null) return false;
  const listed = await listChapters(title.catalogId, mostUsedSource(title.chapters.map((chapter) => chapter.sourceId)), title.chapters.length === 0);
  const have = new Set(title.chapters.map((chapter) => chapter.number));
  const missing = listed.filter((chapter) => !have.has(chapter.number));
  if (missing.length === 0) return false;
  await addChapters(title.id, missing);
  return true;
}

/** Where this reader gets a chapter's pages: at the source they chose for the title, when it has the chapter, or else where the chapter was found. */
export async function readFrom(chapter: { number: number; sourceId: string; catalogId: number | null; source: string | null }): Promise<string> {
  const { number, sourceId, catalogId, source } = chapter;
  if (!source || catalogId === null || mostUsedSource([sourceId]) === source) return sourceId;
  const listing = await sourceListing(catalogId, 'explicit', source).catch(() => null);
  // The chosen source may be out of reach right now. Then the list is built on another one, and nobody is moved onto that.
  return (listing?.key === source && listing.chapters.find((one) => one.number === number)?.id) || sourceId;
}
