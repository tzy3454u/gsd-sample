import { apiFetch, clearCsrfCache } from './client';

export interface User { id: number; username: string; }
export interface ApiError { error: { code: string; message: string; details?: Record<string, string[]> } }
export interface Session { id: string; createdAt: number; lastAccessedAt: number; current: boolean; }

export const authApi = {
  register: async (username: string, password: string): Promise<User> => {
    const res = await apiFetch('/auth/register', {
      method: 'POST', body: JSON.stringify({ username, password }),
    });
    if (!res.ok) throw await res.json() as ApiError;
    clearCsrfCache(); // セッション再生成後、古いCSRFトークンが無効になる
    return res.json() as Promise<User>;
  },
  login: async (username: string, password: string): Promise<User> => {
    const res = await apiFetch('/auth/login', {
      method: 'POST', body: JSON.stringify({ username, password }),
    });
    if (!res.ok) throw await res.json() as ApiError;
    clearCsrfCache(); // セッション再生成後、古いCSRFトークンが無効になる
    return res.json() as Promise<User>;
  },
  logout: async (): Promise<void> => {
    await apiFetch('/auth/logout', { method: 'POST' });
    clearCsrfCache();
  },
  me: async (): Promise<User | null> => {
    const res = await apiFetch('/auth/me');
    if (res.status === 401) return null;
    if (!res.ok) throw new Error('Failed to fetch user');
    return res.json() as Promise<User>;
  },
  sessions: async (): Promise<Session[]> => {
    const res = await apiFetch('/auth/sessions');
    if (!res.ok) throw new Error('Failed to fetch sessions');
    const data = await res.json() as { sessions: Session[] };
    return data.sessions;
  },
  revokeSession: async (sessionId: string): Promise<void> => {
    const res = await apiFetch(`/auth/sessions/${sessionId}/revoke`, { method: 'POST' });
    if (!res.ok) throw await res.json() as ApiError;
  },
};
