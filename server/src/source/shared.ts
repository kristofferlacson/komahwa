import { ApiError } from '../errors.ts';

/** What every chapter source shares: how it is asked, what is remembered, and the shape of its answers. */

/** Sources ask every client to name itself. This says what the program is and nothing about who runs it. */
export const USER_AGENT = 'panel-reader/0.1';
export const MINUTE = 60_000;
const TIMEOUT_MS = 10_000;
const MAX_CACHED = 300;

export interface SourceChapter {
  /** Names the chapter at its source: a bare id at MangaDex, `asura:<series>:<number>` at Asura Scans, `lagoon:<page>` at Lagoon Scans, `weebcentral:<id>` at Weeb Central, `mangatown:<series>:<chapter>` at MangaTown, `manga18fx:<series>:<chapter>` at manga18fx. */
  id: string;
  number: number;
  name: string | null;
  /** 0 when the source does not say. The real count is known once the chapter is opened. */
  pageCount: number;
  /** The group that translated it, for credit, when the source names one per chapter. */
  group: string | null;
  /** When the source put it out, as an ISO time. Null when the source does not say. */
  publishedAt: string | null;
}

/** Letters and digits only, lower case, accents dropped: "Pick Me Up!" and "pick me up" are one name. */
export const nameKey = (name: string) =>
  name
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');

/** A source's own date as an ISO time, or null when it is missing or not a date at all. */
export function isoTime(value: unknown): string | null {
  const time = typeof value === 'string' ? Date.parse(value) : Number.NaN;
  return Number.isNaN(time) ? null : new Date(time).toISOString();
}

export interface SourceListing {
  /** The source and the title's page there. Null when the source does not list the title. A list put together from several sources names them all, with the page of the one most chapters come from. */
  source: { name: string; url: string } | null;
  /** Chapters that can be read here, ascending. One per chapter number. */
  chapters: SourceChapter[];
  /** Chapters the source only links to on a publisher's own site. */
  externalCount: number;
  /** True when what it has are whole volumes. Their numbers are not those of chapters, so the two are never put together. */
  volumes?: boolean;
}

export interface SourcePage {
  /** The image at the source, or what finds it there. Never given to browsers: they get the page through `pageImage`. */
  url: string | (() => Promise<string>);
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

/** Asks about every item at once. The answers are looked at in order, and the first good one ends that, so one that fails after it has nobody to tell. */
export function allAtOnce<Item, Answer>(items: Iterable<Item>, ask: (item: Item) => Promise<Answer>): Promise<Answer>[] {
  const answers = [...items].map(ask);
  for (const answer of answers) answer.catch(() => {});
  return answers;
}

/** What `task` brings back, or null once `ms` have gone by. The task itself goes on: what it remembers is there for the next ask. */
export function inTime<T>(task: Promise<T>, ms: number): Promise<T | null> {
  let timer: NodeJS.Timeout | undefined;
  const late = new Promise<null>((resolve) => (timer = setTimeout(resolve, ms, null)));
  return Promise.race([task, late]).finally(() => clearTimeout(timer));
}

export const forget = (key: string) => cache.delete(key);

/** The value that comes up most often. Null when there are none. */
export function mostCommon<T>(values: T[]): T | null {
  const counts = new Map<T, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts].sort((first, second) => second[1] - first[1])[0]?.[0] ?? null;
}

/** One answer from a source that went well. `source` is its name, for the messages a reader may see. */
async function ask(source: string, url: string, accept: string): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(url, {
      headers: { Accept: accept, 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw unreachable();
  }
  if (response.ok) return response;
  void response.body?.cancel();
  if (response.status === 404) throw new ApiError('NOT_FOUND', `That chapter is no longer available from ${source}.`);
  if (response.status === 429) throw unavailable('The chapter source is busy right now. Try again in a minute.');
  // A source that starts turning this program away (403) lands here too, and the other sources carry on.
  console.error(`[source] ${source} answered ${response.status} for ${new URL(url).pathname}`);
  throw unreachable();
}

/** One JSON answer from a source. */
export async function getJson<T>(source: string, url: string): Promise<T> {
  const body = (await (await ask(source, url, 'application/json')).json().catch(() => null)) as T | null;
  if (!body) {
    console.error(`[source] ${source} sent no JSON for ${new URL(url).pathname}`);
    throw unreachable();
  }
  return body;
}

/** One web page from a source, for a source that has pages and no data service. */
export async function getText(source: string, url: string): Promise<string> {
  const response = await ask(source, url, 'text/html');
  return response.text().catch(() => {
    throw unreachable();
  });
}
