# Phase 4: Frontend Foundation & Auth UI - Research

**Researched:** 2026-03-14
**Domain:** React 19 + Vite + Tailwind CSS v4 + React Router v7 + TanStack Query v5 + Zustand v5 (SPA with cookie-based auth)
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

- **スタック固定:** React 19 + Vite 6 + Tailwind CSS v4 + React Router v7
- **状態管理:** TanStack Query（サーバー状態）+ Zustand（UIローカル状態）
- **フォームUI:** ログイン/登録は同一ページ（/login）でタブ切り替え
- **ルーティング:** /login（未認証）、/（認証後メインページ・Phase 4ではプレースホルダー）
- **認証フォームデザイン:**
  - センターカードレイアウト
  - バリデーションエラーはリアルタイム表示
  - パスワードフィールドに表示/非表示トグル（目のアイコン）
  - APIエラーはフォーム上部にアラート表示
- **バリデーションルール（Phase 2確定）:** ユーザー名3-30文字（英数字・_・-、先頭英字）、パスワード8文字以上（英字+数字各1つ以上）
- **セッション管理UI:**
  - 作成日時・最終アクセス日時（相対表示）
  - 現在のセッションに「現在」バッジ
  - セッションIDは非表示
  - 無効化前に確認ダイアログ
  - 現在のセッションは無効化ボタンを非活性
- **ヘッダー:** 左にアプリ名「Todo App」、右にユーザー名+ログアウトボタン（アイコン）。ログイン画面ではヘッダー非表示または名前のみ
- **リダイレクト:** 未認証→/loginにリダイレクト、ログイン後に元のページへ戻る
- **バージョン方針:** 可能な限り最新バージョンを使用

### Claude's Discretion

- 認証状態確認中（/auth/meロード中）のローディング表示方法
- セッション管理の配置（専用ページ /settings vs モーダル vs ドロップダウン内）
- Tailwind CSSのテーマ設定・カラーパレット
- フォームコンポーネントの具体的なスタイリング
- ディレクトリ構成（components/pages/hooks等の配置）

### Deferred Ideas (OUT OF SCOPE)

なし — discussion stayed within phase scope

</user_constraints>

---

## Summary

Phase 4はクライアント側のフロントエンド基盤を構築するフェーズ。`client/` ディレクトリはpackage.jsonのみの空状態であり、React 19 + Vite + Tailwind CSS v4 + React Router v7のフルセットアップが必要。Phase 2で構築済みの認証API（cookie + CSRF）と統合するため、`credentials: 'include'` + CSRFトークン管理が必須の実装要件となる。

TanStack Query v5をサーバー状態（`/api/v1/auth/me` + セッション一覧）に使用し、Zustand v5をUIローカル状態（モーダル開閉、タブ状態等）に使用する分離パターンが標準。React Router v7はv7から`react-router-dom`が`react-router`に統合されており、インポート元の変更が必要な点に注意。

フォームはReact Hook Form v7 + Zodリゾルバーでバリデーションを実装。相対日時表示（「2時間前」）はdate-fnsの`formatDistanceToNow`を使用。テストはVitest + React Testing Library。

**Primary recommendation:** `npm create vite@latest . -- --template react-ts` でscaffold後、React 19・依存関係を追加インストールし、CSRFトークン管理を持つAPIクライアント層を早期に実装する。

