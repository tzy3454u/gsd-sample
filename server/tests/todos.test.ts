import { describe, it, expect, beforeEach } from 'bun:test';
import { createTestApp } from './helpers/app';
import { db } from '../src/db/client';
import { users, categories, todos } from '../src/db/schema';
import authRoutes from '../src/routes/auth';
import categoryRoutes from '../src/routes/categories';
import todoRoutes from '../src/routes/todos';

// ユニークなユーザー名生成
let counter = 0;
function uniqueUsername(): string {
  counter++;
  return `todouser${Date.now()}${counter}`;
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

// アプリを生成するヘルパー
function createApp() {
  return createTestApp({
    addRoutes: (a) => {
      a.route('/api/v1/auth', authRoutes);
      a.route('/api/v1/todos', todoRoutes);
      a.route('/api/v1/categories', categoryRoutes);
    },
  });
}

describe('Todo API', () => {
  let app: ReturnType<typeof createTestApp>;

  beforeEach(async () => {
    await db.delete(todos);
    await db.delete(categories);
    await db.delete(users);

    app = createApp();
  });

  describe('POST /api/v1/todos', () => {
    it('TODO-01: creates a todo with title and returns 201', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken, cookie: nc } = await getAuthCsrf(app, cookie);

      const res = await app.fetch(new Request('http://localhost/api/v1/todos', {
        method: 'POST',
        headers: { cookie: nc, 'X-CSRF-Token': csrfToken, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'My First Todo' }),
      }));

      expect(res.status).toBe(201);
      const body = await res.json() as { id: number; title: string; priority: string };
      expect(body.id).toBeNumber();
      expect(body.title).toBe('My First Todo');
      expect(body.priority).toBe('medium');
    });

    it('TODO-08: priority defaults to medium when not specified', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken, cookie: nc } = await getAuthCsrf(app, cookie);

      const res = await app.fetch(new Request('http://localhost/api/v1/todos', {
        method: 'POST',
        headers: { cookie: nc, 'X-CSRF-Token': csrfToken, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Todo without priority' }),
      }));

      expect(res.status).toBe(201);
      const body = await res.json() as { priority: string };
      expect(body.priority).toBe('medium');
    });

    it('TODO-08: priority=high stores high priority', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken, cookie: nc } = await getAuthCsrf(app, cookie);

      const res = await app.fetch(new Request('http://localhost/api/v1/todos', {
        method: 'POST',
        headers: { cookie: nc, 'X-CSRF-Token': csrfToken, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'High Priority Todo', priority: 'high' }),
      }));

      expect(res.status).toBe(201);
      const body = await res.json() as { priority: string };
      expect(body.priority).toBe('high');
    });

    it('TODO-07: POST with future dueAt succeeds', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken, cookie: nc } = await getAuthCsrf(app, cookie);

      const futureDueAt = new Date(Date.now() + 86400000).toISOString();
      const res = await app.fetch(new Request('http://localhost/api/v1/todos', {
        method: 'POST',
        headers: { cookie: nc, 'X-CSRF-Token': csrfToken, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Future Todo', dueAt: futureDueAt }),
      }));

      expect(res.status).toBe(201);
      const body = await res.json() as { dueAt: string };
      expect(body.dueAt).toBeTruthy();
    });

    it('TODO-07: POST with past dueAt returns 400', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken, cookie: nc } = await getAuthCsrf(app, cookie);

      const pastDueAt = new Date(Date.now() - 86400000).toISOString();
      const res = await app.fetch(new Request('http://localhost/api/v1/todos', {
        method: 'POST',
        headers: { cookie: nc, 'X-CSRF-Token': csrfToken, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Past Todo', dueAt: pastDueAt }),
      }));

      expect(res.status).toBe(400);
    });

    it('returns 400 for empty title', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken, cookie: nc } = await getAuthCsrf(app, cookie);

      const res = await app.fetch(new Request('http://localhost/api/v1/todos', {
        method: 'POST',
        headers: { cookie: nc, 'X-CSRF-Token': csrfToken, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: '' }),
      }));

      expect(res.status).toBe(400);
      const body = await res.json() as { error: { code: string } };
      expect(body.error.code).toBe('VALIDATION_ERROR');
    });

    it('returns 400 for title longer than 100 characters', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken, cookie: nc } = await getAuthCsrf(app, cookie);

      const res = await app.fetch(new Request('http://localhost/api/v1/todos', {
        method: 'POST',
        headers: { cookie: nc, 'X-CSRF-Token': csrfToken, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'a'.repeat(101) }),
      }));

      expect(res.status).toBe(400);
    });

    it('returns 400 for invalid priority', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken, cookie: nc } = await getAuthCsrf(app, cookie);

      const res = await app.fetch(new Request('http://localhost/api/v1/todos', {
        method: 'POST',
        headers: { cookie: nc, 'X-CSRF-Token': csrfToken, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Test', priority: 'urgent' }),
      }));

      expect(res.status).toBe(400);
    });

    it('returns 401 without authentication', async () => {
      const { csrfToken, cookie } = await getCsrfToken(app);
      const res = await app.fetch(new Request('http://localhost/api/v1/todos', {
        method: 'POST',
        headers: { cookie, 'X-CSRF-Token': csrfToken, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Unauthorized Todo' }),
      }));
      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/v1/todos', () => {
    it('TODO-02: returns only authenticated user\'s todos', async () => {
      const user1 = uniqueUsername();
      const user2 = uniqueUsername();
      const { cookie: c1 } = await registerUser(app, user1, 'Password1');
      const { cookie: c2 } = await registerUser(app, user2, 'Password1');

      // user1がtodoを作成
      const { csrfToken: t1, cookie: nc1 } = await getAuthCsrf(app, c1);
      await app.fetch(new Request('http://localhost/api/v1/todos', {
        method: 'POST',
        headers: { cookie: nc1, 'X-CSRF-Token': t1, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'User1 Todo' }),
      }));

      // user2がtodoを作成
      const { csrfToken: t2, cookie: nc2 } = await getAuthCsrf(app, c2);
      await app.fetch(new Request('http://localhost/api/v1/todos', {
        method: 'POST',
        headers: { cookie: nc2, 'X-CSRF-Token': t2, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'User2 Todo' }),
      }));

      // user1のtodo一覧 → user1のtodoのみ返る
      const listRes = await app.fetch(new Request('http://localhost/api/v1/todos', {
        headers: { cookie: nc1 },
      }));
      expect(listRes.status).toBe(200);
      const body = await listRes.json() as { todos: Array<{ title: string }> };
      expect(body.todos).toHaveLength(1);
      expect(body.todos[0].title).toBe('User1 Todo');
    });

    it('returns 401 without authentication', async () => {
      const res = await app.fetch(new Request('http://localhost/api/v1/todos'));
      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/v1/todos/:id', () => {
    it('returns todo with expanded category object', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken: t1, cookie: nc1 } = await getAuthCsrf(app, cookie);

      // カテゴリ作成
      const catRes = await app.fetch(new Request('http://localhost/api/v1/categories', {
        method: 'POST',
        headers: { cookie: nc1, 'X-CSRF-Token': t1, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Work', color: '#FF5733' }),
      }));
      const cat = await catRes.json() as { id: number };

      // todo作成（カテゴリ付き）
      const { csrfToken: t2, cookie: nc2 } = await getAuthCsrf(app, nc1);
      const createRes = await app.fetch(new Request('http://localhost/api/v1/todos', {
        method: 'POST',
        headers: { cookie: nc2, 'X-CSRF-Token': t2, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Todo with Category', categoryId: cat.id }),
      }));
      const created = await createRes.json() as { id: number };

      // todo詳細取得
      const getRes = await app.fetch(new Request(`http://localhost/api/v1/todos/${created.id}`, {
        headers: { cookie: nc2 },
      }));
      expect(getRes.status).toBe(200);
      const body = await getRes.json() as { id: number; title: string; category: { id: number; name: string } | null };
      expect(body.id).toBe(created.id);
      expect(body.title).toBe('Todo with Category');
      expect(body.category).not.toBeNull();
      expect(body.category!.name).toBe('Work');
    });

    it('returns 404 for non-existent todo', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');

      const res = await app.fetch(new Request('http://localhost/api/v1/todos/99999', {
        headers: { cookie },
      }));
      expect(res.status).toBe(404);
    });

    it('returns 403 for another user\'s todo', async () => {
      const user1 = uniqueUsername();
      const user2 = uniqueUsername();
      const { cookie: c1 } = await registerUser(app, user1, 'Password1');
      const { cookie: c2 } = await registerUser(app, user2, 'Password1');

      // user1がtodoを作成
      const { csrfToken: t1, cookie: nc1 } = await getAuthCsrf(app, c1);
      const createRes = await app.fetch(new Request('http://localhost/api/v1/todos', {
        method: 'POST',
        headers: { cookie: nc1, 'X-CSRF-Token': t1, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'User1 Todo' }),
      }));
      const created = await createRes.json() as { id: number };

      // user2がuser1のtodoにアクセス → 403
      const res = await app.fetch(new Request(`http://localhost/api/v1/todos/${created.id}`, {
        headers: { cookie: c2 },
      }));
      expect(res.status).toBe(403);
    });

    it('returns 401 without authentication', async () => {
      const res = await app.fetch(new Request('http://localhost/api/v1/todos/1'));
      expect(res.status).toBe(401);
    });
  });

  describe('PATCH /api/v1/todos/:id', () => {
    it('TODO-03: updates title, description, priority individually', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken: t1, cookie: nc1 } = await getAuthCsrf(app, cookie);

      // todo作成
      const createRes = await app.fetch(new Request('http://localhost/api/v1/todos', {
        method: 'POST',
        headers: { cookie: nc1, 'X-CSRF-Token': t1, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Original Title' }),
      }));
      const created = await createRes.json() as { id: number };

      // title更新
      const { csrfToken: t2, cookie: nc2 } = await getAuthCsrf(app, nc1);
      const patchRes = await app.fetch(new Request(`http://localhost/api/v1/todos/${created.id}`, {
        method: 'PATCH',
        headers: { cookie: nc2, 'X-CSRF-Token': t2, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Updated Title', description: 'A description', priority: 'high' }),
      }));

      expect(patchRes.status).toBe(200);
      const body = await patchRes.json() as { title: string; description: string; priority: string };
      expect(body.title).toBe('Updated Title');
      expect(body.description).toBe('A description');
      expect(body.priority).toBe('high');
    });

    it('clears dueAt when set to null', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken: t1, cookie: nc1 } = await getAuthCsrf(app, cookie);

      // todo with dueAt
      const futureDueAt = new Date(Date.now() + 86400000).toISOString();
      const createRes = await app.fetch(new Request('http://localhost/api/v1/todos', {
        method: 'POST',
        headers: { cookie: nc1, 'X-CSRF-Token': t1, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Todo with DueAt', dueAt: futureDueAt }),
      }));
      const created = await createRes.json() as { id: number };

      // dueAt を null にクリア
      const { csrfToken: t2, cookie: nc2 } = await getAuthCsrf(app, nc1);
      const patchRes = await app.fetch(new Request(`http://localhost/api/v1/todos/${created.id}`, {
        method: 'PATCH',
        headers: { cookie: nc2, 'X-CSRF-Token': t2, 'Content-Type': 'application/json' },
        body: JSON.stringify({ dueAt: null }),
      }));

      expect(patchRes.status).toBe(200);
      const body = await patchRes.json() as { dueAt: null };
      expect(body.dueAt).toBeNull();
    });

    it('clears categoryId when set to null', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken: t1, cookie: nc1 } = await getAuthCsrf(app, cookie);

      // カテゴリ作成
      const catRes = await app.fetch(new Request('http://localhost/api/v1/categories', {
        method: 'POST',
        headers: { cookie: nc1, 'X-CSRF-Token': t1, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Work' }),
      }));
      const cat = await catRes.json() as { id: number };

      // todo with category
      const { csrfToken: t2, cookie: nc2 } = await getAuthCsrf(app, nc1);
      const createRes = await app.fetch(new Request('http://localhost/api/v1/todos', {
        method: 'POST',
        headers: { cookie: nc2, 'X-CSRF-Token': t2, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Todo with Category', categoryId: cat.id }),
      }));
      const created = await createRes.json() as { id: number };

      // categoryId を null にクリア
      const { csrfToken: t3, cookie: nc3 } = await getAuthCsrf(app, nc2);
      const patchRes = await app.fetch(new Request(`http://localhost/api/v1/todos/${created.id}`, {
        method: 'PATCH',
        headers: { cookie: nc3, 'X-CSRF-Token': t3, 'Content-Type': 'application/json' },
        body: JSON.stringify({ categoryId: null }),
      }));

      expect(patchRes.status).toBe(200);
      const body = await patchRes.json() as { category: null };
      expect(body.category).toBeNull();
    });

    it('returns 401 without authentication', async () => {
      const { csrfToken, cookie } = await getCsrfToken(app);
      const res = await app.fetch(new Request('http://localhost/api/v1/todos/1', {
        method: 'PATCH',
        headers: { cookie, 'X-CSRF-Token': csrfToken, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Test' }),
      }));
      expect(res.status).toBe(401);
    });
  });

  describe('DELETE /api/v1/todos/:id', () => {
    it('TODO-04: removes todo and returns 200, subsequent GET returns 404', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken: t1, cookie: nc1 } = await getAuthCsrf(app, cookie);

      // todo作成
      const createRes = await app.fetch(new Request('http://localhost/api/v1/todos', {
        method: 'POST',
        headers: { cookie: nc1, 'X-CSRF-Token': t1, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Todo to Delete' }),
      }));
      const created = await createRes.json() as { id: number };

      // todo削除
      const { csrfToken: t2, cookie: nc2 } = await getAuthCsrf(app, nc1);
      const deleteRes = await app.fetch(new Request(`http://localhost/api/v1/todos/${created.id}`, {
        method: 'DELETE',
        headers: { cookie: nc2, 'X-CSRF-Token': t2 },
      }));
      expect(deleteRes.status).toBe(200);

      // 再取得 → 404
      const getRes = await app.fetch(new Request(`http://localhost/api/v1/todos/${created.id}`, {
        headers: { cookie: nc2 },
      }));
      expect(getRes.status).toBe(404);
    });

    it('returns 401 without authentication', async () => {
      const { csrfToken, cookie } = await getCsrfToken(app);
      const res = await app.fetch(new Request('http://localhost/api/v1/todos/1', {
        method: 'DELETE',
        headers: { cookie, 'X-CSRF-Token': csrfToken },
      }));
      expect(res.status).toBe(401);
    });
  });

  describe('PATCH /api/v1/todos/:id/toggle', () => {
    it('TODO-05: flips completed false->true and sets completedAt', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken: t1, cookie: nc1 } = await getAuthCsrf(app, cookie);

      // todo作成
      const createRes = await app.fetch(new Request('http://localhost/api/v1/todos', {
        method: 'POST',
        headers: { cookie: nc1, 'X-CSRF-Token': t1, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Toggle Todo' }),
      }));
      const created = await createRes.json() as { id: number; completed: boolean };
      expect(created.completed).toBe(false);

      // toggle → completed=true
      const { csrfToken: t2, cookie: nc2 } = await getAuthCsrf(app, nc1);
      const toggleRes = await app.fetch(new Request(`http://localhost/api/v1/todos/${created.id}/toggle`, {
        method: 'PATCH',
        headers: { cookie: nc2, 'X-CSRF-Token': t2 },
      }));
      expect(toggleRes.status).toBe(200);
      const toggled = await toggleRes.json() as { completed: boolean; completedAt: string | null };
      expect(toggled.completed).toBe(true);
      expect(toggled.completedAt).not.toBeNull();
    });

    it('TODO-05: toggle again flips back to false and clears completedAt', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken: t1, cookie: nc1 } = await getAuthCsrf(app, cookie);

      // todo作成
      const createRes = await app.fetch(new Request('http://localhost/api/v1/todos', {
        method: 'POST',
        headers: { cookie: nc1, 'X-CSRF-Token': t1, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Toggle Twice Todo' }),
      }));
      const created = await createRes.json() as { id: number };

      // 1回目toggle → completed=true
      const { csrfToken: t2, cookie: nc2 } = await getAuthCsrf(app, nc1);
      await app.fetch(new Request(`http://localhost/api/v1/todos/${created.id}/toggle`, {
        method: 'PATCH',
        headers: { cookie: nc2, 'X-CSRF-Token': t2 },
      }));

      // 2回目toggle → completed=false
      const { csrfToken: t3, cookie: nc3 } = await getAuthCsrf(app, nc2);
      const toggleRes2 = await app.fetch(new Request(`http://localhost/api/v1/todos/${created.id}/toggle`, {
        method: 'PATCH',
        headers: { cookie: nc3, 'X-CSRF-Token': t3 },
      }));
      expect(toggleRes2.status).toBe(200);
      const toggled2 = await toggleRes2.json() as { completed: boolean; completedAt: string | null };
      expect(toggled2.completed).toBe(false);
      expect(toggled2.completedAt).toBeNull();
    });

    it('returns 401 without authentication', async () => {
      const { csrfToken, cookie } = await getCsrfToken(app);
      const res = await app.fetch(new Request('http://localhost/api/v1/todos/1/toggle', {
        method: 'PATCH',
        headers: { cookie, 'X-CSRF-Token': csrfToken },
      }));
      expect(res.status).toBe(401);
    });
  });

  describe('IDOR prevention', () => {
    it('PATCH another user\'s todo returns 403', async () => {
      const user1 = uniqueUsername();
      const user2 = uniqueUsername();
      const { cookie: c1 } = await registerUser(app, user1, 'Password1');
      const { cookie: c2 } = await registerUser(app, user2, 'Password1');

      // user1がtodo作成
      const { csrfToken: t1, cookie: nc1 } = await getAuthCsrf(app, c1);
      const createRes = await app.fetch(new Request('http://localhost/api/v1/todos', {
        method: 'POST',
        headers: { cookie: nc1, 'X-CSRF-Token': t1, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'User1 Todo' }),
      }));
      const created = await createRes.json() as { id: number };

      // user2がuser1のtodoをPATCH → 403
      const { csrfToken: t2, cookie: nc2 } = await getAuthCsrf(app, c2);
      const res = await app.fetch(new Request(`http://localhost/api/v1/todos/${created.id}`, {
        method: 'PATCH',
        headers: { cookie: nc2, 'X-CSRF-Token': t2, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Hacked' }),
      }));
      expect(res.status).toBe(403);
    });

    it('DELETE another user\'s todo returns 403', async () => {
      const user1 = uniqueUsername();
      const user2 = uniqueUsername();
      const { cookie: c1 } = await registerUser(app, user1, 'Password1');
      const { cookie: c2 } = await registerUser(app, user2, 'Password1');

      // user1がtodo作成
      const { csrfToken: t1, cookie: nc1 } = await getAuthCsrf(app, c1);
      const createRes = await app.fetch(new Request('http://localhost/api/v1/todos', {
        method: 'POST',
        headers: { cookie: nc1, 'X-CSRF-Token': t1, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'User1 Todo' }),
      }));
      const created = await createRes.json() as { id: number };

      // user2がuser1のtodoをDELETE → 403
      const { csrfToken: t2, cookie: nc2 } = await getAuthCsrf(app, c2);
      const res = await app.fetch(new Request(`http://localhost/api/v1/todos/${created.id}`, {
        method: 'DELETE',
        headers: { cookie: nc2, 'X-CSRF-Token': t2 },
      }));
      expect(res.status).toBe(403);
    });

    it('toggle another user\'s todo returns 403', async () => {
      const user1 = uniqueUsername();
      const user2 = uniqueUsername();
      const { cookie: c1 } = await registerUser(app, user1, 'Password1');
      const { cookie: c2 } = await registerUser(app, user2, 'Password1');

      // user1がtodo作成
      const { csrfToken: t1, cookie: nc1 } = await getAuthCsrf(app, c1);
      const createRes = await app.fetch(new Request('http://localhost/api/v1/todos', {
        method: 'POST',
        headers: { cookie: nc1, 'X-CSRF-Token': t1, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'User1 Todo' }),
      }));
      const created = await createRes.json() as { id: number };

      // user2がuser1のtodoをtoggle → 403
      const { csrfToken: t2, cookie: nc2 } = await getAuthCsrf(app, c2);
      const res = await app.fetch(new Request(`http://localhost/api/v1/todos/${created.id}/toggle`, {
        method: 'PATCH',
        headers: { cookie: nc2, 'X-CSRF-Token': t2 },
      }));
      expect(res.status).toBe(403);
    });
  });
});
