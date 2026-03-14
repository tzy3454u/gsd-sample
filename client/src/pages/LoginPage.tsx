import { useNavigate, useLocation } from 'react-router';
import { useUiStore } from '../stores/uiStore';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname ?? '/';
  const { authTab, setAuthTab } = useUiStore();

  const onSuccess = () => {
    navigate(from, { replace: true });
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <div className="w-full max-w-md bg-white rounded-xl shadow-md p-8">
        <h1 className="text-2xl font-bold text-center text-gray-800 mb-6">Todo App</h1>

        {/* Tab switcher */}
        <div className="flex border-b border-gray-200 mb-6">
          <button
            className={`flex-1 py-2 text-sm font-medium transition-colors ${
              authTab === 'login'
                ? 'border-b-2 border-blue-500 text-blue-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
            onClick={() => setAuthTab('login')}
          >
            ログイン
          </button>
          <button
            className={`flex-1 py-2 text-sm font-medium transition-colors ${
              authTab === 'register'
                ? 'border-b-2 border-blue-500 text-blue-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
            onClick={() => setAuthTab('register')}
          >
            新規登録
          </button>
        </div>

        {/* Placeholder content - forms implemented in Plan 02 */}
        <div className="text-center text-gray-500 py-8">
          <p className="text-sm">
            {authTab === 'login' ? 'ログインフォーム（Plan 02で実装）' : '登録フォーム（Plan 02で実装）'}
          </p>
          <button
            className="mt-4 text-xs text-blue-500 underline"
            onClick={onSuccess}
          >
            スキップ（開発用）
          </button>
        </div>
      </div>
    </div>
  );
}
