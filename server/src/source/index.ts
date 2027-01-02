import { Readable } from 'node:stream';
import type { Format, MatureLevel } from '../../../shared/contract.ts';
import { getCatalogNames, type CatalogNames } from '../catalog/catalog.ts';
import { pickOtherNames, seriesOf } from '../catalog/names.ts';
import { ApiError } from '../errors.ts';
import { isStale, kept } from '../lib/kept.ts';
import * as asura from './asura.ts';
import * as lagoon from './lagoon.ts';
import * as manga18fx from './manga18fx.ts';
import * as mangadex from './mangadex.ts';
import * as mangatown from './mangatown.ts';
import * as weebcentral from './weebcentral.ts';
import { cached, forget, inTime, MINUTE, mostCommon, unreachable, USER_AGENT, type SourceChapter, type SourceListing, type SourcePage } from './shared.ts';

/**
 * Where chapters come from. Every source in a title's list is asked. The one with the most
 * chapters is the one the title is read from, unless the reader chose another; chapters it lacks
 * come from the rest. So a source that is behind, or has gaps, does not hold a title back. A
 * chapter's id says which source it lives at, so one title can hold chapters from all.
 *
 * Looked at and left out (2026-12-31): comix.li (its data service only answers its own site,
 * "Missing token" behind a scrambled script), MangaPill and MangaHere (their picture hosts turn away
 * anyone not coming from their own pages), Natomanga and Mangakakalot (a browser check), Comick (lists
 * chapters but no longer holds their pages). For explicit manhwa (2027-01-01): manga18.club (turns
 * this program away, and its robots file closes its data service), manga18.me (its terms forbid
 * passing its pages on). Getting past any of those is not something this program does.
 */

const SOURCES = [asura, lagoon, weebcentral, mangadex, mangatown, manga18fx];
type Source = (typeof SOURCES)[number];

/** The names sources go by in requests. */
export const SOURCE_KEYS: readonly string[] = SOURCES.map((source) => source.KEY);

/** The order sources are asked in, which also settles which comes first when two have as many chapters. */
const ORDER: Record<Format, Source[]> = { MANHWA: [asura, lagoon, weebcentral, mangadex, mangatown], MANGA: [mangadex, weebcentral, mangatown] };
/** Explicit manhwa is also looked for where little else is kept. */
const EXPLICIT_MANHWA: Source[] = [...ORDER.MANHWA, manga18fx];
const IMAGE_TIMEOUT_MS = 20_000;
/** More than any page weighs, so a whole one fits. */
const PAGE_ROOM_BYTES = 32 * 1024 * 1024;
/** A chapter list is not waited on for longer than this. A source that takes longer is left out this time, and its answer is kept for the next. */
const LISTING_BUDGET_MS = 5_000;
/** After this long, a list with half of a title's chapters is enough to begin with. */
const FIRST_LOOK_MS = 1_000;
/** How long a title's chapter list is good for. */
const LISTING_FRESH_FOR = 15 * MINUTE;
const REST_MS = MINUTE;
/** A source that just failed to answer is left alone for a minute, so a slow one is not waited on at every tap. */
const restingUntil = new Map<Source, number>();
const sourceNames = new Intl.ListFormat('en', { type: 'conjunction' });

/** One source a title can be read from. */
export interface SourceOption {
  key: string;
  name: string;
  /** How many of the title's chapters it has to read, without counting parts and extras. Null when it did not answer. */
  chapterCount: number | null;
}

/** A title's chapters, and the sources they could come from. */
export interface TitleListing extends SourceListing {
  /** Every source that was asked about the title, the one with the most chapters first. */
  options: SourceOption[];
  /** The source the list is built on. Null when nothing can be read. */
  key: string | null;
}

/** What one source said about a title. The listing is null when it did not answer. */
interface SourceAnswer {
  key: string;
  name: string;
  listing: SourceListing | null;
}

const isHalf = (number: number) => number % 1 === 0.5;

/** How many chapters a source has. Parts and extras do not add to it, or a source that cuts its chapters up would seem to have more. */
const count = (listing: SourceListing | null) => (listing?.source ? new Set(listing.chapters.map(({ number }) => Math.floor(number))).size : 0);

/**
 * One chapter list out of several sources' answers. The first answer is the one the title is read
 * from; a chapter it lacks is taken from the next answer that has it. Null when there are no answers.
 */
