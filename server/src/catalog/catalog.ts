import type {
  CATALOG_GENRES as ContractGenres,
  CatalogHomeResponse,
  CatalogListResponse,
  CatalogSort,
  CatalogStatus,
  CatalogTitle,
  CatalogTitleDetail,
  Format,
  MatureLevel,
  PublicationStatus,
} from '../../../shared/contract.ts';
import { ApiError } from '../errors.ts';
import { tagsOf } from '../source/mangadex.ts';
import { inTime, nameKey, unavailable } from '../source/shared.ts';
import { blurredArt } from './art.ts';
import { castIsAdult, MATURE_WORD, maturityOf, setInSchool, shows, taggedYoung, type AgeSigns } from './maturity.ts';
import { findByOtherName, pickOtherNames, seriesOf } from './names.ts';
import { ask } from './source.ts';
import { shorten, toPlainText } from './text.ts';

/**
 * The catalogue's genres. The contract is imported for its types only, so this is the server's
 * copy; its type is the contract's tuple, so any drift fails the typecheck.
 */
export const CATALOG_GENRES: typeof ContractGenres = [
  'Action',
  'Adventure',
  'Comedy',
  'Drama',
  'Fantasy',
  'Horror',
  'Mahou Shoujo',
  'Mecha',
  'Music',
  'Mystery',
  'Psychological',
  'Romance',
  'Sci-Fi',
  'Slice of Life',
  'Sports',
  'Supernatural',
  'Thriller',
];

const MINUTE = 60_000;
const LISTS_FRESH_FOR = 20 * MINUTE;
const SEARCH_FRESH_FOR = 10 * MINUTE;
const TITLE_FRESH_FOR = 60 * MINUTE;

const HOME_LIST_SIZE = 12;
/** Asked for in one go. A few more than shown, because entries that do not belong are dropped. */
const HOME_FETCH_SIZE = 18;
const SEARCH_PAGE_SIZE = 36;
/** A search by name goes through the mature titles too. Most of them are then left out, so it asks for more: as many as AniList gives at once. */
const NAME_PAGE_SIZE = 50;
const LIST_SUMMARY_LENGTH = 340;
const MAX_TAGS = 14;
const MAX_SIMILAR = 12;
/** How long a mature title's page waits for MangaDex's word on it. */
const TAGS_BUDGET_MS = 4_000;
/** How much longer than for AniList a title's page waits for its other names. Without them in time, the page does without. */
const NAMES_BUDGET_MS = 500;
/** How long a list waits for a mature title to be vetted. One that takes longer is left out this time, and there the next. */
const VET_BUDGET_MS = 2_000;

/* ------------------------------------------------------------- the source */

/** Comics only (AniList files light novels under manga), and nothing more mature than was asked for. */
const baseFilter = (mature: MatureLevel | undefined) => {
  const comics = 'type:MANGA,format_in:[MANGA]';
  if (mature === 'explicit') return comics;
  return `${comics},isAdult:false,genre_not_in:[${mature ? '' : '"Ecchi",'}"Hentai"]`;
};

const CARD_FIELDS = `
  id type format countryOfOrigin isAdult status chapters averageScore popularity genres
  title{romaji english native} synonyms
  startDate{year}
  coverImage{extraLarge large medium color}
  description(asHtml:false)
  staff(perPage:4,sort:RELEVANCE){edges{role node{name{full}}}}
`;
/** With the tags, which only the age rule for mature titles reads. They make an answer half as large again, so general lists go without. */
const cardFields = (mature: MatureLevel | undefined) => (mature ? `${CARD_FIELDS} tags{name rank}` : CARD_FIELDS);

interface SourceMedia extends AgeSigns {
  id: number;
  type: string | null;
  format: string | null;
  countryOfOrigin: string | null;
  status: string | null;
  chapters: number | null;
  averageScore: number | null;
  popularity: number | null;
  startDate: { year: number | null } | null;
  coverImage: { extraLarge: string | null; large: string | null; medium: string | null; color: string | null } | null;
  staff: { edges: ({ role: string | null; node: { name: { full: string | null } | null } | null } | null)[] | null } | null;
}

interface SourceDetail extends SourceMedia {
  idMal: number | null;
  bannerImage: string | null;
  volumes: number | null;
  siteUrl: string | null;
  tags: ({ name: string; rank: number | null; isAdult: boolean | null; isMediaSpoiler: boolean | null; isGeneralSpoiler: boolean | null } | null)[] | null;
  recommendations: { nodes: ({ mediaRecommendation: SourceMedia | null } | null)[] | null } | null;
}

