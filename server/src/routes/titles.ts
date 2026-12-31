import { Router } from 'express';
import { z } from 'zod';
import type { CatalogLinkResponse, TitleResponse } from '../../../shared/contract.ts';
import { titlePatchSchema, titleQuerySchema } from '../library/schemas.ts';
import { addFromCatalog, deleteTitle, findByCatalogId, getTitleDetail, listTitles, updateTitle } from '../library/titles.ts';
import { parse } from '../validate.ts';
import { catalogIdSchema, sourceSchema } from './catalog.ts';

const catalogAddSchema = z.object({ catalogId: catalogIdSchema, source: sourceSchema.shape.source }, { error: 'Send the catalogue id as a JSON object.' });
const catalogParamSchema = z.object({ catalogId: catalogIdSchema });

export const titlesRouter = Router();

titlesRouter.get('/', async (req, res) => {
  res.json(await listTitles(res.locals.userId, parse(titleQuerySchema, req.query)));
});

// Both catalogue routes are declared before "/:id", which would otherwise claim their paths.
titlesRouter.post('/from-catalog', async (req, res) => {
  const { catalogId, source } = parse(catalogAddSchema, req.body);
  const { title, created } = await addFromCatalog(res.locals.userId, catalogId, source);
  const body: TitleResponse = { title };
  res.status(created ? 201 : 200).json(body);
});

titlesRouter.get('/by-catalog/:catalogId', async (req, res) => {
  const { catalogId } = parse(catalogParamSchema, req.params);
  const body: CatalogLinkResponse = { title: await findByCatalogId(res.locals.userId, catalogId, parse(sourceSchema, req.query).source) };
  res.json(body);
});

titlesRouter.get('/:id', async (req, res) => {
  const body: TitleResponse = { title: await getTitleDetail(res.locals.userId, req.params.id) };
  res.json(body);
});

titlesRouter.patch('/:id', async (req, res) => {
  const body: TitleResponse = { title: await updateTitle(res.locals.userId, req.params.id, parse(titlePatchSchema, req.body)) };
  res.json(body);
});

titlesRouter.delete('/:id', async (req, res) => {
  await deleteTitle(res.locals.userId, req.params.id);
  res.status(204).end();
});
