---
phase: 3
slug: backend-todo-api
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-13
---

# Phase 3 — バリデーション戦略

> 実行中のフィードバックサンプリングのためのフェーズごとのバリデーション契約。

---

## テストインフラストラクチャ

| プロパティ | 値 |
|----------|-------|
| **フレームワーク** | Bun test (built-in) |
| **設定ファイル** | none — Bun discovers `tests/**/*.test.ts` automatically |
| **クイック実行コマンド** | `cd server && bun test tests/todos.test.ts` |
| **フルスイートコマンド** | `cd server && bun test` |
| **推定実行時間** | ~5 seconds |

---

## サンプリングレート

- **各タスクコミット後:** `cd server && bun test tests/todos.test.ts --bail` を実行
- **各プランウェーブ後:** `cd server && bun test` を実行
- **`/gsd:verify-work` 前:** フルスイートがグリーンであること
- **最大フィードバック遅延:** 5 seconds

---

## タスクごとの検証マップ

| タスクID | プラン | ウェーブ | 要件 | テストタイプ | 自動化コマンド | ファイル存在 | ステータス |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| TBD | 01 | 1 | TODO-01 | integration | `cd server && bun test tests/todos.test.ts` | ❌ W0 | ⬜ pending |
| TBD | 01 | 1 | TODO-02 | integration | `cd server && bun test tests/todos.test.ts` | ❌ W0 | ⬜ pending |
| TBD | 01 | 1 | TODO-03 | integration | `cd server && bun test tests/todos.test.ts` | ❌ W0 | ⬜ pending |
| TBD | 01 | 1 | TODO-04 | integration | `cd server && bun test tests/todos.test.ts` | ❌ W0 | ⬜ pending |
| TBD | 01 | 1 | TODO-05 | integration | `cd server && bun test tests/todos.test.ts` | ❌ W0 | ⬜ pending |
| TBD | 01 | 1 | TODO-06 | integration | `cd server && bun test tests/todos.test.ts` | ❌ W0 | ⬜ pending |
| TBD | 01 | 1 | TODO-07 | integration | `cd server && bun test tests/todos.test.ts` | ❌ W0 | ⬜ pending |
| TBD | 01 | 1 | TODO-08 | integration | `cd server && bun test tests/todos.test.ts` | ❌ W0 | ⬜ pending |
| TBD | 01 | 1 | TODO-09 | integration | `cd server && bun test tests/todos.test.ts` | ❌ W0 | ⬜ pending |
| TBD | 01 | 1 | TODO-10 | integration | `cd server && bun test tests/todos.test.ts` | ❌ W0 | ⬜ pending |
| TBD | 01 | 1 | IDOR | integration | `cd server && bun test tests/todos.test.ts` | ❌ W0 | ⬜ pending |

*ステータス: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 要件

- [ ] `server/tests/todos.test.ts` — TODO-01..10 + IDOR 用スタブ
- [ ] `server/tests/categories.test.ts` — カテゴリ CRUD + ownership 用スタブ
- [ ] No framework install needed — `bun:test` is built-in

---

## 手動のみの検証

すべてのフェーズ動作に自動検証があります。

---

## バリデーション承認

- [ ] すべてのタスクに `<automated>` verify または Wave 0 依存関係がある
- [ ] サンプリングの連続性: 自動検証なしの連続3タスクがない
- [ ] Wave 0 がすべてのMISSING参照をカバー
- [ ] ウォッチモードフラグなし
- [ ] フィードバック遅延 < 5s
- [ ] フロントマターに `nyquist_compliant: true` を設定

**承認:** pending
