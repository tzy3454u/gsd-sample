import { describe, it, expect, beforeEach } from 'bun:test';
import { createTestApp } from './helpers/app';

describe('CSRF Middleware (AUTH-05)', () => {
  let app: ReturnType<typeof createTestApp>;

  beforeEach(() => {
    app = createTestApp();
  });

  it('rejects POST without X-CSRF-Token with 403', async () => {
    const res = await app.fetch(new Request('http://localhost/api/v1/health', {
      method: 'POST',
    }));

    expect(res.status).toBe(403);
    const body = await res.json() as { error: { code: string; message: string } };
    expect(body.error.code).toBe('FORBIDDEN');
  });

  it('allows POST with valid X-CSRF-Token', async () => {
    // 1. GETでセッションCookieを取得してCSRFトークンを生成させる
    const getRes = await app.fetch(new Request('http://localhost/api/v1/health'));
    expect(getRes.status).toBe(200);
    const setCookieHeader = getRes.headers.get('set-cookie') ?? '';

    // 2. CSRFトークンを取得
    const tokenRes = await app.fetch(new Request('http://localhost/api/v1/csrf-token', {
      headers: { cookie: setCookieHeader.split(';')[0] },
    }));
    const { csrfToken } = await tokenRes.json() as { csrfToken: string };
    expect(csrfToken).toBeString();
    expect(csrfToken.length).toBeGreaterThan(0);

    // 3. 正しいCSRFトークンとCookieでPOST
    const tokenSetCookie = tokenRes.headers.get('set-cookie') ?? '';
    const cookieValue = (tokenSetCookie || setCookieHeader).split(';')[0];
    const postRes = await app.fetch(new Request('http://localhost/api/v1/health', {
      method: 'POST',
      headers: {
        cookie: cookieValue,
        'X-CSRF-Token': csrfToken,
      },
    }));

    expect(postRes.status).toBe(200);
  });

  it('rejects POST with wrong X-CSRF-Token', async () => {
    // GETでセッションCookieを取得
    const getRes = await app.fetch(new Request('http://localhost/api/v1/health'));
    const setCookieHeader = getRes.headers.get('set-cookie') ?? '';
    const cookieValue = setCookieHeader.split(';')[0];

    const res = await app.fetch(new Request('http://localhost/api/v1/health', {
      method: 'POST',
      headers: {
        cookie: cookieValue,
        'X-CSRF-Token': 'wrong-token-value',
      },
    }));

    expect(res.status).toBe(403);
    const body = await res.json() as { error: { code: string } };
    expect(body.error.code).toBe('FORBIDDEN');
  });

  it('skips CSRF check for GET requests', async () => {
    const res = await app.fetch(new Request('http://localhost/api/v1/health'));
    expect(res.status).toBe(200);
  });

  it('skips CSRF check for OPTIONS requests', async () => {
    const res = await app.fetch(new Request('http://localhost/api/v1/health', {
      method: 'OPTIONS',
    }));
    // CORSのpreflightでも2xx/204を返すことを確認
    expect(res.status).toBeLessThan(400);
  });

  it('auto-generates csrfToken on first GET', async () => {
    // 新しいセッションでGETリクエスト
    const getRes = await app.fetch(new Request('http://localhost/api/v1/health'));
    const setCookieHeader = getRes.headers.get('set-cookie') ?? '';
    const cookieValue = setCookieHeader.split(';')[0];

    // CSRFトークンエンドポイントでトークンが存在することを確認
    const tokenRes = await app.fetch(new Request('http://localhost/api/v1/csrf-token', {
      headers: { cookie: cookieValue },
    }));
    const body = await tokenRes.json() as { csrfToken: string | null };
    expect(body.csrfToken).toBeString();
    expect(body.csrfToken?.length).toBeGreaterThan(0);
  });
});
