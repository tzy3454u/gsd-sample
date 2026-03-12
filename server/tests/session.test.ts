import { describe, it, expect, beforeEach } from 'bun:test';
import { createTestApp } from './helpers/app';
import { Hono } from 'hono';

describe('Session Expiry & Sliding Extension (AUTH-04)', () => {
  let app: ReturnType<typeof createTestApp>;

  beforeEach(() => {
    app = createTestApp({
      addRoutes: (a: Hono) => {
        // テスト用: セッションに直接userId/_extendAfterを設定するルート
        a.post('/api/v1/test/set-auth', async (c) => {
          const session = c.get('session');
          const body = await c.req.json() as { userId?: number; extendAfter?: number };
          if (body.userId !== undefined) {
            session.set('userId', body.userId);
          }
          if (body.extendAfter !== undefined) {
            session.set('_extendAfter', body.extendAfter);
          }
          return c.json({ ok: true });
        });

        a.get('/api/v1/test/session-data', (c) => {
          const session = c.get('session');
          return c.json({
            userId: session.get('userId'),
            extendAfter: session.get('_extendAfter'),
          });
        });
      },
    });
  });

  it('sets session with 1-hour expiry configuration', async () => {
    // sessionConfigのexpireAfterSecondsが3600に設定されている（設定値の確認）
    // session.tsからインポートしてConfigを確認
    const { sessionConfig } = await import('../src/middleware/session');
    // sessionConfigは関数（MiddlewareHandler）— 設定が返された関数であることを確認
    expect(typeof sessionConfig).toBe('function');
    // 1時間 = 3600秒
    // この値はsession.tsに明示されているため、ファイルの存在確認をテストとする
    const { resolve } = await import('path');
    const sessionFilePath = resolve(import.meta.dir, '../src/middleware/session.ts');
    const fs = await import('fs');
    const sessionFile = fs.readFileSync(sessionFilePath, 'utf-8');
    expect(sessionFile).toContain('expireAfterSeconds: 3600');
    expect(sessionFile).toContain('autoExtendExpiration: false');
  });

  it('sets _extendAfter to ~30 minutes from now on authenticated request', async () => {
    // 1. セッション確立（CSRF用にGET）
    const getRes = await app.fetch(new Request('http://localhost/api/v1/health'));
    const setCookie = getRes.headers.get('set-cookie') ?? '';
    const cookieValue = setCookie.split(';')[0];

    // 2. CSRFトークン取得
    const tokenRes = await app.fetch(new Request('http://localhost/api/v1/csrf-token', {
      headers: { cookie: cookieValue },
    }));
    const { csrfToken } = await tokenRes.json() as { csrfToken: string };
    const tokenCookie = (tokenRes.headers.get('set-cookie') ?? '').split(';')[0] || cookieValue;

    // 3. ユーザーIDをセッションに設定（認証済み状態）
    const beforeNow = Date.now();
    const setAuthRes = await app.fetch(new Request('http://localhost/api/v1/test/set-auth', {
      method: 'POST',
      headers: {
        cookie: tokenCookie,
        'X-CSRF-Token': csrfToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ userId: 1 }),
    }));
    expect(setAuthRes.status).toBe(200);
    const authCookie = (setAuthRes.headers.get('set-cookie') ?? '').split(';')[0] || tokenCookie;

    // 4. セッションデータを取得して_extendAfterを確認
    const dataRes = await app.fetch(new Request('http://localhost/api/v1/test/session-data', {
      headers: { cookie: authCookie },
    }));
    const { extendAfter } = await dataRes.json() as { userId: number | null; extendAfter: number | null };
    const afterNow = Date.now();

    expect(extendAfter).not.toBeNull();
    // _extendAfterは約30分後（± 5秒の許容）
    const thirtyMinMs = 30 * 60 * 1000;
    expect(extendAfter!).toBeGreaterThanOrEqual(beforeNow + thirtyMinMs - 5000);
    expect(extendAfter!).toBeLessThanOrEqual(afterNow + thirtyMinMs + 5000);
  });

  it('does not extend session before threshold', async () => {
    // 1. セッション確立
    const getRes = await app.fetch(new Request('http://localhost/api/v1/health'));
    const setCookie = getRes.headers.get('set-cookie') ?? '';
    const cookieValue = setCookie.split(';')[0];

    const tokenRes = await app.fetch(new Request('http://localhost/api/v1/csrf-token', {
      headers: { cookie: cookieValue },
    }));
    const { csrfToken } = await tokenRes.json() as { csrfToken: string };
    const tokenCookie = (tokenRes.headers.get('set-cookie') ?? '').split(';')[0] || cookieValue;

    // 2. 将来のextendAfterを設定して認証済み状態にする（閾値をまだ超えていない）
    const futureExtendAfter = Date.now() + 25 * 60 * 1000; // 25分後（まだ閾値前）
    const setAuthRes = await app.fetch(new Request('http://localhost/api/v1/test/set-auth', {
      method: 'POST',
      headers: {
        cookie: tokenCookie,
        'X-CSRF-Token': csrfToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ userId: 1, extendAfter: futureExtendAfter }),
    }));
    const authCookie = (setAuthRes.headers.get('set-cookie') ?? '').split(';')[0] || tokenCookie;

    // 3. 別のリクエストを送ってもextendAfterが変わらないことを確認
    const dataRes = await app.fetch(new Request('http://localhost/api/v1/test/session-data', {
      headers: { cookie: authCookie },
    }));
    const { extendAfter } = await dataRes.json() as { extendAfter: number | null };

    // 閾値前なのでextendAfterは変更されない（futureExtendAfterのまま）
    expect(extendAfter).toBe(futureExtendAfter);
  });

  it('extends session after threshold', async () => {
    // 1. セッション確立
    const getRes = await app.fetch(new Request('http://localhost/api/v1/health'));
    const setCookie = getRes.headers.get('set-cookie') ?? '';
    const cookieValue = setCookie.split(';')[0];

    const tokenRes = await app.fetch(new Request('http://localhost/api/v1/csrf-token', {
      headers: { cookie: cookieValue },
    }));
    const { csrfToken } = await tokenRes.json() as { csrfToken: string };
    const tokenCookie = (tokenRes.headers.get('set-cookie') ?? '').split(';')[0] || cookieValue;

    // 2. 過去のextendAfterを設定（閾値を超えている）
    const pastExtendAfter = Date.now() - 1000; // 1秒前（閾値を過ぎている）
    const setAuthRes = await app.fetch(new Request('http://localhost/api/v1/test/set-auth', {
      method: 'POST',
      headers: {
        cookie: tokenCookie,
        'X-CSRF-Token': csrfToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ userId: 1, extendAfter: pastExtendAfter }),
    }));
    const authCookie = (setAuthRes.headers.get('set-cookie') ?? '').split(';')[0] || tokenCookie;

    // 3. リクエストを送ってextendAfterが更新されることを確認
    const beforeRequest = Date.now();
    const dataRes = await app.fetch(new Request('http://localhost/api/v1/test/session-data', {
      headers: { cookie: authCookie },
    }));
    const afterRequest = Date.now();
    const { extendAfter } = await dataRes.json() as { extendAfter: number | null };

    // extendAfterが新しい30分後に更新されている
    const thirtyMinMs = 30 * 60 * 1000;
    expect(extendAfter).not.toBeNull();
    expect(extendAfter!).toBeGreaterThanOrEqual(beforeRequest + thirtyMinMs - 5000);
    expect(extendAfter!).toBeLessThanOrEqual(afterRequest + thirtyMinMs + 5000);
  });

  it('skips extension for unauthenticated sessions', async () => {
    // userId未設定のセッションでは_extendAfterが設定されない
    const getRes = await app.fetch(new Request('http://localhost/api/v1/health'));
    const setCookie = getRes.headers.get('set-cookie') ?? '';
    const cookieValue = setCookie.split(';')[0];

    const dataRes = await app.fetch(new Request('http://localhost/api/v1/test/session-data', {
      headers: { cookie: cookieValue },
    }));
    const { userId, extendAfter } = await dataRes.json() as { userId: number | null; extendAfter: number | null };

    expect(userId).toBeNull();
    expect(extendAfter).toBeNull();
  });
});
