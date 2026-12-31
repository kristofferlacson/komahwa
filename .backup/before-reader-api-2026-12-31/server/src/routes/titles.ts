import { Router } from 'express';
import { z } from 'zod';
import type { CatalogLinkResponse, TitleResponse } from '../../../shared/contract.ts';
import { titleInputSchema, titlePatchSchema, titleQuerySchema } from '../library/schemas.ts';
import { addFromCatalog, createTitle, deleteTitle, findByCatalogId, getTitleDetail, listTitles, updateTitle } from '../library/titles.ts';
import { parse } from '../validate.ts';
import { catalogIdSchema } from './catalog.ts';

const catalogAddSchema = z.object({ catalogId: catalogIdSchema }, { error: 'Send the catalogue id as a JSON object.' });
const catalogParamSchema = z.object({ catalogId: catalogIdSchema });

export const titlesRouter = Router();

titlesRouter.get('/', async (req, res) => {
  res.json(await listTitles(res.locals.userId, parse(titleQuerySchema, req.query)));
});

titlesRouter.post('/', async (req, res) => {
  const body: TitleResponse = { title: await createTitle(res.locals.userId, parse(titleInputSchema, req.body)) };
  res.status(201).json(body);
});

// Both catalogue routes are declared before "/:id", which would otherwise claim their paths.
titlesRouter.post('/from-catalog', async (req, res) => {
  const { title, created } = await addFromCatalog(res.locals.userId, parse(catalogAddSchema, req.body).catalogId);
  const body: TitleResponse = { title };
  res.status(created ? 201 : 200).json(body);
});

titlesRouter.get('/by-catalog/:catalogId', async (req, res) => {
  const body: CatalogLinkResponse = { title: await findByCatalogId(res.locals.userId, parse(catalogParamSchema, req.params).catalogId) };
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
