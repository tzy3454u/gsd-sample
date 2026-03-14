# Phase 5: Frontend Todo UI - Context

**Gathered:** 2026-03-14
**Status:** Ready for planning

<domain>
## Phase Boundary

バックエンドのTodo APIをブラウザから使えるUIとして提供し、全CRUD操作・フィルタリング・ソートを画面から実行できる状態にする。Phase 3で実装済みのTodo CRUD API・カテゴリAPI・フィルタリング/ソート/ページネーションAPIをフロントエンドから呼び出すUIを構築する。アニメーション・楽観的UI更新はPhase 6で実装する。

</domain>

<decisions>
## Implementation Decisions

### Todo一覧のレイアウト
- リスト形式 — チェックボックス + タイトルを一行に並べるシンプルなリスト
- コンパクト表示 — 各行にチェックボックス + タイトル + 優先度バッジ + 期限 + カテゴリを表示。説明はクリックで編集モーダルを開いた時に表示
- 完了済みTodoは取り消し線 + テキスト薄色で視覚的に区別

### Todo作成UI
- インライン入力 — 一覧上部にテキスト入力欄を常時表示。タイトルを入力してEnterで素早く作成
- 作成時はタイトルのみ必須。期限・優先度・カテゴリ等の詳細は作成後に編集モーダルで設定

### Todo編集UI
- モーダルで編集 — Todo行をクリックするとモーダルが開き、全フィールド（タイトル・説明・期限・優先度・カテゴリ）を編集可能
- 削除ボタンもモーダル内に配置
- Phase 4のAppLayoutモーダルパターン（固定オーバーレイ + 中央カード）を再利用

### Todo削除
- 削除前にConfirmDialogで確認（Phase 4のConfirmDialogコンポーネントを再利用）
- 誤操作防止を優先

### フィルター
- タブ切り替え — 一覧上部に「すべて | 未完了 | 完了済み」のタブを配置。ワンクリックで切り替え
- APIのstatus=all/active/completedパラメータに対応

### ソート
- Claudeの裁量 — ドロップダウンまたはボタンでcreatedAt/dueAt/priorityの切り替えと昇降順トグルを実装

### 空の状態
- Claudeの裁量 — Todoが0件の時のメッセージと作成誘導の表示方法

### カテゴリ管理UI
- Claudeの裁量 — カテゴリのCRUD UIの配置と操作方法（サイドバー、モーダル内ドロップダウン等）
- Todo編集モーダル内でのカテゴリ選択方法もClaudeの裁量

### Claude's Discretion
- ソートUIの具体的なデザイン（ドロップダウン方式推奨）
- 空の状態の表示デザイン
- カテゴリ管理UIの配置と操作方法
- ページネーションUIの有無と方式（APIはpage/limitをサポート）
- フォームコンポーネントの具体的なスタイリング（Tailwind v4）
- Todo APIクライアント関数の設計

</decisions>

<canonical_refs>
## Canonical References

**下流エージェントはプランニングや実装の前にこれらを必ず読むこと。**

外部仕様なし — 要件は上記の決定とROADMAP.mdのSuccess Criteria、および以下の既存コードで完全にカバー

### バックエンドTodo API（統合先）
- `server/src/routes/todos.ts` — Todo CRUD + toggle + フィルタ/ソート/ページネーションのAPIエンドポイント実装
- `server/src/routes/categories.ts` — カテゴリCRUD APIエンドポイント実装
- `server/src/services/todo.service.ts` — Todoビジネスロジック（レスポンス形式の確認用）
- `server/src/services/category.service.ts` — カテゴリビジネスロジック（レスポンス形式の確認用）

### フロントエンド基盤（Phase 4で確立）
- `client/src/api/client.ts` — apiFetchクライアント（CSRF対応、credentials: include）
- `client/src/hooks/useAuth.ts` — TanStack Query認証フック（パターン参照用）
- `client/src/stores/uiStore.ts` — Zustand UIストア（パターン参照用）
- `client/src/layouts/AppLayout.tsx` — アプリレイアウト + モーダルパターン
- `client/src/components/ui/ConfirmDialog.tsx` — 確認ダイアログコンポーネント（再利用）
- `client/src/pages/DashboardPage.tsx` — Phase 5でTodo UIに置き換えるプレースホルダー

### プロジェクト決定事項
- `.planning/phases/04-frontend-foundation-auth-ui/04-CONTEXT.md` — フロントエンド基盤の決定事項（UIパターン、ルーティング、状態管理）

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `client/src/api/client.ts` (apiFetch): CSRF対応済みのfetchラッパー。Todo API呼び出しに直接使用可能
- `client/src/components/ui/ConfirmDialog.tsx`: 確認ダイアログ。Todo削除確認に再利用
- `client/src/components/ui/UserMenu.tsx`: useRef + mousedown listenerのoutside-clickパターン
- `client/src/hooks/useAuth.ts`: TanStack Query + useMutationパターン。Todo用フックの設計参照
- `client/src/hooks/useSessions.ts`: useQuery + useMutationパターン。Todo用フックの設計参照
- `client/src/stores/uiStore.ts`: Zustand store。モーダル開閉状態等のUI状態管理に拡張可能
- `client/src/layouts/AppLayout.tsx`: 固定オーバーレイ + 中央カードのモーダルパターン

### Established Patterns
- TanStack Query（サーバー状態）+ Zustand（UIローカル状態）の分離パターン
- React Hook Form + Zod（バリデーション）— LoginForm/RegisterFormで確立
- apiFetch + credentials: include + X-CSRF-Token ヘッダーのAPI呼び出しパターン
- エラーレスポンス形式: `{ error: { code, message, details? } }`
- Tailwind CSS v4（CSS-first: @import 'tailwindcss'、tailwind.config.js不要）
- Vitest + React Testing Library によるユニットテスト

### Integration Points
- `client/src/router/index.tsx`: DashboardPageがTodo UIに置き換わる（path: '/'）
- `client/src/pages/DashboardPage.tsx`: プレースホルダー → Todo一覧ページに変更
- `client/src/api/client.ts`: Todo API呼び出し関数を新規作成（auth.tsと同様のパターン）
- バックエンドAPI: `GET/POST /api/v1/todos`, `GET/PATCH/DELETE /api/v1/todos/:id`, `PATCH /api/v1/todos/:id/toggle`, `GET/POST/PATCH/DELETE /api/v1/categories`

</code_context>

<specifics>
## Specific Ideas

- 作成はインライン（タイトルのみ → Enter）で素早く、詳細は編集モーダルで設定するフロー
- Phase 4で確立したUIパターン（モーダル、ConfirmDialog、TanStack Query hooks）を一貫して再利用
- 学習目的のプロジェクト — 標準的なReactパターンを意識して実装する

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 05-frontend-todo-ui*
*Context gathered: 2026-03-14*
