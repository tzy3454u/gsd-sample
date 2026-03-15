---
phase: 06-rich-ui-ux-polish
plan: 01
subsystem: ui
tags: [tanstack-query, optimistic-updates, sonner, toast, react, motion]

# 依存関係グラフ
requires:
  - phase: 05-frontend-todo-ui
    provides: useTodos.ts mutations (useCreateTodo/useUpdateTodo/useDeleteTodo/useToggleTodo), TodoListResponse type, AppLayout.tsx
provides:
  - Optimistic UI updates for all 4 Todo mutations with onMutate/onError/onSettled pattern
  - Rollback on API error with Sonner toast.error notifications
  - Sonner Toaster mounted in AppLayout for global toast rendering
  - motion and sonner packages installed in client
affects:
  - 06-02 (animation plan uses motion package installed here; useTodos.ts mutations are now optimistic)

# 技術追跡
tech-stack:
  added:
    - motion ^12.0.0 (React 19 compatible animation library)
    - sonner ^2.0.0 (toast notification library)
  patterns:
    - "TanStack Query v5 optimistic update: onMutate(cancelQueries + getQueriesData snapshot + setQueriesData) / onError(rollback forEach + toast.error) / onSettled(invalidateQueries)"
    - "getQueriesData/setQueriesData plural form for prefix-match cache operations (handles ['todos', params] variants)"

key-files:
  created:
    - client/src/hooks/__tests__/useTodos.test.tsx
  modified:
    - client/src/hooks/useTodos.ts
    - client/src/layouts/AppLayout.tsx
    - client/package.json

key-decisions:
  - "getQueriesData/setQueriesData (plural) used instead of getQueryData/setQueryData — useTodos stores cache under ['todos', params] keys requiring prefix match"
  - "onSettled replaces onSuccess for invalidateQueries — ensures server sync even on error path"
  - "npm install --no-workspaces flag used to work around bun drizzle-kit workspace: protocol issue in node_modules"

patterns-established:
  - "Optimistic update pattern: all 4 mutations follow identical onMutate/onError/onSettled structure"

requirements-completed: [UX-02]

# メトリクス
duration: 3min
completed: 2026-03-15
---

# Phase 06 Plan 01: Optimistic Updates + Sonner Toast サマリー

**TanStack Query v5の全4 mutationにonMutate/onError/onSettledパターンでキャッシュ先行更新を実装し、APIエラー時にsonnerトーストでロールバック通知**

## パフォーマンス

- **所要時間:** 3 min
- **開始:** 2026-03-15T03:56:03Z
- **完了:** 2026-03-15T03:59:00Z
- **タスク:** 1 (TDD: RED + GREEN)
- **変更ファイル:** 4

## 成果

- useTodos.tsの全4 mutation（create/update/delete/toggle）に楽観的更新パターン実装
- APIエラー時にpreviousDataからキャッシュをロールバックし、toast.error()でユーザー通知
- onSettledでinvalidateQueriesによりサーバー最新状態へ同期（onSuccessを置き換え）
- AppLayout.tsxにSonner Toasterを配置（top-right, richColors, duration=4000）
- motionとsonnerパッケージをclient/package.jsonに追加・インストール
- 全6テスト（useTodos.test.tsx）を含む全46テストがパス

## タスクコミット

各タスクはアトミックにコミットされました:

1. **TDD RED: 楽観的更新の失敗テスト** - `8b88535` (test)
2. **TDD GREEN: useTodos.ts実装 + AppLayout Toaster** - `8debdc3` (feat)

**Plan metadata:** (docs commit - see below)

_備考: TDDタスクは複数のコミットを持ちます（test RED → feat GREEN）_

## 作成/変更ファイル

- `client/src/hooks/__tests__/useTodos.test.tsx` - 楽観的更新の全6テスト（cancelQueries, toast.error per mutation, invalidateQueries）
- `client/src/hooks/useTodos.ts` - 全4 mutationにonMutate/onError/onSettledパターン実装
- `client/src/layouts/AppLayout.tsx` - Sonner Toaster追加
- `client/package.json` - motion ^12.0.0, sonner ^2.0.0 追加

## 行われた決定

- `getQueriesData`/`setQueriesData`（複数形）を使用 — `useTodos`は`['todos', params]`キーでキャッシュを持つため、単数形では prefix match が効かない
- `onSettled`でinvalidateQueriesを行う（onSuccessを廃止）— エラー時でもサーバー同期を保証
- npm installに`--no-workspaces`フラグを使用 — ルートのworkspace設定がbun/drizzle-kitの`workspace:`プロトコルと干渉するため

## プランからの逸脱

### 自動修正された問題

**1. [Rule 3 - ブロッキング] npm workspace:プロトコル干渉の回避**
- **発見時点:** Task 1 (依存パッケージインストール)
- **問題:** `npm install motion sonner` がルートのworkspace設定経由でbunのdrizzle-kit内の`workspace:./drizzle-orm/dist`プロトコルに干渉しエラー
- **修正:** package.jsonに直接バージョンを追記後、`npm install --no-workspaces`で個別インストール
- **変更ファイル:** client/package.json, client/package-lock.json
- **検証:** node_modules/motion, node_modules/sonner の存在確認
- **コミット先:** 8debdc3（実装コミット）

---

**逸脱合計:** 1件自動修正（1件ブロッキング）
**プランへの影響:** ブロッキング問題のみ。スコープクリープなし。

## 発生した問題

- npm workspaceプロトコル干渉 — `--no-workspaces`フラグで回避。paakge.jsonに直接バージョン指定後インストール成功。

## ユーザーセットアップが必要

なし - 外部サービスの設定は不要です。

## 次フェーズの準備状況

- Plan 06-02（アニメーション）に必要なmotionパッケージがインストール済み
- useTodos.tsの楽観的更新が動作しており、06-02でTodoItem/TodoList/ModalアニメーションをMotion 12で追加可能
- ブロッカーなし

## Self-Check

- [x] `client/src/hooks/useTodos.ts` — exists, contains onMutate x4, onError x4, onSettled x4
- [x] `client/src/hooks/__tests__/useTodos.test.tsx` — exists, 6 test cases
- [x] `client/src/layouts/AppLayout.tsx` — contains Toaster
- [x] `client/package.json` — contains motion, sonner
- [x] Commit 8b88535 (test RED) — verified
- [x] Commit 8debdc3 (feat GREEN) — verified
- [x] All 46 tests pass

## Self-Check: PASSED

---
*Phase: 06-rich-ui-ux-polish*
*Completed: 2026-03-15*
