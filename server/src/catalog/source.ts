import { ApiError } from '../errors.ts';

/**
 * The one place that talks to AniList. Everything the catalogue shows is fetched here, on the
 * server, so browsers never call AniList themselves and one shared cache serves every visitor.
 *
 * AniList allows a small number of requests a minute. Three things keep Komahwa inside that:
 * answers are cached, identical requests in flight are shared, and a local budget refuses to
 * send more than AniList would accept.
 */

const ENDPOINT = 'https://graphql.anilist.co';
const TIMEOUT_MS = 8_000;
/** Kept under AniList's own allowance, so a busy minute here never earns a block there. */
const REQUESTS_PER_MINUTE = 24;
const MAX_CACHED = 400;
/** After its fresh period an answer is still shown for this long, while a new one is fetched for the next visit. */
const STALE_FOR_MS = 24 * 60 * 60_000;

interface Entry {
  value: unknown;
  freshUntil: number;
  staleUntil: number;
}

const cache = new Map<string, Entry>();
const inFlight = new Map<string, Promise<unknown>>();
const sentAt: number[] = [];
let blockedUntil = 0;

const unavailable = (message: string) => new ApiError('CATALOG_UNAVAILABLE', message);
const busy = () => unavailable('The catalogue is busy right now. Try again in a minute.');
const unreachable = () => unavailable('The catalogue could not be reached. Check your connection and try again in a moment.');

function remember(key: string, value: unknown, freshForMs: number) {
  const now = Date.now();
  // Re-inserting moves the key to the end, so the first key is always the one unused longest.
  cache.delete(key);
  cache.set(key, { value, freshUntil: now + freshForMs, staleUntil: now + freshForMs + STALE_FOR_MS });
  if (cache.size > MAX_CACHED) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
}

/** Claims one request from this minute's budget, or throws when the budget is spent. */
function claimRequest() {
  const now = Date.now();
  if (now < blockedUntil) throw busy();
  while (sentAt.length > 0 && now - sentAt[0]! > 60_000) sentAt.shift();
  if (sentAt.length >= REQUESTS_PER_MINUTE) throw busy();
  sentAt.push(now);
}

interface GraphQLAnswer<T> {
  data?: T | null;
  errors?: { message?: string; status?: number }[];
}

async function send<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  claimRequest();

  let response: Response;
  try {
    response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      // Variables left undefined are dropped by JSON.stringify, which AniList reads as "no filter".
      body: JSON.stringify({ query, variables }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw unreachable();
  }

  // AniList says how much allowance is left. When it runs out, wait for the time it names.
  if (response.status === 429 || response.headers.get('x-ratelimit-remaining') === '0') {
    const retryAfter = Number(response.headers.get('retry-after'));
    blockedUntil = Date.now() + (Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : 60) * 1000;
  }
  if (response.status === 429) throw busy();

  const answer = (await response.json().catch(() => null)) as GraphQLAnswer<T> | null;
  if (response.status === 404 || answer?.errors?.some((error) => error.status === 404)) {
    throw new ApiError('NOT_FOUND', 'That title is not in the catalogue.');
  }
  if (!response.ok || !answer?.data) {
    console.error(`[catalog] AniList answered ${response.status}:`, answer?.errors?.map((error) => error.message).join('; ') ?? 'no body');
    throw unreachable();
  }
  return answer.data;
}

/**
 * Runs a query, answering from the cache while the last answer is fresh. An older answer that is
 * still around is returned at once too, and a new one is fetched for whoever asks next: nobody
 * waits on AniList for something Komahwa has already seen. Only a first ask waits, and only a
 * first ask can fail.
 */
export async function ask<T>(query: string, variables: Record<string, unknown>, freshForMs: number): Promise<T> {
  const key = JSON.stringify([query, variables]);
  const hit = cache.get(key);
  if (hit && hit.freshUntil > Date.now()) return hit.value as T;
  const usable = hit && hit.staleUntil > Date.now() ? hit : null;

  let running = inFlight.get(key) as Promise<T> | undefined;
  if (!running) {
    running = send<T>(query, variables)
      .then(
        (value) => {
          remember(key, value, freshForMs);
          return value;
        },
        (error: unknown) => {
          const missing = error instanceof ApiError && error.code === 'NOT_FOUND';
          // A title AniList no longer has is forgotten here too.
          if (missing) cache.delete(key);
          if (!missing && usable) return usable.value as T;
          throw error;
        },
      )
      .finally(() => inFlight.delete(key));
    inFlight.set(key, running);
  }
  if (!usable) return running;
  // Nobody is waiting on this one, so nobody is there to hear that it failed.
  running.catch(() => {});
  return usable.value as T;
}
