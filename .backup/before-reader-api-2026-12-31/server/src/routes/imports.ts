import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import multer from 'multer';
import type { ImportResponse } from '../../../shared/contract.ts';
import { dirs, limits } from '../env.ts';
import { invalidField } from '../errors.ts';
import { commitImport } from '../imports/commit.ts';
import { startImport } from '../imports/pipeline.ts';
import { importCommitSchema, importPatchSchema } from '../imports/schemas.ts';
import { deleteImport, editImport, getImportState } from '../imports/staging.ts';
import { parse } from '../validate.ts';

/**
 * Uploads stream to the temp folder under generated names. If an upload breaks a limit or the
 * client disconnects, multer removes what it had written before the error reaches the handler.
 */
const upload = multer({
  storage: multer.diskStorage({
    destination: dirs.tmp,
    filename: (_req, _file, done) => done(null, randomUUID()),
  }),
  limits: {
    // The per-kind size limits are applied once the kind is known; this is the ceiling for any single file.
    fileSize: Math.max(limits.maxArchiveBytes, limits.maxImageBytes),
    files: limits.maxFilesPerUpload,
  },
  // Browsers send file names as UTF-8.
  defParamCharset: 'utf8',
});

export const importsRouter = Router();

importsRouter.post('/', upload.array('files'), async (req, res) => {
  if (!Array.isArray(req.files)) {
    throw invalidField('files', 'Send the files as multipart form data, in a field named "files".');
  }
  const files = req.files.map((file) => ({ path: file.path, name: file.originalname, size: file.size }));
  const importId = await startImport(res.locals.userId, files);
  const body: ImportResponse = { import: await getImportState(res.locals.userId, importId) };
  res.status(202).json(body);
});

importsRouter.get('/:id', async (req, res) => {
  const body: ImportResponse = { import: await getImportState(res.locals.userId, req.params.id) };
  res.json(body);
});

importsRouter.patch('/:id', async (req, res) => {
  const body: ImportResponse = { import: await editImport(res.locals.userId, req.params.id, parse(importPatchSchema, req.body)) };
  res.json(body);
});

importsRouter.post('/:id/commit', async (req, res) => {
  res.status(201).json(await commitImport(res.locals.userId, req.params.id, parse(importCommitSchema, req.body)));
});

importsRouter.delete('/:id', async (req, res) => {
  await deleteImport(res.locals.userId, req.params.id);
  res.status(204).end();
});
