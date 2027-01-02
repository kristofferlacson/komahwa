/**
 * Komahwa API contract. Types only: both the server and the client import from this file,
 * so a change here is a change to the API.
 *
 * Conventions
 * - Every route lives under /api and returns JSON unless noted.
 * - Auth is a Better Auth session cookie. Better Auth's own routes live under /api/auth/*.
 * - The catalogue routes (/api/catalog/*) are public: anyone can browse.
 * - Every other route requires a session and answers 401 { error } without one.
 * - A record that belongs to another account answers 404, never 403, so ids cannot be probed.
 * - Errors always have the shape ApiErrorBody.
 * - Dates are ISO 8601 strings.
 */

export type Format = 'MANGA' | 'MANHWA';
export type Shelf = 'READING' | 'PLAN_TO_READ' | 'COMPLETED' | 'ON_HOLD' | 'DROPPED';
export type PublicationStatus = 'ONGOING' | 'COMPLETED' | 'HIATUS' | 'UNKNOWN';

/** How mature a title is: 'suggestive' has nudity and innuendo but no explicit sex, 'explicit' has it. */
export type Maturity = 'general' | 'suggestive' | 'explicit';
/** How far past general titles a reader chose to go: 'explicit' includes the suggestive ones. */
export type MatureLevel = Exclude<Maturity, 'general'>;

/** The twelve categories named in the brief. Titles may also carry other genres. */
export const BRIEF_GENRES = [
  'Action',
  'Adventure',
  'Fantasy',
  'Romance',
  'Drama',
  'Thriller',
  'Mystery',
  'Horror',
  'Slice of Life',
  'Isekai',
  'Psychological',
  'Comedy',
] as const;

export type ApiErrorCode =
  | 'UNAUTHENTICATED'
  | 'NOT_FOUND'
  /** The title is mature and the request did not ask for titles like it. `fields.mature` is the MatureLevel that shows it. */
  | 'MATURE_HIDDEN'
  | 'VALIDATION'
  | 'CONFLICT'
  /** The catalogue or the chapter source did not answer, or its request allowance ran out. Safe to try again shortly. */
  | 'CATALOG_UNAVAILABLE'
  | 'INTERNAL';

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    /** Plain sentence a person can read: what went wrong and what to do next. */
    message: string;
    /** Per-field messages for VALIDATION errors, keyed by request field name. */
    fields?: Record<string, string>;
  };
}

/* ---------------------------------------------------------------- titles */

export interface ReadingPosition {
  chapterId: string;
  chapterNumber: number;
  chapterName: string | null;
  /** Zero-based page the reader was on. */
  pageIndex: number;
  pageCount: number;
  /** 0-100, progress through the whole title (chapters finished plus the current one). */
  percent: number;
  updatedAt: string;
}

/** A series in the reader's library: the series itself, which everyone shares, with the reader's own changes over it. */
export interface TitleSummary {
  /** The series' id. Every reader who has it knows it by the same one. */
  id: string;
  name: string;
  format: Format;
  author: string | null;
  artist: string | null;
  genres: string[];
  tags: string[];
  maturity: Maturity;
  publicationStatus: PublicationStatus;
  /** The catalogue's absolute image URL, or the relative one of a cover that is stored here. Null when there is neither. */
  coverUrl: string | null;
  /** The series' entry in the catalogue, or null for a title whose pages are stored here. */
  catalogId: number | null;
  /** True for the generated demo titles. The UI labels these as samples. */
  isSample: boolean;
  shelf: Shelf;
  favorite: boolean;
  /** Personal rating, whole numbers 1-10, or null when unrated. */
  rating: number | null;
  chapterCount: number;
  chaptersRead: number;
  secondsRead: number;
  /** Where the reader stopped, or null if the title was never opened. */
  position: ReadingPosition | null;
  /** The chapter to open next: the reader's place, or the first chapter of a title they never opened. Null when it has none. */
  nextChapterId: string | null;
  /** When the reader added it. */
  createdAt: string;
}

export interface ChapterSummary {
  id: string;
  number: number;
  name: string | null;
  pageCount: number;
  /** True once the reader reached the last page. */
  read: boolean;
  /** 0-100 through this chapter. */
  percent: number;
  /** True when the pages come from the chapter source. False for chapters whose pages are stored here. */
  fromSource: boolean;
}

export interface TitleDetail extends TitleSummary {
  description: string | null;
  releaseYear: number | null;
  notes: string | null;
  /** Ascending by chapter number. */
  chapters: ChapterSummary[];
  /** The chapter source it is read from, by its key: the reader's choice, or the one most of its chapters were found at. Null for a title whose pages are all stored here. */
  source: string | null;
}

/** The details of a title that a reader may change. Only they see the change. */
export interface TitleInput {
  name: string;
  format: Format;
  shelf?: Shelf;
  author?: string | null;
  artist?: string | null;
  description?: string | null;
  genres?: string[];
  tags?: string[];
  releaseYear?: number | null;
  publicationStatus?: PublicationStatus;
}