/* ---------------------------------------------------------------- mapping */

const FORMAT_BY_COUNTRY: Record<string, Format> = { JP: 'MANGA', KR: 'MANHWA' };
const COUNTRY_BY_FORMAT: Record<Format, string> = { MANGA: 'JP', MANHWA: 'KR' };

const STATUS_FROM_SOURCE: Record<string, PublicationStatus> = {
  RELEASING: 'ONGOING',
  FINISHED: 'COMPLETED',
  HIATUS: 'HIATUS',
};
const STATUS_TO_SOURCE: Record<CatalogStatus, string> = { ONGOING: 'RELEASING', COMPLETED: 'FINISHED', HIATUS: 'HIATUS' };

const HIDDEN_GENRES = new Set(['Ecchi', 'Hentai']);

/** Komahwa lists manga (Japan) and manhwa (Korea), and mature ones only when their cast is known to be grown up. Everything else at the source is left out. */
function belongs(media: SourceMedia | null | undefined): media is SourceMedia {
  if (!media) return false;
  if (media.type !== 'MANGA' || media.format !== 'MANGA') return false;
  if (!media.countryOfOrigin || !(media.countryOfOrigin in FORMAT_BY_COUNTRY)) return false;
  if (maturityOf(media) !== 'general' && !castIsAdult(media)) return false;
  return Boolean(media.title?.english || media.title?.romaji);
}

/** What it takes to find a title at a chapter source: its own names and its format. The looser "also known as" names are left out, because a source is matched on these only. */
export interface CatalogNames {
  format: Format;
  names: string[];
  explicit: boolean;
}

const namesOf = (media: SourceMedia): CatalogNames => ({
  format: FORMAT_BY_COUNTRY[media.countryOfOrigin ?? ''] ?? 'MANGA',
  names: [media.title?.english, media.title?.romaji, media.title?.native].map((name) => name?.trim()).filter((name): name is string => Boolean(name)),
  explicit: maturityOf(media) === 'explicit',
});

/** The general titles that came by in a list, so that looking for the chapters of one does not wait until AniList has sent the rest about it. */
const listed = new Map<number, CatalogNames>();

/** What other catalogues say of each mature title's cast, kept while the server runs: true when they put nobody under age in it. */
const vetted = new Map<number, boolean>();

/** MangaBaka names younger characters that AniList's tags leave out, so no mature title is shown before it was asked. Fails when it cannot be. */
async function isVetted(id: number): Promise<boolean> {
  const known = vetted.get(id);
  if (known !== undefined) return known;
  const tags = (await seriesOf(id))?.tags ?? [];
  const clear = !taggedYoung(tags) && !setInSchool(tags);
  vetted.set(id, clear);
  return clear;
}

/**
 * The entries a list may show: nothing more mature than the reader asked for, and no mature title that is not vetted.
 * shortcut: MangaBaka takes five asks at once, so a list with more unseen mature titles than that misses a few until it is asked for again; queue the asks if that shows.
 */
async function forList(media: (SourceMedia | null)[] | null | undefined, mature: MatureLevel | undefined): Promise<SourceMedia[]> {
  const shown = (media ?? []).filter(belongs).filter((entry) => shows(mature, maturityOf(entry)));
  for (const entry of shown) if (maturityOf(entry) === 'general') listed.set(entry.id, namesOf(entry));
  const kept = await Promise.all(shown.map((entry) => maturityOf(entry) === 'general' || inTime(isVetted(entry.id), VET_BUDGET_MS).catch(() => false)));
  return shown.filter((_, index) => kept[index]);
}

/** Only an https image address is ever passed on to browsers. */
function imageUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    return new URL(value).protocol === 'https:' ? value : null;
  } catch {
    return null;
  }
}

function credit(media: SourceMedia, wanted: RegExp): string | null {
  const edge = media.staff?.edges?.find((entry) => entry?.role && wanted.test(entry.role) && entry.node?.name?.full);
  return edge?.node?.name?.full?.trim() || null;
}

