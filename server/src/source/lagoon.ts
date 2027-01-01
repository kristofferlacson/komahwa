import { ApiError } from '../errors.ts';
import { allAtOnce, cached, getText, isoTime, MINUTE, nameKey, unreachable, type SourceChapter, type SourceListing, type SourcePage } from './shared.ts';

/**
 * The one place that talks to Lagoon Scans, a group that puts its own translations of manhwa on
 * its site. It has no data service, so its web pages are read: the ones it serves to anyone, and
 * that its robots file leaves open (seen 2026-12-31), by a client that names itself.
 *
 * A title is matched by name, and only when exactly one Korean series in the search results is
 * called by one of the title's own names. Anything less sure is no match.
 */

export const KEY = 'lagoon';
export const NAME = 'Lagoon Scans';
const SITE = 'https://lagoonscans.com';
const HOST = 'lagoonscans.com';
const MATCH_FRESH_FOR = 6 * 60 * MINUTE;
const CHAPTERS_FRESH_FOR = 15 * MINUTE;
/** Page addresses at Lagoon do not run out. */
export const PAGES_FRESH_FOR = 30 * MINUTE;
/** `lagoon:<the name of the chapter's page>`. It goes into an address, so nothing else is let through. */
const CHAPTER_ID = /^lagoon:([a-z0-9-]{1,150})$/;

const page = (path: string) => getText(NAME, SITE + path);

/** The Korean series on a search results page, each with the name of its page. */
export function readSearch(html: string): { slug: string; title: string }[] {
  const found = html.matchAll(/<div class="bsx">\s*<a href="https:\/\/lagoonscans\.com\/manga\/([a-z0-9-]{1,150})\/" title="([^"]*)">(?:(?!<div class="bsx">).)*?<span class="type Manhwa">/gs);
  // A name's punctuation may arrive as HTML entities. Names are compared without punctuation, so they are dropped.
  return [...found].map(([, slug, title]) => ({ slug: slug!, title: title!.replace(/&#?\w+;/g, ' ') }));
}

/** The page name of the one series among `found` that is called by one of `names`, or null. */
export function matchSeries(names: string[], found: { slug: string; title: string }[]): string | null {
  const wanted = new Set(names.map(nameKey).filter((key) => key.length >= 3));
  const called = found.filter((series) => wanted.has(nameKey(series.title)));
  return called.length === 1 ? called[0]!.slug : null;
}

/** The chapters on a series page: one per number, ascending. The page does not say how long each one is. */
export function readChapters(html: string): SourceChapter[] {
  const readable = new Map<number, SourceChapter>();
  const rows = html.matchAll(/<li data-c="\d+" data-n="(\d{1,5}(?:\.\d{1,3})?)"><a href="https:\/\/lagoonscans\.com\/([a-z0-9-]{1,150})\/">(.*?)<\/li>/gs);
  for (const [, text, slug, rest] of rows) {
    const number = Number(text);
    if (readable.has(number)) continue;
    readable.set(number, { id: `lagoon:${slug}`, number, name: null, pageCount: 0, group: null, publishedAt: isoTime(/datetime="([^"]*)"/.exec(rest!)?.[1]) });
  }
  return [...readable.values()].sort((first, second) => first.number - second.number);
}

/** The addresses of a chapter page's images, in reading order. Empty when the page carries none. */
export function readPages(html: string): string[] {
  // The site's own reader is handed its pages as JSON inside the page.
  const handed = /ts_reader\.run\((\{.*?\})\);/s.exec(html)?.[1];
  if (!handed) return [];
  try {
    const images = (JSON.parse(handed) as { sources?: { images?: unknown }[] }).sources?.[0]?.images;
    return Array.isArray(images) ? images.filter((url): url is string => typeof url === 'string') : [];
  } catch {
    return [];
  }
}

/** The Lagoon series for a catalogue title, or null when Lagoon does not have it for sure. */
function findSeries(catalogId: number, names: string[]): Promise<string | null> {
  return cached(`lagoon:match:${catalogId}`, MATCH_FRESH_FOR, async () => {
    // Its series are filed under their English or romanised names.
    for (const results of allAtOnce(new Set(names.filter((name) => /[a-z]/i.test(name))), (name) => page(`/?s=${encodeURIComponent(name)}`))) {
      const match = matchSeries(names, readSearch(await results));
      if (match) return match;
    }
    return null;
  });
}

/** What Lagoon Scans has for a catalogue title. `names` are every name the catalogue has for it. */
export async function listing(catalogId: number, names: string[]): Promise<SourceListing> {
  const slug = await findSeries(catalogId, names);
  if (!slug) return { source: null, chapters: [], externalCount: 0 };
  const chapters = await cached(`lagoon:chapters:${slug}`, CHAPTERS_FRESH_FOR, async () => readChapters(await page(`/manga/${slug}/`)));
  return { source: { name: NAME, url: `${SITE}/manga/${slug}/` }, chapters, externalCount: 0 };
}

export const owns = (sourceChapterId: string) => CHAPTER_ID.test(sourceChapterId);

/** A chapter's page images at Lagoon, in reading order. The page does not give their sizes. */
export async function pages(sourceChapterId: string): Promise<SourcePage[]> {
  const slug = CHAPTER_ID.exec(sourceChapterId)?.[1];
  if (!slug) throw new ApiError('NOT_FOUND', 'That chapter was not found.');
  const found = readPages(await page(`/${slug}/`));
  if (found.length === 0) throw new ApiError('NOT_FOUND', `${NAME} has no pages for this chapter yet. Try it again later.`);
  // Only Lagoon's own site is ever asked for a page, whatever the chapter page names.
  const onSite = (url: string) => URL.canParse(url) && new URL(url).protocol === 'https:' && new URL(url).hostname === HOST;
  if (!found.every(onSite)) throw unreachable();
  return found.map((url) => ({ url, width: 0, height: 0 }));
}
