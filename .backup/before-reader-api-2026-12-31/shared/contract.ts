/**
 * PANEL API contract. Types only: both the server and the client import from this file,
 * so a change here is a change to the API.
 *
 * Conventions
 * - Every route lives under /api and returns JSON unless noted.
 * - Auth is a Better Auth session cookie. Better Auth's own routes live under /api/auth/*.
 * - The catalogue routes (/api/catalog/*) and /api/config are public: anyone can browse.
 * - Every other route requires a session and answers 401 { error } without one.
 * - A record that belongs to another account answers 404, never 403, so ids cannot be probed.
 * - Errors always have the shape ApiErrorBody.
 * - Dates are ISO 8601 strings.
 */

export type Format = 'MANGA' | 'MANHWA';
export type Shelf = 'READING' | 'PLAN_TO_READ' | 'COMPLETED' | 'ON_HOLD' | 'DROPPED';
export type PublicationStatus = 'ONGOING' | 'COMPLETED' | 'HIATUS' | 'UNKNOWN';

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
  | 'VALIDATION'
  | 'CONFLICT'
  | 'FILE_TOO_LARGE'
  | 'UNSUPPORTED_FILE'
  | 'TOO_MANY_PAGES'
  | 'NO_PAGES_FOUND'
  | 'CORRUPT_FILE'
  | 'IMPORT_NOT_READY'
  /** The catalogue source did not answer, or its request allowance ran out. Safe to try again shortly. */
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

export interface TitleSummary {
  id: string;
  name: string;
  format: Format;
  author: string | null;
  genres: string[];
  publicationStatus: PublicationStatus;
  /**
   * The reader's own cover as a relative, cache-busted URL. A title added from the catalogue that
   * has no cover of its own carries the catalogue's absolute image URL. Null when there is neither.
   */
  coverUrl: string | null;
  /** The catalogue entry this title was added from, or null for titles made by hand or by import. */
  catalogId: number | null;
  /** True for the generated demo titles. The UI labels these as samples. */
  isSample: boolean;
  shelf: Shelf;
  favorite: boolean;
  /** Personal rating, whole numbers 1-10, or null when unrated. */
  rating: number | null;
  chapterCount: number;
  chaptersRead: number;
  /** Where the reader stopped, or null if the title was never opened. */
  position: ReadingPosition | null;
  createdAt: string;
  updatedAt: string;
  lastReadAt: string | null;
}

export interface ChapterSummary {
  id: string;
  number: number;
  name: string | null;
  pageCount: number;
  createdAt: string;
  /** True once the reader reached the last page. */
  read: boolean;
  /** 0-100 through this chapter. */
  percent: number;
  thumbUrl: string | null;
}

export interface TitleDetail extends TitleSummary {
  artist: string | null;
  description: string | null;
  tags: string[];
  releaseYear: number | null;
  notes: string | null;
  /** Ascending by chapter number. */
  chapters: ChapterSummary[];
}

/** Body of POST /api/titles, and the newTitle part of an import commit. */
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
  /** Use this page (it must belong to the title) as the cover. */
  coverPageId?: string;
}

export type TitleSort = 'recent' | 'added' | 'name' | 'rating' | 'progress';

/** Query of GET /api/titles. All optional. */
export interface TitleQuery {
  shelf?: Shelf;
  favorite?: '1';
  format?: Format;
  genre?: string;
  /** Matches name, author, artist, genres, and tags, case-insensitive. */
  q?: string;
  sort?: TitleSort;
}

export interface ShelfCounts {
  all: number;
  READING: number;
  PLAN_TO_READ: number;
  COMPLETED: number;
  ON_HOLD: number;
  DROPPED: number;
  favorites: number;
}

export interface TitleListResponse {
  titles: TitleSummary[];
  /** Counts for the whole library, ignoring the current filters, for the shelf tabs. */
  counts: ShelfCounts;
}

export interface TitleResponse {
  title: TitleDetail;
}

/* ------------------------------------------------------------------ home */

export interface HomeResponse {
  /**
   * The title to lead with: the most recently read one, else the most recently added, else null.
   * Sent in full (description and chapters included) so Home needs no second request.
   */
  featured: TitleDetail | null;
  /** Titles with a reading position, most recently read first, at most 8. */
  continueReading: TitleSummary[];
  /** Most recently added titles, at most 12. */
  recentlyAdded: TitleSummary[];
  overview: {
    totalTitles: number;
    completed: number;
    reading: number;
    chaptersRead: number;
    secondsRead: number;
  };
  /** The twelve brief genres in brief order, each with how many library titles carry it. */
  genres: { name: string; count: number }[];
}

/* -------------------------------------------------------------- chapters */

export interface PageRef {
  id: string;
  /** Zero-based reading order. */
  index: number;
  width: number;
  height: number;
  /** Full image. */
  url: string;
  /** Small WebP preview, about 360px wide. */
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
  /** 0-1 scroll position inside the chapter, for vertical reading. */
  scrollRatio?: number;
  /** True when the reader reached the last page. */
  completed?: boolean;
  /** Seconds of reading time to add since the last call, 0-120. */
  secondsDelta?: number;
}

/** Body of PATCH /api/chapters/:id. */
export interface ChapterPatch {
  number?: number;
  name?: string | null;
}

/* --------------------------------------------------------------- imports */

export type ImportStatus = 'PROCESSING' | 'READY' | 'FAILED' | 'COMMITTED';
export type ImportKind = 'CBZ' | 'CBR' | 'ZIP' | 'IMAGES' | 'PDF';

export interface ImportPage extends PageRef {
  /** Original file name inside the archive or upload, for the person to recognise. */
  name: string;
}

