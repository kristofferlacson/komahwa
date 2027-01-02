import { getJson, cached, isoTime, MINUTE, unreachable, type SourceChapter, type SourceListing, type SourcePage } from './shared.ts';

/**
 * The one place that talks to MangaDex. Komahwa stores none of its pages, and asks where they are
 * when a chapter is opened, because MangaDex hands those addresses out for a short time only.
 *
 * A catalogue title (AniList) is matched to its MangaDex entry through the AniList id that
 * MangaDex keeps on each series. Without that link there is no match, so a title never opens the
 * chapters of a different series that happens to share its name.
 */

export const KEY = 'mangadex';
export const NAME = 'MangaDex';
const API = 'https://api.mangadex.org';
const MATCH_FRESH_FOR = 6 * 60 * MINUTE;
const CHAPTERS_FRESH_FOR = 15 * MINUTE;
/** Page addresses stop working about 15 minutes after MangaDex hands them out, so they are kept well under that. */
export const PAGES_FRESH_FOR = 5 * MINUTE;
const FEED_PAGE = 500;
/** MangaDex lists at most 10,000 uploads per series. */
const FEED_MAX_PAGES = 20;

const get = <T>(path: string) => getJson<T>(NAME, API + path);

interface MangaList {
  data: { id: string; attributes: { links: Record<string, string> | null; tags?: { attributes: { name: { en?: string } } }[] | null } }[];
}

export interface Feed {
  total: number;
  data: {
    id: string;
    attributes: { chapter: string | null; title: string | null; pages: number; externalUrl: string | null; publishAt?: string | null };
    relationships: { type: string; attributes?: { name?: string } }[];
  }[];
}

interface AtHome {
  baseUrl: string;
  chapter: { hash: string; dataSaver: string[] };
}

/** MangaDex leaves explicit series out of its answers unless every rating is asked for. */
const ratings = (explicit: boolean) => (explicit ? ['safe', 'suggestive', 'erotica', 'pornographic'].map((rating) => `&contentRating[]=${rating}`).join('') : '');

/** The MangaDex series for a catalogue title and its tags there, or null when MangaDex does not have it. */
function findManga(catalogId: number, names: string[], explicit: boolean): Promise<{ id: string; tags: string[] } | null> {
  return cached(`mangadex:match:${catalogId}`, MATCH_FRESH_FOR, async () => {
    for (const name of new Set(names)) {
      const answer = await get<MangaList>(`/manga?limit=20&title=${encodeURIComponent(name)}${ratings(explicit)}`);
      const match = answer.data.find((manga) => manga.attributes.links?.al === String(catalogId));
      if (match) return { id: match.id, tags: (match.attributes.tags ?? []).flatMap((tag) => tag.attributes.name.en ?? []) };
    }
    return null;
  });
}

/** The tags MangaDex files a catalogue title under. Empty when it does not have the title. */
export const tagsOf = async (catalogId: number, names: string[], explicit: boolean) => (await findManga(catalogId, names, explicit))?.tags ?? [];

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
      publishedAt: isoTime(upload.attributes.publishAt),
    });
  }
  const chapters = [...readable.values()].sort((first, second) => first.number - second.number);
  return { chapters, externalCount: [...external].filter((number) => !readable.has(number)).length };
}

function listChapters(mangaId: string, explicit: boolean): Promise<Pick<SourceListing, 'chapters' | 'externalCount'>> {
  return cached(`mangadex:chapters:${mangaId}`, CHAPTERS_FRESH_FOR, async () => {
    const uploads: Feed['data'] = [];
    for (let page = 0; page < FEED_MAX_PAGES; page += 1) {
      const answer = await get<Feed>(
        `/manga/${mangaId}/feed?limit=${FEED_PAGE}&offset=${page * FEED_PAGE}&translatedLanguage[]=en&order[chapter]=asc&includes[]=scanlation_group&includeFutureUpdates=0${ratings(explicit)}`,
      );
      uploads.push(...answer.data);
      if ((page + 1) * FEED_PAGE >= answer.total) break;
    }
    return pickChapters(uploads);
  });
}

/** What MangaDex has for a catalogue title. `names` are tried in order until one finds the series. */
export async function listing(catalogId: number, names: string[], _otherNames: unknown, explicit: boolean): Promise<SourceListing> {
  const manga = await findManga(catalogId, names, explicit);
  if (!manga) return { source: null, chapters: [], externalCount: 0 };
  return { source: { name: NAME, url: `https://mangadex.org/title/${manga.id}` }, ...(await listChapters(manga.id, explicit)) };
}

/** A MangaDex chapter is named by its bare id. Chapters saved before there were other sources are named this way. */
export const owns = (sourceChapterId: string) => /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(sourceChapterId);

/**
 * Addresses of a chapter's page images at MangaDex, in reading order. They are good for a few
 * minutes only, so they are fetched when the chapter is opened and never stored.
 */
export async function pages(sourceChapterId: string): Promise<SourcePage[]> {
  const answer = await get<AtHome>(`/at-home/server/${sourceChapterId}`);
  if (!answer.baseUrl?.startsWith('https://') || !answer.chapter?.hash) throw unreachable();
  // shortcut: always MangaDex's smaller "data saver" images, which suit phones; offer full quality when the reader gets settings.
  return answer.chapter.dataSaver.map((file) => ({ url: `${answer.baseUrl}/data-saver/${answer.chapter.hash}/${encodeURIComponent(file)}`, width: 0, height: 0 }));
}
