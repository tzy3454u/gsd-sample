import { sessionMiddleware } from 'hono-sessions';
import { BunSqliteStore } from 'hono-sessions/bun-sqlite-store';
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