export function mergeListings(listings: SourceListing[]): SourceListing | null {
  const taken = new Map<number, { chapter: SourceChapter; from: SourceListing }>();
  // A chapter comes from one source, whole or in all its parts, so that nothing is listed twice.
  const sourceOfChapter = new Map<number, SourceListing>();
  for (const from of listings) {
    // 12.1 and 12.2 are parts of chapter 12. A half (12.5) is an extra, on its own, unless most chapters have one: then they are cut in two.
    const extras = from.chapters.filter(({ number }) => isHalf(number)).length < count(from) / 2;
    for (const chapter of from.source ? from.chapters : []) {
      const one = isHalf(chapter.number) && extras ? chapter.number : Math.floor(chapter.number);
      if (taken.has(chapter.number) || (sourceOfChapter.get(one) ?? from) !== from) continue;
      sourceOfChapter.set(one, from);
      taken.set(chapter.number, { chapter, from });
    }
  }
  // With nothing to read anywhere, the answer of a source that at least lists the title is the one shown.
  if (taken.size === 0) return listings.find((listing) => listing.source) ?? listings[0] ?? null;

  const used = listings.filter((listing) => [...taken.values()].some(({ from }) => from === listing));
  const main = used[0]!;
  return {
    source: { name: sourceNames.format(used.map((listing) => listing.source!.name)), url: main.source!.url },
    chapters: [...taken.values()]
      .sort((first, second) => first.chapter.number - second.chapter.number)
      // A chapter from one of the other sources says so where a group's name would be.
      .map(({ chapter, from }) => (from === main || chapter.group ? chapter : { ...chapter, group: from.source!.name })),
    externalCount: main.externalCount,
  };
}

/**
 * Settles which source a title is read from: the reader's `pick` when that source has chapters of
 * it, otherwise the one with the most. `answers` come in the order the sources were asked. Null when
 * none of them answered.
 */
export function chooseListing(answers: SourceAnswer[], pick?: string | null): TitleListing | null {
  // The sort keeps the order they were asked in between sources with as many chapters.
  const ranked = [...answers].sort((first, second) => count(second.listing) - count(first.listing));
  const readable = ranked.filter(({ listing }) => count(listing) > 0);
  const base = readable.find(({ key }) => key === pick) ?? readable[0];
  const others = readable.filter((answer) => answer !== base && Boolean(answer.listing?.volumes) === Boolean(base?.listing?.volumes));
  const merged = mergeListings((base ? [base, ...others] : answers).flatMap(({ listing }) => listing ?? []));
  if (!merged) return null;
  return {
    ...merged,
    key: base?.key ?? null,
    options: ranked.map(({ key, name, listing }) => ({ key, name, chapterCount: listing && count(listing) })),
  };
}

/**
 * Asks every source that may have a title, all at once. One that fails, is slow, or is resting is
 * left out: the others still answer. Fails when none does. `enough` is handed what is in as soon as
 * one source has every chapter there is, or after a while half of them, for a reader who need not
 * wait for the rest.
 */
async function askSources(catalogId: number, { format, names, explicit }: CatalogNames, enough: (answers: SourceAnswer[]) => void): Promise<SourceAnswer[]> {
  let failure: unknown = null;
  const sources = explicit && format === 'MANHWA' ? EXPLICIT_MANHWA : ORDER[format];
  const series = seriesOf(catalogId).catch(() => null);
  const soFar = new Map<Source, SourceAnswer>();
  const most = () => Math.max(0, ...[...soFar.values()].map(({ listing }) => count(listing)));
  // How many chapters are out, or 0 while that is not known.
  let total = 0;
  const isWhole = () => total > 0 && most() >= total;
  let wantsHalf = false;
  const look = () => {
    if (isWhole() || (wantsHalf && most() > 0 && most() >= total / 2)) enough(sources.flatMap((source) => soFar.get(source) ?? []));
  };
  setTimeout(() => {
    wantsHalf = true;
    look();
  }, FIRST_LOOK_MS);
  void series.then((known) => {
    total = Number(known?.total_chapters) || 0;
    look();
  });
  // The names translators gave it. A source is looked through for them when its own find nothing there, as long as chapters are missing.
  const otherNames = async () => pickOtherNames(isWhole() ? null : await series, names);
  const answers = await Promise.all(
    sources.map(async (source) => {
      if ((restingUntil.get(source) ?? 0) > Date.now()) {
        failure ??= unreachable();
        return { key: source.KEY, name: source.NAME, listing: null };
      }
      const asked = source.listing(catalogId, names, otherNames, explicit).catch((error: unknown) => {
        if (error instanceof ApiError && error.code === 'CATALOG_UNAVAILABLE') restingUntil.set(source, Date.now() + REST_MS);
        failure ??= error;
        return null;
      });
      const listing = await inTime(asked, LISTING_BUDGET_MS);
      const answer = { key: source.KEY, name: source.NAME, listing };
      if (!listing) {
        failure ??= unreachable();
        return answer;
      }
      soFar.set(source, answer);
      look();
      return answer;
    }),
  );
  if (answers.every(({ listing }) => !listing)) throw failure;
  return answers;
}

