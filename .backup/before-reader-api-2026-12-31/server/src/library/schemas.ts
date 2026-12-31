import { z } from 'zod';
import type {
  ChapterPatch,
  ProgressInput,
  TitleInput,
  TitlePatch,
  TitleQuery,
} from '../../../shared/contract.ts';

const FORMATS = ['MANGA', 'MANHWA'] as const;
const SHELVES = ['READING', 'PLAN_TO_READ', 'COMPLETED', 'ON_HOLD', 'DROPPED'] as const;
const STATUSES = ['ONGOING', 'COMPLETED', 'HIATUS', 'UNKNOWN'] as const;
const SORTS = ['recent', 'added', 'name', 'rating', 'progress'] as const;

const LATEST_YEAR = new Date().getFullYear() + 5;

/** Optional free text. Surrounding spaces are trimmed and an empty value is stored as null. */
const optionalText = (label: string, max: number) =>
  z
    .string({ error: `${label} must be text.` })
    .trim()
    .max(max, `${label} can be at most ${max} characters.`)
    .transform((value) => value || null)
    .nullable()
    .optional();

/** A list of short labels (genres, tags): trimmed, with repeats removed whatever their casing. */
const labelList = (label: string, maxItems: number) =>
  z
    .array(
      z
        .string({ error: `${label} must be a list of text.` })
        .trim()
        .min(1, `${label} cannot contain an empty entry.`)
        .max(40, `Each entry in ${label.toLowerCase()} can be at most 40 characters.`),
      { error: `${label} must be a list of text.` },
    )
    .max(maxItems, `${label} can hold at most ${maxItems} entries.`)
    .transform((values) => {
      const seen = new Set<string>();
      return values.filter((value) => {
        const key = value.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    })
    .optional();

const titleFields = {
  name: z
    .string({ error: 'Enter a name for the title.' })
    .trim()
    .min(1, 'Enter a name for the title.')
    .max(200, 'The name can be at most 200 characters.'),
  format: z.enum(FORMATS, { error: 'Choose a format: MANGA or MANHWA.' }),
  shelf: z.enum(SHELVES, { error: `Choose a shelf: ${SHELVES.join(', ')}.` }).optional(),
  author: optionalText('Author', 120),
  artist: optionalText('Artist', 120),
  description: optionalText('Description', 5000),
  genres: labelList('Genres', 20),
  tags: labelList('Tags', 30),
  releaseYear: z
    .number({ error: 'Release year must be a number such as 2021.' })
    .int('Release year must be a whole number such as 2021.')
    .min(1900, 'Release year must be 1900 or later.')
    .max(LATEST_YEAR, `Release year must be ${LATEST_YEAR} or earlier.`)
    .nullable()
    .optional(),
  publicationStatus: z.enum(STATUSES, { error: `Choose a status: ${STATUSES.join(', ')}.` }).optional(),
};

export const titleInputSchema = z.object(titleFields, {
  error: 'Send the title as a JSON object.',
}) satisfies z.ZodType<TitleInput>;

export const titlePatchSchema = z.object(
  {
    ...titleFields,
    name: titleFields.name.optional(),
    format: titleFields.format.optional(),
    favorite: z.boolean({ error: 'Favorite must be true or false.' }).optional(),
    rating: z
      .number({ error: 'Rating must be a whole number from 1 to 10.' })
      .int('Rating must be a whole number from 1 to 10.')
      .min(1, 'Rating must be a whole number from 1 to 10.')
      .max(10, 'Rating must be a whole number from 1 to 10.')
      .nullable()
      .optional(),
    notes: optionalText('Notes', 10000),
    coverPageId: z.string({ error: 'Choose a page to use as the cover.' }).min(1, 'Choose a page to use as the cover.').optional(),
  },
  { error: 'Send the changes as a JSON object.' },
) satisfies z.ZodType<TitlePatch>;

export const titleQuerySchema = z.object({
  shelf: z.enum(SHELVES, { error: `shelf must be one of ${SHELVES.join(', ')}.` }).optional(),
  favorite: z.literal('1', { error: 'favorite must be 1, or left out.' }).optional(),
  format: z.enum(FORMATS, { error: 'format must be MANGA or MANHWA.' }).optional(),
  genre: z.string({ error: 'genre must be text.' }).trim().max(40, 'genre can be at most 40 characters.').optional(),
  q: z.string({ error: 'q must be text.' }).trim().max(200, 'The search text can be at most 200 characters.').optional(),
  sort: z.enum(SORTS, { error: `sort must be one of ${SORTS.join(', ')}.` }).optional(),
}) satisfies z.ZodType<TitleQuery>;

/** Chapter numbers allow decimals (12.5). They are kept to three decimal places. */
export const chapterNumberSchema = z
  .number({ error: 'Enter the chapter number, for example 12 or 12.5.' })
  .min(0, 'The chapter number cannot be negative.')
  .max(99999, 'The chapter number can be at most 99999.')
  .transform((value) => Math.round(value * 1000) / 1000);

export const chapterNameSchema = optionalText('Chapter name', 200);

export const chapterPatchSchema = z.object(
  { number: chapterNumberSchema.optional(), name: chapterNameSchema },
  { error: 'Send the changes as a JSON object.' },
) satisfies z.ZodType<ChapterPatch>;

export const progressSchema = z.object(
  {
    pageIndex: z
      .number({ error: 'pageIndex must be a whole number, starting at 0.' })
      .int('pageIndex must be a whole number, starting at 0.')
      .min(0, 'pageIndex cannot be negative.'),
    scrollRatio: z
      .number({ error: 'scrollRatio must be a number from 0 to 1.' })
      .min(0, 'scrollRatio must be a number from 0 to 1.')
      .max(1, 'scrollRatio must be a number from 0 to 1.')
      .optional(),
    completed: z.boolean({ error: 'completed must be true or false.' }).optional(),
    secondsDelta: z
      .number({ error: 'secondsDelta must be a number of seconds from 0 to 120.' })
      .min(0, 'secondsDelta must be a number of seconds from 0 to 120.')
      .max(120, 'secondsDelta must be a number of seconds from 0 to 120.')
      .optional(),
  },
  { error: 'Send the reading position as a JSON object.' },
) satisfies z.ZodType<ProgressInput>;

export type TitleInputData = z.output<typeof titleInputSchema>;
export type TitlePatchData = z.output<typeof titlePatchSchema>;
export type TitleQueryData = z.output<typeof titleQuerySchema>;
export type ChapterPatchData = z.output<typeof chapterPatchSchema>;
export type ProgressData = z.output<typeof progressSchema>;