/** `typed` is the name a search asked for. When only one of the title's synonyms holds it, that one is passed on, so it is plain why the title was found. */
function toCatalogTitle(media: SourceMedia, summaryLength?: number, typed?: string): CatalogTitle {
  const english = media.title?.english?.trim() || null;
  const romaji = media.title?.romaji?.trim() || null;
  const name = english ?? romaji ?? 'Untitled';
  const description = toPlainText(media.description);
  const color = media.coverImage?.color;
  const holdsTyped = (other: string | null) => Boolean(typed && other && nameKey(other).includes(nameKey(typed)));
  const otherName = [name, romaji].some(holdsTyped) ? null : media.synonyms?.find(holdsTyped);

  return {
    id: media.id,
    name,
    // A name that differs only in its punctuation is not another name.
    originalName: romaji && nameKey(romaji) !== nameKey(name) ? romaji : null,
    format: FORMAT_BY_COUNTRY[media.countryOfOrigin ?? ''] ?? 'MANGA',
    publicationStatus: STATUS_FROM_SOURCE[media.status ?? ''] ?? 'UNKNOWN',
    author: credit(media, /story|creator|original/i),
    artist: credit(media, /art|illustrat/i),
    genres: (media.genres ?? []).filter((genre) => !HIDDEN_GENRES.has(genre)),
    maturity: maturityOf(media),
    releaseYear: media.startDate?.year ?? null,
    score: media.averageScore ?? null,
    popularity: media.popularity ?? 0,
    chapterCount: media.chapters ?? null,
    coverUrl: imageUrl(media.coverImage?.extraLarge) ?? imageUrl(media.coverImage?.large),
    coverColor: color && /^#[0-9a-f]{6}$/i.test(color) ? color.toLowerCase() : null,
    description: summaryLength ? shorten(description, summaryLength) : description,
    ...(otherName && { otherName }),
  };
}

const toList = async (media: (SourceMedia | null)[] | null | undefined, limit: number, mature: MatureLevel | undefined, typed?: string): Promise<CatalogTitle[]> =>
  (await forList(media, mature)).slice(0, limit).map((entry) => toCatalogTitle(entry, LIST_SUMMARY_LENGTH, typed));

/**
 * A title as a search by name lists it. Everyone can find a mature one that way, but while the
 * reader has not chosen to see titles like it, it is locked: its page asks their age first. Until
 * then an explicit one shows no more than a blur of its cover, and no summary.
 */
export function heldBack(title: CatalogTitle, mature: MatureLevel | undefined): CatalogTitle {
  if (shows(mature, title.maturity)) return title;
  if (title.maturity === 'suggestive') return { ...title, locked: true };
  return { ...title, locked: true, description: null, coverUrl: title.coverUrl && blurredArt(title.coverUrl) };
}

/* ------------------------------------------------------------------ home */

const homeQuery = (mature: MatureLevel | undefined) => {
  const list = (name: string, filter: string) => `${name}:Page(page:1,perPage:$size){media(${baseFilter(mature)},${filter}){${cardFields(mature)}}}`;
  return `query($size:Int){
  ${list('trending', 'sort:[TRENDING_DESC,POPULARITY_DESC]')}
  ${list('popularManga', 'countryOfOrigin:"JP",sort:POPULARITY_DESC')}
  ${list('popularManhwa', 'countryOfOrigin:"KR",sort:POPULARITY_DESC')}
  ${list('topRated', 'sort:SCORE_DESC,popularity_greater:5000')}
  ${list('newSeries', 'sort:START_DATE_DESC,status_in:[RELEASING,FINISHED],popularity_greater:4000')}
  ${list('recentlyCompleted', 'sort:END_DATE_DESC,status:FINISHED,popularity_greater:8000')}
}`;
};

type HomeAnswer = Record<keyof CatalogHomeResponse, { media: (SourceMedia | null)[] | null } | null>;

export async function getCatalogHome(mature: MatureLevel | undefined): Promise<CatalogHomeResponse> {
  const answer = await ask<HomeAnswer>(homeQuery(mature), { size: HOME_FETCH_SIZE }, LISTS_FRESH_FOR);

  const [trending, popularManga, popularManhwa, topRated, newSeries, recentlyCompleted] = await Promise.all([
    toList(answer.trending?.media, HOME_LIST_SIZE, mature),
    toList(answer.popularManga?.media, HOME_LIST_SIZE, mature),
    toList(answer.popularManhwa?.media, HOME_LIST_SIZE, mature),
    toList(answer.topRated?.media, HOME_LIST_SIZE, mature),
    toList(answer.newSeries?.media, HOME_LIST_SIZE, mature),
    toList(answer.recentlyCompleted?.media, HOME_LIST_SIZE, mature),
  ]);
  return { trending, popularManga, popularManhwa, topRated, newSeries, recentlyCompleted };
}

