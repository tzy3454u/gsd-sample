---
phase: 05-frontend-todo-ui
verified: 2026-03-14T07:00:00Z
status: passed
score: 5/5 must-haves verified
re_verification: false
---

# フェーズ05: Frontend Todo UI 検証レポート

**フェーズ目標:** バックエンドのTodo APIをブラウザから使えるUIとして提供し、全CRUD操作・フィルタリング・ソートを画面から実行できる状態にする
**検証日:** 2026-03-14T07:00:00Z
**ステータス:** passed
**再検証:** いいえ — 初回検証

## 目標達成

### 観察可能なTruths

ROADMAPの成功基準を直接truthとして使用。

| # | Truth | ステータス | 証拠 |
|---|-------|------------|------|
| 1 | ユーザーがブラウザからタイトル付きTodoを作成でき、作成後すぐに一覧に表示される | ✓ VERIFIED | `TodoCreateInput.tsx`: Enter keydown → `createTodo.mutate({ title })` → `invalidateQueries` でリスト自動更新 |
| 2 | ユーザーがTodoをクリックして編集し、タイトル・説明・期限・優先度・カテゴリを変更して保存できる | ✓ VERIFIED | `TodoItem.tsx`: 行クリック → `onEdit(todo.id)` → `setEditTodoId`。`TodoEditModal.tsx`: 全5フィールド実装済み。`useUpdateTodo` + `onSuccess: onClose` |
| 3 | ユーザーがTodoを削除でき、削除後すぐに一覧から消える | ✓ VERIFIED | `TodoEditModal.tsx`: 削除ボタン → `onDelete(todo.id)` → `DashboardPage.tsx`: `ConfirmDialog` → `deleteTodo.mutate` → `invalidateQueries` |
| 4 | ユーザーがチェックボックスをクリックしてTodoの完了/未完了を切り替えられる | ✓ VERIFIED | `TodoItem.tsx`: `onChange={() => onToggle(todo.id)}` + `e.stopPropagation()`。`TodoList.tsx`: `useToggleTodo().mutate(id)` |
| 5 | ユーザーが完了/未完了フィルターおよび期限順・優先度順ソートを操作できる | ✓ VERIFIED | `TodoList.tsx`: `FILTER_TABS`（すべて/未完了/完了済み）、`SORT_OPTIONS`（6オプション: createdAt/dueAt/priority × asc/desc）、状態変化でAPIパラメータが更新される |

**スコア:** 5/5 truthsが検証済み

---

## 必須成果物

### Plan 01 成果物

| 成果物 | 期待 | 存在 | 実質的 | 接続 | ステータス |
|--------|------|------|--------|------|------------|
| `client/src/api/todos.ts` | Todo + Category APIクライアント関数 | ✓ | ✓ (131行: todosApi 6メソッド + categoriesApi 4メソッド + 型定義) | ✓ (apiFetch import, hooks から import) | ✓ VERIFIED |
| `client/src/hooks/useTodos.ts` | TanStack Query Todo hooks | ✓ | ✓ (46行: 5 hooks + TODOS_QUERY_KEY) | ✓ (TodoList, TodoEditModal, DashboardPage から使用) | ✓ VERIFIED |
| `client/src/hooks/useCategories.ts` | TanStack Query Category hooks | ✓ | ✓ (29行: 3 hooks + CATEGORIES_QUERY_KEY) | ✓ (TodoEditModal から useCategories, useCreateCategory) | ✓ VERIFIED |
| `client/src/stores/uiStore.ts` | uiStore拡張（editTodoId/deleteTodoId追加） | ✓ | ✓ (editTodoId, deleteTodoId, setter × 2, 既存 authTab/sessionModalOpen 保持) | ✓ (TodoList, TodoEditModal, DashboardPage から useUiStore) | ✓ VERIFIED |
| `client/src/components/todo/TodoCreateInput.tsx` | インラインTodo作成入力欄 | ✓ | ✓ (32行: Enter keydown, useRef クリア, isPending disabled) | ✓ (DashboardPage で使用) | ✓ VERIFIED |
| `client/src/components/todo/TodoItem.tsx` | Todo一覧の各行コンポーネント | ✓ | ✓ (53行: checkbox + toggle + title + priority badge + dueAt + category, line-through) | ✓ (TodoList で map 描画) | ✓ VERIFIED |
| `client/src/components/todo/TodoList.tsx` | Todo一覧 + フィルター + ソートUI | ✓ | ✓ (98行: 3タブ + 6オプションselect + loading + empty state + TodoItem map) | ✓ (DashboardPage で直接使用) | ✓ VERIFIED |

