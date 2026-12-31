import type {
  ApiErrorBody,
  ApiErrorCode,
  CatalogAddInput,
  CatalogHomeResponse,
  CatalogLinkResponse,
  CatalogListResponse,
  CatalogQuery,
  CatalogTitleResponse,
  ChapterPatch,
  ChapterResponse,
  ChapterSummary,
  ConfigResponse,
  HomeResponse,
  ImportCommit,
  ImportCommitResponse,
  ImportPatch,
  ImportResponse,
  ProgressInput,
  SampleResponse,
  TitleInput,
  TitleListResponse,
  TitlePatch,
  TitleQuery,
  TitleResponse,
} from '@shared/contract.ts';

/** An error the server described. `message` is already written for the reader. */
export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  readonly fields: Record<string, string>;

  constructor(status: number, code: ApiErrorCode, message: string, fields?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields ?? {};
  }
}

const OFFLINE_MESSAGE = 'PANEL could not reach the server. Check your connection and try again.';

function isErrorBody(value: unknown): value is ApiErrorBody {
  if (typeof value !== 'object' || value === null) return false;
  const error = (value as { error?: unknown }).error;
  return typeof error === 'object' && error !== null && typeof (error as { message?: unknown }).message === 'string';
}

async function toApiError(response: Response): Promise<ApiError> {
  const body: unknown = await response.json().catch(() => null);
  if (isErrorBody(body)) {
    return new ApiError(response.status, body.error.code, body.error.message, body.error.fields);
  }
  const code: ApiErrorCode = response.status === 401 ? 'UNAUTHENTICATED' : response.status === 404 ? 'NOT_FOUND' : 'INTERNAL';
  return new ApiError(response.status, code, 'Something went wrong on the server. Try again in a moment.');
}

async function request<T>(path: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, headers, ...rest } = init ?? {};
  let response: Response;
  try {
    response = await fetch(path, {
      credentials: 'include',
      ...rest,
      headers: json === undefined ? headers : { 'Content-Type': 'application/json', ...headers },
      body: json === undefined ? rest.body : JSON.stringify(json),
    });
  } catch {
    throw new ApiError(0, 'INTERNAL', OFFLINE_MESSAGE);
  }
  if (!response.ok) throw await toApiError(response);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

function queryString(query: object): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (typeof value === 'string' && value !== '') params.set(key, value);
  }
  const text = params.toString();
  return text ? `?${text}` : '';
}

export interface UploadHandle {
  promise: Promise<ImportResponse>;
  abort: () => void;
}

/**
 * Uploads files for a new import. fetch cannot report upload progress, so this one call uses XHR.
 * `onProgress` receives 0-1 for the bytes sent so far.
 */
function uploadImport(files: File[], onProgress: (fraction: number) => void): UploadHandle {
  const xhr = new XMLHttpRequest();
  const promise = new Promise<ImportResponse>((resolve, reject) => {
    const form = new FormData();
    for (const file of files) form.append('files', file, file.name);

    xhr.open('POST', '/api/imports');
    xhr.withCredentials = true;
    xhr.responseType = 'text';
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) onProgress(event.loaded / event.total);
    };
    xhr.onerror = () => reject(new ApiError(0, 'INTERNAL', OFFLINE_MESSAGE));
    xhr.onabort = () => reject(new DOMException('Upload cancelled', 'AbortError'));
    xhr.onload = () => {
      let body: unknown = null;
      try {
        body = JSON.parse(xhr.responseText);
      } catch {
        body = null;
      }
      if (xhr.status >= 200 && xhr.status < 300 && body) {
        resolve(body as ImportResponse);
      } else if (isErrorBody(body)) {
        reject(new ApiError(xhr.status, body.error.code, body.error.message, body.error.fields));
      } else if (xhr.status === 413) {
        reject(new ApiError(413, 'FILE_TOO_LARGE', 'That file is larger than the server accepts. Split it into smaller chapters and try again.'));
      } else {
        reject(new ApiError(xhr.status, 'INTERNAL', 'The upload failed on the server. Try again in a moment.'));
      }
    };
    xhr.send(form);
  });
  return { promise, abort: () => xhr.abort() };
}

export const api = {
  config: () => request<ConfigResponse>('/api/config'),
  home: () => request<HomeResponse>('/api/home'),

  // The public catalogue. These three work without an account.
  catalogHome: () => request<CatalogHomeResponse>('/api/catalog/home'),
  catalogTitles: (query: CatalogQuery = {}) => request<CatalogListResponse>(`/api/catalog/titles${queryString(query)}`),
  catalogTitle: (id: number) => request<CatalogTitleResponse>(`/api/catalog/titles/${id}`),
  // The reader's own copy of a catalogue title.
  catalogLink: (catalogId: number) => request<CatalogLinkResponse>(`/api/titles/by-catalog/${catalogId}`),
  addFromCatalog: (catalogId: number) =>
    request<TitleResponse>('/api/titles/from-catalog', { method: 'POST', json: { catalogId } satisfies CatalogAddInput }),

  titles: (query: TitleQuery = {}) => request<TitleListResponse>(`/api/titles${queryString(query)}`),
  title: (id: string) => request<TitleResponse>(`/api/titles/${id}`),
  createTitle: (input: TitleInput) => request<TitleResponse>('/api/titles', { method: 'POST', json: input }),
  patchTitle: (id: string, patch: TitlePatch) => request<TitleResponse>(`/api/titles/${id}`, { method: 'PATCH', json: patch }),
  deleteTitle: (id: string) => request<void>(`/api/titles/${id}`, { method: 'DELETE' }),

  chapter: (id: string) => request<ChapterResponse>(`/api/chapters/${id}`),
  patchChapter: (id: string, patch: ChapterPatch) =>
    request<{ chapter: ChapterSummary }>(`/api/chapters/${id}`, { method: 'PATCH', json: patch }),
  deleteChapter: (id: string) => request<void>(`/api/chapters/${id}`, { method: 'DELETE' }),
  saveProgress: (chapterId: string, input: ProgressInput, keepalive = false) =>
    request<{ ok: true }>(`/api/chapters/${chapterId}/progress`, { method: 'PUT', json: input, keepalive }),

  uploadImport,
  importState: (id: string) => request<ImportResponse>(`/api/imports/${id}`),
  patchImport: (id: string, patch: ImportPatch) => request<ImportResponse>(`/api/imports/${id}`, { method: 'PATCH', json: patch }),
  commitImport: (id: string, body: ImportCommit) =>
    request<ImportCommitResponse>(`/api/imports/${id}/commit`, { method: 'POST', json: body }),
  cancelImport: (id: string) => request<void>(`/api/imports/${id}`, { method: 'DELETE' }),

  loadSample: () => request<SampleResponse>('/api/sample', { method: 'POST' }),
  removeSample: () => request<SampleResponse>('/api/sample', { method: 'DELETE' }),
};

/** The sentence to show a person for any thrown value. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return 'Something unexpected went wrong. Try again.';
}
