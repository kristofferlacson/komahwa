/** The parts of a ReadingProgress row that the progress maths needs. */
export interface ProgressMark {
  pageIndex: number;
  scrollRatio: number;
  /** True once the reader reached the last page. */
  read: boolean;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * How far through a chapter the reader is, 0-1. A chapter only counts as finished (1) once the
 * reader reached its last page; until then it tops out just below.
 */
export function chapterFraction(mark: ProgressMark | undefined, pageCount: number): number {
  if (!mark) return 0;
  if (mark.read) return 1;
  const byPage = pageCount > 0 ? mark.pageIndex / pageCount : 0;
  return clamp(Math.max(byPage, mark.scrollRatio), 0, 0.99);
}

export const toPercent = (fraction: number) => Math.round(clamp(fraction, 0, 1) * 100);

/**
 * Scroll position to store when the reader sent only a page number (paged reading), so a later
 * switch to vertical reading lands near the same page.
 */
export function scrollRatioForPage(pageIndex: number, pageCount: number): number {
  return pageCount > 1 ? clamp(pageIndex / (pageCount - 1), 0, 1) : 0;
}