---

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| react | 19.x | UIレンダリング | プロジェクト決定済み |
| react-dom | 19.x | DOMバインディング | reactと同バージョン必須 |
| vite | 6.x | ビルドツール・開発サーバー | プロジェクト決定済み |
| @vitejs/plugin-react | 4.x | Vite用Reactプラグイン（Babel） | Vite公式推奨、React 19対応 |
| tailwindcss | 4.x | ユーティリティCSS | プロジェクト決定済み |
| @tailwindcss/vite | 4.x | Tailwind v4 Viteプラグイン | v4の標準インストール方法 |
| react-router | 7.x | SPAルーティング | プロジェクト決定済み（v7でreact-router-domと統合） |
| @tanstack/react-query | 5.x | サーバー状態管理 | プロジェクト決定済み |
| zustand | 5.x | UIローカル状態管理 | プロジェクト決定済み |
| typescript | 5.x | 型安全性 | Vite react-tsテンプレート標準 |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| react-hook-form | 7.x | フォーム状態管理 | ログイン・登録フォームのバリデーション |
| @hookform/resolvers | 3.x | ZodをRHFリゾルバーとして使用 | zodを使ったスキーマバリデーション |
| zod | 3.x | スキーマバリデーション | フォームのクライアントサイドバリデーション |
| date-fns | 4.x | 日付ユーティリティ | セッション一覧の相対日時表示 |
| vitest | 3.x | テストランナー | Viteと親和性が高いテストフレームワーク |
| @testing-library/react | 16.x | コンポーネントテスト | UIテスト標準 |
| @testing-library/user-event | 14.x | ユーザー操作シミュレート | フォーム操作テスト |
| jsdom | latest | DOM環境エミュレート | Vitest用テスト環境 |

**注意:** Zod v4（4.x）は`@hookform/resolvers`との型互換性問題が報告されている（2026-01時点）。安全のため`zod@3.x`を使用すること。バックエンドのバリデーションルールもZod v3で実装済み。

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| React Hook Form | Native form state | RHFはリアルタイムバリデーション・dirty追跡・エラー管理を手動実装なしに提供 |
| date-fns | dayjs / Intl.RelativeTimeFormat | date-fnsはTree-shaking最適化・型安全・豊富なAPI。Intl.RelativeTimeFormatは依存なしだが細粒度の「X分前」表示に追加処理が必要 |
| TanStack Query for auth | Context + useEffect | TanStack Queryはloading/error状態・キャッシュ・invalidateを一元管理 |

**Installation:**
```bash
# Viteプロジェクトのscaffold（clientディレクトリ内で実行）
npm create vite@latest . -- --template react-ts

# React 19に更新
npm install react@19 react-dom@19 @types/react@19 @types/react-dom@19

# ルーティング・状態管理
npm install react-router @tanstack/react-query zustand

# Tailwind CSS v4（Viteプラグイン方式）
npm install tailwindcss @tailwindcss/vite

# フォーム・バリデーション
npm install react-hook-form @hookform/resolvers zod@3

# ユーティリティ
npm install date-fns

# テスト
npm install -D vitest jsdom @testing-library/react @testing-library/dom @testing-library/jest-dom @testing-library/user-event
```

---

## Architecture Patterns

### Recommended Project Structure

```
client/src/
├── api/                  # APIクライアント（fetch wrapper、CSRFトークン管理）
│   ├── client.ts         # fetch wrapper with CSRF header injection
│   └── auth.ts           # 認証API関数（register, login, logout, me, sessions, revoke）
├── components/           # 再利用可能なUIコンポーネント
│   ├── ui/               # 基底UIパーツ（Button, Input, Card, Dialog等）
│   └── auth/             # 認証ドメイン専用コンポーネント
│       ├── LoginForm.tsx
│       ├── RegisterForm.tsx
│       └── SessionList.tsx
├── pages/                # ページコンポーネント（ルートに対応）
│   ├── LoginPage.tsx     # /login — ログイン/登録タブ切り替え
│   └── DashboardPage.tsx # / — Phase 4ではプレースホルダー
├── hooks/                # カスタムhooks
│   ├── useAuth.ts        # useQuery('/auth/me')ラッパー
│   └── useSessions.ts    # useQuery('/auth/sessions')ラッパー
├── stores/               # Zustandストア
│   └── uiStore.ts        # UIローカル状態（モーダル、タブ等）
├── router/               # React Routerルーティング設定
│   ├── index.tsx         # createBrowserRouter設定
│   └── ProtectedRoute.tsx
├── layouts/              # レイアウトコンポーネント
│   ├── AppLayout.tsx     # ヘッダー付き認証済みレイアウト
│   └── AuthLayout.tsx    # ヘッダーなし認証レイアウト
├── main.tsx              # エントリーポイント
└── index.css             # @import "tailwindcss";
```

