/**
 * Session Management API Tests (AUTH-08/09)
 *
 * These tests use BunSqliteStore with an in-memory SQLite database
 * so that session.repository.ts (getUserSessions, deleteSession) works correctly.
 * MemoryStore does not have a sessions table, so it cannot be used here.
 */
import { describe, it, expect, beforeEach } from 'bun:test';
import { Hono } from 'hono';
import { sessionMiddleware } from 'hono-sessions';
import { BunSqliteStore } from 'hono-sessions/bun-sqlite-store';
import { Database } from 'bun:sqlite';
import authRoutes from '../src/routes/auth';
import { corsConfig } from '../src/middleware/cors';
import { slidingSessionMiddleware } from '../src/middleware/session';
import { csrfMiddleware } from '../src/middleware/csrf';
import { db } from '../src/db/client';
import { users } from '../src/db/schema';

// ユニークなユーザー名生成
let counter = 0;
function uniqueUsername(): string {
  counter++;
  return `sessuser${Date.now()}${counter}`;
}

/**
 * set-cookieヘッダーから最後のセッションcookie値を取得する。
 * セッションローテーション後は2つのset-cookieが返るため、最後の値を使う。
 */
function extractLastSessionCookie(res: Response): string | null {
  const setCookieHeader = res.headers.get('set-cookie');
  if (!setCookieHeader) return null;
  const parts = setCookieHeader.split(', session=');
  const lastPart = parts[parts.length - 1];
  if (parts.length > 1) {
    return 'session=' + lastPart.split(';')[0];
  }
  return lastPart.split(';')[0];
}

/**
 * BunSqliteStore を使うテスト用アプリを作成する。
 * in-memory SQLite を使用してディスクI/Oを回避しつつ sessions テーブルを動作させる。
 */
function createSessionTestApp(): { app: Hono; sessionDb: Database } {
  const sessionDb = new Database(':memory:');
  const store = new BunSqliteStore(sessionDb);

  const app = new Hono();

  const testSessionConfig = sessionMiddleware({
    store,
    encryptionKey: 'test-encryption-key-32-chars-long!!',
    expireAfterSeconds: 3600,
    autoExtendExpiration: false,
    sessionCookieName: 'session',
    cookieOptions: {
      httpOnly: true,
      secure: false,
      sameSite: 'Lax',
      path: '/',
      maxAge: 3600,
    },
  });

  app.use('/api/*', corsConfig);
  app.use('/api/*', testSessionConfig);
  app.use('/api/*', slidingSessionMiddleware);
  app.use('/api/*', csrfMiddleware);
  // テスト用DBをコンテキストに注入（route handler が getUserSessions/deleteSession で使用）
  app.use('/api/*', async (c, next) => {
    c.set('sessionDb', sessionDb);
    await next();
  });

  // CSRF トークン配布エンドポイント
  app.get('/api/v1/csrf-token', (c) => {
    const session = c.get('session');
    const csrfToken = session.get('csrfToken') as string | null;
    return c.json({ csrfToken });
  });

  app.get('/api/v1/health', (c) => c.json({ status: 'ok' }));
  app.post('/api/v1/health', (c) => c.json({ status: 'ok' }));

  app.route('/api/v1/auth', authRoutes);

  return { app, sessionDb };
}

// CSRFトークンとCookieを取得するヘルパー
async function getCsrfToken(app: Hono): Promise<{ csrfToken: string; cookie: string }> {
  const getRes = await app.fetch(new Request('http://localhost/api/v1/health'));
  const cookieValue = extractLastSessionCookie(getRes) ?? '';

  const tokenRes = await app.fetch(new Request('http://localhost/api/v1/csrf-token', {
    headers: { cookie: cookieValue },
  }));
  const finalCookie = extractLastSessionCookie(tokenRes) ?? cookieValue;
  const { csrfToken } = await tokenRes.json() as { csrfToken: string };
  return { csrfToken, cookie: finalCookie };
}

// 登録してセッションCookieを返すヘルパー
async function registerAndLogin(
  app: Hono,
  username: string,
  password: string,
): Promise<{ cookie: string; userId: number }> {
  const { csrfToken, cookie } = await getCsrfToken(app);
  const res = await app.fetch(new Request('http://localhost/api/v1/auth/register', {
    method: 'POST',
    headers: {
      cookie,
      'X-CSRF-Token': csrfToken,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ username, password }),
  }));
  const newCookie = extractLastSessionCookie(res) ?? cookie;
  const body = await res.json() as { id: number; username: string };
  return { cookie: newCookie, userId: body.id };
}

