import { prisma } from '../db.ts';
import { sourceListing } from '../source/index.ts';

/**
 * Adds the chapters the source has and the library title does not. Chapters are rows here so that
 * reading progress, "continue reading", and the chapter counts work the same for every title. The
 * pages themselves stay at the source. A chapter already here keeps the source it came from, so a
 * title whose source changes keeps its chapters and the reader's place in them.
 *
 * Returns true when rows were added. A source that cannot be reached changes nothing: the library
 * keeps working with what it already has.
 */
export async function syncSourceChapters(title: {
  id: string;
  catalogId: number | null;
  chapters: { number: number }[];
}): Promise<boolean> {
  if (title.catalogId === null) return false;
  let listing;
  try {
    listing = await sourceListing(title.catalogId);
  } catch {
    return false;
  }
  const have = new Set(title.chapters.map((chapter) => chapter.number));
  const missing = listing.chapters.filter((chapter) => !have.has(chapter.number));
  if (missing.length === 0) return false;

  await prisma.chapter.createMany({
    data: missing.map((chapter) => ({
      titleId: title.id,
      number: chapter.number,
      name: chapter.name,
      pageCount: chapter.pageCount,
      sourceId: chapter.id,
    })),
    // Two requests for the same title can get here together; the second one's rows already exist.
    skipDuplicates: true,
  });
  return true;
}