/* ---------------------------------------------------------------- search */

const searchQuery = (mature: MatureLevel | undefined) => `query($page:Int,$size:Int,$search:String,$ids:[Int],$country:CountryCode,$genres:[String],$status:MediaStatus,$from:FuzzyDateInt,$to:FuzzyDateInt,$score:Int,$sort:[MediaSort]){
  Page(page:$page,perPage:$size){
    pageInfo{hasNextPage}
    media(${baseFilter(mature)},status_not_in:[NOT_YET_RELEASED,CANCELLED],search:$search,id_in:$ids,countryOfOrigin:$country,genre_in:$genres,status:$status,startDate_greater:$from,startDate_lesser:$to,averageScore_greater:$score,sort:$sort){${cardFields(mature)}}
  }
}`;

const SORT_TO_SOURCE: Record<CatalogSort, string[]> = {
  trending: ['TRENDING_DESC', 'POPULARITY_DESC'],
  popular: ['POPULARITY_DESC'],
  rating: ['SCORE_DESC', 'POPULARITY_DESC'],
  newest: ['START_DATE_DESC', 'POPULARITY_DESC'],
  name: ['TITLE_ENGLISH', 'TITLE_ROMAJI'],
};

/** A name that finds fewer titles than this at AniList is also looked up among the other names titles go by. */
const FEW_RESULTS = 5;

export interface CatalogSearch {
  q?: string;
  format?: Format;
  /** A title must carry every one of these. */
  genres?: string[];
  status?: CatalogStatus;
  yearFrom?: number;
  yearTo?: number;
  /** Lowest average score to list, 1-100. */
  minScore?: number;
  sort?: CatalogSort;
  page: number;
  /** How far past general titles to go. */
  mature?: MatureLevel;
}

interface SearchAnswer {
  Page: { pageInfo: { hasNextPage: boolean | null } | null; media: (SourceMedia | null)[] | null } | null;
}

export async function searchCatalog(search: CatalogSearch): Promise<CatalogListResponse> {
  const text = search.q?.trim() || undefined;
  // Looking for a name: best match first. Just browsing: best rated first. Unless the reader asked for an order.
  const sort = search.sort ? SORT_TO_SOURCE[search.sort] : text ? ['SEARCH_MATCH'] : SORT_TO_SOURCE.rating;
  const reach = text ? 'explicit' : search.mature;
  const size = text ? NAME_PAGE_SIZE : SEARCH_PAGE_SIZE;

  const variables = {
    page: search.page,
    size,
    search: text,
    country: search.format ? COUNTRY_BY_FORMAT[search.format] : undefined,
    genres: search.genres?.length ? search.genres : undefined,
    status: search.status ? STATUS_TO_SOURCE[search.status] : undefined,
    // AniList compares dates as whole numbers (yyyymmdd) and only offers "greater" and "lesser".
    from: search.yearFrom ? search.yearFrom * 10_000 - 1 : undefined,
    to: search.yearTo ? (search.yearTo + 1) * 10_000 : undefined,
    score: search.minScore ? search.minScore - 1 : undefined,
    sort,
  };
  const query = searchQuery(reach);
  const answer = await ask<SearchAnswer>(query, variables, SEARCH_FRESH_FOR);
  // AniList filters on an index that can trail the score it reports by a point, so the floor is applied again here.
  const listed = async (media: SearchAnswer['Page']) =>
    (await toList(media?.media, size, reach, text)).filter((title) => !search.minScore || (title.score ?? 0) >= search.minScore).map((title) => heldBack(title, search.mature));
  const titles = await listed(answer.Page);

  // AniList knows few of the names a title goes by elsewhere. When a name finds little there, MangaBaka is asked which titles go by it.
  // shortcut: a name AniList answers with five or more other titles is not looked up; always look it up if titles are missed that way.
  if (text && search.page === 1 && titles.length < FEW_RESULTS) {
    const hits = (await findByOtherName(text)).filter((hit) => !titles.some((title) => title.id === hit.id));
    // They are fetched through the same query, so the reader's filters and the catalogue's own rules still hold.
    const byId = { ...variables, search: undefined, sort: undefined, ids: hits.map((hit) => hit.id) };
    const found = hits.length === 0 ? [] : await listed((await ask<SearchAnswer>(query, byId, SEARCH_FRESH_FOR).catch(() => null))?.Page ?? null);
    for (const hit of hits) {
      const title = found.find((one) => one.id === hit.id);
      const carried = title && [title.name, title.originalName].some((name) => name !== null && nameKey(name) === nameKey(hit.name));
      if (title) titles.push(carried ? title : { ...title, otherName: hit.name });
    }
  }

  return {
    titles,
    page: search.page,
    hasMore: Boolean(answer.Page?.pageInfo?.hasNextPage),
  };
}