// 別セッションでログインするヘルパー
async function loginInNewSession(
  app: Hono,
  username: string,
  password: string,
): Promise<{ cookie: string }> {
  const { csrfToken, cookie } = await getCsrfToken(app);
  const res = await app.fetch(new Request('http://localhost/api/v1/auth/login', {
    method: 'POST',
    headers: {
      cookie,
      'X-CSRF-Token': csrfToken,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ username, password }),
  }));
  const newCookie = extractLastSessionCookie(res) ?? cookie;
  return { cookie: newCookie };
}

// CSRFトークンを既存セッションから取得するヘルパー
async function getCsrfFromSession(app: Hono, cookie: string): Promise<{ csrfToken: string; cookie: string }> {
  const tokenRes = await app.fetch(new Request('http://localhost/api/v1/csrf-token', {
    headers: { cookie },
  }));
  const body = await tokenRes.json() as { csrfToken: string };
  const newCookie = extractLastSessionCookie(tokenRes) ?? cookie;
  return { csrfToken: body.csrfToken, cookie: newCookie };
}

describe('Session Management API (AUTH-08/09)', () => {
  let app: Hono;
  let sessionDb: Database;

  beforeEach(async () => {
    const result = createSessionTestApp();
    app = result.app;
    sessionDb = result.sessionDb;
    // usersテーブルをクリア（テスト間のデータ干渉防止）
    await db.delete(users);
  });

  describe('GET /api/v1/auth/sessions', () => {
    it('returns session list for authenticated user', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerAndLogin(app, username, 'Password1');

      const res = await app.fetch(new Request('http://localhost/api/v1/auth/sessions', {
        headers: { cookie },
      }));

      expect(res.status).toBe(200);
      const body = await res.json() as { sessions: Array<{ id: string; createdAt: number; lastAccessedAt: number; current: boolean }> };
      expect(body.sessions).toBeArray();
      expect(body.sessions.length).toBeGreaterThanOrEqual(1);
    });

    it('includes current flag for active session', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerAndLogin(app, username, 'Password1');

      const res = await app.fetch(new Request('http://localhost/api/v1/auth/sessions', {
        headers: { cookie },
      }));

      expect(res.status).toBe(200);
      const body = await res.json() as { sessions: Array<{ id: string; createdAt: number; lastAccessedAt: number; current: boolean }> };
      const currentSessions = body.sessions.filter(s => s.current);
      expect(currentSessions.length).toBe(1);
      // 各セッションに必要なフィールドが含まれる
      const session = body.sessions[0];
      expect(session.id).toBeString();
      expect(session.createdAt).toBeNumber();
      expect(session.lastAccessedAt).toBeNumber();
      expect(typeof session.current).toBe('boolean');
    });

    it('returns 401 for unauthenticated request', async () => {
      const res = await app.fetch(new Request('http://localhost/api/v1/auth/sessions'));
      expect(res.status).toBe(401);
    });

    it('returns only own sessions, not other users', async () => {
      const username1 = uniqueUsername();
      const username2 = uniqueUsername();
      const { cookie: cookie1 } = await registerAndLogin(app, username1, 'Password1');
      await registerAndLogin(app, username2, 'Password1');

      const res = await app.fetch(new Request('http://localhost/api/v1/auth/sessions', {
        headers: { cookie: cookie1 },
      }));

      expect(res.status).toBe(200);
      const body = await res.json() as { sessions: Array<{ id: string; current: boolean }> };
      // user1のセッションのみが返される（user2のセッションは含まれない）
      expect(body.sessions.length).toBe(1);
    });
  });

  describe('POST /api/v1/auth/sessions/:id/revoke', () => {
    it('revokes specified session and returns 200', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerAndLogin(app, username, 'Password1');

      // セッション一覧を取得
      const listRes = await app.fetch(new Request('http://localhost/api/v1/auth/sessions', {
        headers: { cookie },
      }));
      const { sessions } = await listRes.json() as { sessions: Array<{ id: string; current: boolean }> };
      const sessionToRevoke = sessions[0];

      // CSRFトークン取得
      const { csrfToken, cookie: newCookie } = await getCsrfFromSession(app, cookie);

      // セッションを無効化
      const revokeRes = await app.fetch(new Request(`http://localhost/api/v1/auth/sessions/${sessionToRevoke.id}/revoke`, {
        method: 'POST',
        headers: {
          cookie: newCookie,
          'X-CSRF-Token': csrfToken,
        },
      }));

      expect(revokeRes.status).toBe(200);
      const body = await revokeRes.json() as { message: string };
      expect(body.message).toBe('セッションを無効化しました');
    });

    it('returns 403 when trying to revoke another user session', async () => {
      const username1 = uniqueUsername();
      const username2 = uniqueUsername();
      const { cookie: cookie1 } = await registerAndLogin(app, username1, 'Password1');
      const { cookie: cookie2 } = await registerAndLogin(app, username2, 'Password1');

      // user2のセッションIDを取得
      const listRes2 = await app.fetch(new Request('http://localhost/api/v1/auth/sessions', {
        headers: { cookie: cookie2 },
      }));
      const { sessions: sessions2 } = await listRes2.json() as { sessions: Array<{ id: string }> };
      const user2SessionId = sessions2[0].id;

      // user1のCSRFトークン取得
      const { csrfToken, cookie: newCookie1 } = await getCsrfFromSession(app, cookie1);

      // user1がuser2のセッションを無効化しようとする → 403
      const revokeRes = await app.fetch(new Request(`http://localhost/api/v1/auth/sessions/${user2SessionId}/revoke`, {
        method: 'POST',
        headers: {
          cookie: newCookie1,
          'X-CSRF-Token': csrfToken,
        },
      }));

      expect(revokeRes.status).toBe(403);
      const body = await revokeRes.json() as { error: { code: string } };
      expect(body.error.code).toBe('FORBIDDEN');
    });

    it('returns 404 for non-existent session id', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerAndLogin(app, username, 'Password1');

      const { csrfToken, cookie: newCookie } = await getCsrfFromSession(app, cookie);

      const revokeRes = await app.fetch(new Request('http://localhost/api/v1/auth/sessions/nonexistent-session-id/revoke', {
        method: 'POST',
        headers: {
          cookie: newCookie,
          'X-CSRF-Token': csrfToken,
        },
      }));

      expect(revokeRes.status).toBe(404);
      const body = await revokeRes.json() as { error: { code: string } };
      expect(body.error.code).toBe('NOT_FOUND');
    });

    it('returns 401 for unauthenticated request', async () => {
      const { csrfToken, cookie } = await getCsrfToken(app);
      const revokeRes = await app.fetch(new Request('http://localhost/api/v1/auth/sessions/some-session-id/revoke', {
        method: 'POST',
        headers: {
          cookie,
          'X-CSRF-Token': csrfToken,
        },
      }));
      expect(revokeRes.status).toBe(401);
    });

    it('revoked session cannot be used for subsequent requests', async () => {
      const username = uniqueUsername();
      // セッション1でログイン
      const { cookie: cookie1 } = await registerAndLogin(app, username, 'Password1');
      // セッション2でログイン（別セッション）
      const { cookie: cookie2 } = await loginInNewSession(app, username, 'Password1');

      // セッション2のセッションIDを取得
      const listRes = await app.fetch(new Request('http://localhost/api/v1/auth/sessions', {
        headers: { cookie: cookie2 },
      }));
      const { sessions } = await listRes.json() as { sessions: Array<{ id: string; current: boolean }> };
      // current: true のセッションがセッション2
      const currentSession = sessions.find(s => s.current);
      expect(currentSession).toBeDefined();

      // セッション1のCSRFトークン取得
      const { csrfToken, cookie: newCookie1 } = await getCsrfFromSession(app, cookie1);

      // セッション1からセッション2を無効化
      const revokeRes = await app.fetch(new Request(`http://localhost/api/v1/auth/sessions/${currentSession!.id}/revoke`, {
        method: 'POST',
        headers: {
          cookie: newCookie1,
          'X-CSRF-Token': csrfToken,
        },
      }));
      expect(revokeRes.status).toBe(200);

      // 無効化されたセッション2でアクセス → 401
      const meRes = await app.fetch(new Request('http://localhost/api/v1/auth/me', {
        headers: { cookie: cookie2 },
      }));
      expect(meRes.status).toBe(401);
    });
  });
});
