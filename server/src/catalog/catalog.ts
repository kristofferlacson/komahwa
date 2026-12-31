import type {
  CATALOG_GENRES as ContractGenres,
  CatalogHomeResponse,
  CatalogListResponse,
  CatalogSort,
  CatalogStatus,
  CatalogTitle,
  CatalogTitleDetail,
  Format,
  PublicationStatus,
} from '../../../shared/contract.ts';
import { ApiError } from '../errors.ts';
import { nameKey } from '../source/shared.ts';
import { coverColor } from './color.ts';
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
const LIST_SUMMARY_LENGTH = 340;
const MAX_TAGS = 14;
const MAX_SIMILAR = 12;
/** Home's spotlight can show any of the first few trending titles, each on a panel tinted by its cover. */
const SPOTLIT = 6;

/* ------------------------------------------------------------- the source */

/** Comics only (AniList files light novels under manga), and nothing adult. */
const BASE_FILTER = 'type:MANGA,format_in:[MANGA],isAdult:false,genre_not_in:["Ecchi","Hentai"]';

const CARD_FIELDS = `
  id type format countryOfOrigin isAdult status chapters averageScore popularity genres
  title{romaji english}
  startDate{year}
  coverImage{extraLarge large medium color}
  description(asHtml:false)
  staff(perPage:4,sort:RELEVANCE){edges{role node{name{full}}}}
`;

interface SourceMedia {
  id: number;
  type: string | null;
  format: string | null;
  countryOfOrigin: string | null;
  isAdult: boolean | null;
  status: string | null;
  chapters: number | null;
  averageScore: number | null;
  popularity: number | null;
  genres: string[] | null;
  title: { romaji: string | null; english: string | null } | null;
  startDate: { year: number | null } | null;
  coverImage: { extraLarge: string | null; large: string | null; medium: string | null; color: string | null } | null;
  description: string | null;
  staff: { edges: ({ role: string | null; node: { name: { full: string | null } | null } | null } | null)[] | null } | null;
}

