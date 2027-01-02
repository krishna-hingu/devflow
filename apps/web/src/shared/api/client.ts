import { ApiErrorResponseSchema, type ErrorCode } from '@devflow/contracts';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: ErrorCode | 'NETWORK_ERROR';
  public readonly requestId?: string;

  constructor(
    status: number,
    code: ErrorCode | 'NETWORK_ERROR',
    message: string,
    requestId?: string,
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    if (requestId !== undefined) {
      this.requestId = requestId;
    }
  }
}

export interface ApiFetchOptions extends RequestInit {
  timeoutMs?: number;
}

const API_BASE = (import.meta.env['VITE_API_BASE_URL'] as string | undefined) ?? '/api/v1';

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { timeoutMs = 10_000, headers, ...rest } = options;
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);

  const url = path.startsWith('/health') ? path : `${API_BASE}${path}`;

  try {
    const response = await fetch(url, {
      ...rest,
      credentials: 'include',
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...(rest.body ? { 'Content-Type': 'application/json' } : {}),
        'X-Request-Id': crypto.randomUUID(),
        ...headers,
      },
    });

    if (!response.ok) {
      let body: unknown = null;
      try {
        body = await response.json();
      } catch {
        // Ignore invalid error body
      }
      const parsed = ApiErrorResponseSchema.safeParse(body);
      if (parsed.success) {
        throw new ApiClientError(
          response.status,
          parsed.data.error.code,
          parsed.data.error.message,
          parsed.data.error.requestId,
        );
      }
      throw new ApiClientError(
        response.status,
        'INTERNAL_ERROR',
        `Request failed with status ${response.status}.`,
        response.headers.get('x-request-id') ?? undefined,
      );
    }

    return (await response.json()) as T;
  } catch (err) {
    if (err instanceof ApiClientError) {
      throw err;
    }
    throw new ApiClientError(
      0,
      'NETWORK_ERROR',
      err instanceof Error && err.name === 'AbortError'
        ? 'The request timed out. Please try again.'
        : 'Unable to reach the API server.',
    );
  } finally {
    window.clearTimeout(timeout);
  }
}
