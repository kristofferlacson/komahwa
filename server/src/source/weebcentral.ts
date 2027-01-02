import { ApiError } from '../errors.ts';
import { allAtOnce, cached, getText, isoTime, MINUTE, mostCommon, nameKey, unreachable, type SourceChapter, type SourceListing, type SourcePage } from './shared.ts';

/**
 * The one place that talks to Weeb Central, a large library of manga and manhwa in English. It
 * has no data service, so its web pages are read: the ones it serves to anyone, and that its
 * robots file leaves open (seen 2026-12-31), by a client that names itself.
 *
 * A series page there links to the same title at AniList, which is where the catalogue's ids come
 * from. So a title is matched by that link: the first few search results are opened and the one
 * that points at this catalogue id is taken. A series with no such link is taken only when it is
 * the one result called by one of the title's own names. A link to a different id is never a match.
 */

export const KEY = 'weebcentral';
export const NAME = 'Weeb Central';
const SITE = 'https://weebcentral.com';
const MATCH_FRESH_FOR = 6 * 60 * MINUTE;
const CHAPTERS_FRESH_FOR = 15 * MINUTE;
/** Page addresses at Weeb Central do not run out. */
export const PAGES_FRESH_FOR = 30 * MINUTE;
/** Search results opened to find the series, best match first. */
const CHECKED = 3;
/** Series and chapters are named by a 26-character id. */
const ID = '[0-9A-Z]{26}';
/** `weebcentral:<chapter id>`. It goes into an address, so nothing else is let through. */
const CHAPTER_ID = new RegExp(`^weebcentral:(${ID})$`);

const page = (path: string) => getText(NAME, SITE + path);

