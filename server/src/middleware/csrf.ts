// Synchronizer Token Pattern CSRF ミドルウェア
// Source: OWASP CSRF Prevention Cheat Sheet
// https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html
import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';

const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export const csrfMiddleware = createMiddleware(async (c, next) => {
  const session = c.get('session');
  if (!session) return next();

  // セッションにCSRFトークンがなければ生成（crypto.randomUUID はWeb標準・Bun両対応）
  if (!session.get('csrfToken')) {
    session.set('csrfToken', crypto.randomUUID());
  }

  // state-changingリクエストのみ検証
  if (UNSAFE_METHODS.has(c.req.method)) {
    const requestToken = c.req.header('X-CSRF-Token');
    const sessionToken = session.get('csrfToken') as string;

    if (!requestToken || requestToken !== sessionToken) {
      throw new HTTPException(403, {
        message: 'Invalid CSRF token',
        res: new Response(
          JSON.stringify({ error: { code: 'FORBIDDEN', message: 'Invalid CSRF token' } }),
          {
            status: 403,
            headers: { 'Content-Type': 'application/json' },
          }
        ),
      });
    }
  }

  return next();
});