### Plan 02 成果物

| 成果物 | 期待 | 存在 | 実質的 | 接続 | ステータス |
|--------|------|------|--------|------|------------|
| `client/src/components/todo/TodoEditModal.tsx` | Todo全フィールド編集モーダル + 削除ボタン | ✓ | ✓ (323行: RHF+Zod, useQuery個別取得, 5フィールド, カテゴリインライン作成, z-40) | ✓ (DashboardPage で todoId + onClose + onDelete 渡し) | ✓ VERIFIED |
| `client/src/pages/DashboardPage.tsx` | Todo管理ページ（プレースホルダーから全面置き換え） | ✓ | ✓ (43行: TodoCreateInput + TodoList + TodoEditModal + ConfirmDialog 統合、削除フロー完全) | ✓ (アプリのルーティングで描画済み) | ✓ VERIFIED |

---

## キーリンク検証

### Plan 01 キーリンク

| From | To | Via | ステータス | 詳細 |
|------|----|-----|------------|------|
| `client/src/api/todos.ts` | `client/src/api/client.ts` | `import { apiFetch }` | ✓ WIRED | line 1: `import { apiFetch } from './client'` |
| `client/src/hooks/useTodos.ts` | `client/src/api/todos.ts` | `import { todosApi }` | ✓ WIRED | line 2: `import { todosApi, ... } from '../api/todos'` |
| `client/src/components/todo/TodoList.tsx` | `client/src/hooks/useTodos.ts` | `useTodos hook` | ✓ WIRED | line 2 import + line 27 `useTodos({ status, sort, order })` 実際に呼び出し |

### Plan 02 キーリンク

| From | To | Via | ステータス | 詳細 |
|------|----|-----|------------|------|
| `client/src/components/todo/TodoEditModal.tsx` | `client/src/hooks/useTodos.ts` | `useUpdateTodo, useDeleteTodo hooks` | ✓ WIRED | line 8 import `useUpdateTodo` + line 37 実際に呼び出し |
| `client/src/components/todo/TodoEditModal.tsx` | `client/src/hooks/useCategories.ts` | `useCategories hook` | ✓ WIRED | line 9 import + line 38 `useCategories()` + line 39 `useCreateCategory()` |
| `client/src/pages/DashboardPage.tsx` | `client/src/components/todo/TodoList.tsx` | `import TodoList` | ✓ WIRED | line 2 import + line 19 `<TodoList />` |
| `client/src/pages/DashboardPage.tsx` | `client/src/components/todo/TodoEditModal.tsx` | `import TodoEditModal` | ✓ WIRED | line 3 import + line 20-24 `<TodoEditModal todoId={editTodoId} .../>` |
| `client/src/pages/DashboardPage.tsx` | `client/src/components/ui/ConfirmDialog.tsx` | `import ConfirmDialog` | ✓ WIRED | line 4 import + line 25-39 `<ConfirmDialog open={deleteTodoId !== null} .../>` |

---

## 要件カバレッジ

このフェーズはPhase 3のTODO要件をブラウザで観察可能にすることが目的。両PLANの`requirements`フィールドから収集。

