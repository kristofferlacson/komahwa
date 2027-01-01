import { ApiError } from '../errors.ts';
import { cached, getText, isoTime, MINUTE, nameKey, unreachable, type SourceChapter, type SourceListing, type SourcePage } from './shared.ts';

/**
 * The one place that talks to manga18fx, a library of explicit manhwa in English. Only explicit
 * manhwa is looked for here. It has no data service, so its web pages are read: the ones it serves
 * to anyone, and that its robots file leaves open (seen 2027-01-01), by a client that names itself.
 *
 * It often files a series under another name than the catalogue does ("Circles" for "Drama
 * Queens"), but each series page lists the names it also goes by. A title is matched when exactly
 * one series is called by one of its own names, or failing that lists one. Untranslated copies are
 * separate series there, marked "Raw", and are never a match. Some series are there twice ("Stop
 * Smoking" and "Someone Stop Her! (Uncensored)"); both then list the same Korean name.
 */

export const KEY = 'manga18fx';
export const NAME = 'manga18fx';
const SITE = 'https://manga18fx.com';
const MATCH_FRESH_FOR = 6 * 60 * MINUTE;
const SERIES_FRESH_FOR = 15 * MINUTE;
/** Page addresses there do not run out. */
export const PAGES_FRESH_FOR = 30 * MINUTE;
/** Search results opened to read their other names, best match first. */
const CHECKED = 3;
/** `manga18fx:<series>:<chapter>`, with the chapter as its address writes it ("215-5" for 215.5). Nothing else is let through. */
const CHAPTER_ID = /^manga18fx:([a-z0-9-]{1,150}):(\d{1,5}(?:-\d{1,3})?)$/;

/** Four Korean letters or more: long enough to be one series' own name. Shorter ones ("비밀", Secret) are shared by several. */
const OWN_NAME = /(?:[가-힣][^가-힣]*){4}/;

interface Named {
  slug: string;
  names: string[];
  /** Known once its page has been read. */
  chapterCount?: number;
}

const page = (path: string) => getText(NAME, SITE + path);
/** Names are compared without punctuation, so what arrives as an HTML entity is dropped. */
const plain = (text: string) => text.replace(/&#?\w+;/g, ' ').trim();

/** The translated series on a search results page, each with the name it is filed under. */
export function readSearch(html: string): Named[] {
  const found = html.matchAll(/<h3 class="tt">\s*<a href="(?:https:\/\/manga18fx\.com)?\/manga\/([a-z0-9-]{1,150})" title="([^"]*)"/g);
  return [...found].map(([, slug, title]) => ({ slug: slug!, names: [plain(title!)] })).filter(({ slug, names }) => !/-raw(?:-\d+)?$/.test(slug) && !/\braw$/i.test(names[0]!));
}

/**
 * The one series among `found` that goes by one of `names`, or null. Of several, those that carry
 * the title's own Korean name are copies of it, and the one with the most chapters is taken.
 */
export function matchSeries(names: string[], found: Named[]): string | null {
  const calledOneOf = (some: string[]) => {
    const wanted = new Set(some.map(nameKey).filter((key) => key.length >= 2));
    return found.filter((series) => series.names.some((name) => wanted.has(nameKey(name))));
  };
  const called = calledOneOf(names);
  if (called.length === 1) return called[0]!.slug;
  const copies = calledOneOf(names.filter((name) => OWN_NAME.test(name)));
  return copies.sort((first, second) => (second.chapterCount ?? 0) - (first.chapterCount ?? 0))[0]?.slug ?? null;
}

/** What a series page says: the other names of the series, and its chapters, one per number, ascending. */
export function readSeries(html: string): { otherNames: string[]; chapters: SourceChapter[] } {
  const listed = /Alternative:\s*<\/h5>\s*<\/div>\s*<div class="summary-content">([^<]*)</.exec(html)?.[1] ?? '';
  const readable = new Map<number, SourceChapter>();
  const rows = html.matchAll(/<a class="chapter-name[^"]*" href="(?:https:\/\/manga18fx\.com)?\/manga\/([a-z0-9-]{1,150})\/chapter-(\d{1,5}(?:-\d{1,3})?)"[^>]*>\s*Chapter (\d{1,5}(?:\.\d{1,3})?)\b[^<]*<\/a>\s*<span class="chapter-time[^"]*"[^>]*>([^<]*)</g);
  for (const [, slug, place, text, day] of rows) {
    const number = Number(text);
    if (readable.has(number)) continue;
    // It gives a day without a time. Midday in Greenwich is that same day nearly everywhere.
    readable.set(number, { id: `${KEY}:${slug}:${place}`, number, name: null, pageCount: 0, group: null, publishedAt: isoTime(`${day!.trim()} 12:00 UTC`) });
  }
  return { otherNames: listed.split('/').map(plain).filter(Boolean), chapters: [...readable.values()].sort((first, second) => first.number - second.number) };
}

/** The addresses of a chapter page's images, in reading order. Empty when the page carries none. */
export const readPages = (html: string): string[] => [...html.matchAll(/<img class="loading p\d+" data-src="([^"]+)"/g)].map(([, url]) => url!);

const seriesPage = (slug: string) => cached(`${KEY}:series:${slug}`, SERIES_FRESH_FOR, async () => readSeries(await page(`/manga/${slug}`)));

/** The manga18fx series for a catalogue title, or null when it does not have it for sure. */
function findSeries(catalogId: number, names: string[]): Promise<string | null> {
  return cached(`${KEY}:match:${catalogId}`, MATCH_FRESH_FOR, async () => {
    // Its series are filed under their English or romanised names.
    for (const name of new Set(names.filter((name) => /[a-z]/i.test(name)))) {
      const found = readSearch(await page(`/search?q=${encodeURIComponent(name)}`)).slice(0, CHECKED);
      const match = matchSeries(names, found);
      if (match) return match;
      const opened = await Promise.all(
        found.map(async ({ slug }) => {
          const { otherNames, chapters } = await seriesPage(slug);
          return { slug, names: otherNames, chapterCount: chapters.length };
        }),
      );
      const listed = matchSeries(names, opened);
      if (listed) return listed;
    }
    return null;
  });
}

/** What manga18fx has for a catalogue title. `names` are every name the catalogue has for it. */
export async function listing(catalogId: number, names: string[]): Promise<SourceListing> {
  const slug = await findSeries(catalogId, names);
  if (!slug) return { source: null, chapters: [], externalCount: 0 };
  return { source: { name: NAME, url: `${SITE}/manga/${slug}` }, chapters: (await seriesPage(slug)).chapters, externalCount: 0 };
}

export const owns = (sourceChapterId: string) => CHAPTER_ID.test(sourceChapterId);

/** A chapter's page images at manga18fx, in reading order. The page does not give their sizes. */
export async function pages(sourceChapterId: string): Promise<SourcePage[]> {
  const [, slug, place] = CHAPTER_ID.exec(sourceChapterId) ?? [];
  if (!slug || !place) throw new ApiError('NOT_FOUND', 'That chapter was not found.');
  const found = readPages(await page(`/manga/${slug}/chapter-${place}`));
  if (found.length === 0) throw new ApiError('NOT_FOUND', `${NAME} has no pages for this chapter yet. Try it again later.`);
  // Only its own picture hosts are ever asked for a page, whatever the chapter page names.
  const onPictureHost = (url: string) => URL.canParse(url) && new URL(url).protocol === 'https:' && new URL(url).hostname.endsWith('.manga18fx.com');
  if (!found.every(onPictureHost)) throw unreachable();
  return found.map((url) => ({ url, width: 0, height: 0 }));
}
