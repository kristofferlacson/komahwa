import fs from 'node:fs/promises';
import { createApp } from './app.ts';
import { prisma } from './db.ts';
import { dirs, env } from './env.ts';
import { tidyKept } from './lib/kept.ts';

await fs.mkdir(dirs.storage, { recursive: true });
await tidyKept();

try {
  await prisma.$queryRaw`SELECT 1`;
} catch (error) {
  console.error(
    '[api] Could not reach the database. Start it with "npm run db", then apply the schema with "npm run db:push".',
    error,
  );
  process.exit(1);
}

const server = createApp().listen(env.PORT, env.HOST, () => {
  console.log(`[api] Komahwa API is listening on http://${env.HOST}:${env.PORT}`);
});

server.on('error', (error) => {
  console.error(`[api] Could not listen on port ${env.PORT}. Is another copy of the API already running?`, error);
  process.exit(1);
});

let closing = false;
function shutDown(): void {
  if (closing) return;
  closing = true;
  server.close(() => {
    void prisma.$disconnect().finally(() => process.exit(0));
  });
  // Open image downloads and keep-alive sockets should not hold the process up.
  server.closeAllConnections();
}

process.on('SIGINT', shutDown);
process.on('SIGTERM', shutDown);
