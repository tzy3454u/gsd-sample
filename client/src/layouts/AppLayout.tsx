import { Outlet } from 'react-router';
import { Toaster } from 'sonner';
import { useUiStore } from '../stores/uiStore';
import { UserMenu } from '../components/ui/UserMenu';
import { SessionList } from '../components/auth/SessionList';

export function AppLayout() {
  const sessionModalOpen = useUiStore((s) => s.sessionModalOpen);
  const setSessionModalOpen = useUiStore((s) => s.setSessionModalOpen);

  return (
    <div className="min-h-screen bg-gray-50">
      <Toaster position="top-right" richColors duration={4000} />
      <header className="bg-white border-b border-gray-200 px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <span className="text-lg font-semibold text-gray-900">Todo App</span>
          <UserMenu />
        </div>
      </header>
      <main className="max-w-4xl mx-auto">
        <Outlet />
      </main>

      {sessionModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-40">
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-lg max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">セッション管理</h2>
              <button
                onClick={() => setSessionModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
                aria-label="閉じる"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <SessionList />
          </div>
        </div>
      )}
    </div>
  );
}