### Pattern 1: CSRFトークン管理を持つAPIクライアント

**What:** state-changingリクエスト（POST/PATCH/DELETE）の前にCSRFトークンを取得してヘッダーに付与するfetchラッパー
**When to use:** すべての認証APIリクエスト

```typescript
// Source: server/src/middleware/csrf.ts の実装に基づく
// client/src/api/client.ts

let csrfToken: string | null = null;

async function getCsrfToken(): Promise<string> {
  if (csrfToken) return csrfToken;
  const res = await fetch('/api/v1/csrf-token', {
    credentials: 'include',
  });
  const data = await res.json();
  csrfToken = data.csrfToken;
  return csrfToken!;
}

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const method = (init.method ?? 'GET').toUpperCase();
  const unsafeMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string>),
  };

  if (unsafeMethods.has(method)) {
    headers['X-CSRF-Token'] = await getCsrfToken();
  }

  const res = await fetch(`/api/v1${path}`, {
    ...init,
    credentials: 'include',  // HttpOnly Cookieを送受信
    headers,
  });

  // 401応答でCSRFトークンキャッシュをクリア
  if (res.status === 401 || res.status === 403) {
    csrfToken = null;
  }

  return res;
}
```

**重要な落とし穴:** CSRFトークンはセッション再生成（ログイン・登録）後に無効化される。ログイン後にCSRFトークンキャッシュをクリアして次回リクエスト時に再取得させること。

### Pattern 2: TanStack Query v5 によるauth状態管理

**What:** `/auth/me` エンドポイントをTanStack Queryで管理し、アプリ全体の認証状態として使用
**When to use:** 認証状態の確認・ユーザー情報の取得

```typescript
// Source: TanStack Query v5 official docs
// client/src/hooks/useAuth.ts

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../api/client';

export const AUTH_QUERY_KEY = ['auth', 'me'];

export function useAuth() {
  const { data: user, isLoading, error } = useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: async () => {
      const res = await apiFetch('/auth/me');
      if (res.status === 401) return null;  // 未認証は null を返す（エラーにしない）
      if (!res.ok) throw new Error('Failed to fetch user');
      return res.json();
    },
    staleTime: Infinity,     // 手動invalidateまで再取得しない
    retry: false,            // 401で無限リトライしない
  });

  return { user, isLoading, isAuthenticated: !!user };
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (creds: { username: string; password: string }) => {
      const res = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify(creds),
      });
      if (!res.ok) throw await res.json();
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY });
      // CSRFトークンキャッシュをクリア（セッション再生成後）
    },
  });
}
```

### Pattern 3: React Router v7 Protected Routes（Declarative Mode）

**What:** 認証状態に基づいてルートを保護し、未認証ユーザーをloginにリダイレクト
**When to use:** 認証が必要なページすべて

```typescript
// Source: React Router v7 docs, robinwieruch.de/react-router-private-routes
// client/src/router/ProtectedRoute.tsx

import { Navigate, useLocation, Outlet } from 'react-router';
import { useAuth } from '../hooks/useAuth';

export function ProtectedRoute() {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <div>Loading...</div>;  // ローディング表示（Claude裁量）
  }

  if (!user) {
    // 元のページのパスをstateに保持してリダイレクト
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}
```

```typescript
// client/src/router/index.tsx
import { createBrowserRouter } from 'react-router';
import { ProtectedRoute } from './ProtectedRoute';
import { LoginPage } from '../pages/LoginPage';
import { DashboardPage } from '../pages/DashboardPage';
import { AppLayout } from '../layouts/AppLayout';

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          {
            path: '/',
            element: <DashboardPage />,
          },
        ],
      },
    ],
  },
]);
```

