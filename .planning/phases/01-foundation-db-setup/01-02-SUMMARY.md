---
phase: 01-foundation-db-setup
plan: "02"
subsystem: security-middleware
tags: [csrf, session, hono-sessions, sliding-expiry, synchronizer-token, auth]

requires:
  - "01-01: Hono/Drizzle/SQLite基盤 + BunSqliteStore セッション設定"
provides:
  - "Synchronizer Token Pattern CSRFミドルウェア (X-CSRF-Token検証)"
  - "スライド延長ミドルウェア (_extendAfterタイムスタンプ管理、30分閾値)"
  - "セッション再生成ヘルパー (session_key_rotation フラグによるID再生成)"
  - "テストヘルパー (createTestDb, createTestApp with MemoryStore)"
  - "統合テストスイート (AUTH-04/05/06/07 全検証済み)"
affects:
  - "Phase 2: ログインルートで regenerateSession() を使用"
  - "Phase 4: フロントエンドが /api/v1/csrf-token でトークンを取得"

tech-stack:
  added: []
  patterns:
    - "session_key_rotation: c.set('session_key_rotation', true) でセッションID再生成 (hono-sessions v0.8.1 API)"
    - "スライド延長: _extendAfter タイムスタンプをセッションに保存し閾値チェック"
    - "CSRFトークン: crypto.randomUUID() でGET時に自動生成、POSTで検証"
    - "TDDフロー: RED (テスト先行) → GREEN (実装) → REFACTOR (パス修正)"
    - "テスト分離: MemoryStore使用でディスクI/O不要のサーバーレステスト"

key-files:
  created:
    - "server/src/middleware/csrf.ts"
    - "server/src/helpers/session-regenerate.ts"
    - "server/tests/helpers/db.ts"
    - "server/tests/helpers/app.ts"
    - "server/tests/csrf.test.ts"
    - "server/tests/session.test.ts"
    - "server/tests/cookie-attrs.test.ts"
  modified:
    - "server/src/middleware/session.ts (slidingSessionMiddleware 追加エクスポート)"
    - "server/src/app.ts (Sliding -> CSRF ミドルウェア登録順序を追加)"

key-decisions:
  - "session.rotateSessionKey() は hono-sessions v0.8.1 に存在しない — c.set('session_key_rotation', true) を使用"
  - "session.touch() は Wave 0 で存在確認済み — slidingSessionMiddleware でそのまま使用"
  - "regenerateSession() ヘルパーのシグネチャを (session) ではなく (c, session) に変更 — session_key_rotation フラグ設定にコンテキストが必要なため"
  - "テストではMemoryStoreを使用 — BunSqliteStore はディスクI/Oを伴うためテスト分離性を優先"

patterns-established:
  - "Pattern: POST/PUT/PATCH/DELETE はX-CSRF-Tokenヘッダー必須 (UNSAFE_METHODS Set)"
  - "Pattern: CORS -> Session -> Sliding -> CSRF -> Routes の完全なミドルウェア順序"
  - "Pattern: createTestApp() factory でテスト用ルートを柔軟に追加可能"

requirements-completed: [AUTH-04, AUTH-05, AUTH-06]

duration: 5min
completed: 2026-03-12
---

# Phase 01 Plan 02: CSRF + Session Sliding + Session Regenerate Summary

**hono-sessions v0.8.1 の API を Wave 0 検証後に実装し、Synchronizer Token Pattern CSRF、スライド延長（30分閾値）、セッション再生成ヘルパーを TDD で確立。全17テストグリーン。**

## パフォーマンス

- **所要時間:** 5 min
- **開始:** 2026-03-12T09:05:42Z
- **完了:** 2026-03-12T09:10:44Z
- **タスク:** 2 / 2
- **変更ファイル:** 9

## 成果

