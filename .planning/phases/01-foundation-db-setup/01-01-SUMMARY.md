---
phase: 01-foundation-db-setup
plan: "01"
subsystem: database
tags: [bun, hono, drizzle-orm, sqlite, hono-sessions, monorepo, cors, session, wal]

requires: []
provides:
  - "Bun + Hono + Drizzle ORM + SQLite モノレポ基盤"
  - "users/categories/todos テーブル定義 + Drizzle 型エクスポート"
  - "SQLite WAL mode + foreign_keys=ON 設定済み DB インスタンス"
  - "BunSqliteStore によるセッション永続化 (expireAfterSeconds=3600)"
  - "CORS ミドルウェア (credentials=true, SameSite=Lax, X-CSRF-Token 公開)"
  - "GET /api/v1/health エンドポイント"
  - "スモークテスト (app.fetch 直接呼び出し、Win32 対応)"
affects:
  - "Phase 2: auth endpoints use db/client.ts, session.ts"
  - "Phase 3: todos CRUD uses schema.ts types"
  - "Phase 4: frontend uses CORS config, CSRF token endpoint"

tech-stack:
  added:
    - "hono@4.12.7"
    - "hono-sessions@0.8.1"
    - "drizzle-orm@0.45.1"
    - "drizzle-kit@0.31.9"
    - "zod@4.3.6"
    - "@hono/zod-validator@0.7.6"
    - "@types/bun@1.3.10"
  patterns:
    - "BunSqliteStore で同一 SQLite インスタンスを app data + sessions で共有"
    - "cookieOptions.maxAge=3600 を明示的に設定 (expireAfterSeconds のみでは Max-Age ヘッダー未出力)"
    - "app.fetch 直接呼び出しによるサーバープロセス不要のテスト"
    - "CORS → Session の順でミドルウェア適用 (/api/* に限定)"

key-files:
  created:
    - "package.json (monorepo root)"
    - "client/package.json"
    - "server/package.json"
    - "server/tsconfig.json"
    - "server/drizzle.config.ts"
    - "server/src/db/schema.ts"
    - "server/src/db/client.ts"
    - "server/src/db/migrate.ts"
    - "server/src/app.ts"
    - "server/src/index.ts"
    - "server/src/middleware/cors.ts"
    - "server/src/middleware/session.ts"
    - "server/src/routes/index.ts"
    - "server/tests/smoke-health.test.ts"
    - "server/.env.example"
    - "server/.env"
    - "server/drizzle/0000_robust_centennial.sql"
  modified:
    - "server/.gitignore (data/ を除外追加)"
    - "server/tsconfig.json (bun init デフォルトを上書き)"

key-decisions:
  - "cookieOptions.maxAge:3600 を明示指定 — expireAfterSeconds だけでは Set-Cookie に Max-Age が含まれない (hono-sessions の実装確認済み)"
  - "autoExtendExpiration:false — Plan 02 でカスタムスライド延長ロジックを実装するため無効化"
  - "BunSqliteStore に同一 sqlite インスタンスを共有 — sessions テーブルは自動作成、Drizzle スキーマへの手動追加不要"
  - "drizzle-kit generate + migrate ワークフロー採用 (push は使わない)"

patterns-established:
  - "Pattern: WAL mode + foreign_keys=ON + fileControl(PERSIST_WAL, 0) の DB 初期化"
  - "Pattern: CORS → Session ミドルウェア順序 (CSRF/スライド延長は Plan 02 で追加)"
  - "Pattern: app.fetch(new Request(...)) による Win32 環境でのサーバーレステスト"

requirements-completed: [AUTH-07, AUTH-04]

duration: 6min
completed: 2026-03-12
---

# Phase 01 Plan 01: Foundation & DB Setup Summary

**joseライブラリ非使用の Bun/Hono/Drizzle/SQLite モノレポ基盤を構築し、BunSqliteStore 永続セッション (MAX-AGE=3600, HttpOnly, SameSite=Lax) 付きヘルスエンドポイントをスモークテスト全グリーンで確立した。**