| 要件 | ソースプラン | 説明（REQUIREMENTS.md） | ステータス | 証拠 |
|------|-------------|------------------------|------------|------|
| TODO-01 | Plan 01 | ユーザーがタイトル付きのTodoを作成できる | ✓ SATISFIED | `TodoCreateInput` → `todosApi.create` |
| TODO-02 | Plan 01 | ユーザーが自分のTodo一覧を表示できる | ✓ SATISFIED | `TodoList` → `useTodos` → `todosApi.list` |
| TODO-03 | Plan 02 | ユーザーがTodoを編集できる（タイトル・説明・期限・優先度・カテゴリ） | ✓ SATISFIED | `TodoEditModal` → 5フィールド全て実装 |
| TODO-04 | Plan 02 | ユーザーがTodoを削除できる | ✓ SATISFIED | `TodoEditModal` 削除ボタン → `ConfirmDialog` → `useDeleteTodo` |
| TODO-05 | Plan 01 | ユーザーがTodoの完了/未完了を切り替えられる | ✓ SATISFIED | `TodoItem` checkbox → `useToggleTodo` |
| TODO-06 | Plan 02 | ユーザーがTodoにカテゴリを設定できる | ✓ SATISFIED | `TodoEditModal` カテゴリselect + インライン新規カテゴリ作成 |
| TODO-07 | Plan 02 | ユーザーがTodoに期限を設定できる | ✓ SATISFIED | `TodoEditModal` `datetime-local` input + `toISOString()` 変換 |
| TODO-08 | Plan 02 | ユーザーがTodoに優先度（Low/Medium/High）を設定できる | ✓ SATISFIED | `TodoEditModal` 優先度select（低/中/高） |
| TODO-09 | Plan 01 | ユーザーが完了/未完了でフィルタリングできる | ✓ SATISFIED | `TodoList` FILTER_TABS（すべて/未完了/完了済み） |
| TODO-10 | Plan 01 | ユーザーが期限順・優先度順でソートできる | ✓ SATISFIED | `TodoList` SORT_OPTIONS（dueAt + priority × asc/desc） |

**全要件カバレッジ: 10/10 SATISFIED**

---

## 検出されたアンチパターン

| ファイル | 行 | パターン | 重要度 | 影響 |
|----------|----|----------|--------|------|
| `TodoEditModal.tsx` | 120 | `if (todoId === null) return null;` | ℹ️ 情報 | 正常なガード節。todoId が null の時（モーダル非表示時）の条件付き早期リターン。スタブではない |

スタブパターン・未実装プレースホルダー・ブロッカーなし。

---

## テスト結果

**全40テスト通過 (8テストファイル)**

| テストファイル | テスト数 | ステータス |
|---------------|---------|------------|
| `TodoCreateInput.test.tsx` | 4 | ✓ 全通過 |
| `TodoItem.test.tsx` | 6 | ✓ 全通過 |
| `TodoList.test.tsx` | 5 | ✓ 全通過 |
| `TodoEditModal.test.tsx` | 7 | ✓ 全通過 |
| `LoginForm.test.tsx` | 6 | ✓ 全通過（リグレッションなし） |
| `RegisterForm.test.tsx` | 4 | ✓ 全通過（リグレッションなし） |
| `SessionList.test.tsx` | 5 | ✓ 全通過（リグレッションなし） |
| `ProtectedRoute.test.tsx` | 3 | ✓ 全通過（リグレッションなし） |

---

## 人間による検証が必要

以下の項目はPlaywright自動ブラウザ検証（SUMMARY 05-02記録）で合格済み。追加の手動検証は不要。

- Todo作成 → 一覧即時表示 (Playwright Step 2-3 合格)
- チェックボックスで完了トグル + 取り消し線表示 (Playwright Step 4 合格)
- フィルタータブ動作 (Playwright Step 5 合格)
- 編集モーダル + 保存 (Playwright Step 6-7 合格)
- カテゴリインライン作成 (Playwright Step 8 合格)
- 削除 → ConfirmDialog → 一覧消去 (Playwright Step 9 合格)
- ソートドロップダウン (Playwright Step 10 合格)

---

## 既知の軽微な問題

削除後のstale refetchで404が発生（refetchQueriesが削除済みリソースを再取得）。機能への影響なし。Phase 6（楽観的UI）で解消予定。

---

## 検証サマリー

フェーズ05の全目標が達成されている。

- **ROADMAPの5つの成功基準:** 全てVERIFIED
- **必須成果物:** 9ファイル全て存在・実質的・接続済み
- **キーリンク:** Plan 01の3リンク + Plan 02の5リンク、全てWIRED
- **要件カバレッジ:** TODO-01〜10 全10要件 SATISFIED
- **テスト:** 40/40通過（新規22テスト + 既存18テスト リグレッションなし）
- **ブロッカー:** なし
- **コミット検証:** 269ede3, 56fe382, 2fb5b08 全て存在確認済み

---

_検証日: 2026-03-14T07:00:00Z_
_検証者: Claude (gsd-verifier)_
