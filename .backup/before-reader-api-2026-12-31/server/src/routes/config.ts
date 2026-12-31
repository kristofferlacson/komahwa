import { Router } from 'express';
import type { ConfigResponse } from '../../../shared/contract.ts';
import { limits } from '../env.ts';
import { acceptedExtensions, features } from '../imports/features.ts';

export const configRouter = Router();

/** Public: the import form needs the limits and formats before anyone signs in. */
configRouter.get('/', (_req, res) => {
  const body: ConfigResponse = {
    limits: {
      maxArchiveBytes: limits.maxArchiveBytes,
      maxImageBytes: limits.maxImageBytes,
      maxPagesPerChapter: limits.maxPagesPerChapter,
      maxFilesPerUpload: limits.maxFilesPerUpload,
    },
    acceptedExtensions,
    features,
  };
  res.json(body);
});
