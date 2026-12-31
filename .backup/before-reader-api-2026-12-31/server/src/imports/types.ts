/** One file of an upload, as it sits in the temp folder. `name` is what the person's browser called it. */
export interface UploadedFile {
  path: string;
  name: string;
  size: number;
}

/** One page image pulled out of an upload. `index` is its place in reading order. */
export interface SourcePage {
  index: number;
  /** For the person to recognise the page. Never used as a path. */
  name: string;
  data: Buffer;
}

/**
 * The pages of one upload, whatever it was: an archive, a PDF, or loose images.
 * Opening a source scans it and applies the limits, so `totalPages` is known before any page is read.
 */
export interface PageSource {
  totalPages: number;
  /** Yields every page once. The order is whatever is cheapest for the format; `index` carries the reading order. */
  pages(): AsyncGenerator<SourcePage>;
  /** Releases file handles and scratch files. Safe to call at any point. */
  close(): Promise<void>;
}

/** What the bytes of an upload really are, decided by content rather than by file name. */
export type Container = 'zip' | 'rar' | 'pdf' | 'images';
