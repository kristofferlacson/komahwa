import { Router } from 'express';
import type { ChapterResponse } from '../../../shared/contract.ts';
import { deleteChapter, getChapterDetail, saveProgress, updateChapter } from '../library/chapters.ts';
import { chapterPatchSchema, progressSchema } from '../library/schemas.ts';
import { parse } from '../validate.ts';

export const chaptersRouter = Router();

chaptersRouter.get('/:id', async (req, res) => {
  const body: ChapterResponse = { chapter: await getChapterDetail(res.locals.userId, req.params.id) };
  res.json(body);
});

chaptersRouter.patch('/:id', async (req, res) => {
  res.json({ chapter: await updateChapter(res.locals.userId, req.params.id, parse(chapterPatchSchema, req.body)) });
});

chaptersRouter.delete('/:id', async (req, res) => {
  await deleteChapter(res.locals.userId, req.params.id);
  res.status(204).end();
});

chaptersRouter.put('/:id/progress', async (req, res) => {
  await saveProgress(res.locals.userId, req.params.id, parse(progressSchema, req.body));
  res.json({ ok: true });
});