- CSRFミドルウェア: POST/PUT/PATCH/DELETE で X-CSRF-Token 検証 (AUTH-05) — X-CSRF-Tokenなしの POST が 403 FORBIDDEN を返す
- スライド延長: 認証済みセッションの `_extendAfter` が 30分後に設定され、閾値超過後のみ更新 (AUTH-04)
- セッション再生成ヘルパー: `c.set("session_key_rotation", true)` による ID 再生成 + CSRF/延長リセット (AUTH-06)
- Cookie属性: HttpOnly, SameSite=Lax が全リクエストで確認済み (AUTH-07)
- 全17テストグリーン (14新規 + 3スモーク)

## タスクコミット

各タスクはアトミックにコミットされました:

1. **TDD RED: テストヘルパー + 全テスト（失敗状態）** — `5d0c11e` (test)
2. **TDD GREEN: CSRFミドルウェア + スライド延長 + セッション再生成ヘルパー + app.ts更新** — `d599181` (feat)
3. **TDD REFACTOR: Win32パス解決バグ修正** — `7739adb` (fix)

## 作成/変更ファイル

- `server/src/middleware/csrf.ts` — Synchronizer Token Pattern CSRF (AUTH-05)
- `server/src/middleware/session.ts` — slidingSessionMiddleware エクスポート追加 (AUTH-04)
- `server/src/helpers/session-regenerate.ts` — regenerateSession() (AUTH-06)
- `server/src/app.ts` — 完全ミドルウェア順序: CORS->Session->Sliding->CSRF->Routes
- `server/tests/helpers/db.ts` — createTestDb() (in-memory SQLite)
- `server/tests/helpers/app.ts` — createTestApp() (MemoryStore, テスト用ルート追加可能)
- `server/tests/csrf.test.ts` — AUTH-05 統合テスト (6件)
- `server/tests/session.test.ts` — AUTH-04 統合テスト (5件)
- `server/tests/cookie-attrs.test.ts` — AUTH-07 統合テスト (3件)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Win32環境での import.meta.dir パス解決エラー**
- **Found during:** TDD GREEN (テスト実行時)
- **Issue:** テストファイルで `import.meta.url` を使用した URL パス解決が Win32 では `/D:/...` 形式になり、`fs.readFileSync` がパスを認識できなかった
- **Fix:** `import.meta.dir` + `path.resolve()` に変更し、相対パスも `../src/` に修正（`../../src/` は誤り）
- **Files modified:** `server/tests/session.test.ts`, `server/tests/cookie-attrs.test.ts`
- **Commit:** 7739adb

### Wave 0 Discovery (Plan Adaptation)

**hono-sessions v0.8.1 に session.rotateSessionKey() が存在しない**
- **Impact:** PLAN.mdに記載された `session.rotateSessionKey()` の呼び出しは実装不可
- **Resolution (Rule 1 - Bug/Adaptation):** hono-sessions の実際のAPIである `c.set("session_key_rotation", true)` を使用。ミドルウェア内でこのフラグを検出して旧セッション削除+新セッション作成を行う
- **Effect on helper signature:** `regenerateSession(session)` → `regenerateSession(c, session)` に変更（コンテキストが必要なため）

## Self-Check: PASSED

- FOUND: server/src/middleware/csrf.ts (contains `UNSAFE_METHODS`, `X-CSRF-Token`)
- FOUND: server/src/middleware/session.ts (contains `slidingSessionMiddleware`)
- FOUND: server/src/helpers/session-regenerate.ts (contains `regenerateSession`)
- FOUND: server/tests/helpers/db.ts
- FOUND: server/tests/helpers/app.ts (contains `createTestApp`)
- FOUND: server/tests/csrf.test.ts (contains `403`)
- FOUND: server/tests/session.test.ts (contains `_extendAfter`)
- FOUND: server/tests/cookie-attrs.test.ts
- COMMIT 5d0c11e: confirmed in git log
- COMMIT d599181: confirmed in git log
- COMMIT 7739adb: confirmed in git log
- TESTS: 17 pass, 0 fail (bun test --timeout 10000)
