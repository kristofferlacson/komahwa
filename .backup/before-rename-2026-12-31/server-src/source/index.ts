import type { Format } from '../../../shared/contract.ts';
import { getCatalogNames } from '../catalog/catalog.ts';
import { ApiError } from '../errors.ts';
import * as asura from './asura.ts';
import * as lagoon from './lagoon.ts';
import * as mangadex from './mangadex.ts';
import * as weebcentral from './weebcentral.ts';
import { cached, forget, unreachable, USER_AGENT, type SourceChapter, type SourceListing, type SourcePage } from './shared.ts';

/**
 * Where chapters come from. Every source in a title's list is asked. The one with the most
 * chapters is the one the title is read from, unless the reader chose another; chapters it lacks
 * come from the rest. So a source that is behind, or has gaps, does not hold a title back. A
 * chapter's id says which source it lives at, so one title can hold chapters from all.
 *
 * Looked at and left out (2026-12-31): comix.li (its data service only answers its own site,
 * "Missing token" behind a scrambled script), MangaPill (its picture host turns away anyone not
 * coming from its own pages), Natomanga and Mangakakalot (a browser check), Comick (lists
 * chapters but no longer holds their pages). Getting past any of those is not something this
 * program does.
 */

const SOURCES = [asura, lagoon, weebcentral, mangadex];
type Source = (typeof SOURCES)[number];

/** The names sources go by in requests. */
export const SOURCE_KEYS: readonly string[] = SOURCES.map((source) => source.KEY);

/** The order sources are asked in, which also settles which comes first when two have as many chapters. */
const ORDER: Record<Format, Source[]> = { MANHWA: [asura, lagoon, weebcentral, mangadex], MANGA: [mangadex, weebcentral] };
const IMAGE_TIMEOUT_MS = 20_000;
/** A chapter list is not waited on for longer than this. A source that takes longer is left out this time, and its answer is kept for the next. */
const LISTING_BUDGET_MS = 5_000;
const REST_MS = 60_000;
/** A source that just failed to answer is left alone for a minute, so a slow one is not waited on at every tap. */
const restingUntil = new Map<Source, number>();
const sourceNames = new Intl.ListFormat('en', { type: 'conjunction' });

/** One source a title can be read from. */
export interface SourceOption {
  key: string;
  name: string;
  /** How many of the title's chapters it has to read. Null when it did not answer. */
  chapterCount: number | null;
}

/** A title's chapters, and the sources they could come from. */
export interface TitleListing extends SourceListing {
  /** Every source that was asked about the title, the one with the most chapters first. */
  options: SourceOption[];
  /** The source the list is built on. Null when nothing can be read. */
  key: string | null;
}

/**
 * One chapter list out of several sources' answers. The first answer is the one the title is read
 * from; a chapter it lacks is taken from the next answer that has it. Null when there are no answers.
 */
export function mergeListings(listings: SourceListing[]): SourceListing | null {
  const taken = new Map<number, { chapter: SourceChapter; from: SourceListing }>();
  for (const from of listings) {
    for (const chapter of from.chapters) if (from.source && !taken.has(chapter.number)) taken.set(chapter.number, { chapter, from });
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
 * it, otherwise the one with the most. `answers` come in the order the sources were asked, with a
 * null listing for one that did not answer. Null when none did.
 */
export function chooseListing(answers: { key: string; name: string; listing: SourceListing | null }[], pick?: string | null): TitleListing | null {
  const count = (listing: SourceListing | null) => (listing?.source ? listing.chapters.length : 0);
  // The sort keeps the order they were asked in between sources with as many chapters.
  const ranked = [...answers].sort((first, second) => count(second.listing) - count(first.listing));
  const readable = ranked.filter(({ listing }) => count(listing) > 0);
  const base = readable.find(({ key }) => key === pick) ?? readable[0];
  const merged = mergeListings((base ? [base, ...readable.filter((answer) => answer !== base)] : answers).flatMap(({ listing }) => listing ?? []));
  if (!merged) return null;
  return {
    ...merged,
    key: base?.key ?? null,
    options: ranked.map(({ key, name, listing }) => ({ key, name, chapterCount: listing && count(listing) })),
  };
}

/** What can be read for a catalogue title, and from where. `pick` is the source the reader chose for it, if any. */
/** What can be read for a catalogue title, and from where. */
export async function sourceListing(catalogId: number, pick?: string | null): Promise<TitleListing> {
  const { format, names } = await getCatalogNames(catalogId);
  let failure: unknown = null;
  // The sources are asked at once. One that fails, is slow, or is resting is left out: the others still answer.
  const answers = await Promise.all(
    ORDER[format].map(async (source) => {
      if ((restingUntil.get(source) ?? 0) > Date.now()) {
        failure ??= unreachable();
        return { key: source.KEY, name: source.NAME, listing: null };
      }
      let timer: NodeJS.Timeout | undefined;
      const late = new Promise<null>((resolve) => (timer = setTimeout(resolve, LISTING_BUDGET_MS, null)));
      // Still running after the budget, it goes on behind the scenes: what it brings back is remembered for the next ask.
      const asked = source.listing(catalogId, names).catch((error: unknown) => {
        if (error instanceof ApiError && error.code === 'CATALOG_UNAVAILABLE') restingUntil.set(source, Date.now() + REST_MS);
        failure ??= error;
        return null;
      });
      const listing = await Promise.race([asked, late]);
      clearTimeout(timer);
      if (!listing) failure ??= unreachable();
      return { key: source.KEY, name: source.NAME, listing };
    }),
  );
  const chosen = chooseListing(answers, pick);
  if (chosen) return chosen;
  throw failure;
}

const sourceOf = (sourceChapterId: string) => SOURCES.find((source) => source.owns(sourceChapterId));

/** The source most of these chapters are read from, by its key. Null when none of them lives at a source. */
export function mostUsedSource(sourceChapterIds: (string | null)[]): string | null {
  const counts = new Map<string, number>();
  for (const id of sourceChapterIds) {
    const key = id === null ? undefined : sourceOf(id)?.KEY;
    if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts].sort((first, second) => second[1] - first[1])[0]?.[0] ?? null;
}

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
 * client that names itself, and passed on.
 */
export async function pageImage(sourceChapterId: string, index: number): Promise<{ type: string; bytes: Buffer }> {
  const ask = async () => {
    const page = (await chapterPages(sourceChapterId))[index];
    if (!page) throw new ApiError('NOT_FOUND', 'That page is not in the chapter.');
    return fetch(page.url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(IMAGE_TIMEOUT_MS) }).catch(() => null);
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
  if (!answer?.ok || !type.startsWith('image/')) {
    void answer?.body?.cancel();
    throw unreachable();
  }
  return { type, bytes: Buffer.from(await answer.arrayBuffer()) };
}
