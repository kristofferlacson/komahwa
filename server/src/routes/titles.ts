import { Router } from 'express';
import { z } from 'zod';
import type { TitleListResponse, TitleResponse } from '../../../shared/contract.ts';
import { sourceSchema, titlePatchSchema } from '../library/schemas.ts';
import { addFromCatalog, deleteTitle, getTitleDetail, listTitles, updateTitle } from '../library/titles.ts';
import { parse } from '../validate.ts';
import { catalogIdSchema } from './catalog.ts';

const catalogAddSchema = z.object({ catalogId: catalogIdSchema, source: sourceSchema.shape.source }, { error: 'Send the catalogue id as a JSON object.' });

export const titlesRouter = Router();

titlesRouter.get('/', async (_req, res) => {
  const body: TitleListResponse = { titles: await listTitles(res.locals.userId) };
  res.json(body);
});

titlesRouter.post('/from-catalog', async (req, res) => {
  const { catalogId, source } = parse(catalogAddSchema, req.body);
  const body: TitleResponse = { title: await addFromCatalog(res.locals.userId, catalogId, source) };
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
