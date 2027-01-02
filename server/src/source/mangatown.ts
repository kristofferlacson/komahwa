import { ApiError } from '../errors.ts';
import { allAtOnce, cached, getText, isoTime, MINUTE, nameKey, unreachable, type SourceChapter, type SourceListing, type SourcePage } from './shared.ts';

/**
 * The one place that talks to MangaTown, a large library that gathers manhwa and manga from many
 * translators. It has no data service, so its web pages are read: the ones it serves to anyone, and that its
 * robots file leaves open (seen 2027-01-02), by a client that names itself. That file closes its
 * search. MangaHere, which its makers run as well, has the same series under the same addresses and
 * leaves its search open, so a series is looked for there. Nothing else is asked of MangaHere: its
 * pictures load on its own pages only.
 *
 * A series is often filed under whatever its translator called it ("Aching" for Aridorok), but its
 * page lists the other names it goes by, mostly with the Korean or Japanese one. A title is matched
 * when that page carries one of its own names, and not another one in its own script.
 */

export const KEY = 'mangatown';
export const NAME = 'MangaTown';
const SITE = 'https://www.mangatown.com';
const SEARCH = 'https://www.mangahere.cc/search?title=';
const MATCH_FRESH_FOR = 6 * 60 * MINUTE;
const SERIES_FRESH_FOR = 15 * MINUTE;
/** Page addresses there do not run out. */
export const PAGES_FRESH_FOR = 30 * MINUTE;
/** Results of one search that are opened to read their names, best match first. */
const CHECKED = 2;
/** Pages whose address is looked up while the one before them is being read. */
const AHEAD = 3;
/** `mangatown:<series>:<chapter>`, with the chapter as its address writes it ("v02-c013" for the one under "v02/c013"). Nothing else is let through. */
const CHAPTER_ID = /^mangatown:([a-z0-9_]{1,150}):((?:v[0-9A-Z]{1,4}-)?c\d{1,5}(?:\.\d{1,3})?)$/;
const HANGUL = /[가-힣]/;
const KANA = /[ぁ-ゖァ-ヺ]/;
/** A Korean or Japanese name of four letters or more is one series' own. Shorter ones, and translated ones, may be shared. */
const OWN_NAME = /(?:[가-힣ぁ-ゖァ-ヺ一-鿿]\P{L}*){4}/u;
/** A Latin name shorter than this is in too many others to settle anything. */
const MIN_LETTERS = 5;
/** A later season is a series of its own there, and counts its chapters from 1 again. */
const LATER_SEASON = /\b(?:season|part|s)\s*(?:[2-9]|\d\d)\b/i;

export interface Series {
  slug: string;
  /** The one it is filed under, then the others. */
  names: string[];
  chapters: SourceChapter[];
}