```typescript
// ログイン後に元のページへリダイレクト
// client/src/pages/LoginPage.tsx

import { useNavigate, useLocation } from 'react-router';

function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: Location })?.from?.pathname ?? '/';

  const onLoginSuccess = () => {
    navigate(from, { replace: true });
  };
  // ...
}
```

### Pattern 4: Tailwind CSS v4 のセットアップ

**What:** v4はvite.config.tsにプラグインを追加し、CSSに`@import "tailwindcss"`を記述するだけ
**When to use:** Viteプロジェクトへのインストール時

```typescript
// Source: tailwindcss.com/blog/tailwindcss-v4 (official)
// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),  // @tailwindcss/vite プラグイン
  ],
});
```

```css
/* src/index.css — Tailwind v4の全設定はここだけ */
@import "tailwindcss";

/* カスタムテーマはCSS変数で定義 */
@theme {
  --color-primary: oklch(0.6 0.2 250);
  /* ... */
}
```

**v3からの重要な変更:**
- `tailwind.config.js` は不要（CSSファイルで設定）
- `@tailwind base/components/utilities` の代わりに `@import "tailwindcss"`
- コンテンツ検出は自動（`content`配列の設定不要）
- PostCSSは不要（Viteプラグインが処理）

### Pattern 5: Zustand v5 UIローカル状態

**What:** モーダル・タブ等のUIローカル状態をZustandで管理
**When to use:** フォームタブ切り替え、セッション管理モーダル等

```typescript
// Source: Zustand official docs, jsdev.space/howto/zustand5-react
// client/src/stores/uiStore.ts

import { create } from 'zustand';

interface UiState {
  authTab: 'login' | 'register';
  sessionModalOpen: boolean;
  setAuthTab: (tab: 'login' | 'register') => void;
  setSessionModalOpen: (open: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  authTab: 'login',
  sessionModalOpen: false,
  setAuthTab: (tab) => set({ authTab: tab }),
  setSessionModalOpen: (open) => set({ sessionModalOpen: open }),
}));
```

### Anti-Patterns to Avoid

- **ContextでAPIレスポンスをキャッシュ:** TanStack QueryのキャッシュをContext経由でコピーしない。`useAuth()`を各コンポーネントで直接呼ぶ（キャッシュは共有される）
- **CSRFトークンなしでPOST:** `apiFetch`を使わず生fetchでPOSTするとCSRFエラー(403)になる
- **ログイン後にCSRFキャッシュを保持:** セッション再生成後は古いCSRFトークンが無効になる
- **`credentials: 'include'`の省略:** HttpOnly Cookieが送受信されず401になる
- **react-router-domのインポート:** v7では`react-router`のみ使用（react-router-domは廃止）

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| フォームバリデーション | カスタムエラー状態管理 | React Hook Form + Zod | dirty追跡・フォーカス管理・エラー表示の手動実装は多くのエッジケースがある |
| 相対日時表示 | `Date.now() - timestamp`の手動計算 | date-fns `formatDistanceToNow` | タイムゾーン・ロケール・「たった今」判定等の細かいケース |
| サーバー状態管理 | useEffectによる手動fetch | TanStack Query | loading/error状態・重複リクエスト排除・キャッシュ無効化の手動実装は複雑 |
| グローバルRouter | Contextによるカスタムルーティング | React Router v7 | ブラウザ履歴管理・ネストレイアウト・状態復元 |

**Key insight:** フォームバリデーションとフェッチ状態の手動実装はバグの温床。標準ライブラリに委譲することで認証ロジック本体に集中できる。

---

## Common Pitfalls

### Pitfall 1: ログイン後のCSRFトークン無効化

