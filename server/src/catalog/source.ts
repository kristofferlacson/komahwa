import { ApiError } from '../errors.ts';
import { kept } from '../lib/kept.ts';

/**
 * The one place that talks to AniList. Everything the catalogue shows is fetched here, on the
 * server, so browsers never call AniList themselves and what is kept of it serves every visitor.
 *
 * AniList allows a small number of requests a minute. Three things keep Komahwa inside that:
 * answers are kept, identical requests in flight are shared (see `kept`), and a local budget
 * refuses to send more than AniList would accept.
 */

const ENDPOINT = 'https://graphql.anilist.co';
const TIMEOUT_MS = 8_000;
/** Kept under AniList's own allowance, so a busy minute here never earns a block there. */
const REQUESTS_PER_MINUTE = 24;

const sentAt: number[] = [];
let blockedUntil = 0;

const unavailable = (message: string) => new ApiError('CATALOG_UNAVAILABLE', message);
const busy = () => unavailable('The catalogue is busy right now. Try again in a minute.');
const unreachable = () => unavailable('The catalogue could not be reached. Check your connection and try again in a moment.');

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

/** Runs a query, or answers it from what is kept: nobody waits on AniList for something Komahwa has already seen. */
export const ask = <T>(query: string, variables: Record<string, unknown>, freshForMs: number): Promise<T> =>
  kept(JSON.stringify([query, variables]), freshForMs, () => send<T>(query, variables));
