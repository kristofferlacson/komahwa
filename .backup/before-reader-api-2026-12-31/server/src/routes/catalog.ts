import { Router, type Response } from 'express';
import { z } from 'zod';
import type { CatalogHomeResponse, CatalogListResponse, CatalogTitleResponse } from '../../../shared/contract.ts';
import { CATALOG_GENRES, getCatalogHome, getCatalogTitle, searchCatalog } from '../catalog/catalog.ts';
import { parse } from '../validate.ts';

const FORMATS = ['MANGA', 'MANHWA'] as const;
const STATUSES = ['ONGOING', 'COMPLETED', 'HIATUS'] as const;
const SORTS = ['trending', 'popular', 'rating', 'newest', 'name'] as const;
/** AniList stops paging at 5,000 results; this stays well inside it. */
const LAST_PAGE = 60;
const LATEST_YEAR = new Date().getFullYear() + 1;

const querySchema = z.object({
  q: z.string({ error: 'q must be text.' }).trim().max(100, 'The search text can be at most 100 characters.').optional(),
  format: z.enum(FORMATS, { error: 'format must be MANGA or MANHWA.' }).optional(),
  genre: z.enum(CATALOG_GENRES, { error: 'That genre is not in the catalogue.' }).optional(),
  status: z.enum(STATUSES, { error: `status must be one of ${STATUSES.join(', ')}.` }).optional(),
  year: z.coerce
    .number({ error: 'year must be a four-digit year such as 2021.' })
    .int('year must be a four-digit year such as 2021.')
    .min(1940, 'year must be 1940 or later.')
    .max(LATEST_YEAR, `year must be ${LATEST_YEAR} or earlier.`)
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

/** Public: anyone can browse. These routes answer with information about titles only. */
export const catalogRouter = Router();

/**
 * Answers are the same for every visitor, so browsers may keep them for a few minutes.
 * The header is set only here, on success: an error must never be remembered.
 */
function sendShared<Body>(res: Response, body: Body) {
  res.set('Cache-Control', 'public, max-age=300');
  res.json(body);
}

catalogRouter.get('/home', async (_req, res) => {
  sendShared<CatalogHomeResponse>(res, await getCatalogHome());
});

catalogRouter.get('/titles', async (req, res) => {
  sendShared<CatalogListResponse>(res, await searchCatalog(parse(querySchema, req.query)));
});

catalogRouter.get('/titles/:id', async (req, res) => {
  const { id } = parse(z.object({ id: catalogIdSchema }), req.params);
  sendShared<CatalogTitleResponse>(res, { title: await getCatalogTitle(id) });
});
