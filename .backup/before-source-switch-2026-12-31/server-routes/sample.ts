import { Router } from 'express';
import type { SampleResponse } from '../../../shared/contract.ts';
import { createSampleTitles, removeSampleTitles } from '../sample/index.ts';

export const sampleRouter = Router();

sampleRouter.post('/', async (_req, res) => {
  const body: SampleResponse = { sampleTitles: await createSampleTitles(res.locals.userId) };
  res.json(body);
});

sampleRouter.delete('/', async (_req, res) => {
  const body: SampleResponse = { sampleTitles: await removeSampleTitles(res.locals.userId) };
  res.json(body);
});
