import { ApiError } from '../errors.ts';

/**
 * The one place that talks to MangaDex, where chapters and their pages come from. PANEL stores
 * none of it: a chapter list is remembered for a few minutes, and page addresses are asked for
 * when a chapter is opened, because MangaDex hands them out for a short time only. The page
 * images themselves are fetched here too and passed on to the reader (see `pageImage`).
 *
 * A catalogue title (AniList) is matched to its MangaDex entry through the AniList id that
 * MangaDex keeps on each series. Without that link there is no match, so a title never opens the
 * chapters of a different series that happens to share its name.
 */

const API = 'https://api.mangadex.org';
/** MangaDex asks every client to name itself. This says what the program is and nothing about who runs it. */
const USER_AGENT = 'panel-reader/0.1';
const TIMEOUT_MS = 10_000;
const IMAGE_TIMEOUT_MS = 20_000;
const MINUTE = 60_000;
const MATCH_FRESH_FOR = 6 * 60 * MINUTE;
const CHAPTERS_FRESH_FOR = 15 * MINUTE;
/** Page addresses stop working about 15 minutes after MangaDex hands them out, so they are kept well under that. */
const PAGES_FRESH_FOR = 5 * MINUTE;
const MAX_CACHED = 300;
const FEED_PAGE = 500;
/** MangaDex lists at most 10,000 uploads per series. */
const FEED_MAX_PAGES = 20;

export interface SourceChapter {
  /** The upload's id at MangaDex. */
  id: string;
  number: number;
  name: string | null;
  pageCount: number;
  /** The group that translated it, for credit. */
  group: string | null;
}

export interface SourceListing {
  /** Null when MangaDex does not list the title. */
  mangaId: string | null;
  /** Chapters that can be read here, ascending. One upload per chapter number. */
  chapters: SourceChapter[];
  /** Chapters MangaDex only links to on a publisher's own site. */
  externalCount: number;
}

const unavailable = (message: string) => new ApiError('CATALOG_UNAVAILABLE', message);
const unreachable = () => unavailable('The chapter source could not be reached. Check your connection and try again in a moment.');

const cache = new Map<string, { value: unknown; until: number }>();
const inFlight = new Map<string, Promise<unknown>>();

