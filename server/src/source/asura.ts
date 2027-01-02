import { ApiError } from '../errors.ts';
import { allAtOnce, cached, getJson, isoTime, MINUTE, nameKey, unreachable, type SourceChapter, type SourceListing, type SourcePage } from './shared.ts';

/**
 * The one place that talks to Asura Scans, the first choice for manhwa. Only its open data service
 * is asked, by a client that names itself. Its web pages sit behind a browser check, and chapters
 * it keeps for paying or early readers come back locked: neither is worked around.
 *
 * Asura keeps no catalogue id on a series, so a title is matched by name, and only when exactly
 * one Korean series there carries one of the title's own names. Anything less sure is no match,
 * so a title never opens the chapters of a different series.
 */

export const KEY = 'asura';
export const NAME = 'Asura Scans';
const API = 'https://api.asurascans.com/api';
const SITE = 'https://asurascans.com';
const IMAGE_HOST = 'cdn.asurascans.com';
const MATCH_FRESH_FOR = 6 * 60 * MINUTE;
const CHAPTERS_FRESH_FOR = 15 * MINUTE;
/** Page addresses at Asura do not run out, so they are kept longer than MangaDex's. */
export const PAGES_FRESH_FOR = 30 * MINUTE;
const SLUG = /^[a-z0-9-]{1,150}$/;
/** `asura:<series>:<chapter number>`. The parts go into an address, so nothing else is let through. */
const CHAPTER_ID = /^asura:([a-z0-9-]{1,150}):(\d{1,5}(?:\.\d{1,3})?)$/;

export interface AsuraSeries {
  id: number;
  slug: string;
  title: string;
  alt_titles?: string[] | null;
  type?: string | null;
}

export interface AsuraChapter {
  number: number;
  title?: string | null;
  page_count?: number | null;
  is_premium?: boolean | null;
  early_access_until?: string | null;
  published_at?: string | null;
}

interface ChapterAnswer {
  data?: { is_locked?: boolean; chapter?: { pages?: { url: string; width?: number; height?: number }[] | null } | null } | null;
}

const get = <T>(path: string) => getJson<T>(NAME, API + path);

/**
 * The one series among `found` that is the title called `names`, or null. A series whose own
 * title is one of the names wins over one that only lists it as another name ("Solo Leveling"
 * over its sequel). Of several that list it, the one that goes by one of its `otherNames` is meant:
 * a page there may list the names of another series. Two candidates of equal standing are no match.
 */
export function matchSeries(names: string[], found: AsuraSeries[], otherNames: string[] = []): AsuraSeries | null {
  const keysOf = (called: string[]) => new Set(called.map(nameKey).filter((key) => key.length >= 3));
  const wanted = keysOf(names);
  const carries = (candidates: (string | null | undefined)[], keys = wanted) => candidates.some((name) => typeof name === 'string' && keys.has(nameKey(name)));
  // Only titles from Korea are looked for here, so a series from anywhere else is a different one.
  const korean = found.filter((series) => series.type?.toLowerCase() === 'manhwa' && SLUG.test(series.slug));
  const byTitle = korean.filter((series) => carries([series.title]));
  if (byTitle.length > 0) return byTitle.length === 1 ? byTitle[0]! : null;
  const byOtherName = korean.filter((series) => carries(series.alt_titles ?? []));
  const meant = byOtherName.length > 1 ? byOtherName.filter((series) => carries([series.title], keysOf(otherNames))) : byOtherName;
  return meant.length === 1 ? meant[0]! : null;
}

/** Asura's chapters as the ones that can be read here: open ones only, one per number, ascending. */
export function pickChapters(slug: string, uploads: AsuraChapter[], now = Date.now()): SourceChapter[] {
  const readable = new Map<number, SourceChapter>();
  for (const upload of uploads) {
    const id = `asura:${slug}:${upload.number}`;
    // Chapters for paying or early readers are left out. An early one shows up once it opens.
    if (upload.is_premium || (upload.early_access_until && Date.parse(upload.early_access_until) > now)) continue;
    if (!CHAPTER_ID.test(id) || readable.has(upload.number)) continue;
    readable.set(upload.number, {
      id,
      number: upload.number,
      name: upload.title?.trim().slice(0, 200) || null,
      pageCount: upload.page_count ?? 0,
      group: null,
      publishedAt: isoTime(upload.published_at),
    });
  }
  return [...readable.values()].sort((first, second) => first.number - second.number);
}

/** The Asura series for a catalogue title, or null when Asura does not have it for sure. */
function findSeries(catalogId: number, names: string[], otherNames: () => Promise<string[]>): Promise<AsuraSeries | null> {
  const search = async (called: string[], others?: string[]) => {
    // Asura's search reads Latin letters only: a name in Hangul brings back every series.
    for (const answer of allAtOnce(new Set(called.filter((name) => /[a-z]/i.test(name))), (name) => get<{ data?: AsuraSeries[] | null }>(`/series?search=${encodeURIComponent(name)}`))) {
      const match = matchSeries(names, (await answer).data ?? [], others);
      if (match) return match;
    }
    return null;
  };
  // A series filed under another name lists the title's own ones, so it is matched just as strictly.
  return cached(`asura:match:${catalogId}`, MATCH_FRESH_FOR, async () => {
    const match = await search(names);
    if (match) return match;
    const others = await otherNames();
    return search(others, others);
  });
}

/** What Asura Scans has for a catalogue title. `names` are every name the catalogue has for it, `otherNames` the ones it goes by elsewhere. */
export async function listing(catalogId: number, names: string[], otherNames: () => Promise<string[]>): Promise<SourceListing> {
  const series = await findSeries(catalogId, names, otherNames);
  if (!series) return { source: null, chapters: [], externalCount: 0 };
  const chapters = await cached(`asura:chapters:${series.slug}`, CHAPTERS_FRESH_FOR, async () =>
    pickChapters(series.slug, (await get<{ data?: AsuraChapter[] | null }>(`/series/${series.slug}/chapters`)).data ?? []),
  );
  return { source: { name: NAME, url: `${SITE}/s/${Number(series.id)}` }, chapters, externalCount: 0 };
}

export const owns = (sourceChapterId: string) => CHAPTER_ID.test(sourceChapterId);

/** A chapter's page images at Asura, in reading order, with the sizes Asura gives. */
export async function pages(sourceChapterId: string): Promise<SourcePage[]> {
  const [, slug, number] = CHAPTER_ID.exec(sourceChapterId) ?? [];
  if (!slug || !number) throw new ApiError('NOT_FOUND', 'That chapter was not found.');
  const { data } = await get<ChapterAnswer>(`/series/${slug}/chapters/${number}`);
  const found = data?.chapter?.pages ?? [];
  if (data?.is_locked || found.length === 0) throw new ApiError('NOT_FOUND', `${NAME} has not opened this chapter for reading yet. Try it again later.`);
  // Only Asura's own image host is ever asked for a page, whatever the answer names.
  const onImageHost = ({ url }: { url: string }) => URL.canParse(url) && new URL(url).protocol === 'https:' && new URL(url).hostname === IMAGE_HOST;
  if (!found.every(onImageHost)) throw unreachable();
  return found.map((page) => ({ url: page.url, width: Number(page.width) || 0, height: Number(page.height) || 0 }));
}
