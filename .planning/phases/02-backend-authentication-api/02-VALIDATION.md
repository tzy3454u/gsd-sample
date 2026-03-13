---
phase: 2
slug: backend-authentication-api
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-13
---

# Phase 2 — バリデーション戦略

> 実行中のフィードバックサンプリングのためのフェーズごとのバリデーション契約。

---

## テストインフラストラクチャ

| プロパティ | 値 |
|----------|-------|
| **フレームワーク** | bun:test (Bun built-in) |
| **設定ファイル** | none — bun --test でファイル自動検出 |
| **クイック実行コマンド** | `cd server && bun test tests/auth.test.ts --timeout 10000` |
| **フルスイートコマンド** | `cd server && bun test --timeout 10000` |
| **推定実行時間** | ~5 seconds |

---

## サンプリングレート

- **各タスクコミット後:** `cd server && bun test tests/auth.test.ts --timeout 10000` を実行
- **各プランウェーブ後:** `cd server && bun test --timeout 10000` を実行
- **`/gsd:verify-work` 前:** フルスイートがグリーンであること
- **最大フィードバック遅延:** 10 seconds

---

## タスクごとの検証マップ

| タスクID | プラン | ウェーブ | 要件 | テストタイプ | 自動化コマンド | ファイル存在 | ステータス |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 02-01-01 | 01 | 0 | AUTH-01/02/03/08/09 | integration | `cd server && bun test tests/auth.test.ts --timeout 10000` | ❌ W0 | ⬜ pending |
| 02-01-02 | 01 | 1 | AUTH-01 | integration | `cd server && bun test tests/auth.test.ts -t "register" --timeout 10000` | ❌ W0 | ⬜ pending |
| 02-01-03 | 01 | 1 | AUTH-02 | integration | `cd server && bun test tests/auth.test.ts -t "login" --timeout 10000` | ❌ W0 | ⬜ pending |
| 02-01-04 | 01 | 1 | AUTH-03 | integration | `cd server && bun test tests/auth.test.ts -t "logout" --timeout 10000` | ❌ W0 | ⬜ pending |
| 02-02-01 | 02 | 2 | AUTH-08 | integration | `cd server && bun test tests/auth.test.ts -t "sessions" --timeout 10000` | ❌ W0 | ⬜ pending |
| 02-02-02 | 02 | 2 | AUTH-09 | integration | `cd server && bun test tests/auth.test.ts -t "revoke" --timeout 10000` | ❌ W0 | ⬜ pending |

*ステータス: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 要件

- [ ] `server/tests/auth.test.ts` — AUTH-01/02/03/08/09 の統合テストスタブ
- [ ] `bun add hono-rate-limiter` — レート制限ライブラリインストール

*Phase 1のテストインフラ（bun:test + helpers）は再利用可能。*

---

## 手動のみの検証

| 動作 | 要件 | 手動の理由 | テスト手順 |
|----------|-------------|------------|-------------------|
| curlでCookie属性確認 | AUTH-02 | Set-Cookieヘッダーの属性を目視確認 | `curl -v POST /api/v1/auth/login` でヘッダー確認 |

---

## バリデーション承認

- [ ] すべてのタスクに `<automated>` verify または Wave 0 依存関係がある
- [ ] サンプリングの連続性: 自動検証なしの連続3タスクがない
- [ ] Wave 0 がすべてのMISSING参照をカバー
- [ ] ウォッチモードフラグなし
- [ ] フィードバック遅延 < 10s
- [ ] フロントマターに `nyquist_compliant: true` を設定

**承認:** pending
