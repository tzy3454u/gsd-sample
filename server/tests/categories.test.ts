import { describe, it, expect, beforeEach } from 'bun:test';
import { createTestApp } from './helpers/app';
import { db } from '../src/db/client';
import { users, categories } from '../src/db/schema';
import categoryRoutes from '../src/routes/categories';
import authRoutes from '../src/routes/auth';

// ユニークなユーザー名生成
let counter = 0;
function uniqueUsername(): string {
  counter++;
  return `catuser${Date.now()}${counter}`;
}

/**
 * set-cookieヘッダーから最後のセッションcookie値を取得する。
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

// ユーザーを登録してcookieを返すヘルパー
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
  const newCookie = extractLastSessionCookie(res) ?? cookie;
  return { res, cookie: newCookie };
}

// 認証済みリクエストのCSRFトークン取得
async function getAuthCsrf(app: ReturnType<typeof createTestApp>, cookie: string): Promise<{ csrfToken: string; cookie: string }> {
  const tokenRes = await app.fetch(new Request('http://localhost/api/v1/csrf-token', {
    headers: { cookie },
  }));
  const newCookie = extractLastSessionCookie(tokenRes) ?? cookie;
  const { csrfToken } = await tokenRes.json() as { csrfToken: string };
  return { csrfToken, cookie: newCookie };
}

describe('Category API (TODO-06)', () => {
  let app: ReturnType<typeof createTestApp>;

  beforeEach(async () => {
    // テスト間のデータ干渉を防ぐためテーブルをクリア
    await db.delete(categories);
    await db.delete(users);

    app = createTestApp({
      addRoutes: (a) => {
        a.route('/api/v1/auth', authRoutes);
        a.route('/api/v1/categories', categoryRoutes);
      },
    });
  });

  describe('POST /api/v1/categories', () => {
    it('creates a category and returns 201 with category object', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken, cookie: newCookie } = await getAuthCsrf(app, cookie);

      const res = await app.fetch(new Request('http://localhost/api/v1/categories', {
        method: 'POST',
        headers: {
          cookie: newCookie,
          'X-CSRF-Token': csrfToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: 'Work', color: '#FF5733', icon: 'work' }),
      }));

      expect(res.status).toBe(201);
      const body = await res.json() as { id: number; name: string; color: string; icon: string };
      expect(body.name).toBe('Work');
      expect(body.color).toBe('#FF5733');
      expect(body.icon).toBe('work');
      expect(body.id).toBeNumber();
    });

    it('returns 409 CATEGORY_NAME_CONFLICT for duplicate name per user', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken: t1, cookie: c1 } = await getAuthCsrf(app, cookie);
      await app.fetch(new Request('http://localhost/api/v1/categories', {
        method: 'POST',
        headers: { cookie: c1, 'X-CSRF-Token': t1, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Work' }),
      }));

      const { csrfToken: t2, cookie: c2 } = await getAuthCsrf(app, c1);
      const res = await app.fetch(new Request('http://localhost/api/v1/categories', {
        method: 'POST',
        headers: { cookie: c2, 'X-CSRF-Token': t2, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Work' }),
      }));

      expect(res.status).toBe(409);
      const body = await res.json() as { error: { code: string } };
      expect(body.error.code).toBe('CATEGORY_NAME_CONFLICT');
    });

    it('returns 400 VALIDATION_ERROR for empty name', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken, cookie: newCookie } = await getAuthCsrf(app, cookie);

      const res = await app.fetch(new Request('http://localhost/api/v1/categories', {
        method: 'POST',
        headers: { cookie: newCookie, 'X-CSRF-Token': csrfToken, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: '' }),
      }));

      expect(res.status).toBe(400);
      const body = await res.json() as { error: { code: string } };
      expect(body.error.code).toBe('VALIDATION_ERROR');
    });

    it('returns 401 without authentication', async () => {
      const { csrfToken, cookie } = await getCsrfToken(app);
      const res = await app.fetch(new Request('http://localhost/api/v1/categories', {
        method: 'POST',
        headers: { cookie, 'X-CSRF-Token': csrfToken, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Work' }),
      }));
      expect(res.status).toBe(401);
    });

    it('allows same category name for different users', async () => {
      const user1 = uniqueUsername();
      const user2 = uniqueUsername();
      const { cookie: c1 } = await registerUser(app, user1, 'Password1');
      const { cookie: c2 } = await registerUser(app, user2, 'Password1');

      const { csrfToken: t1, cookie: nc1 } = await getAuthCsrf(app, c1);
      const res1 = await app.fetch(new Request('http://localhost/api/v1/categories', {
        method: 'POST',
        headers: { cookie: nc1, 'X-CSRF-Token': t1, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Work' }),
      }));
      expect(res1.status).toBe(201);

      const { csrfToken: t2, cookie: nc2 } = await getAuthCsrf(app, c2);
      const res2 = await app.fetch(new Request('http://localhost/api/v1/categories', {
        method: 'POST',
        headers: { cookie: nc2, 'X-CSRF-Token': t2, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Work' }),
      }));
      expect(res2.status).toBe(201);
    });
  });

  describe('GET /api/v1/categories', () => {
    it('returns only authenticated user\'s categories', async () => {
      const user1 = uniqueUsername();
      const user2 = uniqueUsername();
      const { cookie: c1 } = await registerUser(app, user1, 'Password1');
      const { cookie: c2 } = await registerUser(app, user2, 'Password1');

      // user1がカテゴリを作成
      const { csrfToken: t1, cookie: nc1 } = await getAuthCsrf(app, c1);
      await app.fetch(new Request('http://localhost/api/v1/categories', {
        method: 'POST',
        headers: { cookie: nc1, 'X-CSRF-Token': t1, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'User1Category' }),
      }));

      // user2がカテゴリを作成
      const { csrfToken: t2, cookie: nc2 } = await getAuthCsrf(app, c2);
      await app.fetch(new Request('http://localhost/api/v1/categories', {
        method: 'POST',
        headers: { cookie: nc2, 'X-CSRF-Token': t2, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'User2Category' }),
      }));

      // user1のカテゴリ一覧取得 → user1のカテゴリのみ返る
      const getRes = await app.fetch(new Request('http://localhost/api/v1/categories', {
        headers: { cookie: nc1 },
      }));
      expect(getRes.status).toBe(200);
      const body = await getRes.json() as { categories: Array<{ name: string }> };
      expect(body.categories).toHaveLength(1);
      expect(body.categories[0].name).toBe('User1Category');
    });

    it('returns 401 without authentication', async () => {
      const res = await app.fetch(new Request('http://localhost/api/v1/categories'));
      expect(res.status).toBe(401);
    });

    it('returns empty array when no categories', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');

      const res = await app.fetch(new Request('http://localhost/api/v1/categories', {
        headers: { cookie },
      }));
      expect(res.status).toBe(200);
      const body = await res.json() as { categories: unknown[] };
      expect(body.categories).toHaveLength(0);
    });
  });

  describe('PATCH /api/v1/categories/:id', () => {
    it('updates a category for the owner', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken: t1, cookie: nc1 } = await getAuthCsrf(app, cookie);

      const createRes = await app.fetch(new Request('http://localhost/api/v1/categories', {
        method: 'POST',
        headers: { cookie: nc1, 'X-CSRF-Token': t1, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Old Name' }),
      }));
      const created = await createRes.json() as { id: number };

      const { csrfToken: t2, cookie: nc2 } = await getAuthCsrf(app, nc1);
      const patchRes = await app.fetch(new Request(`http://localhost/api/v1/categories/${created.id}`, {
        method: 'PATCH',
        headers: { cookie: nc2, 'X-CSRF-Token': t2, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'New Name', color: '#123456' }),
      }));

      expect(patchRes.status).toBe(200);
      const body = await patchRes.json() as { name: string; color: string };
      expect(body.name).toBe('New Name');
      expect(body.color).toBe('#123456');
    });

    it('returns 403 when updating another user\'s category (IDOR)', async () => {
      const user1 = uniqueUsername();
      const user2 = uniqueUsername();
      const { cookie: c1 } = await registerUser(app, user1, 'Password1');
      const { cookie: c2 } = await registerUser(app, user2, 'Password1');

      // user1がカテゴリを作成
      const { csrfToken: t1, cookie: nc1 } = await getAuthCsrf(app, c1);
      const createRes = await app.fetch(new Request('http://localhost/api/v1/categories', {
        method: 'POST',
        headers: { cookie: nc1, 'X-CSRF-Token': t1, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'User1Category' }),
      }));
      const created = await createRes.json() as { id: number };

      // user2がuser1のカテゴリを更新しようとする → 403
      const { csrfToken: t2, cookie: nc2 } = await getAuthCsrf(app, c2);
      const patchRes = await app.fetch(new Request(`http://localhost/api/v1/categories/${created.id}`, {
        method: 'PATCH',
        headers: { cookie: nc2, 'X-CSRF-Token': t2, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Hacked' }),
      }));

      expect(patchRes.status).toBe(403);
      const body = await patchRes.json() as { error: { code: string } };
      expect(body.error.code).toBe('FORBIDDEN');
    });

    it('returns 401 without authentication', async () => {
      const { csrfToken, cookie } = await getCsrfToken(app);
      const res = await app.fetch(new Request('http://localhost/api/v1/categories/1', {
        method: 'PATCH',
        headers: { cookie, 'X-CSRF-Token': csrfToken, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Test' }),
      }));
      expect(res.status).toBe(401);
    });
  });

  describe('DELETE /api/v1/categories/:id', () => {
    it('deletes owned category and returns success message', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken: t1, cookie: nc1 } = await getAuthCsrf(app, cookie);

      const createRes = await app.fetch(new Request('http://localhost/api/v1/categories', {
        method: 'POST',
        headers: { cookie: nc1, 'X-CSRF-Token': t1, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'ToDelete' }),
      }));
      const created = await createRes.json() as { id: number };

      const { csrfToken: t2, cookie: nc2 } = await getAuthCsrf(app, nc1);
      const deleteRes = await app.fetch(new Request(`http://localhost/api/v1/categories/${created.id}`, {
        method: 'DELETE',
        headers: { cookie: nc2, 'X-CSRF-Token': t2 },
      }));

      expect(deleteRes.status).toBe(200);
      const body = await deleteRes.json() as { message: string };
      expect(body.message).toBeTruthy();
    });

    it('returns 404 for non-existent category', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken, cookie: newCookie } = await getAuthCsrf(app, cookie);

      const res = await app.fetch(new Request('http://localhost/api/v1/categories/99999', {
        method: 'DELETE',
        headers: { cookie: newCookie, 'X-CSRF-Token': csrfToken },
      }));

      expect(res.status).toBe(404);
      const body = await res.json() as { error: { code: string } };
      expect(body.error.code).toBe('NOT_FOUND');
    });

    it('returns 401 without authentication', async () => {
      const { csrfToken, cookie } = await getCsrfToken(app);
      const res = await app.fetch(new Request('http://localhost/api/v1/categories/1', {
        method: 'DELETE',
        headers: { cookie, 'X-CSRF-Token': csrfToken },
      }));
      expect(res.status).toBe(401);
    });
  });
});
