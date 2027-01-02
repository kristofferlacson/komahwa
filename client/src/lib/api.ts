import type {
  ApiErrorBody,
  ApiErrorCode,
  CatalogAddInput,
  CatalogChaptersResponse,
  CatalogHomeResponse,
  CatalogListResponse,
  CatalogQuery,
  CatalogTitleResponse,
  ChapterResponse,
  MatureLevel,
  ProgressInput,
  SampleResponse,
  TitleListResponse,
  TitlePatch,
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

const OFFLINE_MESSAGE = 'Komahwa could not reach the server. Check your connection and try again.';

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

export const api = {
  // The public catalogue. These work without an account.
  // `mature` is how far past general titles the reader chose to go, wherever one is taken.
  catalogHome: (mature?: MatureLevel) => request<CatalogHomeResponse>(`/api/catalog/home${queryString({ mature })}`),
  catalogTitles: (query: CatalogQuery = {}) => request<CatalogListResponse>(`/api/catalog/titles${queryString(query)}`),
  catalogTitle: (id: number, mature?: MatureLevel) => request<CatalogTitleResponse>(`/api/catalog/titles/${id}${queryString({ mature })}`),
  // `source` is the chapter source the reader chose for the title, wherever one is taken.
  catalogChapters: (id: number, source?: string, mature?: MatureLevel) =>
    request<CatalogChaptersResponse>(`/api/catalog/titles/${id}/chapters${queryString({ source, mature })}`),
  // One chapter read without an account. Both parts come straight from the page address; the server checks them.
  catalogChapter: (id: string, number: string, source?: string, mature?: MatureLevel) =>
    request<ChapterResponse>(`/api/catalog/titles/${encodeURIComponent(id)}/chapters/${encodeURIComponent(number)}${queryString({ source, mature })}`),
  addFromCatalog: (catalogId: number, source?: string) =>
    request<TitleResponse>('/api/titles/from-catalog', { method: 'POST', json: { catalogId, source } satisfies CatalogAddInput }),

  titles: () => request<TitleListResponse>('/api/titles'),
  title: (id: string) => request<TitleResponse>(`/api/titles/${id}`),
  patchTitle: (id: string, patch: TitlePatch) => request<TitleResponse>(`/api/titles/${id}`, { method: 'PATCH', json: patch }),
  deleteTitle: (id: string) => request<void>(`/api/titles/${id}`, { method: 'DELETE' }),

  chapter: (id: string) => request<ChapterResponse>(`/api/chapters/${id}`),
  deleteChapter: (id: string) => request<void>(`/api/chapters/${id}`, { method: 'DELETE' }),
  saveProgress: (chapterId: string, input: ProgressInput, keepalive = false) =>
    request<{ ok: true }>(`/api/chapters/${chapterId}/progress`, { method: 'PUT', json: input, keepalive }),

  loadSample: () => request<SampleResponse>('/api/sample', { method: 'POST' }),
  removeSample: () => request<SampleResponse>('/api/sample', { method: 'DELETE' }),
};

/** The sentence to show a person for any thrown value. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return 'Something unexpected went wrong. Try again.';
}