export interface ImportState {
  id: string;
  status: ImportStatus;
  kind: ImportKind;
  fileNames: string[];
  bytes: number;
  /** Known once the archive has been scanned; null before that. */
  totalPages: number | null;
  processedPages: number;
  error: { code: ApiErrorCode; message: string } | null;
  /** In reading order. Filled as processing goes; complete when status is READY. */
  pages: ImportPage[];
  /** Best guesses from the file name and the page shapes, to prefill the form. */
  suggested: { name: string; chapterNumber: number | null; format: Format };
  createdAt: string;
}

export interface ImportResponse {
  import: ImportState;
}

/** Body of PATCH /api/imports/:id. Only allowed while status is READY. */
export interface ImportPatch {
  /** Every remaining page id, in the new reading order. */
  order?: string[];
  removePageIds?: string[];
}

/** Body of POST /api/imports/:id/commit. Exactly one of titleId or newTitle. */
export interface ImportCommit {
  titleId?: string;
  newTitle?: TitleInput;
  chapterNumber: number;
  chapterName?: string | null;
  /** Page of this import to use as the title's cover. Only applied if the title has none, or if set explicitly. */
  coverPageId?: string;
}

export interface ImportCommitResponse {
  title: TitleDetail;
  chapterId: string;
}

/* ---------------------------------------------------------------- config */

export interface ConfigResponse {
  limits: {
    /** Largest single archive or PDF, in bytes. */
    maxArchiveBytes: number;
    /** Largest single image, in bytes. */
    maxImageBytes: number;
    maxPagesPerChapter: number;
    /** Most files in one upload when importing loose images. */
    maxFilesPerUpload: number;
  };
  /** Lower-case extensions with the dot, e.g. ".cbz". Only formats that really work on this server. */
  acceptedExtensions: string[];
  features: { cbr: boolean; pdf: boolean };
}

/* ---------------------------------------------------------------- sample */

export interface SampleResponse {
  /** How many sample titles exist for this account after the call. */
  sampleTitles: number;
}

/* --------------------------------------------------------------- catalog */

/**
 * The public catalogue: information about published manga and manhwa (names, covers, summaries,
 * scores) from AniList. It never carries chapters or pages. Reading happens only in files a
 * reader imports into their own library.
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
  releaseYear: number | null;
  /** Average score from the source's readers, 0-100. Null when too few people have rated it. */
  score: number | null;
  /** How many people keep this title on a list at the source. */
  popularity: number;
  /** Chapters published. Null while the series is still running, or when the source does not know. */
  chapterCount: number | null;
  /** Absolute image URL at the source. */
  coverUrl: string | null;
  /** The cover's main colour as #rrggbb, for tinting the surface around it. Lists may leave it null. */
  coverColor: string | null;
  /** Plain text. Shortened in lists; complete on the title's own page. */
  description: string | null;
}

export interface CatalogTitleDetail extends CatalogTitle {
  volumeCount: number | null;
  /** Themes and tropes, most relevant first. Spoilers are left out. */
  tags: string[];
  /** The title's page at the source, for attribution. */
  sourceUrl: string;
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
  genre?: string;
  status?: CatalogStatus;
  /** A four-digit release year. */
  year?: string;
  /** Defaults to best match when `q` is given, otherwise to popular. */
  sort?: CatalogSort;
  /** 1-based. */
  page?: string;
}

export interface CatalogListResponse {
  titles: CatalogTitle[];
  page: number;
  hasMore: boolean;
}

export interface CatalogTitleResponse {
  title: CatalogTitleDetail;
}

/** Body of POST /api/titles/from-catalog. */
export interface CatalogAddInput {
  catalogId: number;
}

/** The reader's own library title for a catalogue entry, or null when they have not added it. */
export interface CatalogLinkResponse {
  title: TitleDetail | null;
}

/**
 * Route list
 *
 * GET    /api/config                      -> ConfigResponse (no session needed)
 * GET    /api/catalog/home                -> CatalogHomeResponse (no session needed)
 * GET    /api/catalog/titles ?CatalogQuery -> CatalogListResponse (no session needed)
 * GET    /api/catalog/titles/:id          -> CatalogTitleResponse (no session needed)
 * GET    /api/home                        -> HomeResponse
 * GET    /api/titles        ?TitleQuery   -> TitleListResponse
 * POST   /api/titles        TitleInput    -> 201 TitleResponse
 * POST   /api/titles/from-catalog CatalogAddInput -> 201 TitleResponse (200 when it was already there)
 * GET    /api/titles/by-catalog/:catalogId -> CatalogLinkResponse
 * GET    /api/titles/:id                  -> TitleResponse
 * PATCH  /api/titles/:id    TitlePatch    -> TitleResponse
 * DELETE /api/titles/:id                  -> 204 (also deletes its chapters, pages, and stored files)
 * GET    /api/chapters/:id                -> ChapterResponse
 * PATCH  /api/chapters/:id  ChapterPatch  -> { chapter: ChapterSummary }
 * DELETE /api/chapters/:id                -> 204 (also deletes its pages and stored files)
 * PUT    /api/chapters/:id/progress ProgressInput -> { ok: true }
 * POST   /api/imports       multipart, field "files" (1..n) -> 202 ImportResponse
 * GET    /api/imports/:id                 -> ImportResponse
 * PATCH  /api/imports/:id   ImportPatch   -> ImportResponse
 * POST   /api/imports/:id/commit ImportCommit -> 201 ImportCommitResponse
 * DELETE /api/imports/:id                 -> 204 (deletes staged files)
 * GET    /api/files/pages/:pageId ?variant=full|thumb -> image bytes
 * GET    /api/files/cover/:titleId        -> image bytes
 * POST   /api/sample                      -> SampleResponse (creates the demo titles if missing)
 * DELETE /api/sample                      -> SampleResponse (removes the demo titles)
 */
