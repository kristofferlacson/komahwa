import type { ErrorRequestHandler, RequestHandler } from 'express';
import multer from 'multer';
import type { ApiErrorBody, ApiErrorCode } from '../../shared/contract.ts';
import { limits } from './env.ts';
import { formatBytes } from './lib/format.ts';

const STATUS: Record<ApiErrorCode, number> = {
  UNAUTHENTICATED: 401,
  NOT_FOUND: 404,
  VALIDATION: 400,
  CONFLICT: 409,
  FILE_TOO_LARGE: 413,
  UNSUPPORTED_FILE: 415,
  TOO_MANY_PAGES: 413,
  NO_PAGES_FOUND: 422,
  CORRUPT_FILE: 422,
  IMPORT_NOT_READY: 409,
  CATALOG_UNAVAILABLE: 503,
  INTERNAL: 500,
};

/** An error the client is meant to see. Anything else thrown becomes a generic INTERNAL answer. */
export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly fields?: Record<string, string>;

  constructor(code: ApiErrorCode, message: string, fields?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.fields = fields;
  }

  get status(): number {
    return STATUS[this.code];
  }

  toBody(): ApiErrorBody {
    return { error: { code: this.code, message: this.message, ...(this.fields && { fields: this.fields }) } };
  }
}

/** 404 for a record that does not exist or belongs to another account. The two are never told apart. */
export const notFound = (what: string) =>
  new ApiError('NOT_FOUND', `${what} was not found. It may have been deleted.`);

/** A validation error about one request field. */
export const invalidField = (field: string, message: string) => new ApiError('VALIDATION', message, { [field]: message });

function fromMulter(error: multer.MulterError): ApiError {
  switch (error.code) {
    case 'LIMIT_FILE_SIZE':
      return new ApiError(
        'FILE_TOO_LARGE',
        `That file is too large. Archives and PDFs can be up to ${formatBytes(limits.maxArchiveBytes)} and single images up to ${formatBytes(limits.maxImageBytes)}.`,
      );
    case 'LIMIT_FILE_COUNT':
      return new ApiError(
        'TOO_MANY_PAGES',
        `That is too many files for one upload. Send at most ${limits.maxFilesPerUpload} images at a time, or pack them into a CBZ or ZIP archive.`,
      );
    case 'LIMIT_UNEXPECTED_FILE':
      return invalidField('files', 'Send the files in a multipart form field named "files".');
    default:
      return new ApiError('VALIDATION', 'The upload could not be read. Try sending it again.');
  }
}

/** Turns errors raised by the HTTP layer itself (body parsing, uploads) into contract errors. */
function fromHttpLayer(error: unknown): ApiError | null {
  if (error instanceof multer.MulterError) return fromMulter(error);
  const type = (error as { type?: unknown } | null)?.type;
  if (type === 'entity.parse.failed') return new ApiError('VALIDATION', 'The request body is not valid JSON. Fix it and send it again.');
  if (type === 'entity.too.large') return new ApiError('VALIDATION', 'The request body is too large. Send less data.');
  if (error instanceof Error && /multipart|unexpected end of form/i.test(error.message)) {
    return new ApiError('VALIDATION', 'The upload was cut off or is not a valid form. Try sending it again.');
  }
  return null;
}

export const unknownRoute: RequestHandler = (req) => {
  throw new ApiError('NOT_FOUND', `There is no ${req.method} ${req.path} in this API.`);
};

/** The one place errors become responses. Details stay in the server log. */
export const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  const known = error instanceof ApiError ? error : fromHttpLayer(error);
  if (known) {
    res.status(known.status).json(known.toBody());
    return;
  }
  console.error(`[api] ${req.method} ${req.originalUrl} failed:`, error);
  const internal = new ApiError('INTERNAL', 'Something went wrong on the server. Try again in a moment.');
  res.status(internal.status).json(internal.toBody());
};
