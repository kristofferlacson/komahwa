import express from 'express';
import { authHandler, requireUser } from './auth.ts';
import { errorHandler, unknownRoute } from './errors.ts';
import { catalogRouter } from './routes/catalog.ts';
import { chaptersRouter } from './routes/chapters.ts';
import { configRouter } from './routes/config.ts';
import { filesRouter } from './routes/files.ts';
import { homeRouter } from './routes/home.ts';
import { importsRouter } from './routes/imports.ts';
import { sampleRouter } from './routes/sample.ts';
import { titlesRouter } from './routes/titles.ts';

export function createApp(): express.Express {
  const app = express();
  app.disable('x-powered-by');

  // Better Auth reads the raw request body itself, so it is mounted before express.json().
  app.all('/api/auth/*splat', authHandler);

  app.use(express.json({ limit: '1mb' }));

  // Public: browsing the catalogue needs no account.
  app.use('/api/config', configRouter);
  app.use('/api/catalog', catalogRouter);

  // Everything below needs a session.
  const api = express.Router();
  api.use(requireUser);
  api.use('/home', homeRouter);
  api.use('/titles', titlesRouter);
  api.use('/chapters', chaptersRouter);
  api.use('/imports', importsRouter);
  api.use('/files', filesRouter);
  api.use('/sample', sampleRouter);
  app.use('/api', api);

  app.use(unknownRoute);
  app.use(errorHandler);
  return app;
}
