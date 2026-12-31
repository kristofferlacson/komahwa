import type { z } from 'zod';
import { ApiError } from './errors.ts';

/**
 * Checks a request body or query against a schema. On failure it throws a VALIDATION error whose
 * `fields` map each offending field to its first message. Nested fields use a dotted path
 * ("newTitle.name"); list positions are left out ("genres", not "genres.2").
 */
export function parse<Schema extends z.ZodType>(schema: Schema, input: unknown): z.output<Schema> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;

  const fields: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const field = issue.path.filter((part) => typeof part === 'string').join('.') || 'body';
    fields[field] ??= issue.message;
  }
  const messages = Object.values(fields);
  const message =
    messages.length === 1 && messages[0] ? messages[0] : `${messages.length} fields need attention. Fix them and try again.`;
  throw new ApiError('VALIDATION', message, fields);
}
