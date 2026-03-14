---
phase: 5
slug: frontend-todo-ui
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-14
---

# Phase 5 — バリデーション戦略

> 実行中のフィードバックサンプリングのためのフェーズごとのバリデーション契約。

---

## テストインフラストラクチャ

| プロパティ | 値 |
|----------|-------|
| **フレームワーク** | vitest + React Testing Library |
| **設定ファイル** | `client/vitest.config.ts` |
| **クイック実行コマンド** | `cd client && npx vitest run --reporter=verbose` |
| **フルスイートコマンド** | `cd client && npx vitest run --reporter=verbose` |
| **推定実行時間** | ~10 seconds |

---

## サンプリングレート

- **各タスクコミット後:** `cd client && npx vitest run --reporter=verbose` を実行
- **各プランウェーブ後:** `cd client && npx vitest run --reporter=verbose` を実行
- **`/gsd:verify-work` 前:** フルスイートがグリーンであること
- **最大フィードバック遅延:** 10 seconds

---

## タスクごとの検証マップ

| タスクID | プラン | ウェーブ | 要件 | テストタイプ | 自動化コマンド | ファイル存在 | ステータス |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 05-01-01 | 01 | 1 | SC-1 (Todo作成) | unit + integration | `cd client && npx vitest run src/api/todos.test.ts` | ❌ W0 | ⬜ pending |
| 05-01-02 | 01 | 1 | SC-1 (Todo一覧) | unit | `cd client && npx vitest run src/hooks/useTodos.test.ts` | ❌ W0 | ⬜ pending |
| 05-02-01 | 02 | 1 | SC-2 (Todo編集) | unit | `cd client && npx vitest run src/components/todo/TodoEditModal.test.tsx` | ❌ W0 | ⬜ pending |
| 05-02-02 | 02 | 1 | SC-3 (Todo削除) | unit | `cd client && npx vitest run src/components/todo/TodoItem.test.tsx` | ❌ W0 | ⬜ pending |
| 05-02-03 | 02 | 1 | SC-4 (完了トグル) | unit | `cd client && npx vitest run src/components/todo/TodoItem.test.tsx` | ❌ W0 | ⬜ pending |
| 05-03-01 | 03 | 2 | SC-5 (フィルター) | unit | `cd client && npx vitest run src/components/todo/TodoFilter.test.tsx` | ❌ W0 | ⬜ pending |
| 05-03-02 | 03 | 2 | SC-5 (ソート) | unit | `cd client && npx vitest run src/components/todo/TodoSort.test.tsx` | ❌ W0 | ⬜ pending |

*ステータス: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 要件

- [ ] `client/src/api/todos.test.ts` — Todo APIクライアント関数のテストスタブ
- [ ] `client/src/hooks/useTodos.test.ts` — useTodosフックのテストスタブ
- [ ] `client/src/components/todo/TodoEditModal.test.tsx` — 編集モーダルのテストスタブ
- [ ] `client/src/components/todo/TodoItem.test.tsx` — Todoアイテムのテストスタブ

---

## 手動のみの検証

| 動作 | 要件 | 手動の理由 | テスト手順 |
|----------|-------------|------------|-------------------|
| ブラウザでTodo作成フロー確認 | SC-1 | ブラウザ操作の視覚的確認 | 1. ログイン 2. タイトル入力 3. Enter 4. 一覧に表示確認 |
| モーダル開閉・編集確認 | SC-2 | UI操作の視覚的確認 | 1. Todo行クリック 2. モーダル表示確認 3. 各フィールド編集 4. 保存 |
| フィルター・ソート操作確認 | SC-5 | UI操作の視覚的確認 | 1. タブ切替 2. ソート変更 3. 表示順の確認 |

---

## バリデーション承認

- [ ] すべてのタスクに `<automated>` verify または Wave 0 依存関係がある
- [ ] サンプリングの連続性: 自動検証なしの連続3タスクがない
- [ ] Wave 0 がすべてのMISSING参照をカバー
- [ ] ウォッチモードフラグなし
- [ ] フィードバック遅延 < 10s
- [ ] フロントマターに `nyquist_compliant: true` を設定

**承認:** pending
