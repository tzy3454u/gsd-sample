---
phase: 05-frontend-todo-ui
plan: 01
subsystem: ui
tags: [react, tanstack-query, zustand, tailwind, vitest, date-fns]

# 依存関係グラフ
requires:
  - phase: 03-backend-todo-api
    provides: Todo/Category CRUD API endpoints (GET/POST/PATCH/DELETE /todos, /categories, PATCH /todos/:id/toggle)
  - phase: 04-frontend-foundation-auth-ui
    provides: apiFetch client, TanStack Query pattern, Zustand uiStore, Vitest test setup

provides:
  - todosApi and categoriesApi API client functions using apiFetch
  - useTodos, useCreateTodo, useUpdateTodo, useDeleteTodo, useToggleTodo hooks (TanStack Query)
  - useCategories, useCreateCategory, useDeleteCategory hooks (TanStack Query)
  - uiStore extended with editTodoId/deleteTodoId state
  - TodoCreateInput component (Enter-to-create inline input)
  - TodoItem component (checkbox/toggle, priority badge, due date, category)
  - TodoList component (filter tabs, sort dropdown, loading/empty states)

affects:
  - 05-frontend-todo-ui plan 02 (edit modal, page integration)
  - 06-animations-optimistic-ui

# 技術追跡
tech-stack:
  added: []
  patterns:
    - "todosApi/categoriesApi pattern: apiFetch wrapper objects with !res.ok throw await res.json()"
    - "TanStack Query hooks: TODOS_QUERY_KEY + invalidateQueries on mutation success"
    - "TodoItem: e.stopPropagation() on checkbox to prevent row click conflict"
    - "TodoCreateInput: useRef for safe async mutation callback (avoids e.currentTarget null)"

key-files:
  created:
    - client/src/api/todos.ts
    - client/src/hooks/useTodos.ts
    - client/src/hooks/useCategories.ts
    - client/src/components/todo/TodoCreateInput.tsx
    - client/src/components/todo/TodoItem.tsx
    - client/src/components/todo/TodoList.tsx
    - client/src/components/todo/TodoCreateInput.test.tsx
    - client/src/components/todo/TodoItem.test.tsx
    - client/src/components/todo/TodoList.test.tsx
  modified:
    - client/src/stores/uiStore.ts

key-decisions:
  - "useRef instead of e.currentTarget for input clear in TodoCreateInput — e.currentTarget becomes null after async mutation callback"
  - "TodoList pagination not implemented — limit=20 default is sufficient for phase 5 scope (per RESEARCH.md)"
  - "TODOS_QUERY_KEY = ['todos'] as const, invalidateQueries with prefix key to clear all todo variants"
  - "Sort option value format: 'sort,order' string split by comma for single select control"

patterns-established:
  - "API client pattern: named export objects (todosApi, categoriesApi) with async functions throwing await res.json() on !res.ok"
  - "Hook pattern: export const QUERY_KEY + useQuery(staleTime) + useMutation(invalidateQueries onSuccess)"

requirements-completed:
  - TODO-01
  - TODO-02
  - TODO-05
  - TODO-09
  - TODO-10

# メトリクス
duration: 3min
completed: 2026-03-14
---

# Phase 05 Plan 01: Todo API Client, Hooks, and Core UI Components Summary

**apiFetchベースのTodo/Category APIクライアント、TanStack QueryフックによるCRUD操作、フィルター/ソート付きTodo一覧コンポーネント群（33テスト全通過）**

## パフォーマンス

- **所要時間:** 3 min
- **開始:** 2026-03-14T06:11:27Z
- **完了:** 2026-03-14T06:14:30Z
- **タスク:** 2
- **変更ファイル:** 10

## 成果

- `todosApi` (list/create/update/delete/toggle) と `categoriesApi` (list/create/update/delete) をapiFetchで実装
- 5つのTodo用TanStack Queryフック + 3つのCategory用フックを実装（staleTime + invalidateQueriesパターン）
- `uiStore` を `editTodoId`/`deleteTodoId` で拡張（既存フィールド保持）
- `TodoCreateInput`（Enter入力でTodo作成、useRefで安全な非同期クリア）を実装
- `TodoItem`（チェックボックストグル、タイトルクリック編集、優先度バッジ、期限、カテゴリ表示）を実装
- `TodoList`（3タブフィルター、6オプションソートドロップダウン、ローディング/空状態）を実装
- 新規15テスト追加、既存18テスト継続通過（合計33テスト全通過）

