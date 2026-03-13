---
phase: 02-backend-authentication-api
plan: 02
subsystem: auth
tags: [hono, bun, sqlite, session, tdd, bun-sqlite-store, idor-prevention]

# 依存関係グラフ
requires:
  - phase: 02-backend-authentication-api
    plan: 01
    provides: session.repository (getUserSessions, deleteSession, enforceSessionLimit), requireAuth middleware, BunSqliteStore sessions table
provides:
  - GET /api/v1/auth/sessions (active session list with current flag)
  - POST /api/v1/auth/sessions/:id/revoke (IDOR-protected session revocation)
  - Fixed session data parsing in session.repository.ts (hono-sessions _data format)
affects: [03-todo-api, 04-frontend]

# 技術追跡
tech-stack:
  added: []
  patterns:
    - BunSqliteStore with in-memory SQLite (:memory:) for session-table tests
    - sessionDb context injection: test app sets c.set('sessionDb', db) for repository testability
    - Repository functions accept optional db param (default=productionSqlite)

key-files:
  created:
    - server/tests/auth-sessions.test.ts
  modified:
    - server/src/routes/auth.ts
    - server/src/repositories/session.repository.ts

key-decisions:
  - "sessionDb context injection — test app sets c.set('sessionDb', testDb) so routes use in-memory DB without architecture change"
  - "BunSqliteStore(:memory:) for session tests — sessions table works in-memory, no disk I/O"
  - "hono-sessions stores data as _data[key]={value,flash} — session.repository.ts fixed to parse this format"
  - "Repository functions accept optional db param — production defaults preserved, tests can inject"

patterns-established:
  - "getUserSessions/deleteSession: optional db param pattern for testable repository functions"
  - "c.get('sessionDb') ?? productionSqlite: route-level DB resolution for test/prod parity"

requirements-completed: [AUTH-08, AUTH-09]

# メトリクス
duration: 4min
completed: 2026-03-13
---

# Phase 02 Plan 02: Session List & Revoke API Summary

**BunSqliteStore in-memory DB注入パターンによるGET /sessions + POST /sessions/:id/revokeエンドポイント実装（9テスト全グリーン、IDOR防止付き）**

## パフォーマンス

- **所要時間:** 4 min
- **開始:** 2026-03-13T01:24:36Z
- **完了:** 2026-03-13T01:28:30Z
- **タスク:** 2（Task 1: 実装 + Task 2: 統合テスト）
- **変更ファイル:** 3（作成1 + 変更2）

## 成果

- GET /api/v1/auth/sessions: 認証済みユーザーのアクティブセッション一覧（id, createdAt, lastAccessedAt, current フラグ付き）
- POST /api/v1/auth/sessions/:id/revoke: セッション無効化（IDOR防止 403、存在確認 404、未認証 401）
- session.repository.ts のデータパース修正（hono-sessions の `_data[key].value` 形式への対応）
- BunSqliteStore + in-memory SQLite のテスト注入パターンを確立
- 全42テスト（Phase 1: 17 + Plan 01: 16 + Plan 02: 9）グリーン

## タスクコミット

各タスクはアトミックにコミットされました:

1. **Task 1: GET /sessions + POST /sessions/:id/revoke 実装** - `391c068` (feat)
2. **Task 2: セッション管理統合テスト（AUTH-08/09）** - `af5b639` (test)

## 作成/変更ファイル

- `server/src/routes/auth.ts` - GET /sessions + POST /sessions/:id/revoke エンドポイント追加、sessionDb コンテキスト読み取り
- `server/src/repositories/session.repository.ts` - hono-sessions データ形式修正（_data[key].value）、optional db param 追加
- `server/tests/auth-sessions.test.ts` - 9件の統合テスト（AUTH-08/09）、BunSqliteStore + in-memory SQLite 使用

## 行われた決定

- **sessionDb コンテキスト注入パターン**: テストアプリが `c.set('sessionDb', testDb)` でin-memoryDBを注入し、ルートハンドラが `c.get('sessionDb') ?? productionSqlite` で解決。アーキテクチャ変更なしにテスタビリティを確保。
- **in-memory BunSqliteStore**: `new Database(':memory:')` を使用してディスクI/Oなしにsessionsテーブルを動作させる。
- **optional db param**: `getUserSessions(userId, db?)` / `deleteSession(id, db?)` パターン — 本番デフォルトを維持しつつテスト注入を可能にする。

## プランからの逸脱

### 自動修正された問題

**1. [Rule 1 - Bug] session.repository.ts のデータパース形式修正**
- **発見時点:** Task 1（実装・テスト実行時）
- **問題:** hono-sessions の BunSqliteStore は session.set(key, value) のデータを `{ _data: { key: { value, flash } } }` 形式で保存するが、既存実装は `parsed['userId']` や `parsed['_d']['userId']` を探していた（不正なアクセスパス）
- **修正:** `parsed._data?.['userId']?.value` 形式に修正。createdAt/lastAccessedAt も同様に修正
- **変更ファイル:** server/src/repositories/session.repository.ts
- **検証:** 全9テストグリーン（セッション一覧が正しいユーザーのセッションのみ返す）
- **コミット先:** 391c068（Task 1コミット）

**2. [Rule 3 - Blocking] リポジトリ関数にoptional db paramを追加（テスト用DB注入のため）**
- **発見時点:** Task 1（テスト設計時）
- **問題:** session.repository.ts が production sqlite をハードコードしており、in-memory テスト DB を使えなかった
- **修正:** `getUserSessions(userId, db?)` / `deleteSession(id, db?)` / `enforceSessionLimit(userId, id, limit?, db?)` にオプショナル db パラメータを追加
- **変更ファイル:** server/src/repositories/session.repository.ts, server/src/routes/auth.ts
- **検証:** 全42テストグリーン（本番動作に影響なし）
- **コミット先:** 391c068（Task 1コミット）

---

**逸脱合計:** 2件自動修正（1件バグ修正、1件ブロッキング修正）
**プランへの影響:** 両方の修正は正確な動作とテスト完了に必須。スコープクリープなし。

## 発生した問題

- **hono-sessions データ形式の不一致**: Plan 01 のコメントに「暗号化されたデータ」と誤記されていたが、実際は JSON 形式で格納されており、Session.set() が `_data[key] = { value, flash }` に変換することを確認。BunSqliteStore の実装コードを直接確認して解決。

## ユーザーセットアップが必要

なし - 外部サービスの設定は不要です。

## 次フェーズの準備状況

- **Phase 3（Todo API）**: requireAuth ミドルウェアと session.repository.ts が正常動作確認済み
- **セッション管理完成**: マルチセッション対応（登録・ログイン・ログアウト・一覧・無効化）が完了
- **Phase 2 完了**: 全2プラン（02-01 + 02-02）が完了し、Authentication API フェーズが終了

---
*Phase: 02-backend-authentication-api*
*Completed: 2026-03-13*
