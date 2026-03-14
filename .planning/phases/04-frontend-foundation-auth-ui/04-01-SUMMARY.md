---
phase: 04-frontend-foundation-auth-ui
plan: 01
subsystem: ui
tags: [react, vite, tailwindcss, tanstack-query, react-router, zustand, typescript, vitest]

# 依存関係グラフ
requires:
  - phase: 02-backend-authentication-api
    provides: CSRF token endpoint, auth API endpoints (register/login/logout/me/sessions/revoke), CORS configured for localhost:5173
  - phase: 01-foundation-db-setup
    provides: API error response format { error: { code, message, details? } }
provides:
  - Vite 6 + React 19 dev server at localhost:5173
  - CSRF-aware fetch wrapper (apiFetch, clearCsrfCache)
  - TanStack Query auth hooks (useAuth, useLogin, useRegister, useLogout)
  - React Router v7 protected routes with /login redirect
  - Zustand UI state store (authTab, sessionModalOpen)
  - AppLayout with header (Todo App title + logout button)
  - LoginPage skeleton with login/register tab UI
  - DashboardPage placeholder
  - Vitest + React Testing Library test infrastructure
affects:
  - 04-02 (auth forms implementation — LoginPage, RegisterForm, SessionList)
  - 04-03 (session management UI)
  - 05-frontend-todo-ui (builds on this routing and auth foundation)

# 技術追跡
tech-stack:
  added:
    - react@19
    - react-dom@19
    - vite@6 + @vitejs/plugin-react
    - tailwindcss@4 + @tailwindcss/vite (CSS-first, no tailwind.config.js)
    - react-router@7 (react-router-dom integrated)
    - "@tanstack/react-query@5"
    - zustand@5
    - react-hook-form@7 + @hookform/resolvers@3
    - zod@3
    - date-fns@4
    - vitest@3 + jsdom + @testing-library/react@16 + @testing-library/jest-dom
  patterns:
    - CSRF token caching with auto-invalidation on 401/403 and after login/register
    - TanStack Query for server state (auth/me), Zustand for UI local state
    - React Router v7 nested layout pattern (ProtectedRoute > AppLayout > pages)
    - All React Router imports from 'react-router' (not 'react-router-dom')

key-files:
  created:
    - client/package.json
    - client/vite.config.ts
    - client/tsconfig.json
    - client/tsconfig.app.json
    - client/tsconfig.node.json
    - client/index.html
    - client/src/main.tsx
    - client/src/index.css
    - client/src/vite-env.d.ts
    - client/src/test/setup.ts
    - client/src/api/client.ts
    - client/src/api/auth.ts
    - client/src/hooks/useAuth.ts
    - client/src/stores/uiStore.ts
    - client/src/router/index.tsx
    - client/src/router/ProtectedRoute.tsx
    - client/src/layouts/AppLayout.tsx
    - client/src/layouts/AuthLayout.tsx
    - client/src/pages/LoginPage.tsx
    - client/src/pages/DashboardPage.tsx
  modified: []

key-decisions:
  - "API_BASE is http://localhost:3000/api/v1 (no Vite proxy — CORS already configured on server)"
  - "Tailwind v4 CSS-first: @import 'tailwindcss' in index.css, no tailwind.config.js"
  - "useAuth uses staleTime:Infinity + retry:false to avoid 401 retry loops"
  - "clearCsrfCache() called after login/register to handle session regeneration"
  - "Navigate uses replace={true} and state={{ from: location }} to prevent redirect loops"
  - "All router imports from 'react-router' (v7 unified package, not react-router-dom)"

patterns-established:
  - "Pattern: apiFetch wrapper auto-injects X-CSRF-Token for POST/PUT/PATCH/DELETE"
  - "Pattern: useAuth() returns { user, isLoading, isAuthenticated } from TanStack Query cache"
  - "Pattern: ProtectedRoute shows spinner during auth check, redirects unauthenticated users"

requirements-completed: []

# メトリクス
duration: 4min
completed: 2026-03-14
---

# Phase 04 Plan 01: Frontend Foundation サマリー

**React 19 + Vite 6 + Tailwind v4 スキャフォールド、CSRF対応fetchラッパー、TanStack Query認証フック、React Router v7保護ルーティング基盤の構築**

## パフォーマンス

