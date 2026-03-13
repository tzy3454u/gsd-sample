import { rateLimiter } from 'hono-rate-limiter';
import { getConnInfo } from 'hono/bun';

/**
 * ログインレート制限ミドルウェア。
 * 1分間に10回を超えるリクエストを429で拒否する。
 * テスト環境でgetConnInfoが例外を投げるためtry/catchでラップ。
 */
export const loginRateLimiter = rateLimiter({
  windowMs: 60_000, // 1分
  limit: 10,
  standardHeaders: 'draft-6',
  keyGenerator: (c) => {
    try {
      return getConnInfo(c).remote.address ?? 'unknown';
    } catch {
      return 'unknown';
    }
  },
  message: () => ({
    error: {
      code: 'RATE_LIMITED',
      message: 'リクエストが多すぎます。しばらくお待ちください',
    },
  }),
});
