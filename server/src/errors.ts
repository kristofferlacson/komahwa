import type { ErrorRequestHandler, RequestHandler } from 'express';
import type { ApiErrorBody, ApiErrorCode } from '../../shared/contract.ts';

const STATUS: Record<ApiErrorCode, number> = {
  UNAUTHENTICATED: 401,
  NOT_FOUND: 404,
  MATURE_HIDDEN: 403,
  VALIDATION: 400,
  CONFLICT: 409,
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

/** Turns errors raised by the HTTP layer itself (body parsing) into contract errors. */
function fromHttpLayer(error: unknown): ApiError | null {
  const type = (error as { type?: unknown } | null)?.type;
  if (type === 'entity.parse.failed') return new ApiError('VALIDATION', 'The request body is not valid JSON. Fix it and send it again.');
  if (type === 'entity.too.large') return new ApiError('VALIDATION', 'The request body is too large. Send less data.');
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
