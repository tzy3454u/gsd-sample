---
phase: 06-rich-ui-ux-polish
plan: 02
subsystem: ui
tags: [motion, animation, react, animatepresence, svg, tailwind]

# 依存関係グラフ
requires:
  - phase: 06-01
    provides: useTodos楽観的更新パターン、Sonner Toaster配置済みAppLayout
  - phase: 05-frontend-todo-ui
    provides: TodoItem/TodoList/TodoEditModal/ConfirmDialog 既存コンポーネント、router/index.tsx
provides:
  - カスタムSVGチェックボックス（motion.circle + motion.path バウンスアニメーション）
  - AnimatePresenceによるリスト入退場（スライドイン/アウト）+ フィルター/ソート切り替えフェード
  - TodoEditModal・ConfirmDialogのscale+fade開閉アニメーション
  - router/index.tsx ページ遷移フェード（AnimatedOutlet）
affects: []

# 技術追跡
tech-stack:
  added: []
  patterns:
    - "CheckCircle: SVG button + motion.circle + AnimatePresence motion.path (scale 0→1.2→1.0 bounce)"
    - "2層AnimatePresence: outer mode=wait (filter/sort fade) + inner initial=false (todo enter/exit)"
    - "AnimatedOutlet: useLocation().pathname key + AnimatePresence mode=wait for page transitions"
    - "AnimatePresence内部条件: {open && <motion.div>} でexit animationを有効化（if(!open) return nullを排除）"

key-files:
  created: []
  modified:
    - client/src/components/todo/TodoItem.tsx
    - client/src/components/todo/TodoItem.test.tsx
    - client/src/components/todo/TodoList.tsx
    - client/src/components/todo/TodoList.test.tsx
    - client/src/components/todo/TodoEditModal.tsx
    - client/src/components/ui/ConfirmDialog.tsx
    - client/src/router/index.tsx

key-decisions:
  - "CheckCircle内のmotion.path自体にscale: [0, 1.2, 1.0]を適用 — 外円(motion.circle)だけでなくチェックマーク自体のバウンスが仕様"
  - "2層AnimatePresence構造採用 — 外側mode=waitでフィルター/ソート全体フェード、内側initial=falseで個別Todo入退場"
  - "AnimatedOutletコンポーネントをrouter/index.tsxに定義 — createBrowserRouterはRouterProvider外のAnimatePresence使用不可のため"
  - "if (todoId === null) return null および if (!open) return null を AnimatePresence内部条件{todoId !== null && ...}に移行 — exit animation有効化"

patterns-established:
  - "Pattern: motion/reactモック — vi.mock('motion/react') でProxy+AnimatePresence passthrough をテストに追加"
  - "Pattern: SVGアニメーション — motion.circle(fill/stroke変化) + AnimatePresence motion.path(pathLength+scale)"
  - "Pattern: height 0↔auto アニメーション — overflow-hidden必須、2層motion.div(outer:height, inner:opacity/y)"

requirements-completed:
  - UX-01

# メトリクス
duration: 3min
completed: 2026-03-15
---

# Phase 6 Plan 02: Motion 12 Animations Summary

**motion/reactのAnimatePresenceによるSVGチェックボックス（scale 0→1.2→1.0バウンス）、リスト入退場アニメーション、フィルター/ソートフェード、モーダル開閉アニメーション、ページ遷移フェードをTodo UIに実装（全49テストパス）**

## パフォーマンス

- **所要時間:** 3 min
- **開始:** 2026-03-15T04:02:35Z
- **完了:** 2026-03-15T04:05:10Z
- **タスク:** 2/2
- **変更ファイル:** 7

## 成果

