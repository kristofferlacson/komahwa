import { Router, type Response } from 'express';
import { z } from 'zod';
import type { CatalogChaptersResponse, CatalogHomeResponse, CatalogListResponse, CatalogTitleResponse, ChapterResponse } from '../../../shared/contract.ts';
import { art, ART_WIDTHS, isArtAddress } from '../catalog/art.ts';
import { CATALOG_GENRES, getCatalogHome, getCatalogTitle, searchCatalog } from '../catalog/catalog.ts';
import { notFound } from '../errors.ts';
import { passOn } from '../lib/send.ts';
import { toSourcePages } from '../library/serialize.ts';
import { chapterPages, isSourceChapterId, pageImage, SOURCE_KEYS, sourceListing } from '../source/index.ts';
import { parse } from '../validate.ts';

const FORMATS = ['MANGA', 'MANHWA'] as const;
const STATUSES = ['ONGOING', 'COMPLETED', 'HIATUS'] as const;
const SORTS = ['trending', 'popular', 'rating', 'newest', 'name'] as const;
const MATURE_LEVELS = ['suggestive', 'explicit'] as const;
/** AniList stops paging at 5,000 results; this stays well inside it. */
const LAST_PAGE = 60;
const LATEST_YEAR = new Date().getFullYear() + 1;

const yearSchema = z.coerce
  .number({ error: 'A year must be four digits, such as 2021.' })
  .int('A year must be four digits, such as 2021.')
  .min(1940, 'The year must be 1940 or later.')
  .max(LATEST_YEAR, `The year must be ${LATEST_YEAR} or earlier.`)
  .optional();

/** How far past general titles the reader chose to go. Left out, mature titles are left out of the answer too, but for a search by name: that lists them locked. */
export const matureSchema = z.object({ mature: z.enum(MATURE_LEVELS, { error: `mature must be ${MATURE_LEVELS.join(' or ')}.` }).optional() });

const querySchema = z.object({
  ...matureSchema.shape,
  q: z.string({ error: 'q must be text.' }).trim().max(100, 'The search text can be at most 100 characters.').optional(),
  format: z.enum(FORMATS, { error: 'format must be MANGA or MANHWA.' }).optional(),
  genres: z
    .string({ error: 'genres must be a comma-separated list.' })
    .transform((text) => [...new Set(text.split(',').map((genre) => genre.trim()).filter(Boolean))])
    .pipe(z.array(z.enum(CATALOG_GENRES, { error: 'That genre is not in the catalogue.' })).max(8, 'Choose at most 8 genres.'))
    .optional(),
  status: z.enum(STATUSES, { error: `status must be one of ${STATUSES.join(', ')}.` }).optional(),
  yearFrom: yearSchema,
  yearTo: yearSchema,
  minScore: z.coerce
    .number({ error: 'minScore must be a whole number from 1 to 100.' })
    .int('minScore must be a whole number from 1 to 100.')
    .min(1, 'minScore must be a whole number from 1 to 100.')
    .max(100, 'minScore must be a whole number from 1 to 100.')
    .optional(),
  sort: z.enum(SORTS, { error: `sort must be one of ${SORTS.join(', ')}.` }).optional(),
  page: z.coerce
    .number({ error: 'page must be a whole number, starting at 1.' })
    .int('page must be a whole number, starting at 1.')
    .min(1, 'page starts at 1.')
    .max(LAST_PAGE, `The catalogue lists up to ${LAST_PAGE} pages. Narrow the search to see more.`)
    .default(1),
});

export const catalogIdSchema = z.coerce
  .number({ error: 'That is not a catalogue id.' })
  .int('That is not a catalogue id.')
  .min(1, 'That is not a catalogue id.')
  .max(2_000_000_000, 'That is not a catalogue id.');

/** The chapter source a reader chose for a title, by its key. Left out, the source with the most chapters is used. */
export const sourceSchema = z.object({
  source: z.string({ error: 'That is not a chapter source.' }).refine((key) => SOURCE_KEYS.includes(key), { error: 'That is not a chapter source.' }).optional(),
});

/** Public: anyone can browse. These routes answer with information about titles only. */
export const catalogRouter = Router();

/**
 * Answers are the same for everyone who asks the same thing, so browsers may keep them for a few minutes.
 * The header is set only here, on success: an error must never be remembered. Neither is an answer
 * that is being replaced (`refreshing`), so that asking again brings the new one.
 */
function sendShared<Body>(res: Response, body: Body, refreshing = false) {
  res.set('Cache-Control', refreshing ? 'no-cache' : 'public, max-age=300');
  res.json(body);
}

