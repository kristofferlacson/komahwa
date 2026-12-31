import { ApiError } from '../errors.ts';

/** What every chapter source shares: how it is asked, what is remembered, and the shape of its answers. */

/** Sources ask every client to name itself. This says what the program is and nothing about who runs it. */
export const USER_AGENT = 'panel-reader/0.1';
export const MINUTE = 60_000;
const TIMEOUT_MS = 10_000;
const MAX_CACHED = 300;

export interface SourceChapter {
  /** Names the chapter at its source: a bare id at MangaDex, `asura:<series>:<number>` at Asura Scans. */
  id: string;
  number: number;
  name: string | null;
  pageCount: number;
  /** The group that translated it, for credit, when the source names one per chapter. */
  group: string | null;
  /** When the source put it out, as an ISO time. Null when the source does not say. */
  publishedAt: string | null;
}

/** A source's own date as an ISO time, or null when it is missing or not a date at all. */
export function isoTime(value: unknown): string | null {
  const time = typeof value === 'string' ? Date.parse(value) : Number.NaN;
  return Number.isNaN(time) ? null : new Date(time).toISOString();
}

export interface SourceListing {
  /** The source and the title's page there. Null when the source does not list the title. */
  source: { name: string; url: string } | null;
  /** Chapters that can be read here, ascending. One per chapter number. */
  chapters: SourceChapter[];
  /** Chapters the source only links to on a publisher's own site. */
  externalCount: number;
}

export interface SourcePage {
  /** The image at the source. Never given to browsers: they get the page through `pageImage`. */
  url: string;
  /** Pixels, or 0 when the source does not say. */
  width: number;
  height: number;
}

export const unavailable = (message: string) => new ApiError('CATALOG_UNAVAILABLE', message);
export const unreachable = () => unavailable('The chapter source could not be reached. Check your connection and try again in a moment.');

const cache = new Map<string, { value: unknown; until: number }>();
const inFlight = new Map<string, Promise<unknown>>();

/** Answers from memory while the last answer is fresh, and shares one request between callers asking at once. */
export function cached<T>(key: string, freshForMs: number, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && hit.until > Date.now()) return Promise.resolve(hit.value as T);
  const running = inFlight.get(key);
  if (running) return running as Promise<T>;

  const task = load()
    .then((value) => {
      // Re-inserting moves the key to the end, so the first key is always the oldest.
      cache.delete(key);
      cache.set(key, { value, until: Date.now() + freshForMs });
      if (cache.size > MAX_CACHED) cache.delete(cache.keys().next().value as string);
      return value;
    })
    .finally(() => inFlight.delete(key));
  inFlight.set(key, task);
  return task;
}

export const forget = (key: string) => cache.delete(key);

/** One JSON answer from a source. `source` is its name, for the messages a reader may see. */
export async function getJson<T>(source: string, url: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw unreachable();
  }
  if (response.status === 404) throw new ApiError('NOT_FOUND', `That chapter is no longer available from ${source}.`);
  if (response.status === 429) throw unavailable('The chapter source is busy right now. Try again in a minute.');
  const body = (await response.json().catch(() => null)) as T | null;
  if (!response.ok || !body) {
    // A source that starts turning this program away (403) lands here too, and the next source is tried.
    console.error(`[source] ${source} answered ${response.status} for ${new URL(url).pathname}`);
    throw unreachable();
  }
  return body;
}
