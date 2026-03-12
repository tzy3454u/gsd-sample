import { Hono } from 'hono';

const routes = new Hono();

// ヘルスチェックエンドポイント
routes.get('/health', (c) => {
  return c.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// CSRF トークン配布エンドポイント（Phase 4 のフロントエンド用）
routes.get('/csrf-token', (c) => {
  const session = c.get('session');
  let csrfToken = session.get('csrfToken') as string | undefined;
  if (!csrfToken) {
    csrfToken = crypto.randomUUID();
    session.set('csrfToken', csrfToken);
  }
  return c.json({ csrfToken });
});

export default routes;