catalogRouter.get('/home', async (req, res) => {
  sendShared<CatalogHomeResponse>(res, await getCatalogHome(parse(matureSchema, req.query).mature));
});

catalogRouter.get('/titles', async (req, res) => {
  sendShared<CatalogListResponse>(res, await searchCatalog(parse(querySchema, req.query)));
});

catalogRouter.get('/titles/:id', async (req, res) => {
  const { id } = parse(z.object({ id: catalogIdSchema }), req.params);
  sendShared<CatalogTitleResponse>(res, { title: await getCatalogTitle(id, parse(matureSchema, req.query).mature) });
});

/** What can be read for a title, which chapter source it is read from, and the others it could be. */
catalogRouter.get('/titles/:id/chapters', async (req, res) => {
  const { id } = parse(z.object({ id: catalogIdSchema }), req.params);
  const listing = await sourceListing(id, parse(matureSchema, req.query).mature, parse(sourceSchema, req.query).source);
  sendShared<CatalogChaptersResponse>(res, {
    chapters: listing.chapters.map(({ number, name, pageCount, group, publishedAt }) => ({ number, name, pageCount, group, publishedAt })),
    externalCount: listing.externalCount,
    source: listing.source,
    sources: listing.options,
    sourceKey: listing.key,
    refreshing: listing.refreshing,
  }, listing.refreshing);
});

/**
 * One chapter, for reading without an account. Nothing is stored, so there is no place to come back to.
 * Chapters are named by their number here: `id`, `prevChapterId` and `nextChapterId` are numbers as text.
 */
catalogRouter.get('/titles/:id/chapters/:number', async (req, res) => {
  const numberSchema = z.coerce.number({ error: 'That is not a chapter number.' }).min(0, 'That is not a chapter number.').max(100_000, 'That is not a chapter number.');
  const { id, number } = parse(z.object({ id: catalogIdSchema, number: numberSchema }), req.params);
  const { mature } = parse(matureSchema, req.query);
  const [title, { chapters, refreshing }] = await Promise.all([getCatalogTitle(id, mature), sourceListing(id, mature, parse(sourceSchema, req.query).source)]);
  const here = chapters.findIndex((chapter) => chapter.number === number);
  const chapter = chapters[here];
  if (!chapter) throw notFound('That chapter');
  const near = (step: number) => (chapters[here + step] ? String(chapters[here + step]!.number) : null);

  sendShared<ChapterResponse>(res, {
    chapter: {
      id: String(chapter.number),
      number: chapter.number,
      name: chapter.name,
      titleId: String(id),
      titleName: title.name,
      format: title.format,
      pages: toSourcePages(`${id}-${chapter.number}`, chapter.id, await chapterPages(chapter.id)),
      prevChapterId: near(-1),
      nextChapterId: near(1),
      position: null,
    },
  }, refreshing);
});

/** A cover or banner, no wider than asked. A picture's address changes when the picture does, so browsers keep it. */
catalogRouter.get('/art', async (req, res) => {
  const { src, w, blur } = parse(
    z.object({
      src: z.string({ error: 'That is not a catalogue picture.' }).max(500, 'That is not a catalogue picture.').refine(isArtAddress, { error: 'That is not a catalogue picture.' }),
      w: z.coerce.number({ error: 'That is not a width pictures come in.' }).refine((width) => (ART_WIDTHS as readonly number[]).includes(width), { error: 'That is not a width pictures come in.' }),
      blur: z.literal('1', { error: 'blur can only be 1.' }).optional(),
    }),
    req.query,
  );
  const picture = await art(src, w, blur === '1');
  res.set('Cache-Control', 'public, max-age=31536000, immutable');
  res.type('image/webp').send(picture);
});

/** One page of a chapter at the source, passed through (see `pageImage` for why). A page never changes, so browsers keep it. */
catalogRouter.get('/pages/:chapterId/:index', async (req, res) => {
  const { chapterId, index } = parse(
    z.object({
      chapterId: z.string({ error: 'That is not a chapter.' }).refine(isSourceChapterId, { error: 'That is not a chapter.' }),
      index: z.coerce.number({ error: 'That is not a page.' }).int('That is not a page.').min(0, 'That is not a page.').max(5000, 'That is not a page.'),
    }),
    req.params,
  );
  const image = await pageImage(chapterId, index);
  res.set('Cache-Control', 'public, max-age=604800, immutable');
  res.type(image.type);
  await passOn(res, image.picture);
});