/** The series on a search results page, best match first. */
export function readSearch(html: string): { id: string; title: string }[] {
  const found = html.matchAll(new RegExp(`href="https://weebcentral\\.com/series/(${ID})(?:/[^"]*)?"[^>]*data-tip="([^"]*)"`, 'g'));
  // A name's punctuation may arrive as HTML entities. Names are compared without punctuation, so they are dropped.
  return [...found].map(([, id, title]) => ({ id: id!, title: title!.replace(/&#?\w+;/g, ' ') }));
}

/** The catalogue id a series page links to, or null when it links to none. */
export function readCatalogId(html: string): number | null {
  const id = /href="https:\/\/anilist\.co\/manga\/(\d{1,10})\b/.exec(html)?.[1];
  return id ? Number(id) : null;
}

const isVolume = (word: string) => /^vol/i.test(word);

/** The chapters on a series' chapter list: one per number, ascending. The list does not say how long each one is. A few series are kept there as whole volumes, and those are listed then. */
export function readChapters(html: string): SourceChapter[] {
  const readable = new Map<number, SourceChapter>();
  // Only plainly numbered rows. In a series split into seasons they may say which one in front, as in "S2 - Chapter 3".
  const rows = [...html.matchAll(new RegExp(`<a href="(?:https://weebcentral\\.com)?/chapters/(${ID})"[^>]*>(.*?)</a>`, 'gs'))].flatMap(([, id, row]) => {
    const [, season, word, number] = />\s*(?:S(\d{1,2})\s*-\s*)?([a-z]+\.?|#)\s+(\d{1,5}(?:\.\d{1,3})?)\s*</i.exec(row!) ?? [];
    return word ? [{ id, season: Number(season ?? 0), word, number: Number(number), publishedAt: isoTime(/datetime="([^"]*)"/.exec(row!)?.[1]) }] : [];
  });
  // Some series count in a word of their own, like "Mission 12". It is the one most rows use, so an "Extra 1" among them is not taken for chapter 1.
  const plain = rows.filter(({ word }) => /^(chapter|episode|#)$/i.test(word));
  const own = mostCommon(rows.map(({ word }) => word));
  const numbered = plain.length > 0 ? plain : rows.filter(({ word }) => word === own);
  const nameOf = ({ season, word, number }: (typeof rows)[number]) => (isVolume(word) ? `Volume ${number}` : season > 0 ? `Season ${season}, chapter ${number}` : null);
  // A season that counts from 1 again goes on from where the last one ended, so that every chapter has a number of its own.
  let reached = 0;
  for (const season of [...new Set(numbered.map((row) => row.season))].sort((first, second) => first - second)) {
    const chapters = numbered.filter((row) => row.season === season);
    const first = Math.min(...chapters.map(({ number }) => number));
    const shift = reached > 0 && first <= reached ? Math.floor(reached) + (first < 1 ? 1 : 0) : 0;
    for (const row of chapters) {
      const number = row.number + shift;
      reached = Math.max(reached, number);
      // The list is newest first, so of two uploads of one chapter the newer is kept.
      if (readable.has(number)) continue;
      readable.set(number, { id: `${KEY}:${row.id}`, number, name: nameOf(row), pageCount: 0, group: null, publishedAt: row.publishedAt });
    }
  }
  return [...readable.values()].sort((first, second) => first.number - second.number);
}

/** The addresses of a chapter's page images, in reading order. Empty when the answer carries none. */
export function readPages(html: string): string[] {
  return [...html.matchAll(/<img\s[^>]*?src="([^"]+)"[^>]*?alt="Page \d+"/gs)].map(([, url]) => url!.replaceAll('&amp;', '&'));
}

const chaptersOf = (id: string) => cached(`${KEY}:chapters:${id}`, CHAPTERS_FRESH_FOR, async () => readChapters(await page(`/series/${id}/full-chapter-list`)));

/** The Weeb Central series for a catalogue title, or null when it does not have it for sure. */
function findSeries(catalogId: number, names: string[]): Promise<string | null> {
  return cached(`${KEY}:match:${catalogId}`, MATCH_FRESH_FOR, async () => {
    const wanted = new Set(names.map(nameKey).filter((key) => key.length >= 3));
    const opened = new Set<string>();
    const unlinked: string[] = [];
    // Its series are filed under their English or romanised names.
    const search = (name: string) => page(`/search/data?text=${encodeURIComponent(name)}&limit=8&sort=Best+Match&order=Descending&official=Any&display_mode=Minimal+Display`);
    for (const results of allAtOnce(new Set(names.filter((name) => /[a-z]/i.test(name))), search)) {
      for (const series of readSearch(await results)) {
        if (opened.size >= CHECKED) break;
        if (opened.has(series.id)) continue;
        opened.add(series.id);
        // The first result is nearly always the one, so its chapters are fetched while its page is looked at.
        if (opened.size === 1) chaptersOf(series.id).catch(() => {});
        const linked = readCatalogId(await page(`/series/${series.id}`));
        if (linked === catalogId) return series.id;
        if (linked === null && wanted.has(nameKey(series.title))) unlinked.push(series.id);
      }
    }
    return unlinked.length === 1 ? unlinked[0]! : null;
  });
}

/** What Weeb Central has for a catalogue title. `names` are every name the catalogue has for it. */
export async function listing(catalogId: number, names: string[]): Promise<SourceListing> {
  const id = await findSeries(catalogId, names);
  if (!id) return { source: null, chapters: [], externalCount: 0 };
  const chapters = await chaptersOf(id);
  return { source: { name: NAME, url: `${SITE}/series/${id}` }, chapters, externalCount: 0, volumes: chapters.some(({ name }) => isVolume(name ?? '')) };
}

export const owns = (sourceChapterId: string) => CHAPTER_ID.test(sourceChapterId);

/** Its pages sit on picture hosts of their own, which change. Anything but a plain https address on a named host is turned away. */
const onPictureHost = (address: string) => {
  if (!URL.canParse(address)) return false;
  const url = new URL(address);
  return url.protocol === 'https:' && url.port === '' && /^(?:[a-z0-9-]+\.)+[a-z]{2,}$/.test(url.hostname) && !/\.(?:local|internal|lan|home)$/.test(url.hostname);
};

/** A chapter's page images at Weeb Central, in reading order. The answer does not give their sizes. */
export async function pages(sourceChapterId: string): Promise<SourcePage[]> {
  const id = CHAPTER_ID.exec(sourceChapterId)?.[1];
  if (!id) throw new ApiError('NOT_FOUND', 'That chapter was not found.');
  const found = readPages(await page(`/chapters/${id}/images?is_prev=False&current_page=1&reading_style=long_strip`));
  if (found.length === 0) throw new ApiError('NOT_FOUND', `${NAME} has no pages for this chapter yet. Try it again later.`);
  if (!found.every(onPictureHost)) throw unreachable();
  return found.map((url) => ({ url, width: 0, height: 0 }));
}