**What goes wrong:** ログイン・登録API呼び出し後（セッション再生成される）、次のPOSTリクエストが403 CSRF Forbidden
**Why it happens:** セッション再生成でセッション内のCSRFトークンが変わるが、フロントエンドは古いトークンをキャッシュしている
**How to avoid:** `apiFetch`のCSRFトークンキャッシュを、ログイン・登録成功後にクリアする（`csrfToken = null`）
**Warning signs:** ログインは成功するが、直後のAPI呼び出しが403

### Pitfall 2: `/auth/me` 401を例外として扱う

**What goes wrong:** TanStack Queryのデフォルトは3回リトライ。未認証（401）でも3回リトライしてアプリ初期化が遅延
**Why it happens:** `useQuery`のデフォルトは`retry: 3`
**How to avoid:** `useAuth`フックで`retry: false`を設定。401は「未認証」として`null`を返し、エラーにしない
**Warning signs:** ページロード時に3回分のAPIリクエストが飛ぶ

### Pitfall 3: React Router v7の`react-router-dom`インポート

**What goes wrong:** `import { ... } from 'react-router-dom'`は古いv6のパターン。v7ではパッケージが統合
**Why it happens:** v7でreact-router-domがreact-routerに統合されたが、学習データが古い
**How to avoid:** すべてのRouterインポートを`from 'react-router'`に統一
**Warning signs:** TypeScriptエラーまたはreact-router-domが別パッケージとして存在する

### Pitfall 4: Tailwind v4の設定ミス（v3パターンの混在）

**What goes wrong:** v3の`tailwind.config.js`と`@tailwind directives`をそのまま使うとスタイルが適用されない
**Why it happens:** v4はCSS-first設定に移行。PostCSSプラグインとViteプラグインの混在も動作不安定
**How to avoid:** `@tailwindcss/vite`を使用し、CSSは`@import "tailwindcss"`のみ。`tailwind.config.js`を作成しない
**Warning signs:** クラスが適用されない、ビルドは通るがスタイルが出ない

### Pitfall 5: `<Navigate>`のreplaceなしリダイレクト

**What goes wrong:** ブラウザの戻るボタンでリダイレクトループが発生する
**Why it happens:** `replace`なしだと履歴スタックに/loginが積まれ続ける
**How to avoid:** `<Navigate to="/login" state={{ from: location }} replace />` — 必ず`replace`を付ける
**Warning signs:** ブラウザの戻るボタンを押すとloginにリダイレクトされる

### Pitfall 6: セッション管理画面で現在のセッションIDを比較する方法

**What goes wrong:** セッション一覧でどれが「現在」か判定できない
**Why it happens:** セッションIDはHttpOnly Cookieに入っておりフロントから読めない
**How to avoid:** バックエンドのAPIが既に`current: boolean`フィールドを返している。フロントはこれを使うだけでよい。セッションIDのUI表示は不要
**Warning signs:** セッション一覧APIレスポンスの`current`フィールドを見落とす

---

## Code Examples

Verified patterns from official sources:

### Vitest設定（テスト環境）

```typescript
// Source: vitest.dev/guide, robinwieruch.de/vitest-react-testing-library
// vite.config.ts

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
});
```

```typescript
// src/test/setup.ts
import '@testing-library/jest-dom';
```

### QueryClient設定（main.tsx）

```typescript
// Source: TanStack Query v5 official docs
// client/src/main.tsx

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router';
import { router } from './router';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,        // 認証エラーで無限リトライしない
      staleTime: 30_000,   // 30秒はrefetchしない（デフォルト0）
    },
  },
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={queryClient}>
    <RouterProvider router={router} />
  </QueryClientProvider>
);
```

### セッション一覧の相対日時表示

```typescript
// Source: date-fns official docs
import { formatDistanceToNow } from 'date-fns';
import { ja } from 'date-fns/locale';

function SessionItem({ session }: { session: Session }) {
  return (
    <div>
      {session.current && <span>現在</span>}
      <p>作成: {formatDistanceToNow(new Date(session.createdAt), { addSuffix: true, locale: ja })}</p>
      <p>最終アクセス: {formatDistanceToNow(new Date(session.lastAccessedAt), { addSuffix: true, locale: ja })}</p>
    </div>
  );
}
```