/** Names are compared without punctuation, so what arrives as an HTML entity is dropped. */
const plain = (text: string) => text.replace(/&#?\w+;/g, ' ').trim();

/** The series on a search results page, best match first. */
export const readSearch = (html: string): string[] => [...html.matchAll(/<p class="manga-list-4-item-title"><a href="\/manga\/([a-z0-9_]{1,150})\/"/g)].map(([, slug]) => slug!);

/** What a series page says: its names, and its chapters, one per number, ascending. */
export function readSeries(slug: string, html: string): Series {
  const filedUnder = /<h1 class="title-top">([^<]*)</.exec(html)?.[1] ?? '';
  const others = /<b>Alternative Name:<\/b>([^<]*)</.exec(html)?.[1] ?? '';
  const list = /<ul class="chapter_list">(.*?)<\/ul>/s.exec(html)?.[1] ?? '';
  const readable = new Map<number, SourceChapter>();
  for (const [, volume, text, rest] of list.matchAll(/<a href="\/manga\/[a-z0-9_]+\/(?:(v[0-9A-Z]{1,4})\/)?c(\d{1,5}(?:\.\d{1,3})?)\/"(.*?)<\/li>/gs)) {
    const number = Number(text);
    if (readable.has(number)) continue;
    // It gives a day without a time. Midday in Greenwich is that same day nearly everywhere.
    const day = /[A-Z][a-z]{2} \d{1,2}, ?\d{4}/.exec(rest!)?.[0];
    readable.set(number, { id: `${KEY}:${slug}:${volume ? `${volume}-` : ''}c${text}`, number, name: null, pageCount: 0, group: null, publishedAt: isoTime(day && `${day} 12:00 UTC`) });
  }
  // An entity ends in the sign that parts the names, so those go first.
  return { slug, names: [filedUnder, ...plain(others).split(';')].map(plain).filter(Boolean), chapters: [...readable.values()].sort((first, second) => first.number - second.number) };
}

/**
 * The series among `found` that is the title called `names`, or null. Of several that carry its own
 * Korean or Japanese name, the one filed under a name of the title wins, then the one with the most
 * chapters. By a name that others may have too, only the one series called that is a match.
 */
export function matchSeries(names: string[], found: Series[]): Series | null {
  const own = new Set(names.map(nameKey));
  const isOwn = (name = '') => own.has(nameKey(name));
  const script = [HANGUL, KANA].find((letters) => names.some((name) => letters.test(name)));
  const possible = found.filter((series) => {
    if (LATER_SEASON.test(series.names[0] ?? '') && !names.some((name) => LATER_SEASON.test(name))) return false;
    const alike = series.names.filter((name) => script?.test(name));
    return alike.length === 0 || alike.some(isOwn);
  });
  const sure = possible.filter((series) => series.names.some((name) => OWN_NAME.test(name) && isOwn(name)));
  if (sure.length > 0) return sure.sort((first, second) => Number(isOwn(second.names[0])) - Number(isOwn(first.names[0])) || second.chapters.length - first.chapters.length)[0]!;
  const called = possible.filter((series) => series.names.some((name) => isOwn(name) && (!/[a-z]/i.test(name) || nameKey(name).length >= MIN_LETTERS)));
  return called.length === 1 ? called[0]! : null;
}

/** The images on a chapter's page, in reading order, and how many pages the chapter has. A manhwa chapter comes whole, a manga chapter a page at a time. */
export function readPages(html: string): { images: string[]; total: number } {
  const images = [...html.slice(html.indexOf('id="viewer"')).matchAll(/<img src="([^"]+)" (?:class|id)="image"/g)].map(([, url]) => (url!.startsWith('//') ? `https:${url}` : url!));
  return { images, total: Math.max(images.length, Number(/total_pages\s*=\s*(\d{1,3})\b/.exec(html)?.[1] ?? 0)) };
}

const seriesAt = (slug: string) => cached(`${KEY}:series:${slug}`, SERIES_FRESH_FOR, async () => readSeries(slug, await getText(NAME, `${SITE}/manga/${slug}/`)));

/** The series a search result stands for. A few have "_1" behind their name at MangaHere only, and under that MangaTown has an empty page. One that is gone from there can still be found, and is left out. */
async function openResult(slug: string): Promise<Series | null> {
  const series = await seriesAt(slug).catch((error: unknown) => (error instanceof ApiError && error.code === 'NOT_FOUND' ? null : Promise.reject(error)));
  const bare = slug.replace(/_\d$/, '');
  return series?.names.length || bare === slug ? series : openResult(bare);
}

/** The MangaTown series for a catalogue title, or null when it does not have it for sure. */
function findSeries(catalogId: number, names: string[], otherNames: () => Promise<string[]>): Promise<string | null> {
  const search = async (called: string[]) => {
    const results = await Promise.all(allAtOnce(new Set(called), async (name) => readSearch(await getText(NAME, SEARCH + encodeURIComponent(name))).slice(0, CHECKED)));
    const opened = await Promise.all([...new Set(results.flat())].map(openResult));
    return matchSeries(names, [...new Set(opened)].flatMap((series) => series ?? []))?.slug ?? null;
  };
  const inOwnScript = (name: string) => /[가-힣ぁ-ゖァ-ヺ一-鿿]/.test(name);
  // The name in its own script is the surest and nearly always enough. The others are only tried after it, so that no more is asked there than it takes.
  return cached(
    `${KEY}:match:${catalogId}`,
    MATCH_FRESH_FOR,
    async () => (await search(names.filter(inOwnScript))) ?? (await search(names.filter((name) => !inOwnScript(name)))) ?? search(await otherNames()),
  );
}

/** What MangaTown has for a catalogue title. `names` are every name the catalogue has for it, `otherNames` the ones it goes by elsewhere. */
export async function listing(catalogId: number, names: string[], otherNames: () => Promise<string[]>): Promise<SourceListing> {
  const slug = await findSeries(catalogId, names, otherNames);
  if (!slug) return { source: null, chapters: [], externalCount: 0 };
  return { source: { name: NAME, url: `${SITE}/manga/${slug}/` }, chapters: (await seriesAt(slug)).chapters, externalCount: 0 };
}

export const owns = (sourceChapterId: string) => CHAPTER_ID.test(sourceChapterId);

/** Only its own picture hosts are ever asked for a page, whatever the chapter's page names. */
const onPictureHost = (url: string) => URL.canParse(url) && new URL(url).protocol === 'https:' && new URL(url).hostname.endsWith('.mangatown.com');

/** A chapter's page images at MangaTown, in reading order. The page does not give their sizes. */
export async function pages(sourceChapterId: string): Promise<SourcePage[]> {
  const [, slug, place] = CHAPTER_ID.exec(sourceChapterId) ?? [];
  if (!slug || !place) throw new ApiError('NOT_FOUND', 'That chapter was not found.');
  const address = `${SITE}/manga/${slug}/${place.replace('-', '/')}/`;
  const { images, total } = readPages(await getText(NAME, address));
  if (images.length === 0) throw new ApiError('NOT_FOUND', `${NAME} has no pages for this chapter yet. Try it again later.`);
  if (!images.every(onPictureHost)) throw unreachable();
  // Each page of a manga chapter has a web page of its own. It is only asked for when that page is read, and the next few with it, so that they are at hand in time.
  const found: Promise<string>[] = [];
  const addressOf = (index: number) =>
    (found[index] ??= getText(NAME, `${address}${index + 1}.html`).then((html) => {
      const [url] = readPages(html).images;
      if (!url || !onPictureHost(url)) throw unreachable();
      return url;
    }));
  const find = (index: number) => () => {
    for (let next = index + 1; next <= Math.min(index + AHEAD, total - 1); next += 1) addressOf(next).catch(() => {});
    return addressOf(index);
  };
  return Array.from({ length: total }, (_, index) => ({ url: images[index] ?? find(index), width: 0, height: 0 }));
}
