import type { Format } from '../../../shared/contract.ts';
import { getCatalogNames } from '../catalog/catalog.ts';
import { ApiError } from '../errors.ts';
import * as asura from './asura.ts';
import * as lagoon from './lagoon.ts';
import * as mangadex from './mangadex.ts';
import { cached, forget, unreachable, USER_AGENT, type SourceChapter, type SourceListing, type SourcePage } from './shared.ts';

/**
 * Where chapters come from. Every source in a title's list is asked, and each chapter is read from
 * the first one that has it: Asura Scans and Lagoon Scans first for manhwa, MangaDex for everything
 * else and to fill what the others lack. So a source that is behind, or has gaps, does not hold a
 * title back. A chapter's id says which source it lives at, so one title can hold chapters from all.
 *
 * comix.li is not a source: its data service only answers its own site (seen 2026-12-31, "Missing
 * token" behind a scrambled script), and getting past that is not something this program does.
 */

type Source = typeof asura | typeof lagoon | typeof mangadex;

const ORDER: Record<Format, Source[]> = { MANHWA: [asura, lagoon, mangadex], MANGA: [mangadex] };
const IMAGE_TIMEOUT_MS = 20_000;
const REST_MS = 60_000;
/** A source that just failed to answer is left alone for a minute, so a slow one is not waited on at every tap. */
const restingUntil = new Map<Source, number>();
const sourceNames = new Intl.ListFormat('en', { type: 'conjunction' });

/**
 * One chapter list out of the sources' answers, which come in order of preference. Each chapter
 * number is taken from the first source that has it. Null when there are no answers at all.
 */
export function mergeListings(listings: SourceListing[]): SourceListing | null {
  const taken = new Map<number, { chapter: SourceChapter; from: SourceListing }>();
  for (const from of listings) {
    for (const chapter of from.chapters) if (from.source && !taken.has(chapter.number)) taken.set(chapter.number, { chapter, from });
  }
  // With nothing to read anywhere, the answer of a source that at least lists the title is the one shown.
  if (taken.size === 0) return listings.find((listing) => listing.source) ?? listings[0] ?? null;

  const share = new Map<SourceListing, number>();
  for (const { from } of taken.values()) share.set(from, (share.get(from) ?? 0) + 1);
  // The source most chapters come from is the one credited first. The sort keeps the order of preference between equals.
  const used = listings.filter((listing) => share.has(listing)).sort((first, second) => share.get(second)! - share.get(first)!);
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

/** What can be read for a catalogue title, and from where. */
export async function sourceListing(catalogId: number): Promise<SourceListing> {
  const { format, names } = await getCatalogNames(catalogId);
  let failure: unknown = null;
  // The sources are asked at once. One that fails, or is resting, is left out: the others still answer.
  const answers = await Promise.all(
    ORDER[format].map(async (source) => {
      if ((restingUntil.get(source) ?? 0) > Date.now()) {
        failure ??= unreachable();
        return null;
      }
      try {
        return await source.listing(catalogId, names);
      } catch (error) {
        if (error instanceof ApiError && error.code === 'CATALOG_UNAVAILABLE') restingUntil.set(source, Date.now() + REST_MS);
        failure ??= error;
        return null;
      }
    }),
  );
  const merged = mergeListings(answers.filter((answer) => answer !== null));
  if (merged) return merged;
  throw failure;
}

const sourceOf = (sourceChapterId: string) => [asura, lagoon, mangadex].find((source) => source.owns(sourceChapterId));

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