### React Hook Form + Zod（登録フォーム）

```typescript
// Source: react-hook-form.com/get-started, freecodecamp.org/news/react-form-validation-zod
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

// バックエンドと同じバリデーションルール（Phase 2確定済み）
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

type RegisterFormData = z.infer<typeof registerSchema>;

function RegisterForm() {
  const { register, handleSubmit, formState: { errors } } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    mode: 'onChange',  // リアルタイムバリデーション
  });
  // ...
}
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| react-router-dom | react-router (統合) | v7 (2024) | パッケージ1つに統合。インポートは`from 'react-router'` |
| tailwind.config.js | CSS-first設定（@theme） | v4 (2024) | config不要。cssファイルでテーマ定義 |
| postcss-import + postcss | @tailwindcss/vite | v4 (2024) | PostCSS設定不要 |
| @tailwind directives | @import "tailwindcss" | v4 (2024) | 単一import |
| TanStack Query v4 `cacheTime` | v5 `gcTime` | v5 (2023) | パラメータ名変更 |
| React 18 use(context) | React 19 use(promise) | v19 (2024) | Suspenseと統合 |

**Deprecated/outdated:**
- `create-react-app`: 公式非推奨（2025）。Viteに移行
- `react-router-dom`: v7でreact-routerに統合。インストール不要
- `tailwind.config.js`のcontentパス設定: v4で自動検出に変更

---

## Open Questions

1. **セッション管理の配置（Claude裁量）**
   - What we know: CONTEXT.mdでClaude裁量とされている
   - Options: (a) ヘッダードロップダウン内モーダル / (b) /settings専用ページ / (c) ヘッダーからモーダルを開く
   - Recommendation: ヘッダーのユーザー名クリックでドロップダウン → 「セッション管理」でモーダル表示。専用ページより発見しやすく、URLを汚さない

2. **ローディング状態の実装（Claude裁量）**
   - What we know: `/auth/me`のロード中に何かを表示する必要がある
   - What's unclear: Suspense vs 条件分岐
   - Recommendation: シンプルなフルスクリーンのローディングスピナー（条件分岐で実装）。React 19のSuspenseは追加設定が必要で過剰

3. **Viteプロキシ設定の要否**
   - What we know: CORSは`server/src/middleware/cors.ts`で許可済み（localhost:5173を明示的に許可）
   - What's unclear: 開発時にViteプロキシが必要かどうか
   - Recommendation: CORSが正しく設定済みなのでプロキシ不要。フロントは`http://localhost:5173`、バックは`http://localhost:3000`のクロスオリジン構成で動作する。`credentials: 'include'`を必ず使うこと

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Vitest 3.x + React Testing Library 16.x |
| Config file | vite.config.ts（`test`セクション追加）|
| Quick run command | `cd client && npx vitest run` |
| Full suite command | `cd client && npx vitest run --reporter=verbose` |

### Phase Requirements → Test Map

Phase 4の要件は「Phase 1-2の要件をブラウザで観察可能にする」であり新規IDなし。Success Criteriaに対応するテスト計画：

| Success Criteria | Test Type | Automated Command | Notes |
|-----------------|-----------|-------------------|-------|
| ログインフォームのバリデーション（リアルタイム） | unit | `npx vitest run src/components/auth/LoginForm.test.tsx` | RHFのmode:'onChange'テスト |
| 登録フォームのバリデーション（リアルタイム） | unit | `npx vitest run src/components/auth/RegisterForm.test.tsx` | Zodスキーマ一致確認 |
| 未認証時に/loginへリダイレクト | unit | `npx vitest run src/router/ProtectedRoute.test.tsx` | React Router MemoryRouterでテスト |
| ログイン後に元のページへリダイレクト | unit | `npx vitest run src/router/ProtectedRoute.test.tsx` | `state.from`のリダイレクト確認 |
| セッション一覧の相対時間表示 | unit | `npx vitest run src/components/auth/SessionList.test.tsx` | date-fnsのformatDistanceToNow |
| 現在セッションに「現在」バッジ | unit | `npx vitest run src/components/auth/SessionList.test.tsx` | current:trueのバッジ表示 |
| パスワード表示/非表示トグル | unit | `npx vitest run src/components/auth/LoginForm.test.tsx` | inputのtype切り替え |
| バックエンド統合（登録/ログイン/ログアウト） | manual | N/A | 開発サーバー起動して手動確認 |

