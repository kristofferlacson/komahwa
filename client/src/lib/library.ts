import type { ChapterSummary, Format, Shelf, TitleSummary } from '@shared/contract.ts';
import { chapterLabel, chapterNumber } from './format.ts';

/*
  A personal library is small, and the browser has all of it in one list (see useTitles). So it is
  searched, filtered and sorted right here, and nobody waits for the server while they do it.
*/

export type TitleSort = 'recent' | 'added' | 'name' | 'rating' | 'progress';

/** What to show of a library. Anything left out does not narrow it. */
export interface TitleQuery {
  shelf?: Shelf;
  favorite?: boolean;
  format?: Format;
  genre?: string;
  /** Matches name, author, artist, genres, and tags. */
  q?: string;
  sort?: TitleSort;
}

const nameOrder = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
const byName = (a: TitleSummary, b: TitleSummary) => nameOrder.compare(a.name, b.name);
/** Newest first. ISO dates sort correctly as plain strings. */
const newestFirst = (a: string, b: string) => (a < b ? 1 : a > b ? -1 : 0);
const lastActivity = (title: TitleSummary) => title.position?.updatedAt ?? title.createdAt;

const sorters: Record<TitleSort, (a: TitleSummary, b: TitleSummary) => number> = {
  recent: (a, b) => newestFirst(lastActivity(a), lastActivity(b)) || byName(a, b),
  added: (a, b) => newestFirst(a.createdAt, b.createdAt) || byName(a, b),
  name: byName,
  rating: (a, b) => (b.rating ?? 0) - (a.rating ?? 0) || byName(a, b),
  progress: (a, b) => (b.position?.percent ?? 0) - (a.position?.percent ?? 0) || byName(a, b),
};

/** The titles that match, the one the reader was last busy with first unless `sort` says otherwise. */
export function findTitles(titles: TitleSummary[], { shelf, favorite, format, genre, q, sort = 'recent' }: TitleQuery = {}): TitleSummary[] {
  const needle = q?.toLowerCase();
  return titles
    .filter((title) => {
      if (shelf && title.shelf !== shelf) return false;
      if (favorite && !title.favorite) return false;
      if (format && title.format !== format) return false;
      if (genre && !title.genres.some((value) => value.toLowerCase() === genre.toLowerCase())) return false;
      return !needle || [title.name, title.author, title.artist, ...title.genres, ...title.tags].some((value) => value?.toLowerCase().includes(needle));
    })
    .sort(sorters[sort]);
}

/** The chapters whose number starts with what was typed ("12" or "Chapter 12"), or whose name has it in it. */
export function findChapters<Chapter extends Pick<ChapterSummary, 'number' | 'name'>>(chapters: Chapter[], typed: string): Chapter[] {
  const needle = typed.trim().toLowerCase();
  return chapters.filter(({ number, name }) => [chapterNumber(number), chapterLabel(number).toLowerCase()].some((label) => label.startsWith(needle)) || name?.toLowerCase().includes(needle));
}

/** Started, with something left to read, and not set aside: what there is to continue, the last one read first. */
export const unfinished = (titles: TitleSummary[]) =>
  findTitles(titles).filter((title) => title.position && title.shelf !== 'COMPLETED' && title.shelf !== 'DROPPED' && title.chaptersRead < title.chapterCount);
