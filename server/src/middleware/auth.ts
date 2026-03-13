import { createMiddleware } from 'hono/factory';

/**
 * 認証ミドルウェア。
 * セッションにuserIdが設定されていない場合は401を返す。
 * 認証済みの場合はc.set('userId', userId)してnext()を呼ぶ。
 */
export const requireAuth = createMiddleware(async (c, next) => {
  const session = c.get('session');
  const userId = session.get('userId') as number | undefined;

  if (!userId) {
    return c.json(
      { error: { code: 'UNAUTHORIZED', message: '認証が必要です' } },
      401,
    );
  }

  c.set('userId', userId);
  await next();
});
