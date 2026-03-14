const API_BASE = 'http://localhost:3000/api/v1';

let csrfToken: string | null = null;

export function clearCsrfCache(): void {
  csrfToken = null;
}

async function getCsrfToken(): Promise<string> {
  if (csrfToken) return csrfToken;
  const res = await fetch(`${API_BASE}/csrf-token`, { credentials: 'include' });
  const data = await res.json() as { csrfToken: string };
  csrfToken = data.csrfToken;
  return csrfToken!;
}

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const method = (init.method ?? 'GET').toUpperCase();
  const unsafeMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string>),
  };

  if (unsafeMethods.has(method)) {
    headers['X-CSRF-Token'] = await getCsrfToken();
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: 'include',
    headers,
  });

  if (res.status === 401 || res.status === 403) {
    csrfToken = null;
  }

  return res;
}