- TodoItemの`<input type="checkbox">`を円形SVGカスタムチェックボックス（CheckCircle）に置き換え — motion.circle(グリーン塗りつぶし) + AnimatePresence motion.path(scale 0→1.2→1.0バウンス)
- TodoListに2層AnimatePresence — 外側`mode="wait"`でフィルター/ソート切り替え時にリスト全体フェード、内側`initial={false}`で個別Todo追加/削除のスライドイン・アウト
- TodoEditModal・ConfirmDialogの`if (todoId === null) return null`を`AnimatePresence内条件`に移行しscale 0.95↔1.0 + fadeのexit animationを有効化
- `AnimatedOutlet`コンポーネントをrouter/index.tsxに追加 — `useLocation().pathname`をkeyにしたページ遷移フェード
- 取り消し線スライド効果 — `position: absolute` spanのwidth 0→100%のCSS transition
- テストのmotion/reactモック追加 + TodoItem 3テスト新規追加（aria-label確認、SVG存在確認）

## タスクコミット

1. **Task 1: TodoItem/TodoList/TodoEditModal/ConfirmDialog/router アニメーション実装** - `46d3549` (feat)
2. **Task 2: アニメーション・楽観的更新の目視検証** - approved (checkpoint:human-verify)

**Plan metadata:** `c126321` (docs: complete plan)

## 作成/変更ファイル

- `client/src/components/todo/TodoItem.tsx` — CheckCircle SVGコンポーネント追加、input[checkbox]置き換え、取り消し線スライド実装
- `client/src/components/todo/TodoItem.test.tsx` — motion/reactモック追加、Test2/4更新、Test 7-9新規追加
- `client/src/components/todo/TodoList.tsx` — 2層AnimatePresence追加（フィルター/ソートフェード + 個別Todo入退場）
- `client/src/components/todo/TodoList.test.tsx` — motion/reactモック追加、React import追加
- `client/src/components/todo/TodoEditModal.tsx` — AnimatePresenceラップ、if return null除去、motion.div overlay + modal
- `client/src/components/ui/ConfirmDialog.tsx` — AnimatePresenceラップ、if return null除去、motion.div overlay + dialog
- `client/src/router/index.tsx` — AnimatedOutlet関数コンポーネント追加、ルート構造にネスト

## 行われた決定

- `motion.path`自体に`scale: [0, 1.2, 1.0]`を設定 — プランのBlocker 3対応。外円(motion.circle)のscale [1, 1.15, 1]とは独立
- router/index.tsxでAnimatedOutletコンポーネントを定義 — `createBrowserRouter`の`RouterProvider`外でAnimatePresenceを使うアプローチは使えないため
- `AnimatePresence`内部条件に移行 — 外部の`if return null`はexitアニメーションを妨げる（Pitfall 4対応）
- `divide-y divide-gray-100`はmotion.div直下の`div`に維持 — 構造的に問題なし

## プランからの逸脱

None - plan executed exactly as written.

## 発生した問題

None.

## ユーザーセットアップが必要

なし - 外部サービスの設定は不要です。

## 次フェーズの準備状況

- Phase 6 完全完了 — Task 2 目視検証承認済み
- 全テスト49/49グリーン
- ブラウザでのアニメーション動作確認済み（チェックボックスバウンス、リスト入退場、フィルターフェード、モーダル開閉、ページ遷移）
- プロジェクト全フェーズ完了 (6/6 phases, 14/14 plans)

## Self-Check: PASSED

ファイル存在確認:
- client/src/components/todo/TodoItem.tsx — FOUND (motion.circle, motion.path, AnimatePresence, scale: [0, 1.2, 1.0], aria-label, #22c55e)
- client/src/components/todo/TodoList.tsx — FOUND (AnimatePresence, mode="wait", overflow-hidden, initial={false})
- client/src/components/todo/TodoEditModal.tsx — FOUND (AnimatePresence, motion.div, scale: 0.95, no "if (todoId === null) return null")
- client/src/components/ui/ConfirmDialog.tsx — FOUND (AnimatePresence, motion.div, no "if (!open) return null")
- client/src/router/index.tsx — FOUND (AnimatePresence, motion.div, useLocation)

コミット確認:
- 46d3549 — FOUND

---
*Phase: 06-rich-ui-ux-polish*
*Completed: 2026-03-15*