## パフォーマンス

- **所要時間:** 6 min
- **開始:** 2026-03-12T08:55:41Z
- **完了:** 2026-03-12T09:01:00Z
- **タスク:** 2 / 2
- **変更ファイル:** 21

## 成果

- users/categories/todos テーブルが Drizzle マイグレーションで作成済み、WAL mode + foreign_keys=ON 確認済み
- セッション Cookie に HttpOnly + SameSite=Lax + Max-Age=3600 が設定された (AUTH-07 + AUTH-04 基盤)
- BunSqliteStore が同一 SQLite ファイルで sessions テーブルを自動作成し、アプリ DB と共存
- スモークテスト (smoke-health.test.ts) 3件全グリーン — Win32 環境でサーバー起動不要で検証可能

## タスクコミット

各タスクはアトミックにコミットされました:

1. **Task 1: モノレポスキャフォールド + DBスキーマ + マイグレーション** - `55e729f` (feat)
2. **Task 2: Honoアプリ + CORS + セッションミドルウェア + ヘルスエンドポイント** - `a063b10` (feat)

## 作成/変更ファイル

- `package.json` — モノレポルート (workspaces: server, client)
- `client/package.json` — クライアント最小パッケージ定義
- `server/package.json` — サーバー依存関係 + dev/migrate スクリプト
- `server/tsconfig.json` — strict/ESNext/bundler TypeScript 設定
- `server/drizzle.config.ts` — Drizzle Kit 設定 (sqlite, schema, out)
- `server/src/db/schema.ts` — users/categories/todos テーブル定義 + 型エクスポート
- `server/src/db/client.ts` — WAL mode + Drizzle インスタンス (sqlite + db エクスポート)
- `server/src/db/migrate.ts` — マイグレーション実行スクリプト
- `server/src/middleware/cors.ts` — CORS 設定 (credentials, X-CSRF-Token 公開)
- `server/src/middleware/session.ts` — BunSqliteStore セッション設定 (AUTH-07 + AUTH-04)
- `server/src/routes/index.ts` — GET /health + GET /csrf-token
- `server/src/app.ts` — Hono アプリ (CORS → Session → /api/v1 ルート)
- `server/src/index.ts` — Bun.serve エントリポイント
- `server/tests/smoke-health.test.ts` — ヘルスエンドポイント + Cookie 属性スモークテスト
- `server/.env.example` — 環境変数テンプレート
- `server/drizzle/0000_robust_centennial.sql` — 初期マイグレーション SQL

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Config] cookieOptions.maxAge:3600 を追加**
- **Found during:** Task 2 検証 (bun test)
- **Issue:** `expireAfterSeconds: 3600` はサーバー側のセッション有効期限を設定するが、hono-sessions の実装では `setCookie` に `cookieOptions` をそのまま渡すため、`cookieOptions` に `maxAge` を含めないと Set-Cookie ヘッダーに `Max-Age=3600` が出力されなかった
- **Fix:** `cookieOptions` に `maxAge: 3600` を追加
- **Files modified:** `server/src/middleware/session.ts`
- **Commit:** a063b10

## Self-Check: PASSED

- FOUND: server/src/db/schema.ts (contains `export const users`)
- FOUND: server/src/app.ts (contains `sessionMiddleware`)
- FOUND: server/src/db/client.ts (contains `journal_mode = WAL`)
- FOUND: server/src/middleware/session.ts (contains `BunSqliteStore`)
- FOUND: server/tests/smoke-health.test.ts
- FOUND: .planning/phases/01-foundation-db-setup/01-01-SUMMARY.md
- COMMIT 55e729f: confirmed in git log
- COMMIT a063b10: confirmed in git log
- TESTS: 3 pass, 0 fail (bun test smoke-health.test.ts)
