import { describe, it, expect, beforeEach } from 'bun:test';
import { createTestApp } from './helpers/app';
import authRoutes from '../src/routes/auth';

// テスト用DBクリーンアップ（実際のDB使用のため各テスト後にusersをリセット）
import { db } from '../src/db/client';
import { users } from '../src/db/schema';

// ユニークなユーザー名を生成するヘルパー
let counter = 0;
function uniqueUsername(): string {
  counter++;
  return `testuser${Date.now()}${counter}`;
}

/**
 * set-cookieヘッダーから最後のセッションcookie値を取得する。
 * セッションローテーション後は2つのset-cookieが返るため、最後の値を使う。
 */
function extractLastSessionCookie(res: Response): string | null {
  const setCookieHeader = res.headers.get('set-cookie');
  if (!setCookieHeader) return null;
  // 複数のset-cookieは ", session=" で連結されている
  // 最後の "session=..." エントリを取得する
  const parts = setCookieHeader.split(', session=');
  const lastPart = parts[parts.length - 1];
  if (parts.length > 1) {
    return 'session=' + lastPart.split(';')[0];
  }
  return lastPart.split(';')[0];
}

// CSRFトークンとCookieを取得するヘルパー
async function getCsrfToken(app: ReturnType<typeof createTestApp>): Promise<{ csrfToken: string; cookie: string }> {
  const getRes = await app.fetch(new Request('http://localhost/api/v1/health'));
  const cookieValue = extractLastSessionCookie(getRes) ?? '';

  const tokenRes = await app.fetch(new Request('http://localhost/api/v1/csrf-token', {
    headers: { cookie: cookieValue },
  }));
  const finalCookie = extractLastSessionCookie(tokenRes) ?? cookieValue;
  const { csrfToken } = await tokenRes.json() as { csrfToken: string };
  return { csrfToken, cookie: finalCookie };
}

// 登録リクエストを送信するヘルパー
async function registerUser(
  app: ReturnType<typeof createTestApp>,
  username: string,
  password: string,
): Promise<{ res: Response; cookie: string }> {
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
  // セッションローテーション後は2つのset-cookieが返るため、最後の値（新しいセッション）を使う
  const newCookie = extractLastSessionCookie(res) ?? cookie;
  return { res, cookie: newCookie };
}

// ログインリクエストを送信するヘルパー
async function loginUser(
  app: ReturnType<typeof createTestApp>,
  username: string,
  password: string,
  existingCookie?: string,
): Promise<{ res: Response; cookie: string }> {
  let csrfToken: string;
  let cookie: string;
  if (existingCookie) {
    const tokenRes = await app.fetch(new Request('http://localhost/api/v1/csrf-token', {
      headers: { cookie: existingCookie },
    }));
    const body = await tokenRes.json() as { csrfToken: string };
    csrfToken = body.csrfToken;
    const newCookie = extractLastSessionCookie(tokenRes);
    cookie = newCookie ?? existingCookie;
  } else {
    ({ csrfToken, cookie } = await getCsrfToken(app));
  }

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
  return { res, cookie: newCookie };
}

