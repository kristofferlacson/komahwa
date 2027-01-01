import { Router } from 'express';
import { getHome } from '../library/titles.ts';
import { parse } from '../validate.ts';
import { matureSchema } from './catalog.ts';

export const homeRouter = Router();

homeRouter.get('/', async (req, res) => {
  res.json(await getHome(res.locals.userId, parse(matureSchema, req.query).mature));
});
