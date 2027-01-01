import type { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { Response } from 'express';

/** What a pipeline says when the browser is gone: halfway through, or before the picture began. */
const LEFT = new Set<unknown>(['ERR_STREAM_PREMATURE_CLOSE', 'ERR_STREAM_UNABLE_TO_PIPE']);

/** Passes a picture on as it comes in, so the browser can draw the top of it while the rest is on its way. */
export async function passOn(res: Response, picture: Readable): Promise<void> {
  try {
    await pipeline(picture, res);
  } catch (error) {
    // One that never began is still open. It would run into its time limit later, and a failure that nobody listens for stops the whole server.
    picture.destroy();
    // The reader moved on. Nothing to report.
    if (!LEFT.has((error as NodeJS.ErrnoException).code)) throw error;
  }
}
