import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { ja } from 'date-fns/locale';
import { useSessions, useRevokeSession } from '../../hooks/useSessions';
import { ConfirmDialog } from '../ui/ConfirmDialog';

export function SessionList() {
  const { data: sessions, isLoading, isError } = useSessions();
  const revokeSession = useRevokeSession();
  const [revokeTarget, setRevokeTarget] = useState<string | null>(null);

  if (isLoading) {
    return <p className="text-sm text-gray-500 py-4 text-center">読み込み中...</p>;
  }

  if (isError || !sessions) {
    return (
      <p className="text-sm text-red-500 py-4 text-center">
        セッション一覧の取得に失敗しました
      </p>
    );
  }

  const handleRevoke = () => {
    if (!revokeTarget) return;
    revokeSession.mutate(revokeTarget, {
      onSuccess: () => setRevokeTarget(null),
    });
  };

  return (
    <div className="space-y-3">
      {sessions.map((session) => (
        <div
          key={session.id}
          className="flex items-start justify-between p-4 bg-gray-50 rounded-lg border border-gray-200"
        >
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2">
              {session.current && (
                <span className="bg-green-100 text-green-800 text-xs px-2 py-0.5 rounded-full font-medium">
                  現在
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500">
              作成:{' '}
              {formatDistanceToNow(new Date(session.createdAt), {
                addSuffix: true,
                locale: ja,
              })}
            </p>
            <p className="text-xs text-gray-500">
              最終アクセス:{' '}
              {formatDistanceToNow(new Date(session.lastAccessedAt), {
                addSuffix: true,
                locale: ja,
              })}
            </p>
          </div>
          <button
            onClick={() => setRevokeTarget(session.id)}
            disabled={session.current}
            className={`ml-4 flex-shrink-0 text-sm font-medium transition-colors ${
              session.current
                ? 'text-gray-400 opacity-50 cursor-not-allowed'
                : 'text-red-600 hover:text-red-800'
            }`}
            aria-label="無効化"
          >
            無効化
          </button>
        </div>
      ))}

      <ConfirmDialog
        open={revokeTarget !== null}
        title="セッションの無効化"
        message="このセッションを無効化しますか？ログアウトされます。"
        confirmLabel="無効化"
        onConfirm={handleRevoke}
        onCancel={() => setRevokeTarget(null)}
        loading={revokeSession.isPending}
      />
    </div>
  );
}
