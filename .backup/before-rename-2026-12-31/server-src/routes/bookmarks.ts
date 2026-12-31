import { Router } from 'express';
import { z } from 'zod';
import type { BookmarkListResponse } from '../../../shared/contract.ts';
import { addBookmark, listBookmarks, removeBookmark } from '../library/bookmarks.ts';
import { parse } from '../validate.ts';

export const bookmarksRouter = Router();

/** Which page: a chapter of the caller's and a zero-based page in it. */
const pageSchema = z.object({
  chapterId: z.string().min(1).max(64),
  pageIndex: z.coerce.number({ error: 'The page must be a whole number.' }).int('The page must be a whole number.').min(0, 'The page cannot be below 0.').max(100_000, 'That page number is too large.'),
});

bookmarksRouter.get('/', async (_req, res) => {
  const body: BookmarkListResponse = { bookmarks: await listBookmarks(res.locals.userId) };
  res.json(body);
});

bookmarksRouter.put('/:chapterId/:pageIndex', async (req, res) => {
  const { chapterId, pageIndex } = parse(pageSchema, req.params);
  await addBookmark(res.locals.userId, chapterId, pageIndex);
  res.status(204).end();
});

bookmarksRouter.delete('/:chapterId/:pageIndex', async (req, res) => {
  const { chapterId, pageIndex } = parse(pageSchema, req.params);
  await removeBookmark(res.locals.userId, chapterId, pageIndex);
  res.status(204).end();
});
