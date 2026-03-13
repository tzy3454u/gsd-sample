import { sqlite as productionSqlite } from '../db/client';
import type { Database } from 'bun:sqlite';

export type SessionRecord = {
  id: string;
  userId: number;
  createdAt: number;
  lastAccessedAt: number;
};

type RawSessionRow = {
  id: string;
  data: string;
};

/**
 * hono-sessions の BunSqliteStore が保存するセッションデータ構造。
 * Session.set(key, value) は _data[key] = { value, flash } として保存される。
 */
type SessionData = {
  _data: Record<string, { value: unknown; flash: boolean }>;
  _expire: string | null;
  _delete: boolean;
  _accessed: string | null;
  _id?: string;
};

/**
 * 指定ユーザーのすべてのアクティブセッションを取得する。
 * BunSqliteStore と同じ sqlite インスタンスを使用してフルスキャン後フィルタ。
 *
 * @param userId - 対象ユーザーID
 * @param db - 使用するSQLiteインスタンス（省略時は本番DB）
 */
export function getUserSessions(userId: number, db: Database = productionSqlite): SessionRecord[] {
  const rows = db.query<RawSessionRow, []>('SELECT id, data FROM sessions').all();
  const sessions: SessionRecord[] = [];

  for (const row of rows) {
    try {
      const parsed = JSON.parse(row.data) as SessionData;
      // hono-sessions は _data フィールドに { key: { value, flash } } 形式で保存する
      const sessionUserId = parsed._data?.['userId']?.value as number | undefined;
      if (sessionUserId === userId) {
        sessions.push({
          id: row.id,
          userId,
          createdAt: (parsed._data?.['createdAt']?.value as number | undefined) ?? 0,
          lastAccessedAt: (parsed._data?.['lastAccessedAt']?.value as number | undefined) ?? 0,
        });
      }
    } catch {
      // JSONパースエラーは無視（破損データ）
    }
  }

  return sessions;
}

/**
 * 指定セッションIDのセッションを削除する。
 *
 * @param sessionId - 削除するセッションID
 * @param db - 使用するSQLiteインスタンス（省略時は本番DB）
 */
export function deleteSession(sessionId: string, db: Database = productionSqlite): void {
  db.query('DELETE FROM sessions WHERE id = $id').run({ $id: sessionId });
}

/**
 * ユーザーのセッション数が上限を超えた場合、最古のセッションを削除する。
 * currentSessionId は削除対象から除外する。
 *
 * @param userId - 対象ユーザーID
 * @param currentSessionId - 保持するセッションID（削除対象から除外）
 * @param limit - セッション数の上限（デフォルト5）
 * @param db - 使用するSQLiteインスタンス（省略時は本番DB）
 */
export function enforceSessionLimit(
  userId: number,
  currentSessionId: string,
  limit: number = 5,
  db: Database = productionSqlite,
): void {
  const sessions = getUserSessions(userId, db);

  // 現在のセッションを除外してcreatedAt昇順でソート
  const otherSessions = sessions
    .filter((s) => s.id !== currentSessionId)
    .sort((a, b) => a.createdAt - b.createdAt);

  // 上限を超えた分の最古セッションを削除
  // (現在のセッション含めてlimit超えになる場合に削除)
  const totalCount = otherSessions.length + 1; // +1 for current session
  if (totalCount > limit) {
    const deleteCount = totalCount - limit;
    for (let i = 0; i < deleteCount; i++) {
      deleteSession(otherSessions[i].id, db);
    }
  }
}