### Sampling Rate

- **Per task commit:** `cd client && npx vitest run`
- **Per wave merge:** `cd client && npx vitest run --reporter=verbose`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps

- [ ] `client/vite.config.ts` — testセクション追加（Wave 0でインフラセットアップ）
- [ ] `client/src/test/setup.ts` — @testing-library/jest-domのimport
- [ ] フレームワークインストール: `npm install -D vitest jsdom @testing-library/react @testing-library/dom @testing-library/jest-dom @testing-library/user-event`
- [ ] テストファイルはWave 0（インフラ）完了後に各コンポーネントと並行作成

---

## Sources

### Primary (HIGH confidence)

- Tailwind CSS v4 Official Blog — https://tailwindcss.com/blog/tailwindcss-v4 （v4セットアップ手順、Viteプラグイン）
- TanStack Query v5 docs — https://tanstack.com/query/v5/docs/framework/react/reference/useQuery （staleTime、retry設定）
- server/src/middleware/csrf.ts — CSRFトークンフロー（X-CSRF-Tokenヘッダー、GET /api/v1/csrf-token）
- server/src/routes/auth.ts — 統合先APIルート・レスポンス形式・バリデーションルール
- server/src/middleware/cors.ts — CORS設定（credentials:true、localhost:5173許可確認）

### Secondary (MEDIUM confidence)

- React Router v7 authentication guide — https://blog.logrocket.com/authentication-react-router-v7/ （ProtectedRoute、Outlet、state-basedリダイレクト）
- React Router v7 private routes — https://www.robinwieruch.de/react-router-private-routes/ （createBrowserRouterでの実装パターン）
- React Router v7 modes — https://reactrouter.com/start/modes （Declarative vs Data mode、SPA推奨構成）
- Vitest + RTL — https://www.robinwieruch.de/vitest-react-testing-library/ （Vite設定、setup.ts）
- Zustand v5 with React 19 — https://jsdev.space/howto/zustand5-react/ （create関数、TypeScript型定義）
- React Hook Form + Zod 2026 — https://dev.to/marufrahmanlive/react-hook-form-with-zod-complete-guide-for-2026-1em1 （zodResolver、mode:'onChange'）

### Tertiary (LOW confidence)

- Zod v4 compatibility issue with @hookform/resolvers — WebSearch発見、公式未確認。安全のためzod@3.xを推奨
- Vite 6の`react-ts`テンプレートはデフォルトReact 18 — WebSearch発見。React 19は手動アップグレード必要（未公式確認）

---

## Metadata

**Confidence breakdown:**

- Standard stack: HIGH — Tailwind v4公式ブログ・TanStack Query公式ドキュメント・既存バックエンドコードで検証済み
- Architecture patterns: HIGH — バックエンドのCSRF/CORS実装コードから直接導出。React Router v7パターンは複数ソースで検証
- Pitfalls: HIGH — CSRFキャッシュ問題・セッション再生成後の無効化はバックエンドコードから確認。その他はWebSearch複数ソース
- Test architecture: MEDIUM — Vitestのセットアップは公式ドキュメントで確認済み。テストファイルの具体的な内容はPhase実装時に確定

**Research date:** 2026-03-14
**Valid until:** 2026-04-14（Tailwind v4・React Router v7はマイナーバージョンが動く可能性）
