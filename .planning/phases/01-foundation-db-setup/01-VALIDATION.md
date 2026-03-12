---
phase: 1
slug: foundation-db-setup
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-12
---

# Phase 1 — バリデーション戦略

> 実行中のフィードバックサンプリングのためのフェーズごとのバリデーション契約。

---

## テストインフラストラクチャ

| プロパティ | 値 |
|----------|-------|
| **フレームワーク** | Bun built-in test runner (bun:test) |
| **設定ファイル** | none — Wave 0 installs |
| **クイック実行コマンド** | `cd server && bun test --timeout 5000` |
| **フルスイートコマンド** | `cd server && bun test` |
| **推定実行時間** | ~5 seconds |

---

## サンプリングレート

- **各タスクコミット後:** `cd server && bun test --timeout 5000` を実行
- **各プランウェーブ後:** `cd server && bun test` を実行
- **`/gsd:verify-work` 前:** フルスイートがグリーンであること
- **最大フィードバック遅延:** 5 seconds

---

## タスクごとの検証マップ

| タスクID | プラン | ウェーブ | 要件 | テストタイプ | 自動化コマンド | ファイル存在 | ステータス |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 1-01-01 | 01 | 0 | AUTH-04 | unit | `bun test tests/session.test.ts` | ❌ W0 | ⬜ pending |
| 1-01-02 | 01 | 0 | AUTH-04 | unit | `bun test tests/session.test.ts` | ❌ W0 | ⬜ pending |
| 1-01-03 | 01 | 0 | AUTH-05 | integration | `bun test tests/csrf.test.ts` | ❌ W0 | ⬜ pending |
| 1-01-04 | 01 | 0 | AUTH-05 | integration | `bun test tests/csrf.test.ts` | ❌ W0 | ⬜ pending |
| 1-01-05 | 01 | 0 | AUTH-06 | integration | `bun test tests/auth-security.test.ts` | ❌ W0 | ⬜ pending |
| 1-01-06 | 01 | 0 | AUTH-07 | integration | `bun test tests/cookie-attrs.test.ts` | ❌ W0 | ⬜ pending |

*ステータス: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 要件

- [ ] `server/tests/session.test.ts` — AUTH-04 用スタブ（セッション有効期限・スライド延長）
- [ ] `server/tests/csrf.test.ts` — AUTH-05 用スタブ（CSRFトークン検証）
- [ ] `server/tests/auth-security.test.ts` — AUTH-06 用スタブ（セッションID再生成）
- [ ] `server/tests/cookie-attrs.test.ts` — AUTH-07 用スタブ（Cookie属性）
- [ ] `server/tests/helpers/db.ts` — テスト用インメモリSQLite設定（`:memory:`使用）

---

## 手動のみの検証

| 動作 | 要件 | 手動の理由 | テスト手順 |
|----------|-------------|------------|-------------------|
| ログイン前後でSet-CookieヘッダーのセッションIDが変わる | AUTH-06 | 成功基準にcurlでの確認が明示 | `curl -v -c cookies.txt http://localhost:3000/api/v1/auth/login -X POST -d '...'` でSet-Cookieヘッダーを確認 |

---

## バリデーション承認

- [ ] すべてのタスクに `<automated>` verify または Wave 0 依存関係がある
- [ ] サンプリングの連続性: 自動検証なしの連続3タスクがない
- [ ] Wave 0 がすべてのMISSING参照をカバー
- [ ] ウォッチモードフラグなし
- [ ] フィードバック遅延 < 5s
- [ ] フロントマターに `nyquist_compliant: true` を設定

**承認:** pending
