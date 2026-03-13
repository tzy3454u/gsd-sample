import { sqlite } from '../db/client';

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
 * 指定ユーザーのすべてのアクティブセッションを取得する。
 * BunSqliteStore と同じ sqlite インスタンスを使用してフルスキャン後フィルタ。
 */
export function getUserSessions(userId: number): SessionRecord[] {
  const rows = sqlite.query<RawSessionRow, []>('SELECT id, data FROM sessions').all();
  const sessions: SessionRecord[] = [];

  for (const row of rows) {
    try {
      const parsed = JSON.parse(row.data) as Record<string, unknown>;
      // hono-sessions の BunSqliteStore は data フィールドに暗号化されたセッションデータを格納するが、
      // テスト環境（MemoryStore）では session.repository.ts のフルスキャンは動作しない。
      // 本番環境（BunSqliteStore）でのみ使用される。
      const sessionUserId = (parsed['userId'] as number | undefined) ??
        (parsed['_d'] as Record<string, unknown> | undefined)?.['userId'] as number | undefined;
      if (sessionUserId === userId) {
        sessions.push({
          id: row.id,
          userId,
          createdAt: (parsed['createdAt'] as number | undefined) ?? 0,
          lastAccessedAt: (parsed['lastAccessedAt'] as number | undefined) ?? 0,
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
 */
export function deleteSession(sessionId: string): void {
  sqlite.query('DELETE FROM sessions WHERE id = $id').run({ $id: sessionId });
}

/**
 * ユーザーのセッション数が上限を超えた場合、最古のセッションを削除する。
 * currentSessionId は削除対象から除外する。
 */
export function enforceSessionLimit(
  userId: number,
  currentSessionId: string,
  limit: number = 5,
): void {
  const sessions = getUserSessions(userId);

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
      deleteSession(otherSessions[i].id);
    }
  }
}
