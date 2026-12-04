const BASE = 'https://api.github.com';

export interface RateLimit {
  remaining: number;
  limit: number;
  reset: number; // unix timestamp
}

export interface GithubError {
  status: number;
  message: string;
  kind: 'not_found' | 'unauthorized' | 'rate_limited' | 'empty_repo' | 'unknown';
}

function getToken(): string | null {
  try {
    return sessionStorage.getItem('sexton_token');
  } catch {
    return null;
  }
}

export function saveToken(token: string): void {
  try {
    sessionStorage.setItem('sexton_token', token);
  } catch {
    // sessionStorage unavailable
  }
}

export function clearToken(): void {
  try {
    sessionStorage.removeItem('sexton_token');
  } catch {
    // ignore
  }
}

export function hasToken(): boolean {
  return Boolean(getToken());
}

/** Shared rate-limit state updated on every response */
let _rateLimit: RateLimit = { remaining: 60, limit: 60, reset: 0 };

export function getRateLimit(): RateLimit {
  return { ..._rateLimit };
}

function parseRateLimit(headers: Headers): void {
  const remaining = headers.get('x-ratelimit-remaining');
  const limit = headers.get('x-ratelimit-limit');
  const reset = headers.get('x-ratelimit-reset');
  if (remaining !== null) _rateLimit.remaining = parseInt(remaining, 10);
  if (limit !== null) _rateLimit.limit = parseInt(limit, 10);
  if (reset !== null) _rateLimit.reset = parseInt(reset, 10);
}

export async function ghFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE}${path}`, { ...init, headers });
  parseRateLimit(res.headers);

  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { message?: string };
    const msg = body.message ?? res.statusText;

    if (res.status === 404) {
      const err: GithubError = { status: 404, message: 'Repository not found.', kind: 'not_found' };
      throw err;
    }
    if (res.status === 401 || res.status === 403) {
      if (_rateLimit.remaining === 0) {
        const err: GithubError = {
          status: res.status,
          message: 'Out of API calls. Add a token to continue.',
          kind: 'rate_limited',
        };
        throw err;
      }
      const err: GithubError = {
        status: res.status,
        message: token
          ? 'Token rejected. Check it has Contents and Pull requests read access.'
          : 'Private repository. Add a token to load it.',
        kind: 'unauthorized',
      };
      throw err;
    }
    if (res.status === 429) {
      const err: GithubError = {
        status: 429,
        message: 'Out of API calls. Add a token to continue.',
        kind: 'rate_limited',
      };
      throw err;
    }

    const err: GithubError = { status: res.status, message: msg, kind: 'unknown' };
    throw err;
  }

  return res.json() as Promise<T>;
}

/** Concurrency-limited batch fetch */
export async function batchFetch<T>(
  paths: string[],
  concurrency = 5
): Promise<T[]> {
  const results: T[] = [];
  for (let i = 0; i < paths.length; i += concurrency) {
    const slice = paths.slice(i, i + concurrency);
    const batch = await Promise.all(slice.map((p) => ghFetch<T>(p)));
    results.push(...batch);
  }
  return results;
}
