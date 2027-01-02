import { kept } from '../lib/kept.ts';
import { cached, MINUTE, nameKey, USER_AGENT } from '../source/shared.ts';

/**
 * The other names titles go by, from MangaBaka: an open catalogue that keeps every name of a
 * series next to its AniList id. AniList knows only a few of them, so on its own a title is not
 * found under the name another site gives it ("Job Change Log" for "Ctrl+Alt+Resign").
 *
 * It also tags series in far more detail than AniList does. A mature title is only shown once
 * those tags were looked at, for anyone under age in it.
 *
 * MangaBaka's data is free for personal use with credit, which the catalogue note gives. No general
 * title needs it: when MangaBaka does not answer, there are no other names.
 */

const API = 'https://api.mangabaka.org/v1';
const FRESH_FOR = 6 * 60 * MINUTE;
/** A search and a title's page wait for this, so it is not waited on for long. */
const TIMEOUT_MS = 4_000;
const MAX_NAMES = 6;

export interface Series {
  titles?: { language?: string | null; title?: string | null }[] | null;
  source?: { anilist?: { id?: number | null } | null } | null;
  tags?: string[] | null;
  /** How many chapters are out, as far as it knows. */
  total_chapters?: string | null;
}

/** One answer, or null when MangaBaka has nothing there. Anything else that goes wrong is thrown, so it is not remembered. */
async function get<T>(path: string): Promise<T | null> {
  const response = await fetch(API + path, { headers: { Accept: 'application/json', 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`MangaBaka answered ${response.status}`);
  return (await response.json()) as T;
}

/** Of `found`, the titles one of whose names holds what was typed: each one's catalogue id and that name. The order is kept. */
export function pickByName(text: string, found: Series[]): { id: number; name: string }[] {
  const typed = nameKey(text);
  const hits = new Map<number, string>();
  // A couple of letters are in every other name: that is not a title being asked for by name.
  if (typed.length < 3) return [];
  for (const series of found) {
    const id = series.source?.anilist?.id;
    const name = (series.titles ?? []).map((entry) => entry.title?.trim()).find((title) => title && nameKey(title).includes(typed));
    if (typeof id === 'number' && name && !hits.has(id)) hits.set(id, name);
  }
  return [...hits].map(([id, name]) => ({ id, name }));
}

/** The English names a series also goes by, leaving out the `known` ones. */
export function pickOtherNames(series: Series | null | undefined, known: (string | null)[]): string[] {
  const seen = new Set(known.filter((name) => name !== null).map(nameKey));
  const names: string[] = [];
  for (const entry of series?.titles ?? []) {
    const title = entry.title?.trim();
    if (!title || entry.language !== 'en' || seen.has(nameKey(title))) continue;
    seen.add(nameKey(title));
    names.push(title);
  }
  return names.slice(0, MAX_NAMES);
}

/** Catalogue titles that go by what was typed, best match first. Empty when MangaBaka cannot be asked. */
export function findByOtherName(text: string): Promise<{ id: number; name: string }[]> {
  return cached(`names:search:${nameKey(text)}`, FRESH_FOR, async () =>
    pickByName(text, (await get<{ data?: Series[] | null }>(`/series/search?q=${encodeURIComponent(text)}&limit=10`))?.data ?? []),
  ).catch(() => []);
}

/** What MangaBaka holds for one catalogue title: its names and tags. Null when it does not know the title. Fails when it cannot be asked. */
export function seriesOf(catalogId: number): Promise<Series | null> {
  return kept(`names:title:${catalogId}`, FRESH_FOR, async () => (await get<{ data?: { series?: Series[] | null } | null }>(`/source/anilist/${catalogId}`))?.data?.series?.[0] ?? null);
}
