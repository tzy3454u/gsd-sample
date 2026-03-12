import { sessionMiddleware } from 'hono-sessions';
import { BunSqliteStore } from 'hono-sessions/bun-sqlite-store';
import { createMiddleware } from 'hono/factory';
import { sqlite } from '../db/client';

// BunSqliteStore は Drizzle と同一の SQLite インスタンスを共有
const store = new BunSqliteStore(sqlite);

export const sessionConfig = sessionMiddleware({
  store,
  encryptionKey: process.env.SESSION_ENCRYPTION_KEY!, // 必須: 32文字以上のランダム文字列
  expireAfterSeconds: 3600,         // AUTH-04: 1時間
  autoExtendExpiration: false,      // カスタムスライド延長ロジックを使うため無効
  sessionCookieName: 'session',
  cookieOptions: {
    httpOnly: true,                                       // AUTH-07: XSS からセッション ID を保護
    secure: process.env.NODE_ENV === 'production',        // AUTH-07: HTTPS 必須（開発時は false）
    sameSite: 'Lax',                                      // AUTH-07: 別オリジン構成のため Lax
    path: '/',
    maxAge: 3600,                                         // AUTH-04: Cookie の Max-Age を 1 時間に設定
  },
});

// スライド延長ミドルウェア（AUTH-04: 残り30分以下で1時間延長）
// session ミドルウェアの直後、CSRF ミドルウェアの前に適用する
const SESSION_DURATION_MS = 3600 * 1000;    // 1時間
const EXTEND_THRESHOLD_MS = 30 * 60 * 1000; // 30分

export const slidingSessionMiddleware = createMiddleware(async (c, next) => {
  await next();

  const session = c.get('session');
  if (!session) return;

  // 未認証リクエスト（userIdなし）はスキップ
  const userId = session.get('userId');
  if (!userId) return;

  // セッション内の「次回延長タイミング」タイムスタンプを確認
  // （hono-sessionsの内部有効期限は直接読み取れないため自前管理）
  const extendAfter = session.get('_extendAfter') as number | null;
  const now = Date.now();

  if (!extendAfter || now >= extendAfter) {
    // 30分後を次回延長タイミングとして設定
    session.set('_extendAfter', now + EXTEND_THRESHOLD_MS);
    // Cookieの有効期限を1時間リセット（touch()が内部でreupSession()を呼ぶ）
    session.touch();
  }
});
