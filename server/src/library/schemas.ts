import { z } from 'zod';
import type { ProgressInput, TitlePatch } from '../../../shared/contract.ts';
import { SOURCE_KEYS } from '../source/index.ts';

const FORMATS = ['MANGA', 'MANHWA'] as const;
const SHELVES = ['READING', 'PLAN_TO_READ', 'COMPLETED', 'ON_HOLD', 'DROPPED'] as const;
const STATUSES = ['ONGOING', 'COMPLETED', 'HIATUS', 'UNKNOWN'] as const;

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

/** The chapter source a reader chose for a title, by its key. Left out, the source with the most chapters is used. */
export const sourceSchema = z.object({
  source: z.string({ error: 'That is not a chapter source.' }).refine((key) => SOURCE_KEYS.includes(key), { error: 'That is not a chapter source.' }).optional(),
});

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
    ...sourceSchema.shape,
  },
  { error: 'Send the changes as a JSON object.' },
) satisfies z.ZodType<TitlePatch>;

export const progressSchema = z.object(
  {
    pageIndex: z
      .number({ error: 'pageIndex must be a whole number, starting at 0.' })
      .int('pageIndex must be a whole number, starting at 0.')
      .min(0, 'pageIndex cannot be negative.')
      .max(100_000, 'pageIndex can be at most 100000.'),
    pageCount: z
      .number({ error: 'pageCount must be a whole number, 1 or more.' })
      .int('pageCount must be a whole number, 1 or more.')
      .min(1, 'pageCount must be a whole number, 1 or more.')
      .max(100_000, 'pageCount can be at most 100000.')
      .optional(),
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

export type TitlePatchData = z.output<typeof titlePatchSchema>;
export type ProgressData = z.output<typeof progressSchema>;