/** Answers from memory while the last answer is fresh, and shares one request between callers asking at once. */
function cached<T>(key: string, freshForMs: number, load: () => Promise<T>): Promise<T> {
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

async function get<T>(path: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(API + path, {
      headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw unreachable();
  }
  if (response.status === 404) throw new ApiError('NOT_FOUND', 'That chapter is no longer available from MangaDex.');
  if (response.status === 429) throw unavailable('The chapter source is busy right now. Try again in a minute.');
  const body = (await response.json().catch(() => null)) as T | null;
  if (!response.ok || !body) {
    console.error(`[source] MangaDex answered ${response.status} for ${path.split('?')[0]}`);
    throw unreachable();
  }
  return body;
}

interface MangaList {
  data: { id: string; attributes: { links: Record<string, string> | null } }[];
}

export interface Feed {
  total: number;
  data: {
    id: string;
    attributes: { chapter: string | null; title: string | null; pages: number; externalUrl: string | null };
    relationships: { type: string; attributes?: { name?: string } }[];
  }[];
}

interface AtHome {
  baseUrl: string;
  chapter: { hash: string; dataSaver: string[] };
}

/** The MangaDex series for a catalogue title, or null when MangaDex does not have it. */
function findManga(catalogId: number, names: string[]): Promise<string | null> {
  return cached(`match:${catalogId}`, MATCH_FRESH_FOR, async () => {
    for (const name of new Set(names)) {
      const answer = await get<MangaList>(`/manga?limit=20&title=${encodeURIComponent(name)}`);
      const match = answer.data.find((manga) => manga.attributes.links?.al === String(catalogId));
      if (match) return match.id;
    }
    return null;
  });
}

/**
 * Turns MangaDex's uploads into the chapters that can be read here: one upload per chapter number,
 * in ascending order. Uploads that only link out to a publisher are counted, not listed.
 */
export function pickChapters(uploads: Feed['data']): Pick<SourceListing, 'chapters' | 'externalCount'> {
  const readable = new Map<number, SourceChapter>();
  const external = new Set<number>();
  for (const upload of uploads) {
    const { chapter, title, pages, externalUrl } = upload.attributes;
    // A one-shot has no chapter number at MangaDex. It is filed as chapter 0.
    const number = chapter === null ? 0 : Number(chapter);
    if (!Number.isFinite(number) || number < 0) continue;
    if (externalUrl || pages < 1) {
      external.add(number);
      continue;
    }
    // Several groups may have translated the same chapter. The first one listed is kept.
    if (readable.has(number)) continue;
    readable.set(number, {
      id: upload.id,
      number,
      name: title?.trim().slice(0, 200) || (chapter === null ? 'One-shot' : null),
      pageCount: pages,
      group: upload.relationships.find((relation) => relation.type === 'scanlation_group')?.attributes?.name?.trim() || null,
    });
  }
  const chapters = [...readable.values()].sort((first, second) => first.number - second.number);
  return { chapters, externalCount: [...external].filter((number) => !readable.has(number)).length };
}

function listChapters(mangaId: string): Promise<Pick<SourceListing, 'chapters' | 'externalCount'>> {
  return cached(`chapters:${mangaId}`, CHAPTERS_FRESH_FOR, async () => {
    const uploads: Feed['data'] = [];
    for (let page = 0; page < FEED_MAX_PAGES; page += 1) {
      const answer = await get<Feed>(
        `/manga/${mangaId}/feed?limit=${FEED_PAGE}&offset=${page * FEED_PAGE}&translatedLanguage[]=en&order[chapter]=asc&includes[]=scanlation_group&includeFutureUpdates=0`,
      );
      uploads.push(...answer.data);
      if ((page + 1) * FEED_PAGE >= answer.total) break;
    }
    return pickChapters(uploads);
  });
}

/** What MangaDex has for a catalogue title. `names` are tried in order until one finds the series. */
export async function sourceListing(catalogId: number, names: (string | null | undefined)[]): Promise<SourceListing> {
  const mangaId = await findManga(
    catalogId,
    names.filter((name): name is string => Boolean(name)),
  );
  if (!mangaId) return { mangaId: null, chapters: [], externalCount: 0 };
  return { mangaId, ...(await listChapters(mangaId)) };
}

export const sourceTitleUrl = (mangaId: string) => `https://mangadex.org/title/${mangaId}`;

/**
 * Addresses of a chapter's page images at MangaDex, in reading order. They are good for a few
 * minutes only, so they are fetched when the chapter is opened and never stored. Browsers are not
 * given these: they get the pages through `pageImage`.
 */
export function chapterPages(sourceChapterId: string): Promise<string[]> {
  return cached(`pages:${sourceChapterId}`, PAGES_FRESH_FOR, async () => {
    const answer = await get<AtHome>(`/at-home/server/${encodeURIComponent(sourceChapterId)}`);
    if (!answer.baseUrl?.startsWith('https://') || !answer.chapter?.hash) throw unreachable();
    // shortcut: always MangaDex's smaller "data saver" images, which suit phones; offer full quality when the reader gets settings.
    return answer.chapter.dataSaver.map((file) => `${answer.baseUrl}/data-saver/${answer.chapter.hash}/${encodeURIComponent(file)}`);
  });
}

/**
 * One page's image, by its place in the chapter. MangaDex's image servers turn away a browser
 * that asks from any site but localhost (seen 2026-12-31: a phone on the home network got "not
 * found" for every page nobody had read lately). So the page is fetched here, by a client that
 * names itself, and passed on.
 */
export async function pageImage(sourceChapterId: string, index: number): Promise<{ type: string; bytes: Buffer }> {
  const ask = async () => {
    const url = (await chapterPages(sourceChapterId))[index];
    if (!url) throw new ApiError('NOT_FOUND', 'That page is not in the chapter.');
    return fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(IMAGE_TIMEOUT_MS) }).catch(() => null);
  };
  let answer = await ask();
  if (!answer?.ok) {
    // The addresses may have gone stale: ask MangaDex for fresh ones once, then give up.
    void answer?.body?.cancel();
    cache.delete(`pages:${sourceChapterId}`);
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
