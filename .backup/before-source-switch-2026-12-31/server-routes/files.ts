import { pipeline } from 'node:stream/promises';
import { Router, type Response } from 'express';
import { z } from 'zod';
import { prisma } from '../db.ts';
import { notFound } from '../errors.ts';
import { storage } from '../storage/index.ts';
import { parse } from '../validate.ts';

const variantSchema = z.object({
  variant: z.enum(['full', 'thumb'], { error: 'variant must be full or thumb.' }).default('full'),
});

/** Streams a stored image. URLs carry an id or a version, so the browser may keep the bytes for good. */
async function sendImage(res: Response, key: string, contentType: string, what: string): Promise<void> {
  const object = await storage.open(key);
  if (!object) throw notFound(what);
  res.set({
    'Content-Type': contentType,
    'Content-Length': String(object.size),
    'Cache-Control': 'private, max-age=31536000, immutable',
    'X-Content-Type-Options': 'nosniff',
  });
  try {
    await pipeline(object.stream, res);
  } catch (error) {
    // The reader navigated away mid-download. Nothing to report.
    if ((error as NodeJS.ErrnoException).code !== 'ERR_STREAM_PREMATURE_CLOSE') throw error;
  }
}

export const filesRouter = Router();

/** A page image or its preview. Staged pages (an import being reviewed) and committed ones are served alike, to their owner only. */
filesRouter.get('/pages/:pageId', async (req, res) => {
  const { variant } = parse(variantSchema, req.query);
  const page = await prisma.page.findFirst({
    where: { id: req.params.pageId, userId: res.locals.userId },
    select: { storageKey: true, thumbKey: true, mime: true },
  });
  if (!page) throw notFound('That page');
  if (variant === 'thumb') await sendImage(res, page.thumbKey, 'image/webp', 'That page');
  else await sendImage(res, page.storageKey, page.mime, 'That page');
});

filesRouter.get('/cover/:titleId', async (req, res) => {
  const title = await prisma.title.findFirst({
    where: { id: req.params.titleId, ownerId: res.locals.userId },
    select: { coverKey: true },
  });
  if (!title?.coverKey) throw notFound('That cover');
  await sendImage(res, title.coverKey, 'image/webp', 'That cover');
});