- **所要時間:** 4 min
- **開始:** 2026-03-14T04:41:24Z
- **完了:** 2026-03-14T04:45:02Z
- **タスク:** 2
- **変更ファイル:** 20

## 成果

- Vite 6 + React 19 + Tailwind CSS v4 プロジェクトスキャフォールド完了（TypeScript型チェック通過）
- CSRFトークンキャッシュ管理とセッション再生成後の自動クリアを持つAPIクライアント層確立
- TanStack Query v5による認証状態管理フック（useAuth/useLogin/useRegister/useLogout）
- React Router v7ネスト保護ルート（ProtectedRoute > AppLayout > pages）と/loginリダイレクト
- Vitest + React Testing Library テストインフラ動作確認済み

## タスクコミット

各タスクはアトミックにコミットされました:

1. **Task 1: Viteプロジェクトスキャフォールド + 全依存関係インストール + テストインフラ** - `c48c713` (chore)
2. **Task 2: APIクライアント + 認証フック + ルーティング + レイアウト + ページ骨格** - `349f53e` (feat)

**Plan metadata:** (docs commit below)

## 作成/変更ファイル

- `client/package.json` - React 19, react-router v7, TanStack Query v5, Zustand v5, Tailwind v4, Vitest依存関係
- `client/vite.config.ts` - @tailwindcss/viteプラグイン、Vitestのjsdom環境設定
- `client/tsconfig.json`, `client/tsconfig.app.json`, `client/tsconfig.node.json` - TypeScript設定
- `client/index.html` - HTMLエントリーポイント
- `client/src/main.tsx` - QueryClientProvider + RouterProviderエントリーポイント
- `client/src/index.css` - `@import "tailwindcss"` (Tailwind v4 CSS-first)
- `client/src/vite-env.d.ts` - Vite型定義
- `client/src/test/setup.ts` - @testing-library/jest-domセットアップ
- `client/src/api/client.ts` - CSRFトークン管理fetchラッパー (apiFetch, clearCsrfCache)
- `client/src/api/auth.ts` - 認証API関数 (authApi)
- `client/src/hooks/useAuth.ts` - TanStack Query認証フック (useAuth, useLogin, useRegister, useLogout, AUTH_QUERY_KEY)
- `client/src/stores/uiStore.ts` - Zustand UIストア (authTab, sessionModalOpen)
- `client/src/router/index.tsx` - createBrowserRouterルーティング設定
- `client/src/router/ProtectedRoute.tsx` - ルートガード（ローディングスピナー + /loginリダイレクト）
- `client/src/layouts/AppLayout.tsx` - ヘッダー（「Todo App」+ ユーザー名 + ログアウトボタン）+ Outlet
- `client/src/layouts/AuthLayout.tsx` - シンプルな認証レイアウトラッパー
- `client/src/pages/LoginPage.tsx` - ログイン/登録タブ切り替えスケルトン
- `client/src/pages/DashboardPage.tsx` - ダッシュボードプレースホルダー

## 行われた決定

- **Viteプロキシ不使用**: サーバー側でCORSが設定済みのためプロキシ不要。API_BASEを`http://localhost:3000/api/v1`に直接設定
- **Tailwind v4 CSS-first**: `tailwind.config.js`を作成せず、CSSに`@import "tailwindcss"`のみ記述
- **zod@3固定**: @hookform/resolversとの型互換性問題があるためv4ではなくv3を使用
- **staleTime:Infinity + retry:false**: 未認証時の無限リトライを防ぎ、手動invalidateまで再取得しないよう設定

## プランからの逸脱

None - plan executed exactly as written.

## 発生した問題

- `npm create vite@latest . -- --template react-ts` がキャンセルされた（既存のpackage.jsonが原因）。手動でファイルを作成することで解決。影響なし。

## ユーザーセットアップが必要

なし - 外部サービスの設定は不要です。

## 次フェーズの準備状況

- フロントエンド基盤完了。Plan 02でLoginPage/RegisterFormの詳細実装が可能
- `cd client && npm run dev` でVite dev server起動可能（localhost:5173）
- TypeScript型チェック通過、Vitest実行環境整備済み
- バックエンドAPI（localhost:3000）との統合はCORS設定済みで準備完了

---
*Phase: 04-frontend-foundation-auth-ui*
*Completed: 2026-03-14*
