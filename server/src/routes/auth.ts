import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z, type ZodError } from 'zod';
import * as authService from '../services/auth.service';
import { requireAuth } from '../middleware/auth';
import { loginRateLimiter } from '../middleware/rate-limit';
import { regenerateSession } from '../helpers/session-regenerate';
import { enforceSessionLimit } from '../repositories/session.repository';

// バリデーションスキーマ
const registerSchema = z.object({
  username: z
    .string()
    .min(3, 'ユーザー名は3文字以上で入力してください')
    .max(30, 'ユーザー名は30文字以内で入力してください')
    .regex(/^[a-zA-Z][a-zA-Z0-9_-]*$/, 'ユーザー名は英字で始まり、英数字・アンダースコア・ハイフンのみ使用できます'),
  password: z
    .string()
    .min(8, 'パスワードは8文字以上で入力してください')
    .regex(/[a-zA-Z]/, 'パスワードには英字を1文字以上含めてください')
    .regex(/[0-9]/, 'パスワードには数字を1文字以上含めてください'),
});

const loginSchema = z.object({
  username: z.string().min(1, 'ユーザー名を入力してください'),
  password: z.string().min(1, 'パスワードを入力してください'),
});

/**
 * Zodのエラーをフィールド別に整理してAPIレスポンスを返す。
 */
function buildValidationError(error: ZodError): Record<string, string[]> {
  const details: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const field = issue.path[0]?.toString() ?? '_';
    if (!details[field]) {
      details[field] = [];
    }
    details[field].push(issue.message);
  }
  return details;
}

const authRoutes = new Hono();

// POST /register — ユーザー登録
authRoutes.post(
  '/register',
  zValidator('json', registerSchema, (result, c) => {
    if (!result.success) {
      const details = buildValidationError(result.error);
      return c.json(
        { error: { code: 'VALIDATION_ERROR', message: 'バリデーションエラー', details } },
        400,
      );
    }
  }),
  async (c) => {
    const { username, password } = c.req.valid('json');

    const user = await authService.register(username, password);
    if (!user) {
      return c.json(
        { error: { code: 'REGISTRATION_FAILED', message: '登録できませんでした。別のユーザー名をお試しください' } },
        400,
      );
    }

    // 自動ログイン: セッションにuserIdとusernameを設定してセッション再生成
    const session = c.get('session');
    const now = Date.now();
    session.set('userId', user.id);
    session.set('username', user.username);
    session.set('createdAt', now);
    session.set('lastAccessedAt', now);
    regenerateSession(c, session);

    return c.json({ id: user.id, username: user.username }, 201);
  },
);

// POST /login — ログイン
authRoutes.post(
  '/login',
  loginRateLimiter,
  zValidator('json', loginSchema, (result, c) => {
    if (!result.success) {
      const details = buildValidationError(result.error);
      return c.json(
        { error: { code: 'VALIDATION_ERROR', message: 'バリデーションエラー', details } },
        400,
      );
    }
  }),
  async (c) => {
    const { username, password } = c.req.valid('json');

    const result = await authService.login(username, password);

    if ('reason' in result) {
      if (result.reason === 'user_not_found') {
        return c.json(
          { error: { code: 'AUTH_FAILED', message: 'ユーザーが見つかりません' } },
          401,
        );
      }
      return c.json(
        { error: { code: 'AUTH_FAILED', message: 'パスワードが違います' } },
        401,
      );
    }

    const user = result;
    const session = c.get('session');
    const now = Date.now();
    session.set('userId', user.id);
    session.set('username', user.username);
    session.set('createdAt', now);
    session.set('lastAccessedAt', now);
    regenerateSession(c, session);

    // 同時セッション数の上限チェック（BunSqliteStore使用時のみ動作）
    try {
      const sessionId = session.getCache()._id;
      if (sessionId) {
        enforceSessionLimit(user.id, sessionId);
      }
    } catch {
      // テスト環境（MemoryStore）では sessions テーブルがないためスキップ
    }

    return c.json({ id: user.id, username: user.username }, 200);
  },
);

// POST /logout — ログアウト
authRoutes.post('/logout', requireAuth, async (c) => {
  const session = c.get('session');
  authService.logout(session);
  return c.json({ message: 'ログアウトしました' }, 200);
});

// GET /me — 現在のユーザー情報
authRoutes.get('/me', requireAuth, async (c) => {
  const session = c.get('session');
  const userId = session.get('userId') as number;
  const username = session.get('username') as string;

  return c.json({ id: userId, username });
});

export default authRoutes;