/** Body of PATCH /api/titles/:id. Every field is optional; send only what changes. */
export interface TitlePatch extends Partial<TitleInput> {
  favorite?: boolean;
  rating?: number | null;
  notes?: string | null;
  /** The chapter source to read the title from, by its key. */
  source?: string;
}

/** The reader's whole library, in no particular order. It is small, so it is searched, filtered and sorted in the browser. */
export interface TitleListResponse {
  titles: TitleSummary[];
}

export interface TitleResponse {
  title: TitleDetail;
}

/* -------------------------------------------------------------- chapters */

export interface PageRef {
  id: string;
  /** Zero-based reading order. */
  index: number;
  /** Pixels. Both are 0 when a chapter source does not give the size: it is only known once the page has loaded. */
  width: number;
  height: number;
  /** Full image, as a relative address. Pages at the chapter source are passed through this server. */
  url: string;
  /** Small preview. For pages at the chapter source this is the full image. */
  thumbUrl: string;
}

export interface ChapterDetail {
  id: string;
  number: number;
  name: string | null;
  titleId: string;
  titleName: string;
  format: Format;
  pages: PageRef[];
  prevChapterId: string | null;
  nextChapterId: string | null;
  position: { pageIndex: number; scrollRatio: number } | null;
}

export interface ChapterResponse {
  chapter: ChapterDetail;
}

/** Body of PUT /api/chapters/:id/progress. */
export interface ProgressInput {
  pageIndex: number;
  /** How many pages the chapter has for the reader. */
  pageCount?: number;
  /** 0-1 scroll position inside the chapter, for vertical reading. */
  scrollRatio?: number;
  /** True when the reader reached the last page. */
  completed?: boolean;
  /** Seconds of reading time to add since the last call, 0-120. */
  secondsDelta?: number;
}

/* ---------------------------------------------------------------- sample */

export interface SampleResponse {
  /** How many sample titles exist for this account after the call. */
  sampleTitles: number;
}

/* --------------------------------------------------------------- catalog */

/**
 * The public catalogue: information about published manga and manhwa (names, covers, summaries,
 * scores) from AniList. Chapters and their pages come from chapter sources: Asura Scans and Lagoon
 * Scans for manhwa (matched by the title's own names), Weeb Central and MangaDex for manga and
 * manhwa (matched by the title's AniList id), MangaTown for both (matched by name), and manga18fx
 * for explicit manhwa only (matched by name). A title is read from the source with the most chapters
 * of it unless the reader chooses another. Komahwa stores no pages from any of them.
 *
 * Mature titles are left out of every answer unless the request asks for them. Only a search by
 * name lists them for everyone, and then `locked`. One whose cast is not known to be grown up is
 * never listed, whatever is asked for.
 */

/** Genres the catalogue can be filtered by. */
export const CATALOG_GENRES = [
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
] as const;

export type CatalogSort = 'trending' | 'popular' | 'rating' | 'newest' | 'name';
export type CatalogStatus = Exclude<PublicationStatus, 'UNKNOWN'>;

export interface CatalogTitle {
  /** The title's id at the catalogue source. */
  id: number;
  /** The English name when there is one, otherwise the romanised original. */
  name: string;
  /** The romanised original name, when it differs from `name`. */
  originalName: string | null;
  format: Format;
  publicationStatus: PublicationStatus;
  author: string | null;
  artist: string | null;
  genres: string[];
  maturity: Maturity;
  /** Set on a mature title that a search found and the request did not ask to see: opening it answers MATURE_HIDDEN. */
  locked?: true;
  releaseYear: number | null;
  /** Average score from the source's readers, 0-100. Null when too few people have rated it. */
  score: number | null;
  /** How many people keep this title on a list at the source. */
  popularity: number;
  /** Chapters published. Null while the series is still running, or when the source does not know. */
  chapterCount: number | null;
  /** Absolute image URL at the source. Of a locked explicit title, the relative URL of a blurred one. */
  coverUrl: string | null;
  /** The cover's main colour as #rrggbb, to fill its frame with until the picture is in. Null when the source names none. */
  coverColor: string | null;
  /** Plain text. Shortened in lists; complete on the title's own page. Left out of a locked explicit title. */
  description: string | null;
  /** Set by a search that found the title under a name it does not carry here: that name. */
  otherName?: string;
}

export interface CatalogTitleDetail extends CatalogTitle {
  /** Wide artwork for the top of the title's page, as an absolute image URL. Many titles have none. */
  bannerUrl: string | null;
  volumeCount: number | null;
  /** Themes and tropes, most relevant first. Spoilers are left out. */
  tags: string[];
  /** English names the title also goes by elsewhere. Empty when none are known. */
  otherNames: string[];
  /** The title's page at MyAnimeList, or at AniList when MyAnimeList does not list it. `sourceName` says which. */
  sourceUrl: string;
  sourceName: 'MyAnimeList' | 'AniList';
  /** Titles that readers of this one also recommend. */
  similar: CatalogTitle[];
}

