import { z } from 'zod';
import type { ImportCommit, ImportPatch } from '../../../shared/contract.ts';
import { chapterNameSchema, chapterNumberSchema, titleInputSchema } from '../library/schemas.ts';

const pageIdList = (label: string) =>
  z
    .array(z.string({ error: `${label} must be a list of page ids.` }).min(1, `${label} must be a list of page ids.`), {
      error: `${label} must be a list of page ids.`,
    })
    .optional();

export const importPatchSchema = z.object(
  { order: pageIdList('order'), removePageIds: pageIdList('removePageIds') },
  { error: 'Send the changes as a JSON object.' },
) satisfies z.ZodType<ImportPatch>;

export const importCommitSchema = z
  .object(
    {
      titleId: z.string({ error: 'titleId must be the id of one of your titles.' }).min(1, 'titleId must be the id of one of your titles.').optional(),
      newTitle: titleInputSchema.optional(),
      chapterNumber: chapterNumberSchema,
      chapterName: chapterNameSchema,
      coverPageId: z.string({ error: 'coverPageId must be the id of a page in this import.' }).min(1, 'coverPageId must be the id of a page in this import.').optional(),
    },
    { error: 'Send the chapter details as a JSON object.' },
  )
  .superRefine((value, context) => {
    if (value.titleId && value.newTitle) {
      context.addIssue({ code: 'custom', path: ['titleId'], message: 'Add the chapter to an existing title or create a new one, not both.' });
    } else if (!value.titleId && !value.newTitle) {
      context.addIssue({ code: 'custom', path: ['titleId'], message: 'Choose the title this chapter belongs to, or enter the details of a new one.' });
    }
  }) satisfies z.ZodType<ImportCommit>;

export type ImportPatchData = z.output<typeof importPatchSchema>;
export type ImportCommitData = z.output<typeof importCommitSchema>;
