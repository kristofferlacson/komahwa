import { Router } from 'express';
import { getHome } from '../library/titles.ts';

export const homeRouter = Router();

homeRouter.get('/', async (_req, res) => {
  res.json(await getHome(res.locals.userId));
});
