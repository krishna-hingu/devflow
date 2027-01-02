import { ApiErrorResponseSchema, type CsrfResponse, type ErrorCode } from '@devflow/contracts';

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
const STATE_CHANGING = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

// Kept in memory only — never stored in localStorage or sessionStorage
let inMemoryCsrfToken: string | null = null;

export function setCsrfToken(token: string | null): void {
  inMemoryCsrfToken = token;
}

async function ensureCsrfToken(): Promise<string> {
  if (inMemoryCsrfToken) {
    return inMemoryCsrfToken;
  }
  const res = await fetch(`${API_BASE}/auth/csrf`, {
    method: 'GET',
    credentials: 'include',
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new ApiClientError(res.status, 'INTERNAL_ERROR', 'Unable to initialize CSRF protection.');
  }
  const body = (await res.json()) as CsrfResponse;
  inMemoryCsrfToken = body.data.csrfToken;
  return inMemoryCsrfToken;
}

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { timeoutMs = 10_000, headers, method = 'GET', ...rest } = options;
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);

  const upperMethod = method.toUpperCase();
  const url = path.startsWith('/health') ? path : `${API_BASE}${path}`;

  try {
    const csrfHeader: Record<string, string> = {};
    if (!path.startsWith('/health') && STATE_CHANGING.has(upperMethod)) {
      csrfHeader['X-CSRF-Token'] = await ensureCsrfToken();
    }

    const response = await fetch(url, {
      ...rest,
      method: upperMethod,
      credentials: 'include',
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...(rest.body ? { 'Content-Type': 'application/json' } : {}),
        'X-Request-Id': crypto.randomUUID(),
        ...csrfHeader,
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