interface SourceDetail extends SourceMedia {
  title: { romaji: string | null; english: string | null; native: string | null } | null;
  idMal: number | null;
  bannerImage: string | null;
  volumes: number | null;
  siteUrl: string | null;
  tags: ({ name: string; isAdult: boolean | null; isMediaSpoiler: boolean | null; isGeneralSpoiler: boolean | null } | null)[] | null;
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

/** Komahwa lists manga (Japan) and manhwa (Korea). Everything else at the source is left out. */
function belongs(media: SourceMedia | null | undefined): media is SourceMedia {
  if (!media || media.isAdult) return false;
  if (media.type !== 'MANGA' || media.format !== 'MANGA') return false;
  if (!media.countryOfOrigin || !(media.countryOfOrigin in FORMAT_BY_COUNTRY)) return false;
  if (media.genres?.some((genre) => HIDDEN_GENRES.has(genre))) return false;
  return Boolean(media.title?.english || media.title?.romaji);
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

function toCatalogTitle(media: SourceMedia, summaryLength?: number): CatalogTitle {
  const english = media.title?.english?.trim() || null;
  const romaji = media.title?.romaji?.trim() || null;
  const name = english ?? romaji ?? 'Untitled';
  const description = toPlainText(media.description);
  const color = media.coverImage?.color;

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
    releaseYear: media.startDate?.year ?? null,
    score: media.averageScore ?? null,
    popularity: media.popularity ?? 0,
    chapterCount: media.chapters ?? null,
    coverUrl: imageUrl(media.coverImage?.extraLarge) ?? imageUrl(media.coverImage?.large),
    coverColor: color && /^#[0-9a-f]{6}$/i.test(color) ? color.toLowerCase() : null,
    description: summaryLength ? shorten(description, summaryLength) : description,
  };
}

/**
 * Gives a title its cover's colour when AniList did not name one. Only for titles that sit on a
 * tinted panel: it costs one small image download, remembered afterwards.
 */
async function fillCoverColor(title: CatalogTitle, media: SourceMedia): Promise<void> {
  if (title.coverColor) return;
  title.coverColor = await coverColor(imageUrl(media.coverImage?.medium) ?? imageUrl(media.coverImage?.large));
}

const toList = (media: (SourceMedia | null)[] | null | undefined, limit: number): CatalogTitle[] =>
  (media ?? [])
    .filter(belongs)
    .slice(0, limit)
    .map((entry) => toCatalogTitle(entry, LIST_SUMMARY_LENGTH));

/* ------------------------------------------------------------------ home */

const HOME_QUERY = `query($size:Int){
  trending:Page(page:1,perPage:$size){media(${BASE_FILTER},sort:[TRENDING_DESC,POPULARITY_DESC]){${CARD_FIELDS}}}
  popularManga:Page(page:1,perPage:$size){media(${BASE_FILTER},countryOfOrigin:"JP",sort:POPULARITY_DESC){${CARD_FIELDS}}}
  popularManhwa:Page(page:1,perPage:$size){media(${BASE_FILTER},countryOfOrigin:"KR",sort:POPULARITY_DESC){${CARD_FIELDS}}}
  topRated:Page(page:1,perPage:$size){media(${BASE_FILTER},sort:SCORE_DESC,popularity_greater:5000){${CARD_FIELDS}}}
  newSeries:Page(page:1,perPage:$size){media(${BASE_FILTER},sort:START_DATE_DESC,status_in:[RELEASING,FINISHED],popularity_greater:4000){${CARD_FIELDS}}}
  recentlyCompleted:Page(page:1,perPage:$size){media(${BASE_FILTER},sort:END_DATE_DESC,status:FINISHED,popularity_greater:8000){${CARD_FIELDS}}}
}`;

type HomeAnswer = Record<keyof CatalogHomeResponse, { media: (SourceMedia | null)[] | null } | null>;

export async function getCatalogHome(): Promise<CatalogHomeResponse> {
  const answer = await ask<HomeAnswer>(HOME_QUERY, { size: HOME_FETCH_SIZE }, LISTS_FRESH_FOR);

  const trendingMedia = (answer.trending?.media ?? []).filter(belongs).slice(0, HOME_LIST_SIZE);
  const trending = trendingMedia.map((entry) => toCatalogTitle(entry, LIST_SUMMARY_LENGTH));
  await Promise.all(trending.slice(0, SPOTLIT).map((title, index) => fillCoverColor(title, trendingMedia[index]!)));

  return {
    trending,
    popularManga: toList(answer.popularManga?.media, HOME_LIST_SIZE),
    popularManhwa: toList(answer.popularManhwa?.media, HOME_LIST_SIZE),
    topRated: toList(answer.topRated?.media, HOME_LIST_SIZE),
    newSeries: toList(answer.newSeries?.media, HOME_LIST_SIZE),
    recentlyCompleted: toList(answer.recentlyCompleted?.media, HOME_LIST_SIZE),
  };
}

/* ---------------------------------------------------------------- search */

const SEARCH_QUERY = `query($page:Int,$size:Int,$search:String,$ids:[Int],$country:CountryCode,$genres:[String],$status:MediaStatus,$from:FuzzyDateInt,$to:FuzzyDateInt,$score:Int,$sort:[MediaSort]){
  Page(page:$page,perPage:$size){
    pageInfo{hasNextPage}
    media(${BASE_FILTER},status_not_in:[NOT_YET_RELEASED,CANCELLED],search:$search,id_in:$ids,countryOfOrigin:$country,genre_in:$genres,status:$status,startDate_greater:$from,startDate_lesser:$to,averageScore_greater:$score,sort:$sort){${CARD_FIELDS}}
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
}

interface SearchAnswer {
  Page: { pageInfo: { hasNextPage: boolean | null } | null; media: (SourceMedia | null)[] | null } | null;
}

export async function searchCatalog(search: CatalogSearch): Promise<CatalogListResponse> {
  const text = search.q?.trim() || undefined;
  // Looking for a name: best match first. Just browsing: best rated first. Unless the reader asked for an order.
  const sort = search.sort ? SORT_TO_SOURCE[search.sort] : text ? ['SEARCH_MATCH'] : SORT_TO_SOURCE.rating;

  const variables = {
    page: search.page,
    size: SEARCH_PAGE_SIZE,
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
  const answer = await ask<SearchAnswer>(SEARCH_QUERY, variables, SEARCH_FRESH_FOR);
  // AniList filters on an index that can trail the score it reports by a point, so the floor is applied again here.
  const listed = (media: SearchAnswer['Page']) => toList(media?.media, SEARCH_PAGE_SIZE).filter((title) => !search.minScore || (title.score ?? 0) >= search.minScore);
  const titles = listed(answer.Page);

  // AniList knows few of the names a title goes by elsewhere. When a name finds little there, MangaBaka is asked which titles go by it.
  // shortcut: a name AniList answers with five or more other titles is not looked up; always look it up if titles are missed that way.
  if (text && search.page === 1 && titles.length < FEW_RESULTS) {
    const hits = (await findByOtherName(text)).filter((hit) => !titles.some((title) => title.id === hit.id));
    // They are fetched through the same query, so the reader's filters and the catalogue's own rules still hold.
    const byId = { ...variables, search: undefined, sort: undefined, ids: hits.map((hit) => hit.id) };
    const found = hits.length === 0 ? [] : listed((await ask<SearchAnswer>(SEARCH_QUERY, byId, SEARCH_FRESH_FOR).catch(() => null))?.Page ?? null);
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

const TITLE_QUERY = `query($id:Int){
  Media(id:$id,type:MANGA){
    ${CARD_FIELDS}
    title{native}
    idMal bannerImage volumes siteUrl
    tags{name isAdult isMediaSpoiler isGeneralSpoiler}
    recommendations(perPage:16,sort:RATING_DESC){nodes{mediaRecommendation{${CARD_FIELDS}}}}
  }
}`;

interface TitleAnswer {
  Media: SourceDetail | null;
}

/**
 * A title's own names (English, romanised, original script) and its format, for finding it at a
 * chapter source. The looser "also known as" names are left out: a source is matched on these only.
 */
export async function getCatalogNames(id: number): Promise<{ format: Format; names: string[] }> {
  const media = (await ask<TitleAnswer>(TITLE_QUERY, { id }, TITLE_FRESH_FOR)).Media;
  if (!belongs(media)) throw new ApiError('NOT_FOUND', 'That title is not in the catalogue.');
  const names = [media.title?.english, media.title?.romaji, media.title?.native].map((name) => name?.trim()).filter((name): name is string => Boolean(name));
  return { format: FORMAT_BY_COUNTRY[media.countryOfOrigin ?? ''] ?? 'MANGA', names };
}

export async function getCatalogTitle(id: number): Promise<CatalogTitleDetail> {
  // MangaBaka only needs the id, so it is asked alongside AniList and not after it.
  const series = seriesOf(id);
  const answer = await ask<TitleAnswer>(TITLE_QUERY, { id }, TITLE_FRESH_FOR);
  const media = answer.Media;
  // Entries the lists leave out (adult, novels, other countries) are not reachable by id either.
  if (!belongs(media)) throw new ApiError('NOT_FOUND', 'That title is not in the catalogue.');

  const tags = (media.tags ?? [])
    .filter((tag) => tag && !tag.isAdult && !tag.isMediaSpoiler && !tag.isGeneralSpoiler)
    .slice(0, MAX_TAGS)
    .map((tag) => tag!.name);
  const similar = toList(
    (media.recommendations?.nodes ?? []).map((node) => node?.mediaRecommendation ?? null),
    MAX_SIMILAR,
  );

  const title = toCatalogTitle(media);
  const [found] = await Promise.all([series, fillCoverColor(title, media)]);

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
