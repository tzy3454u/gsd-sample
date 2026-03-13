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

  describe('GET /api/v1/todos — filtering', () => {
    it('TODO-09: status=active returns only incomplete todos', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken: t1, cookie: nc1 } = await getAuthCsrf(app, cookie);

      // 3 active todos
      for (let i = 0; i < 3; i++) {
        await app.fetch(new Request('http://localhost/api/v1/todos', {
          method: 'POST',
          headers: { cookie: nc1, 'X-CSRF-Token': t1, 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: `Active Todo ${i}` }),
        }));
      }

      // 2 completed todos
      for (let i = 0; i < 2; i++) {
        const { csrfToken: ct, cookie: nc } = await getAuthCsrf(app, nc1);
        const createRes = await app.fetch(new Request('http://localhost/api/v1/todos', {
          method: 'POST',
          headers: { cookie: nc, 'X-CSRF-Token': ct, 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: `Completed Todo ${i}` }),
        }));
        const created = await createRes.json() as { id: number };
        const { csrfToken: tt, cookie: nc2 } = await getAuthCsrf(app, nc);
        await app.fetch(new Request(`http://localhost/api/v1/todos/${created.id}/toggle`, {
          method: 'PATCH',
          headers: { cookie: nc2, 'X-CSRF-Token': tt },
        }));
      }

      const res = await app.fetch(new Request('http://localhost/api/v1/todos?status=active', {
        headers: { cookie: nc1 },
      }));
      expect(res.status).toBe(200);
      const body = await res.json() as { todos: Array<{ completed: boolean }>; pagination: { total: number } };
      expect(body.todos.every(t => t.completed === false)).toBe(true);
      expect(body.todos).toHaveLength(3);
      expect(body.pagination.total).toBe(3);
    });

    it('TODO-09: status=completed returns only completed todos', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken: t1, cookie: nc1 } = await getAuthCsrf(app, cookie);

      // 2 active todos
      for (let i = 0; i < 2; i++) {
        await app.fetch(new Request('http://localhost/api/v1/todos', {
          method: 'POST',
          headers: { cookie: nc1, 'X-CSRF-Token': t1, 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: `Active Todo ${i}` }),
        }));
      }

      // 1 completed todo
      const { csrfToken: ct, cookie: nc } = await getAuthCsrf(app, nc1);
      const createRes = await app.fetch(new Request('http://localhost/api/v1/todos', {
        method: 'POST',
        headers: { cookie: nc, 'X-CSRF-Token': ct, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Done Todo' }),
      }));
      const created = await createRes.json() as { id: number };
      const { csrfToken: tt, cookie: nc2 } = await getAuthCsrf(app, nc);
      await app.fetch(new Request(`http://localhost/api/v1/todos/${created.id}/toggle`, {
        method: 'PATCH',
        headers: { cookie: nc2, 'X-CSRF-Token': tt },
      }));

      const res = await app.fetch(new Request('http://localhost/api/v1/todos?status=completed', {
        headers: { cookie: nc2 },
      }));
      expect(res.status).toBe(200);
      const body = await res.json() as { todos: Array<{ completed: boolean }>; pagination: { total: number } };
      expect(body.todos.every(t => t.completed === true)).toBe(true);
      expect(body.todos).toHaveLength(1);
      expect(body.pagination.total).toBe(1);
    });

    it('status=all returns all todos', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken: t1, cookie: nc1 } = await getAuthCsrf(app, cookie);

      for (let i = 0; i < 3; i++) {
        await app.fetch(new Request('http://localhost/api/v1/todos', {
          method: 'POST',
          headers: { cookie: nc1, 'X-CSRF-Token': t1, 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: `Todo ${i}` }),
        }));
      }

      const res = await app.fetch(new Request('http://localhost/api/v1/todos?status=all', {
        headers: { cookie: nc1 },
      }));
      expect(res.status).toBe(200);
      const body = await res.json() as { todos: unknown[]; pagination: { total: number } };
      expect(body.todos).toHaveLength(3);
      expect(body.pagination.total).toBe(3);
    });

    it('categoryId filter returns only todos with that category', async () => {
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

      // カテゴリ付きtodo 2件, カテゴリなし1件
      const { csrfToken: t2, cookie: nc2 } = await getAuthCsrf(app, nc1);
      await app.fetch(new Request('http://localhost/api/v1/todos', {
        method: 'POST',
        headers: { cookie: nc2, 'X-CSRF-Token': t2, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Work Todo 1', categoryId: cat.id }),
      }));
      const { csrfToken: t3, cookie: nc3 } = await getAuthCsrf(app, nc2);
      await app.fetch(new Request('http://localhost/api/v1/todos', {
        method: 'POST',
        headers: { cookie: nc3, 'X-CSRF-Token': t3, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Work Todo 2', categoryId: cat.id }),
      }));
      const { csrfToken: t4, cookie: nc4 } = await getAuthCsrf(app, nc3);
      await app.fetch(new Request('http://localhost/api/v1/todos', {
        method: 'POST',
        headers: { cookie: nc4, 'X-CSRF-Token': t4, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'No Category Todo' }),
      }));

      const res = await app.fetch(new Request(`http://localhost/api/v1/todos?categoryId=${cat.id}`, {
        headers: { cookie: nc4 },
      }));
      expect(res.status).toBe(200);
      const body = await res.json() as { todos: Array<{ categoryId: number }>; pagination: { total: number } };
      expect(body.todos).toHaveLength(2);
      expect(body.todos.every(t => t.categoryId === cat.id)).toBe(true);
      expect(body.pagination.total).toBe(2);
    });

    it('invalid status value returns 400', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');

      const res = await app.fetch(new Request('http://localhost/api/v1/todos?status=invalid', {
        headers: { cookie },
      }));
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/v1/todos — sorting', () => {
    it('TODO-10: sort=priority&order=desc returns high, medium, low', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken: t1, cookie: nc1 } = await getAuthCsrf(app, cookie);

      const priorities = ['low', 'high', 'medium'];
      for (const p of priorities) {
        const { csrfToken: ct, cookie: nc } = await getAuthCsrf(app, nc1);
        await app.fetch(new Request('http://localhost/api/v1/todos', {
          method: 'POST',
          headers: { cookie: nc, 'X-CSRF-Token': ct, 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: `${p} priority`, priority: p }),
        }));
      }

      const res = await app.fetch(new Request('http://localhost/api/v1/todos?sort=priority&order=desc', {
        headers: { cookie: nc1 },
      }));
      expect(res.status).toBe(200);
      const body = await res.json() as { todos: Array<{ priority: string }> };
      expect(body.todos[0].priority).toBe('low');
      expect(body.todos[1].priority).toBe('medium');
      expect(body.todos[2].priority).toBe('high');
    });

    it('TODO-10: sort=priority&order=asc returns high, medium, low (most urgent first)', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken: t1, cookie: nc1 } = await getAuthCsrf(app, cookie);

      const priorities = ['low', 'high', 'medium'];
      for (const p of priorities) {
        const { csrfToken: ct, cookie: nc } = await getAuthCsrf(app, nc1);
        await app.fetch(new Request('http://localhost/api/v1/todos', {
          method: 'POST',
          headers: { cookie: nc, 'X-CSRF-Token': ct, 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: `${p} priority`, priority: p }),
        }));
      }

      const res = await app.fetch(new Request('http://localhost/api/v1/todos?sort=priority&order=asc', {
        headers: { cookie: nc1 },
      }));
      expect(res.status).toBe(200);
      const body = await res.json() as { todos: Array<{ priority: string }> };
      expect(body.todos[0].priority).toBe('high');
      expect(body.todos[1].priority).toBe('medium');
      expect(body.todos[2].priority).toBe('low');
    });

    it('TODO-10: sort=dueAt&order=asc returns earliest due date first', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken: t1, cookie: nc1 } = await getAuthCsrf(app, cookie);

      const dueDates = [
        new Date(Date.now() + 86400000 * 3).toISOString(), // 3 days
        new Date(Date.now() + 86400000 * 1).toISOString(), // 1 day
        new Date(Date.now() + 86400000 * 2).toISOString(), // 2 days
      ];
      for (let i = 0; i < dueDates.length; i++) {
        const { csrfToken: ct, cookie: nc } = await getAuthCsrf(app, nc1);
        await app.fetch(new Request('http://localhost/api/v1/todos', {
          method: 'POST',
          headers: { cookie: nc, 'X-CSRF-Token': ct, 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: `Due in ${i + 1} days`, dueAt: dueDates[i] }),
        }));
      }

      const res = await app.fetch(new Request('http://localhost/api/v1/todos?sort=dueAt&order=asc', {
        headers: { cookie: nc1 },
      }));
      expect(res.status).toBe(200);
      const body = await res.json() as { todos: Array<{ dueAt: string }> };
      // earliest (1-day) first
      const dates = body.todos.map(t => new Date(t.dueAt).getTime());
      expect(dates[0]).toBeLessThan(dates[1]);
      expect(dates[1]).toBeLessThan(dates[2]);
    });

    it('sort=createdAt&order=desc returns newest first (default)', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken: t1, cookie: nc1 } = await getAuthCsrf(app, cookie);

      for (let i = 0; i < 3; i++) {
        const { csrfToken: ct, cookie: nc } = await getAuthCsrf(app, nc1);
        await app.fetch(new Request('http://localhost/api/v1/todos', {
          method: 'POST',
          headers: { cookie: nc, 'X-CSRF-Token': ct, 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: `Todo ${i}` }),
        }));
      }

      const res = await app.fetch(new Request('http://localhost/api/v1/todos?sort=createdAt&order=desc', {
        headers: { cookie: nc1 },
      }));
      expect(res.status).toBe(200);
      const body = await res.json() as { todos: Array<{ createdAt: string }> };
      const dates = body.todos.map(t => new Date(t.createdAt).getTime());
      // newest first
      expect(dates[0]).toBeGreaterThanOrEqual(dates[1]);
    });
  });

  describe('GET /api/v1/todos — pagination', () => {
    it('page=1&limit=2 returns 2 todos with correct metadata', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken: t1, cookie: nc1 } = await getAuthCsrf(app, cookie);

      for (let i = 0; i < 5; i++) {
        const { csrfToken: ct, cookie: nc } = await getAuthCsrf(app, nc1);
        await app.fetch(new Request('http://localhost/api/v1/todos', {
          method: 'POST',
          headers: { cookie: nc, 'X-CSRF-Token': ct, 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: `Todo ${i}` }),
        }));
      }

      const res = await app.fetch(new Request('http://localhost/api/v1/todos?page=1&limit=2', {
        headers: { cookie: nc1 },
      }));
      expect(res.status).toBe(200);
      const body = await res.json() as { todos: unknown[]; pagination: { page: number; limit: number; total: number; hasNext: boolean; hasPrev: boolean } };
      expect(body.todos).toHaveLength(2);
      expect(body.pagination.page).toBe(1);
      expect(body.pagination.limit).toBe(2);
      expect(body.pagination.total).toBe(5);
      expect(body.pagination.hasNext).toBe(true);
      expect(body.pagination.hasPrev).toBe(false);
    });

    it('page=2&limit=2 returns correct page, hasPrev=true', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken: t1, cookie: nc1 } = await getAuthCsrf(app, cookie);

      for (let i = 0; i < 5; i++) {
        const { csrfToken: ct, cookie: nc } = await getAuthCsrf(app, nc1);
        await app.fetch(new Request('http://localhost/api/v1/todos', {
          method: 'POST',
          headers: { cookie: nc, 'X-CSRF-Token': ct, 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: `Todo ${i}` }),
        }));
      }

      const res = await app.fetch(new Request('http://localhost/api/v1/todos?page=2&limit=2', {
        headers: { cookie: nc1 },
      }));
      expect(res.status).toBe(200);
      const body = await res.json() as { todos: unknown[]; pagination: { hasNext: boolean; hasPrev: boolean; total: number } };
      expect(body.todos).toHaveLength(2);
      expect(body.pagination.hasPrev).toBe(true);
      expect(body.pagination.hasNext).toBe(true);
      expect(body.pagination.total).toBe(5);
    });

    it('page=3&limit=2 returns 1 todo, hasNext=false', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken: t1, cookie: nc1 } = await getAuthCsrf(app, cookie);

      for (let i = 0; i < 5; i++) {
        const { csrfToken: ct, cookie: nc } = await getAuthCsrf(app, nc1);
        await app.fetch(new Request('http://localhost/api/v1/todos', {
          method: 'POST',
          headers: { cookie: nc, 'X-CSRF-Token': ct, 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: `Todo ${i}` }),
        }));
      }

      const res = await app.fetch(new Request('http://localhost/api/v1/todos?page=3&limit=2', {
        headers: { cookie: nc1 },
      }));
      expect(res.status).toBe(200);
      const body = await res.json() as { todos: unknown[]; pagination: { hasNext: boolean; hasPrev: boolean } };
      expect(body.todos).toHaveLength(1);
      expect(body.pagination.hasPrev).toBe(true);
      expect(body.pagination.hasNext).toBe(false);
    });

    it('pagination total reflects filtered count', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken: t1, cookie: nc1 } = await getAuthCsrf(app, cookie);

      // 3 active todos
      for (let i = 0; i < 3; i++) {
        const { csrfToken: ct, cookie: nc } = await getAuthCsrf(app, nc1);
        await app.fetch(new Request('http://localhost/api/v1/todos', {
          method: 'POST',
          headers: { cookie: nc, 'X-CSRF-Token': ct, 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: `Active ${i}` }),
        }));
      }

      // 2 completed todos
      for (let i = 0; i < 2; i++) {
        const { csrfToken: ct, cookie: nc } = await getAuthCsrf(app, nc1);
        const createRes = await app.fetch(new Request('http://localhost/api/v1/todos', {
          method: 'POST',
          headers: { cookie: nc, 'X-CSRF-Token': ct, 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: `Completed ${i}` }),
        }));
        const created = await createRes.json() as { id: number };
        const { csrfToken: tt, cookie: nc2 } = await getAuthCsrf(app, nc);
        await app.fetch(new Request(`http://localhost/api/v1/todos/${created.id}/toggle`, {
          method: 'PATCH',
          headers: { cookie: nc2, 'X-CSRF-Token': tt },
        }));
      }

      // status=active, limit=2 — total should be 3 (not 5)
      const res = await app.fetch(new Request('http://localhost/api/v1/todos?status=active&page=1&limit=2', {
        headers: { cookie: nc1 },
      }));
      expect(res.status).toBe(200);
      const body = await res.json() as { todos: unknown[]; pagination: { total: number; hasNext: boolean } };
      expect(body.todos).toHaveLength(2);
      expect(body.pagination.total).toBe(3);
      expect(body.pagination.hasNext).toBe(true);
    });

    it('limit=0 returns 400', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');

      const res = await app.fetch(new Request('http://localhost/api/v1/todos?limit=0', {
        headers: { cookie },
      }));
      expect(res.status).toBe(400);
    });

    it('limit=200 returns 400 (max 100)', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');

      const res = await app.fetch(new Request('http://localhost/api/v1/todos?limit=200', {
        headers: { cookie },
      }));
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/v1/todos — combined filters', () => {
    it('status + sort + order + limit combines correctly', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken: t1, cookie: nc1 } = await getAuthCsrf(app, cookie);

      // 3 active todos with different priorities
      const priorities = ['low', 'high', 'medium'];
      for (const p of priorities) {
        const { csrfToken: ct, cookie: nc } = await getAuthCsrf(app, nc1);
        await app.fetch(new Request('http://localhost/api/v1/todos', {
          method: 'POST',
          headers: { cookie: nc, 'X-CSRF-Token': ct, 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: `Active ${p}`, priority: p }),
        }));
      }

      // 1 completed todo
      const { csrfToken: ct2, cookie: nc2 } = await getAuthCsrf(app, nc1);
      const compRes = await app.fetch(new Request('http://localhost/api/v1/todos', {
        method: 'POST',
        headers: { cookie: nc2, 'X-CSRF-Token': ct2, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Done' }),
      }));
      const comp = await compRes.json() as { id: number };
      const { csrfToken: tt, cookie: nc3 } = await getAuthCsrf(app, nc2);
      await app.fetch(new Request(`http://localhost/api/v1/todos/${comp.id}/toggle`, {
        method: 'PATCH',
        headers: { cookie: nc3, 'X-CSRF-Token': tt },
      }));

      // status=active&sort=priority&order=desc&page=1&limit=10
      const res = await app.fetch(new Request(
        'http://localhost/api/v1/todos?status=active&sort=priority&order=desc&page=1&limit=10',
        { headers: { cookie: nc3 } },
      ));
      expect(res.status).toBe(200);
      const body = await res.json() as { todos: Array<{ priority: string; completed: boolean }>; pagination: { total: number } };
      expect(body.todos.every(t => !t.completed)).toBe(true);
      expect(body.pagination.total).toBe(3);
      // order=desc: low(3) > medium(2) > high(1)
      expect(body.todos[0].priority).toBe('low');
      expect(body.todos[1].priority).toBe('medium');
      expect(body.todos[2].priority).toBe('high');
    });
  });

  describe('Todo category expansion (TODO-06)', () => {
    it('GET /todos list includes expanded category in each item', async () => {
      const username = uniqueUsername();
      const { cookie } = await registerUser(app, username, 'Password1');
      const { csrfToken: t1, cookie: nc1 } = await getAuthCsrf(app, cookie);

      // カテゴリ作成
      const catRes = await app.fetch(new Request('http://localhost/api/v1/categories', {
        method: 'POST',
        headers: { cookie: nc1, 'X-CSRF-Token': t1, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Personal', color: '#3498DB' }),
      }));
      const cat = await catRes.json() as { id: number; name: string; color: string };

      // カテゴリ付きtodo
      const { csrfToken: t2, cookie: nc2 } = await getAuthCsrf(app, nc1);
      await app.fetch(new Request('http://localhost/api/v1/todos', {
        method: 'POST',
        headers: { cookie: nc2, 'X-CSRF-Token': t2, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'With Cat', categoryId: cat.id }),
      }));

      // カテゴリなしtodo
      const { csrfToken: t3, cookie: nc3 } = await getAuthCsrf(app, nc2);
      await app.fetch(new Request('http://localhost/api/v1/todos', {
        method: 'POST',
        headers: { cookie: nc3, 'X-CSRF-Token': t3, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Without Cat' }),
      }));

      const res = await app.fetch(new Request('http://localhost/api/v1/todos', {
        headers: { cookie: nc3 },
      }));
      expect(res.status).toBe(200);
      const body = await res.json() as { todos: Array<{ title: string; category: { id: number; name: string; color: string; icon: string | null } | null }> };
      expect(body.todos).toHaveLength(2);

      const withCat = body.todos.find(t => t.title === 'With Cat');
      const withoutCat = body.todos.find(t => t.title === 'Without Cat');

      expect(withCat?.category).not.toBeNull();
      expect(withCat?.category?.name).toBe('Personal');
      expect(withCat?.category?.id).toBe(cat.id);

      expect(withoutCat?.category).toBeNull();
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
