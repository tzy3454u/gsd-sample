// テスト用Honoアプリファクトリ: 本番と同じミドルウェア構成
import { Hono } from 'hono';
import { sessionMiddleware } from 'hono-sessions';
import { MemoryStore } from 'hono-sessions';
import { corsConfig } from '../../src/middleware/cors';
import { slidingSessionMiddleware } from '../../src/middleware/session';
import { csrfMiddleware } from '../../src/middleware/csrf';

export type TestAppOptions = {
  /** テスト用の追加ルートを登録するコールバック */
  addRoutes?: (app: Hono) => void;
};

/**
 * テスト用Honoアプリを生成する。
 * - MemoryStore を使用してディスクI/Oを回避
 * - ミドルウェア順序: CORS -> Session -> Sliding -> CSRF -> Routes
 */
export function createTestApp(options: TestAppOptions = {}): Hono {
  const app = new Hono();

  // テスト用MemoryStoreセッション（サーバー起動不要）
  const testSessionConfig = sessionMiddleware({
    store: new MemoryStore(),
    encryptionKey: 'test-encryption-key-32-chars-long!!',
    expireAfterSeconds: 3600,
    autoExtendExpiration: false,
    sessionCookieName: 'session',
    cookieOptions: {
      httpOnly: true,
      secure: false, // テスト環境はHTTPS不要
      sameSite: 'Lax',
      path: '/',
      maxAge: 3600,
    },
  });

  // 1. CORS
  app.use('/api/*', corsConfig);

  // 2. セッション
  app.use('/api/*', testSessionConfig);

  // 3. スライド延長
  app.use('/api/*', slidingSessionMiddleware);

  // 4. CSRF
  app.use('/api/*', csrfMiddleware);

  // CSRF トークン配布エンドポイント（テスト用）
  app.get('/api/v1/csrf-token', (c) => {
    const session = c.get('session');
    const csrfToken = session.get('csrfToken') as string | null;
    return c.json({ csrfToken });
  });

  // ヘルスエンドポイント（テスト対象）
  app.get('/api/v1/health', (c) => {
    return c.json({ status: 'ok' });
  });

  app.post('/api/v1/health', (c) => {
    return c.json({ status: 'ok' });
  });

  // 追加ルートを登録
  if (options.addRoutes) {
    options.addRoutes(app);
  }

  return app;
}
