import type { Format, Maturity, PublicationStatus, ReadingPosition, Shelf } from '@shared/contract.ts';

export const SHELF_LABEL: Record<Shelf, string> = {
  READING: 'Currently reading',
  PLAN_TO_READ: 'Plan to read',
  COMPLETED: 'Completed',
  ON_HOLD: 'On hold',
  DROPPED: 'Dropped',
};

export const SHELVES: Shelf[] = ['READING', 'PLAN_TO_READ', 'COMPLETED', 'ON_HOLD', 'DROPPED'];

export const FORMAT_LABEL: Record<Format, string> = { MANGA: 'Manga', MANHWA: 'Manhwa' };

/** What a mature title is marked with. A general one carries no mark. */
export const MATURITY_LABEL: Record<Maturity, string | null> = { general: null, suggestive: 'Suggestive', explicit: '18+' };

export const PUBLICATION_LABEL: Record<PublicationStatus, string> = {
  ONGOING: 'Ongoing',
  COMPLETED: 'Completed',
  HIATUS: 'On hiatus',
  UNKNOWN: 'Unknown',
};

/** "12" or "12.5": chapter numbers keep their decimal only when they have one. */
export function chapterNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(2)));
}

export function chapterLabel(number: number, name?: string | null): string {
  const base = `Chapter ${chapterNumber(number)}`;
  return name ? `${base}: ${name}` : base;
}

/** "Page 5 of 20", or nothing for a chapter whose length is not known before it is opened. */
export const pageOf = ({ pageIndex, pageCount }: ReadingPosition) => (pageCount > 0 ? `Page ${pageIndex + 1} of ${pageCount}` : null);

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count.toLocaleString()} ${count === 1 ? one : many}`;
}

/** Reading time the way a person says it: "45 min", "3 h 20 min". */
export function readingTime(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  if (minutes < 1) return seconds > 0 ? 'Under a minute' : '0 min';
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
const shortDate = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short' });
const longDate = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' });

/** "today", "yesterday", "3 days ago", then a calendar date once it is older than a week. */
export function lastRead(iso: string, now = new Date()): string {
  const then = new Date(iso);
  const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const days = Math.round((startOfDay(then) - startOfDay(now)) / 86_400_000);
  if (days > -7) return relative.format(days, 'day');
  return then.getFullYear() === now.getFullYear() ? shortDate.format(then) : longDate.format(then);
}

export function greeting(now = new Date()): string {
  const hour = now.getHours();
  if (hour < 5) return 'Still up';
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });

/** "24.9K", "1.2M": large counts at a glance. */
export function compactCount(value: number): string {
  return compact.format(value);
}

/** The widths the server hands artwork out in: a cover's small picture, its sharp one, and banners. */
type ArtWidth = 230 | 460 | 1920;

/**
 * Where to load a cover or banner from. Catalogue artwork is far larger at its source than any
 * screen shows it, so it is asked for through the server, which makes it the size needed. A
 * picture from anywhere else (a library title's own cover) is loaded as it is.
 */
export const artUrl = (src: string | null, width: ArtWidth): string | null =>
  src && /^https:\/\/[^/]*\banilist\.co\//.test(src) ? `/api/catalog/art?w=${width}&src=${encodeURIComponent(src)}` : src;
