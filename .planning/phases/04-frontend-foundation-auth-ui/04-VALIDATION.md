---
phase: 4
slug: frontend-foundation-auth-ui
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-14
---

# Phase 4 — バリデーション戦略

> 実行中のフィードバックサンプリングのためのフェーズごとのバリデーション契約。

---

## テストインフラストラクチャ

| プロパティ | 値 |
|----------|-------|
| **フレームワーク** | vitest 3.x |
| **設定ファイル** | `client/vitest.config.ts` (Wave 0 で作成) |
| **クイック実行コマンド** | `cd client && npx vitest run --reporter=verbose` |
| **フルスイートコマンド** | `cd client && npx vitest run --reporter=verbose` |
| **推定実行時間** | ~5 seconds |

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
| (プラン作成後に記入) | - | - | - | - | - | - | ⬜ pending |

*ステータス: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 要件

- [ ] `client/vitest.config.ts` — Vitest設定ファイル
- [ ] `client/src/test/setup.ts` — テストセットアップ（jsdom環境）
- [ ] `vitest` + `@testing-library/react` + `@testing-library/jest-dom` — テストフレームワークインストール

*Wave 0はプロジェクト初期化プランに含まれる*

---

## 手動のみの検証

| 動作 | 要件 | 手動の理由 | テスト手順 |
|----------|-------------|------------|-------------------|
| ブラウザでのログインフロー全体 | SC-1,2 | E2Eテストはフェーズ外 | ブラウザで/loginにアクセス、登録→ログイン→セッション維持を確認 |
| セッション管理UI操作 | SC-4 | デバイス情報表示の視覚確認 | ログイン後セッション一覧を開き、無効化ボタンの動作を確認 |
| 未認証リダイレクト | SC-5 | ブラウザナビゲーション | 未認証で/にアクセス→/loginにリダイレクトされることを確認 |

---

## バリデーション承認

- [ ] すべてのタスクに `<automated>` verify または Wave 0 依存関係がある
- [ ] サンプリングの連続性: 自動検証なしの連続3タスクがない
- [ ] Wave 0 がすべてのMISSING参照をカバー
- [ ] ウォッチモードフラグなし
- [ ] フィードバック遅延 < 10s
- [ ] フロントマターに `nyquist_compliant: true` を設定

**承認:** pending