export interface CatalogHomeResponse {
  trending: CatalogTitle[];
  popularManga: CatalogTitle[];
  popularManhwa: CatalogTitle[];
  topRated: CatalogTitle[];
  /** Series that started recently and already have a following. */
  newSeries: CatalogTitle[];
  recentlyCompleted: CatalogTitle[];
}

/** Query string of GET /api/catalog/titles. Every value travels as text. */
export interface CatalogQuery {
  /** Matches names, including alternative names. */
  q?: string;
  format?: Format;
  /** One or more genres, comma-separated. A title must carry all of them. */
  genres?: string;
  status?: CatalogStatus;
  /** Four-digit release years, both inclusive. Either may be left out. */
  yearFrom?: string;
  yearTo?: string;
  /** Lowest average score to list, 1-100. */
  minScore?: string;
  /** Defaults to best match when `q` is given, otherwise to rating (best rated first). */
  sort?: CatalogSort;
  /** 1-based. */
  page?: string;
  /** Lists mature titles too, this far. Left out, only general ones are listed, and with `q` the mature ones locked. */
  mature?: MatureLevel;
}

export interface CatalogListResponse {
  titles: CatalogTitle[];
  page: number;
  hasMore: boolean;
}

export interface CatalogTitleResponse {
  title: CatalogTitleDetail;
}

/** One chapter the chapter source can show. */
export interface SourceChapter {
  number: number;
  name: string | null;
  /** 0 when the source does not say how long the chapter is. */
  pageCount: number;
  /** The group that translated it, for credit. Null when the source does not name one per chapter. */
  group: string | null;
  /** When the source put it out, as an ISO time. Null when the source does not say. */
  publishedAt: string | null;
}

/** One chapter source that was asked about a title. */
export interface ChapterSourceOption {
  /** Names the source in requests. */
  key: string;
  name: string;
  /** How many of the title's chapters it has to read, without counting parts (12.1) and extras (12.5). Null when it did not answer. */
  chapterCount: number | null;
}

export interface CatalogChaptersResponse {
  /** Ascending by chapter number. Empty when the source has nothing to read for this title. */
  chapters: SourceChapter[];
  /** Chapters the source only links to on a publisher's own site, which cannot be read here. */
  externalCount: number;
  /** The chapter source these come from (all of them, when the list is put together from several) and the title's page there, or null when no source lists the title. */
  source: { name: string; url: string } | null;
  /** Every source that was asked about this title, the one with the most chapters first. */
  sources: ChapterSourceOption[];
  /** The source the list is built on: the reader's choice when it has the title, otherwise the one with the most. Chapters it lacks come from the others. Null when nothing can be read. */
  sourceKey: string | null;
  /** True when this is the list from last time, or a first one that is not all in yet, and a new one is being put together. Ask again in a few seconds for that one. */
  refreshing: boolean;
}

/** Body of POST /api/titles/from-catalog. */
export interface CatalogAddInput {
  catalogId: number;
  /** The chapter source the reader chose for the title, by its key. Left out, the one with the most chapters is used. */
  source?: string;
}

/**
 * Route list
 *
 * Everything under /api/catalog except a page's image takes ?mature=MatureLevel.
 * Left out, mature titles are too, and opening one answers 403 MATURE_HIDDEN.
 *
 * GET    /api/catalog/home                -> CatalogHomeResponse (no session needed)
 * GET    /api/catalog/titles ?CatalogQuery -> CatalogListResponse (no session needed)
 * GET    /api/catalog/titles/:id          -> CatalogTitleResponse (no session needed)
 * GET    /api/catalog/titles/:id/chapters -> CatalogChaptersResponse (no session needed)
 * GET    /api/catalog/titles/:id/chapters/:number -> ChapterResponse (no session needed; ids are chapter numbers, titleId is the catalogue id, nothing is saved)
 * GET    /api/catalog/pages/:chapterId/:index -> image bytes (no session needed; one page of a chapter at the source)
 * GET    /api/titles                      -> TitleListResponse
 * POST   /api/titles/from-catalog CatalogAddInput -> TitleResponse (adding a title twice changes nothing; it can come without chapters, which GET /api/titles/:id then has)
 * GET    /api/titles/:id                  -> TitleResponse
 * PATCH  /api/titles/:id    TitlePatch    -> TitleResponse
 * DELETE /api/titles/:id                  -> 204 (takes it out of the library, with the reader's place in it; a title whose pages are stored here is deleted)
 * GET    /api/chapters/:id                -> ChapterResponse (pages are fetched from the chapter source when they are not stored here)
 * DELETE /api/chapters/:id                -> 204 (only a chapter whose pages are stored here; deletes them too)
 * PUT    /api/chapters/:id/progress ProgressInput -> { ok: true }
 * GET    /api/files/pages/:pageId ?variant=full|thumb -> image bytes
 * GET    /api/files/cover/:titleId        -> image bytes
 * POST   /api/sample                      -> SampleResponse (creates the demo titles if missing)
 * DELETE /api/sample                      -> SampleResponse (removes the demo titles)
 */