describe('Auth API (AUTH-01/02/03)', () => {
  let app: ReturnType<typeof createTestApp>;

  beforeEach(async () => {
    app = createTestApp({
      addRoutes: (a) => {
        a.route('/api/v1/auth', authRoutes);
      },
    });
    // テスト間のデータ干渉を防ぐためusersテーブルをクリア
    await db.delete(users);
  });

  describe('POST /api/v1/auth/register', () => {
    it('creates user with valid credentials and returns 201 with Set-Cookie', async () => {
      const username = uniqueUsername();
      const { res } = await registerUser(app, username, 'Password1');
      expect(res.status).toBe(201);
      const body = await res.json() as { id: number; username: string };
      expect(body.username).toBe(username);
      expect(body.id).toBeNumber();
      expect(res.headers.get('set-cookie')).toBeTruthy();
    });

    it('returns 400 VALIDATION_ERROR for invalid username (too short)', async () => {
      const { res } = await registerUser(app, 'ab', 'Password1');
      expect(res.status).toBe(400);
      const body = await res.json() as { error: { code: string; details: Record<string, string[]> } };
      expect(body.error.code).toBe('VALIDATION_ERROR');
      expect(body.error.details.username).toBeDefined();
    });

    it('returns 400 VALIDATION_ERROR for invalid username (starts with number)', async () => {
      const { res } = await registerUser(app, '1username', 'Password1');
      expect(res.status).toBe(400);
      const body = await res.json() as { error: { code: string; details: Record<string, string[]> } };
      expect(body.error.code).toBe('VALIDATION_ERROR');
      expect(body.error.details.username).toBeDefined();
    });

    it('returns 400 VALIDATION_ERROR for invalid password (too short)', async () => {
      const username = uniqueUsername();
      const { res } = await registerUser(app, username, 'Pass1');
      expect(res.status).toBe(400);
      const body = await res.json() as { error: { code: string; details: Record<string, string[]> } };
      expect(body.error.code).toBe('VALIDATION_ERROR');
      expect(body.error.details.password).toBeDefined();
    });

    it('returns 400 VALIDATION_ERROR for invalid password (no digits)', async () => {
      const username = uniqueUsername();
      const { res } = await registerUser(app, username, 'PasswordOnly');
      expect(res.status).toBe(400);
      const body = await res.json() as { error: { code: string; details: Record<string, string[]> } };
      expect(body.error.code).toBe('VALIDATION_ERROR');
      expect(body.error.details.password).toBeDefined();
    });

    it('returns 400 REGISTRATION_FAILED for duplicate username', async () => {
      const username = uniqueUsername();
      await registerUser(app, username, 'Password1');
      const { res } = await registerUser(app, username, 'Password1');
      expect(res.status).toBe(400);
      const body = await res.json() as { error: { code: string } };
      expect(body.error.code).toBe('REGISTRATION_FAILED');
    });

    it('auto-login after registration (session cookie set)', async () => {
      const username = uniqueUsername();
      const { res, cookie } = await registerUser(app, username, 'Password1');
      expect(res.status).toBe(201);
      expect(cookie).toBeTruthy();

      // セッションが有効であることを確認（/meで確認）
      const meRes = await app.fetch(new Request('http://localhost/api/v1/auth/me', {
        headers: { cookie },
      }));
      expect(meRes.status).toBe(200);
    });
  });

  describe('POST /api/v1/auth/login', () => {
    it('returns 200 with Set-Cookie for valid credentials', async () => {
      const username = uniqueUsername();
      await registerUser(app, username, 'Password1');
      const { res } = await loginUser(app, username, 'Password1');
      expect(res.status).toBe(200);
      const body = await res.json() as { id: number; username: string };
      expect(body.username).toBe(username);
      expect(res.headers.get('set-cookie')).toBeTruthy();
    });

    it('returns 401 AUTH_FAILED for non-existent user', async () => {
      const { res } = await loginUser(app, 'nonexistentuser999', 'Password1');
      expect(res.status).toBe(401);
      const body = await res.json() as { error: { code: string; message: string } };
      expect(body.error.code).toBe('AUTH_FAILED');
      expect(body.error.message).toContain('ユーザーが見つかりません');
    });

    it('returns 401 AUTH_FAILED for wrong password', async () => {
      const username = uniqueUsername();
      await registerUser(app, username, 'Password1');
      const { res } = await loginUser(app, username, 'WrongPass1');
      expect(res.status).toBe(401);
      const body = await res.json() as { error: { code: string; message: string } };
      expect(body.error.code).toBe('AUTH_FAILED');
      expect(body.error.message).toContain('パスワードが違います');
    });

    it('regenerates session on login (new cookie value)', async () => {
      const username = uniqueUsername();
      await registerUser(app, username, 'Password1');
      const { res: loginRes } = await loginUser(app, username, 'Password1');
      expect(loginRes.status).toBe(200);
      const loginCookie = extractLastSessionCookie(loginRes);
      // ログイン後に新しいCookieが発行される
      expect(loginCookie).toBeTruthy();
    });
  });

  describe('POST /api/v1/auth/logout', () => {
    it('invalidates session and returns 200', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');

      const { csrfToken, cookie: newCookie } = await (async () => {
        const tokenRes = await app.fetch(new Request('http://localhost/api/v1/csrf-token', {
          headers: { cookie },
        }));
        const body = await tokenRes.json() as { csrfToken: string };
        const c = extractLastSessionCookie(tokenRes) ?? cookie;
        return { csrfToken: body.csrfToken, cookie: c };
      })();

      const res = await app.fetch(new Request('http://localhost/api/v1/auth/logout', {
        method: 'POST',
        headers: {
          cookie: newCookie,
          'X-CSRF-Token': csrfToken,
        },
      }));
      expect(res.status).toBe(200);
    });

    it('returns 401 for unauthenticated request', async () => {
      const { csrfToken, cookie } = await getCsrfToken(app);
      const res = await app.fetch(new Request('http://localhost/api/v1/auth/logout', {
        method: 'POST',
        headers: {
          cookie,
          'X-CSRF-Token': csrfToken,
        },
      }));
      expect(res.status).toBe(401);
    });

    it('subsequent requests return 401 after logout', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');

      // CSRFトークンを取得
      const tokenRes = await app.fetch(new Request('http://localhost/api/v1/csrf-token', {
        headers: { cookie },
      }));
      const { csrfToken } = await tokenRes.json() as { csrfToken: string };
      const sessionCookie = extractLastSessionCookie(tokenRes) ?? cookie;

      // ログアウト
      await app.fetch(new Request('http://localhost/api/v1/auth/logout', {
        method: 'POST',
        headers: {
          cookie: sessionCookie,
          'X-CSRF-Token': csrfToken,
        },
      }));

      // ログアウト後に/meにアクセス → 401
      const meRes = await app.fetch(new Request('http://localhost/api/v1/auth/me', {
        headers: { cookie: sessionCookie },
      }));
      expect(meRes.status).toBe(401);
    });
  });

  describe('GET /api/v1/auth/me', () => {
    it('returns 200 with user info when authenticated', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const meRes = await app.fetch(new Request('http://localhost/api/v1/auth/me', {
        headers: { cookie },
      }));
      expect(meRes.status).toBe(200);
      const body = await meRes.json() as { id: number; username: string };
      expect(body.username).toBe(username);
      expect(body.id).toBeNumber();
    });

    it('returns 401 when not authenticated', async () => {
      const meRes = await app.fetch(new Request('http://localhost/api/v1/auth/me'));
      expect(meRes.status).toBe(401);
    });
  });
});
