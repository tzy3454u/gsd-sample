---
phase: 6
slug: rich-ui-ux-polish
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-15
---

# Phase 6 — バリデーション戦略

> 実行中のフィードバックサンプリングのためのフェーズごとのバリデーション契約。

---

## テストインフラストラクチャ

| プロパティ | 値 |
|----------|-------|
| **フレームワーク** | vitest + React Testing Library |
| **設定ファイル** | `client/vitest.config.ts` |
| **クイック実行コマンド** | `cd client && npx vitest run --reporter=verbose` |
| **フルスイートコマンド** | `cd client && npx vitest run --reporter=verbose` |
| **推定実行時間** | ~15 seconds |

---

## サンプリングレート

- **各タスクコミット後:** `cd client && npx vitest run --reporter=verbose` を実行
- **各プランウェーブ後:** `cd client && npx vitest run --reporter=verbose` を実行
- **`/gsd:verify-work` 前:** フルスイートがグリーンであること
- **最大フィードバック遅延:** 15 seconds

---

## タスクごとの検証マップ

| タスクID | プラン | ウェーブ | 要件 | テストタイプ | 自動化コマンド | ファイル存在 | ステータス |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 06-01-01 | 01 | 1 | UX-01 | unit | `cd client && npx vitest run` | ❌ W0 | ⬜ pending |
| 06-01-02 | 01 | 1 | UX-01 | unit | `cd client && npx vitest run` | ❌ W0 | ⬜ pending |
| 06-02-01 | 02 | 1 | UX-02 | unit | `cd client && npx vitest run` | ❌ W0 | ⬜ pending |
| 06-02-02 | 02 | 1 | UX-01 | manual | N/A — visual | N/A | ⬜ pending |
| 06-03-01 | 03 | 2 | UX-01 | manual | N/A — visual animation | N/A | ⬜ pending |

*ステータス: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 要件

- [ ] `client/src/components/todo/__tests__/TodoItem.test.tsx` — UX-01 チェックボックスアニメーション用スタブ
- [ ] `client/src/hooks/__tests__/useTodos.test.tsx` — UX-02 楽観的更新パターン用スタブ

*既存のvitest + RTLインフラストラクチャはPhase 4-5で確立済み。*

---

## 手動のみの検証

| 動作 | 要件 | 手動の理由 | テスト手順 |
|----------|-------------|------------|-------------------|
| チェックボックスアニメーション | UX-01 | 視覚的なアニメーション品質はスナップショットテストでは検証不可 | チェックボックスをクリックし、バウンスアニメーション・取り消し線スライド・色フェードを目視確認 |
| リスト追加/削除トランジション | UX-01 | アニメーションの滑らかさは自動テスト不可 | Todo追加でスライドイン、削除でスライドアウトを目視確認 |
| モーダル開閉アニメーション | UX-01 | 視覚的トランジション品質 | モーダルを開閉し、scale + fadeアニメーションを目視確認 |

---

## バリデーション承認

- [ ] すべてのタスクに `<automated>` verify または Wave 0 依存関係がある
- [ ] サンプリングの連続性: 自動検証なしの連続3タスクがない
- [ ] Wave 0 がすべてのMISSING参照をカバー
- [ ] ウォッチモードフラグなし
- [ ] フィードバック遅延 < 15s
- [ ] フロントマターに `nyquist_compliant: true` を設定

**承認:** pending