## タスクコミット

各タスクはアトミックにコミットされました:

1. **Task 1: APIクライアント + TanStack Queryフック + uiStore拡張** - `269ede3` (feat)
2. **Task 2: TodoCreateInput + TodoItem + TodoList + ユニットテスト** - `56fe382` (feat)

## 作成/変更ファイル

- `client/src/api/todos.ts` — Todo/Category APIクライアント関数 (todosApi, categoriesApi, 型定義)
- `client/src/hooks/useTodos.ts` — TanStack Query Todoフック (useTodos, useCreateTodo, useUpdateTodo, useDeleteTodo, useToggleTodo)
- `client/src/hooks/useCategories.ts` — TanStack Query Categoryフック (useCategories, useCreateCategory, useDeleteCategory)
- `client/src/stores/uiStore.ts` — editTodoId/deleteTodoId状態を追加拡張
- `client/src/components/todo/TodoCreateInput.tsx` — インライン入力欄コンポーネント
- `client/src/components/todo/TodoItem.tsx` — Todo一覧行コンポーネント
- `client/src/components/todo/TodoList.tsx` — Todo一覧+フィルター+ソートコンポーネント
- `client/src/components/todo/TodoCreateInput.test.tsx` — 4テスト
- `client/src/components/todo/TodoItem.test.tsx` — 6テスト
- `client/src/components/todo/TodoList.test.tsx` — 5テスト

## 行われた決定

- `useRef` を使用してTodoCreateInputの入力欄クリアを安全に実装（非同期mutationコールバック内で `e.currentTarget` がnullになる問題を回避）
- ページネーションUIは実装しない（limit=20デフォルトで十分 — RESEARCH.md推奨）
- ソートオプションのselect値を `'sort,order'` 文字列形式にして単一selectで制御

## プランからの逸脱

### 自動修正された問題

**1. [Rule 1 - Bug] e.currentTarget null after async mutation**
- **発見時点:** Task 2 (TodoCreateInput実装)
- **問題:** 初期実装では `e.currentTarget.value = ''` をmutation onSuccessコールバック内で実行していたが、非同期処理後に `e.currentTarget` がnullになりTypeErrorが発生
- **修正:** `useRef<HTMLInputElement>` を追加し、onSuccessコールバックで `inputRef.current.value = ''` を使用するよう変更
- **変更ファイル:** client/src/components/todo/TodoCreateInput.tsx
- **検証:** Test 4 "input is cleared after successful Enter" が通過
- **コミット先:** `56fe382`（Task 2コミット）

---

**逸脱合計:** 1件自動修正（Rule 1 - Bug）
**プランへの影響:** 正確性のために必要な修正。スコープクリープなし。

## 発生した問題

なし（逸脱ルール1で自動修正済み）

## ユーザーセットアップが必要

なし - 外部サービスの設定は不要です。

## 次フェーズの準備状況

- Plan 02の土台完成: TodoEditModal + DashboardPageとの統合に必要なすべてのフック・コンポーネントが利用可能
- `setEditTodoId` がuiStoreに用意済みで、TodoItemからモーダルを開くフローが接続可能
- `useDeleteTodo` フックが用意済みで、ConfirmDialog連携も可能

---

## Self-Check: PASSED

- `client/src/api/todos.ts` — FOUND
- `client/src/hooks/useTodos.ts` — FOUND
- `client/src/hooks/useCategories.ts` — FOUND
- `client/src/components/todo/TodoCreateInput.tsx` — FOUND
- `client/src/components/todo/TodoItem.tsx` — FOUND
- `client/src/components/todo/TodoList.tsx` — FOUND
- Commit `269ede3` — FOUND
- Commit `56fe382` — FOUND

---

*Phase: 05-frontend-todo-ui*
*Completed: 2026-03-14*
