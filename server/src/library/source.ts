import { prisma } from '../db.ts';
import { mostUsedSource, sourceListing } from '../source/index.ts';

/**
 * Brings a library title's chapters in line with the chapter sources. Chapters are rows here so
 * that reading progress, "continue reading", and the chapter counts work the same for every
 * title. The pages themselves stay at the source.
 *
 * Chapters the sources have and the title does not are added. A chapter already here keeps the
 * source it came from, so the reader's place in it stays put; new ones come from the source most
 * of the title is already read from. Only the reader's own choice of source (`pick`) moves the
 * chapters that are already here, and their progress and bookmarks move with them.
 *
 * Returns true when anything changed. Sources that cannot be reached change nothing: the library
 * keeps working with what it already has.
 */
export async function syncSourceChapters(
  title: { id: string; catalogId: number | null; chapters: { id: string; number: number; sourceId: string | null }[] },
  pick?: string | null,
): Promise<boolean> {
  if (title.catalogId === null) return false;
  let listing;
  try {
    // A mature title in a library was put there by its reader, so it keeps up whatever they have set since.
    listing = await sourceListing(title.catalogId, 'explicit', pick ?? mostUsedSource(title.chapters.map((chapter) => chapter.sourceId)));
  } catch {
    return false;
  }
  const have = new Map(title.chapters.map((chapter) => [chapter.number, chapter]));
  const missing = listing.chapters.filter((chapter) => !have.has(chapter.number));
  // The chosen source may be out of reach right now. Then the list is built on another one, and nothing is moved onto that.
  const moving = pick && listing.key === pick ? listing.chapters : [];
  // A chapter whose pages are stored here (no source id) is never moved.
  const moved = moving.flatMap((chapter) => {
    const row = have.get(chapter.number);
    return row && row.sourceId !== null && row.sourceId !== chapter.id ? [{ row, chapter }] : [];
  });
  if (missing.length === 0 && moved.length === 0) return false;

  await prisma.$transaction([
    prisma.chapter.createMany({
      data: missing.map((chapter) => ({
        titleId: title.id,
        number: chapter.number,
        name: chapter.name,
        pageCount: chapter.pageCount,
        sourceId: chapter.id,
      })),
      // Two requests for the same title can get here together; the second one's rows already exist.
      skipDuplicates: true,
    }),
    // A source that does not say how long a chapter is leaves the old count, which is put right when the chapter is opened.
    ...moved.map(({ row, chapter }) => prisma.chapter.update({ where: { id: row.id }, data: { sourceId: chapter.id, ...(chapter.pageCount > 0 && { pageCount: chapter.pageCount }) } })),
  ]);
  return true;
}
