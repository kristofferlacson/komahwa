import type { Format } from '../../../shared/contract.ts';
import { getCatalogNames } from '../catalog/catalog.ts';
import { ApiError } from '../errors.ts';
import * as asura from './asura.ts';
import * as mangadex from './mangadex.ts';
import { cached, forget, unreachable, USER_AGENT, type SourceListing, type SourcePage } from './shared.ts';

/**
 * Where chapters come from. Each title is read from the first source in its list that has
 * chapters for it: Asura Scans first for manhwa, MangaDex for everything else and as the fallback.
 * A chapter's id says which source it lives at, so a library can hold chapters from both.
 *
 * comix.li is not a source: its data service only answers its own site (seen 2026-12-31, "Missing
 * token" behind a scrambled script), and getting past that is not something this program does.
 */

type Source = typeof asura | typeof mangadex;

const ORDER: Record<Format, Source[]> = { MANHWA: [asura, mangadex], MANGA: [mangadex] };
const IMAGE_TIMEOUT_MS = 20_000;
const REST_MS = 60_000;
/** A source that just failed to answer is left alone for a minute, so a slow one is not waited on at every tap. */
const restingUntil = new Map<Source, number>();

/** What can be read for a catalogue title, and from where. */
export async function sourceListing(catalogId: number): Promise<SourceListing> {
  const { format, names } = await getCatalogNames(catalogId);
  let nothing: SourceListing | null = null;
  let failure: unknown = null;
  for (const source of ORDER[format]) {
    if ((restingUntil.get(source) ?? 0) > Date.now()) {
      failure ??= unreachable();
      continue;
    }
    try {
      const listing = await source.listing(catalogId, names);
      if (listing.chapters.length > 0) return listing;
      // With nothing to read anywhere, the answer of a source that at least lists the title is the one shown.
      if (!nothing || listing.source) nothing = listing;
    } catch (error) {
      if (error instanceof ApiError && error.code === 'CATALOG_UNAVAILABLE') restingUntil.set(source, Date.now() + REST_MS);
      failure = error;
    }
  }
  if (nothing) return nothing;
  throw failure;
}

const sourceOf = (sourceChapterId: string) => [asura, mangadex].find((source) => source.owns(sourceChapterId));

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
