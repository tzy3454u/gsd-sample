// セッション再生成ヘルパー（AUTH-06: セッション固定攻撃防止）
// Phase 2 のログインルートがこの関数を使用する
//
// Wave 0 確認:
// hono-sessions v0.8.1 では session.rotateSessionKey() は存在しない。
// 代わりに c.set("session_key_rotation", true) をセットすることで、
// セッションミドルウェアがレスポンス後にセッションIDを再生成する。
import type { Context } from 'hono';
import type { Session } from 'hono-sessions';

const EXTEND_THRESHOLD_MS = 30 * 60 * 1000; // 30分

/**
 * ログイン成功時に呼び出すセッション再生成ヘルパー。
 *
 * - セッションIDを再生成してセッション固定攻撃を防止する
 * - CSRFトークンを再生成（ログイン前のトークンを無効化）
 * - スライド延長タイムスタンプをリセット
 *
 * @param c - Hono Context（session_key_rotation フラグを設定するため必要）
 * @param session - hono-sessions の Session インスタンス
 */
export function regenerateSession(c: Context, session: Session): void {
  // hono-sessions の session_key_rotation フラグを設定
  // → セッションミドルウェアがレスポンス後に旧セッションを削除し新IDで再作成する
  c.set('session_key_rotation', true);

  // CSRFトークンを再生成（ログイン前のトークンを無効化してCSRF保護を強化）
  session.set('csrfToken', crypto.randomUUID());

  // スライド延長タイムスタンプをリセット（新しいセッション開始から30分後に設定）
  session.set('_extendAfter', Date.now() + EXTEND_THRESHOLD_MS);
}
