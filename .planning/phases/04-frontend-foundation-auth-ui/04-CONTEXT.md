# Phase 4: Frontend Foundation & Auth UI - Context

**Gathered:** 2026-03-13
**Status:** Ready for planning

<domain>
## Phase Boundary

フロントエンド基盤を構築し、バックエンドの認証機能をブラウザから使えるUIとして提供する。React 19 + Vite 6 + Tailwind CSS v4 + React Router v7でクライアントアプリを初期化し、ログイン・登録・ログアウト・セッション管理の画面を実装してPhase 2のAPIと統合する。Todo UIはPhase 5で実装する。

</domain>

<decisions>
## Implementation Decisions

### 認証フォームのデザイン
- センターカードレイアウト — 画面中央にフォームカードを配置
- ログインと登録は1ページ内でタブ切り替え（URLは/login）
- バリデーションエラーはリアルタイム表示（入力中に即座にフィードバック）
- パスワードフィールドに表示/非表示トグル（目のアイコン）あり
- APIエラー（「ユーザーが見つかりません」「登録できませんでした」等）はフォーム上部にアラートで表示
- バリデーションルールはPhase 2で確定済み: ユーザー名3-30文字（英数字・_・-、先頭英字）、パスワード8文字以上（英字+数字各1つ以上）

### ページ構成・ルーティング
- React Router v7を使用
- ログイン/登録: /login（タブで切り替え）
- 認証後のメインページ: /（Phase 5でTodo UIになる、Phase 4ではプレースホルダー）
- セッション管理の配置: Claudeの裁量（専用ページまたはモーダル）
- 未認証時のアクセス: /loginにリダイレクト、ログイン後に元のページに戻る

### セッション管理UI
- セッション一覧に表示: 作成日時・最終アクセス日時（「2時間前」のような相対表示）+ 現在のセッションに「現在」バッジ
- セッションIDは非表示（技術的詳細はUIに出さない）
- セッション無効化時に確認ダイアログを表示（誤操作防止）
- 現在のセッションは無効化ボタンを非活性またはラベルで区別

### ヘッダー・ナビゲーション
- シンプルヘッダー: 左にアプリ名「Todo App」、右にユーザー名 + ログアウトボタン（アイコン）
- ログイン画面ではヘッダーを表示しない（またはアプリ名のみ）

### Claude's Discretion
- 認証状態の確認中（/auth/meロード中）のローディング表示方法
- セッション管理の配置（専用ページ /settings vs モーダル vs ドロップダウン内）
- Tailwind CSSのテーマ設定・カラーパレット
- フォームコンポーネントの具体的なスタイリング
- ディレクトリ構成（components/pages/hooks等の配置）

</decisions>

<canonical_refs>
## Canonical References

**下流エージェントはプランニングや実装の前にこれらを必ず読むこと。**

外部仕様なし — 要件は上記の決定とROADMAP.mdのSuccess Criteria、および以下の既存コードで完全にカバー

### バックエンド認証API（統合先）
- `server/src/routes/auth.ts` — 認証APIエンドポイントの実装（register, login, logout, me, sessions, revoke）
- `server/src/middleware/cors.ts` — CORS設定（フロントエンドからのクロスオリジンリクエスト許可）
- `server/src/middleware/csrf.ts` — CSRFトークンの発行・検証フロー

### プロジェクト決定事項
- `.planning/phases/01-foundation-db-setup/01-CONTEXT.md` — エラーレスポンス形式、CORS設定、APIプレフィックス(/api/v1)
- `.planning/phases/02-backend-authentication-api/02-CONTEXT.md` — 認証APIルート設計、バリデーションルール、セッション一覧仕様

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `client/` ディレクトリは空（package.jsonのみ）— React/Vite/Tailwindの初期化が必要
- `server/src/routes/auth.ts` — 統合先の認証APIエンドポイント
- `server/src/middleware/cors.ts` — CORS設定済み（credentials: 'include'対応）

### Established Patterns
- バックエンド: Routes → Services → Repositories の3層構造
- エラーレスポンス形式: `{ error: { code, message, details? } }`
- バリデーションエラー: `{ error: { code: "VALIDATION_ERROR", details: { field: ["message"] } } }`
- APIプレフィックス: `/api/v1`
- CSRF: CSRFトークンを`GET /api/v1/csrf-token`で取得し、state-changingリクエストのヘッダーに含める

### Integration Points
- `package.json`（ルート）: workspacesに`client`が定義済み、`dev:client`スクリプトあり
- バックエンドAPI: `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/me`, `GET /api/v1/auth/sessions`, `POST /api/v1/auth/sessions/:id/revoke`
- CSRFトークン: `GET /api/v1/csrf-token` — state-changingリクエスト前に取得が必要
- Cookie: HttpOnly + Secure + SameSite=Lax — `credentials: 'include'`でfetchする必要あり

</code_context>

<specifics>
## Specific Ideas

- Init時の技術選定: React 19 + Vite 6 + Tailwind CSS v4 + Motion 12（Phase 6で使用）
- 状態管理: TanStack Query（サーバー状態）+ Zustand（UIローカル状態）
- フレームワーク・ライブラリはすべて可能な限り最新バージョンを使用する（PROJECT.mdの制約）
- 学習目的のプロジェクト — 標準的なパターンを意識して実装する

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 04-frontend-foundation-auth-ui*
*Context gathered: 2026-03-13*
