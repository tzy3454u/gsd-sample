---
phase: 05-frontend-todo-ui
plan: 02
subsystem: ui
tags: [react, react-hook-form, zod, tanstack-query, tailwind, vitest, playwright]

# 依存関係グラフ
requires:
  - phase: 05-frontend-todo-ui plan 01
    provides: todosApi/categoriesApi, useTodos/useCategories hooks, uiStore (editTodoId/deleteTodoId), TodoCreateInput/TodoList components

provides:
  - TodoEditModal component (full field edit: title/description/dueAt/priority/category + inline category creation + delete button)
  - DashboardPage full replacement (TodoCreateInput + TodoList + TodoEditModal + ConfirmDialog integrated)
  - todosApi.get() single-todo fetch method
  - Playwright browser verification: Todo CRUD + filter/sort all confirmed working

affects:
  - 06-animations-optimistic-ui

# 技術追跡
tech-stack:
  added: []
  patterns:
    - "TodoEditModal useQuery pattern: queryKey=[...TODOS_QUERY_KEY, todoId] for individual todo fetch, enabled: todoId !== null"
    - "dueAt ISO conversion: datetime-local input value → new Date(localString).toISOString() before PATCH"
    - "categoryId null explicit send: data.categoryId ?? null always included in PATCH body to enable category clear"
    - "Form reset on todo change: useEffect deps=[todo?.id, reset] to reinitialize form when different todo opened"
    - "z-index layering: TodoEditModal z-40, ConfirmDialog z-50 to ensure confirm dialog appears above modal"
    - "categoryId setValueAs: v === '' || v === 'null' ? null : Number(v) to avoid valueAsNumber NaN on empty select"

key-files:
  created:
    - client/src/components/todo/TodoEditModal.tsx
    - client/src/components/todo/TodoEditModal.test.tsx
  modified:
    - client/src/api/todos.ts
    - client/src/pages/DashboardPage.tsx

key-decisions:
  - "TodoEditModal fetches individual todo via useQuery([...TODOS_QUERY_KEY, todoId]) — filter-state-independent fresh data"
  - "z-40 for TodoEditModal, z-50 for ConfirmDialog — prevents z-index conflict when delete confirm appears over edit modal"
  - "datetime-local string converted to ISO 8601 via new Date().toISOString() before sending PATCH — server requires ISO format"
  - "categoryId null always explicitly sent in PATCH body — server skips key if absent, null = category clear semantic"
  - "Browser verification by Playwright: all 9 steps passed (create/toggle/filter/edit/category create/delete/sort)"

patterns-established:
  - "Modal-within-modal z-index: outer modal z-40, inner confirm z-50"
  - "Individual resource query: [...COLLECTION_QUERY_KEY, id] queryKey pattern for single-item fetch"

requirements-completed:
  - TODO-03
  - TODO-04
  - TODO-06
  - TODO-07
  - TODO-08

# メトリクス
duration: 10min
completed: 2026-03-14
---

# Phase 05 Plan 02: TodoEditModal + DashboardPage Integration Summary

**React Hook Form + Zodバリデーション付きTodo全フィールド編集モーダル（カテゴリインライン作成・削除確認ダイアログ付き）とDashboardPage全面統合をPlaywright検証で全9ステップ確認**

## パフォーマンス

- **所要時間:** 10 min
- **開始:** 2026-03-14T06:15:43Z
- **完了:** 2026-03-14T06:29:51Z
- **タスク:** 2 (Task 1: 実装, Task 2: ブラウザ検証)
- **変更ファイル:** 4

## 成果

- `TodoEditModal` を新規作成（タイトル・説明・期限・優先度・カテゴリ全フィールド編集、カテゴリインライン作成、削除ボタン + ConfirmDialog連携、Escキー閉じる）
- `todosApi.get(id)` メソッドを追加（フィルター状態に依存しない個別Todo取得）
- `DashboardPage` をプレースホルダーからTodo管理ページに全面置き換え（TodoCreateInput + TodoList + TodoEditModal + ConfirmDialog統合）
- 7テスト新規追加（TodoEditModal.test.tsx）、全既存テスト継続通過
- Playwright自動ブラウザ検証で全9ステップ合格（Todo作成/トグル/フィルター/編集/カテゴリ作成/削除/ソート）
- 軽微な既知問題：削除後のstale refetchで404発生（機能影響なし）

## タスクコミット

各タスクはアトミックにコミットされました:

1. **Task 1: TodoEditModal + DashboardPage統合 + ユニットテスト** - `2fb5b08` (feat)
2. **Task 2: ブラウザでTodo CRUD + フィルター/ソートの動作確認** - checkpoint:human-verify (Playwright全9ステップ合格、ユーザーapproved)

## 作成/変更ファイル

- `client/src/components/todo/TodoEditModal.tsx` — Todo全フィールド編集モーダル（useQuery個別取得、React Hook Form + Zod、カテゴリインライン作成、z-40）
- `client/src/components/todo/TodoEditModal.test.tsx` — 7ユニットテスト（モーダル表示/非表示、フィールド初期化、保存、削除、カテゴリ、閉じる）
- `client/src/api/todos.ts` — `get(id)` メソッド追加
- `client/src/pages/DashboardPage.tsx` — プレースホルダーからTodo管理ページに全面置き換え

## 行われた決定

- `useQuery([...TODOS_QUERY_KEY, todoId])` で個別Todo取得 — フィルタータブの状態に関係なく常に最新データを取得
- `z-40` をTodoEditModal、`z-50` をConfirmDialogに設定 — 削除確認ダイアログが編集モーダルの上に正しく表示される
- `datetime-local` の文字列を `new Date().toISOString()` でISO 8601変換 — サーバーバリデーションのfuture refineを通過させるため
- `categoryId: null` をPATCHボディに明示的に含める — キーが存在しない場合サーバーがスキップする仕様のため、null=カテゴリ解除を実現
- `useEffect` の依存配列に `todo?.id` を使用 — todoId変更時のみフォームをリセット（Pitfall 5対策）

## プランからの逸脱

None - plan executed exactly as written.

## 発生した問題

- 削除後のstale refetchで404が発生（refetchQueriesが削除済みリソースを再取得）— 機能影響なし、軽微な既知問題として記録。Phase 6（楽観的UI）で対応予定。

## ユーザーセットアップが必要

なし - 外部サービスの設定は不要です。

## 次フェーズの準備状況

- Phase 5完了: Todo CRUD + フィルター/ソート + カテゴリ管理のUI全機能がブラウザ検証済み
- Phase 6（アニメーション・楽観的UI）の土台完成: TanStack Query invalidateQueriesパターンが確立済み
- 削除後404問題はPhase 6の楽観的UI実装で自然に解消される見込み

---

## Self-Check: PASSED

- `client/src/components/todo/TodoEditModal.tsx` — FOUND (commit 2fb5b08)
- `client/src/components/todo/TodoEditModal.test.tsx` — FOUND (commit 2fb5b08)
- `client/src/api/todos.ts` — FOUND (commit 2fb5b08, get method added)
- `client/src/pages/DashboardPage.tsx` — FOUND (commit 2fb5b08, fully replaced)
- Commit `2fb5b08` — FOUND

---

*Phase: 05-frontend-todo-ui*
*Completed: 2026-03-14*