/**
 * What can be read for a catalogue title, and from where. `mature` is how far past general titles
 * the reader chose to go, and `pick` the source they chose for this one, if any. A list that is
 * past its time is given back all the same, marked `refreshing`: a new one is being put together.
 * So is, with `soon` on, a first list that is not all in yet.
 */
export async function sourceListing(catalogId: number, mature: MatureLevel | undefined, pick?: string | null, soon = false): Promise<TitleListing & { refreshing: boolean }> {
  // First, whatever is kept: this is what turns away a reader who may not see the title.
  const about = await getCatalogNames(catalogId, mature);
  const key = `chapters:${catalogId}`;
  // A list that a source is missing from is only good until that source can be asked again.
  const freshFor = (answers: SourceAnswer[]) => (answers.every(({ listing }) => listing) ? LISTING_FRESH_FOR : REST_MS);
  let enough: (answers: SourceAnswer[]) => void = () => {};
  const first = new Promise<SourceAnswer[]>((resolve) => (enough = resolve));
  const inFull = kept(key, freshFor, () => askSources(catalogId, about, enough));
  // A reader who chose a source does wait for it.
  const chosen = chooseListing(await (soon && !pick ? Promise.race([inFull, first]) : inFull), pick);
  if (!chosen) throw unreachable();
  return { ...chosen, refreshing: isStale(key) };
}

const sourceOf = (sourceChapterId: string) => SOURCES.find((source) => source.owns(sourceChapterId));

/** The source most of these chapters are read from, by its key. Null when none of them lives at a source. */
export const mostUsedSource = (sourceChapterIds: (string | null)[]): string | null =>
  mostCommon(sourceChapterIds.flatMap((id) => (id === null ? [] : (sourceOf(id)?.KEY ?? []))));

/** True for an id one of the sources would have handed out. Checked before any of it reaches a source. */
export const isSourceChapterId = (sourceChapterId: string) => Boolean(sourceOf(sourceChapterId));

/** A chapter's page images at its source, in reading order. Asked for when the chapter is opened, never stored. */
export async function chapterPages(sourceChapterId: string): Promise<SourcePage[]> {
  const source = sourceOf(sourceChapterId);
  if (!source) throw new ApiError('NOT_FOUND', 'That chapter was not found.');
  return cached(`pages:${sourceChapterId}`, source.PAGES_FRESH_FOR, () => source.pages(sourceChapterId));
}

/**
 * One page's image, by its place in the chapter. MangaDex's image servers turn away a browser
 * that asks from any site but localhost (seen 2026-12-31: a phone on the home network got "not
 * found" for every page nobody had read lately). So every source's pages are fetched here, by a
 * client that names itself, and passed on. The image is given back as it comes in, not when all
 * of it is here: a manhwa page can be a megabyte, and its top fills the screen long before that.
 */
export async function pageImage(sourceChapterId: string, index: number): Promise<{ type: string; picture: Readable }> {
  const ask = async () => {
    const page = (await chapterPages(sourceChapterId))[index];
    if (!page) throw new ApiError('NOT_FOUND', 'That page is not in the chapter.');
    const url = typeof page.url === 'string' ? page.url : await page.url().catch(() => null);
    return url ? fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(IMAGE_TIMEOUT_MS) }).catch(() => null) : null;
  };
  let answer = await ask();
  if (!answer?.ok) {
    // The addresses may have gone stale: ask the source for fresh ones once, then give up.
    void answer?.body?.cancel();
    forget(`pages:${sourceChapterId}`);
    answer = await ask();
  }
  const type = answer?.headers.get('content-type') ?? '';
  // Only ever an image is passed on, whatever the image server sent back.
  if (!answer?.ok || !answer.body || !type.startsWith('image/')) {
    void answer?.body?.cancel();
    throw unreachable();
  }
  // Taken in as fast as the source sends it: the time limit is the source's, and a reader on a slow line must not use it up.
  return { type, picture: Readable.fromWeb(answer.body, { highWaterMark: PAGE_ROOM_BYTES }) };
}