/* ----------------------------------------------------------------- title */

// The same for every reader, whatever they chose to see, so a title is fetched once for all of them.
const TITLE_QUERY = `query($id:Int){
  Media(id:$id,type:MANGA){
    ${CARD_FIELDS}
    idMal bannerImage volumes siteUrl
    tags{name rank isAdult isMediaSpoiler isGeneralSpoiler}
    recommendations(perPage:16,sort:RATING_DESC){nodes{mediaRecommendation{${cardFields('explicit')}}}}
  }
}`;

interface TitleAnswer {
  Media: SourceDetail | null;
}

const notListed = () => new ApiError('NOT_FOUND', 'That title is not in the catalogue.');

/**
 * One title by its id. Whatever shows or reads a title comes through here, but for a general one
 * that a list has already let in. Entries the lists leave out (novels, other countries, a cast that
 * may be under age) are not reachable by id either, and a mature one only by a reader who chose to
 * go that far.
 */
async function openTitle(id: number, mature: MatureLevel | undefined): Promise<SourceDetail> {
  const media = (await ask<TitleAnswer>(TITLE_QUERY, { id }, TITLE_FRESH_FOR)).Media;
  // What a list said of a title no longer counts once AniList says it is mature, or not one of ours.
  if (!belongs(media) || maturityOf(media) !== 'general') listed.delete(id);
  if (!belongs(media)) throw notListed();
  const maturity = maturityOf(media);
  if (maturity !== 'general') {
    // MangaDex is asked for this title anyway, for its chapters, and marks a few characters that the others do not.
    const [clear, tags] = await Promise.all([
      isVetted(id).catch(() => {
        throw unavailable('This series could not be checked right now. Try again in a moment.');
      }),
      inTime(tagsOf(id, namesOf(media).names, maturity === 'explicit'), TAGS_BUDGET_MS).catch(() => null),
    ]);
    if (!clear || taggedYoung(tags ?? [])) {
      vetted.set(id, false);
      throw notListed();
    }
    if (!shows(mature, maturity)) throw new ApiError('MATURE_HIDDEN', `This series is marked ${MATURE_WORD[maturity]}. Turn on mature series to open it.`, { mature: maturity });
  }
  return media;
}

/** What to look for a title's chapters with. A mature title is checked first, every time. */
export const getCatalogNames = async (id: number, mature: MatureLevel | undefined): Promise<CatalogNames> => listed.get(id) ?? namesOf(await openTitle(id, mature));

export async function getCatalogTitle(id: number, mature: MatureLevel | undefined): Promise<CatalogTitleDetail> {
  // MangaBaka only needs the id, so it is asked alongside AniList and not after it.
  const series = seriesOf(id).catch(() => null);
  const media = await openTitle(id, mature);

  const tags = (media.tags ?? [])
    .filter((tag) => tag && !tag.isAdult && !tag.isMediaSpoiler && !tag.isGeneralSpoiler)
    .slice(0, MAX_TAGS)
    .map((tag) => tag!.name);
  const similar = await toList(
    (media.recommendations?.nodes ?? []).map((node) => node?.mediaRecommendation ?? null),
    MAX_SIMILAR,
    mature,
  );

  const title = toCatalogTitle(media);
  const found = await inTime(series, NAMES_BUDGET_MS);

  return {
    ...title,
    bannerUrl: imageUrl(media.bannerImage),
    volumeCount: media.volumes ?? null,
    tags,
    otherNames: pickOtherNames(found, [title.name, title.originalName, media.title?.native ?? null]),
    // Readers know a title's MyAnimeList page best. The few titles it does not list link to AniList, where the catalogue comes from.
    ...(media.idMal
      ? { sourceName: 'MyAnimeList' as const, sourceUrl: `https://myanimelist.net/manga/${media.idMal}` }
      : { sourceName: 'AniList' as const, sourceUrl: `https://anilist.co/manga/${media.id}` }),
    similar,
  };
}
