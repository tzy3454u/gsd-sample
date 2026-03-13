---
phase: 02-backend-authentication-api
plan: 01
subsystem: auth
tags: [hono, bun, argon2id, drizzle, sqlite, session, rate-limit, zod, tdd]

# 依存関係グラフ
requires:
  - phase: 01-foundation-db-setup
    provides: session middleware, CSRF protection, session-regenerate helper, DB schema (users table), createTestApp helper
provides:
  - POST /api/v1/auth/register (201 + auto-login)
  - POST /api/v1/auth/login (200 + session cookie)
  - POST /api/v1/auth/logout (session invalidation)
  - GET /api/v1/auth/me (authenticated user info)
  - requireAuth middleware (401 gate for protected routes)
  - user.repository (findByUsername, createUser)
  - session.repository (getUserSessions, deleteSession, enforceSessionLimit)
  - auth.service (register, login, logout)
affects: [03-todo-api, 04-frontend, phase-3, phase-4]

# 技術追跡
tech-stack:
  added:
    - hono-rate-limiter@0.5.3 (IP-based login rate limiting)
  patterns:
    - 3-layer architecture: Routes -> Services -> Repositories
    - zValidator with custom validationErrorHandler for structured VALIDATION_ERROR responses
    - Bun.password (argon2id) for password hashing — zero external deps
    - Session key rotation via c.set('session_key_rotation', true) on login/register
    - extractLastSessionCookie() pattern for test helpers (dual set-cookie from session rotation)

key-files:
  created:
    - server/src/repositories/user.repository.ts
    - server/src/repositories/session.repository.ts
    - server/src/services/auth.service.ts
    - server/src/middleware/auth.ts
    - server/src/middleware/rate-limit.ts
    - server/src/routes/auth.ts
    - server/tests/auth.test.ts
  modified:
    - server/src/app.ts
    - server/package.json (added hono-rate-limiter)

key-decisions:
  - "Bun.password (argon2id) for password hashing — OWASP recommended, zero external dependencies"
  - "Login rate limit: 10 req/min via hono-rate-limiter (brute-force protection without blocking normal use)"
  - "Password validation merged into registerSchema (z.object) instead of separate schema — avoids double body read issue"
  - "Username stored in session on login/register — avoids extra DB query on GET /me"
  - "session.getCache()._id to access session ID for enforceSessionLimit"
  - "extractLastSessionCookie() test helper — hono-sessions sets 2 set-cookie headers on rotation (old + new); tests must use the last one"

patterns-established:
  - "zValidator with custom callback: (result, c) => { if (!result.success) return c.json(..., 400) }"
  - "buildValidationError(zodError): ZodError -> { field: string[] } — field-keyed details"
  - "authService.login returns User | { reason: 'user_not_found' | 'wrong_password' } for precise error messages"
  - "requireAuth: createMiddleware — reads session.get('userId'), sets c.set('userId', userId)"
  - "loginRateLimiter: try/catch around getConnInfo() for test compatibility"

requirements-completed: [AUTH-01, AUTH-02, AUTH-03]

# メトリクス
duration: 8min
completed: 2026-03-13
---

# Phase 02 Plan 01: Auth Infrastructure & Register/Login/Logout Summary

**Bun.password argon2id認証 + hono-sessions セッション管理 + 3層アーキテクチャによるユーザー登録・ログイン・ログアウトAPIの完全実装（16テスト全グリーン）**

## パフォーマンス

- **所要時間:** 8 min
- **開始:** 2026-03-13T01:12:31Z
- **完了:** 2026-03-13T01:21:20Z
- **タスク:** 2（Task 1: 実装 + Task 2: 統合テスト）
- **変更ファイル:** 9（作成7 + 変更2）

## 成果

- POST /api/v1/auth/register: バリデーション付きユーザー登録 + 自動ログイン（セッション固定攻撃防止込み）
- POST /api/v1/auth/login: Bun.password検証 + セッション再生成 + 同時セッション数上限管理
- POST /api/v1/auth/logout: requireAuthミドルウェア経由のセッション無効化
- GET /api/v1/auth/me: 認証済みユーザー情報返却
- 全33テスト（Phase 1: 17 + Phase 2: 16）グリーン

## タスクコミット

各タスクはアトミックにコミットされました:

1. **Task 1: 認証インフラ + Register/Login/Logout/Me ルート実装** - `11d54d6` (feat)
2. **Task 2: 統合テスト作成（AUTH-01/02/03）** - `eb3e9da` (test)

## 作成/変更ファイル

- `server/src/repositories/user.repository.ts` - findByUsername, createUser (Drizzle ORM)
- `server/src/repositories/session.repository.ts` - getUserSessions, deleteSession, enforceSessionLimit (sqlite direct)
- `server/src/services/auth.service.ts` - register (argon2id hash), login (verify), logout
- `server/src/middleware/auth.ts` - requireAuth (401 on missing userId)
- `server/src/middleware/rate-limit.ts` - loginRateLimiter (10 req/min, try/catch for test compat)
- `server/src/routes/auth.ts` - POST /register /login /logout, GET /me with zValidator
- `server/tests/auth.test.ts` - 16 integration tests (AUTH-01/02/03)
- `server/src/app.ts` - mount authRoutes at /api/v1/auth
- `server/package.json` - added hono-rate-limiter@0.5.3

## 行われた決定

- **Bun.password (argon2id)**: OWASP推奨、外部依存ゼロ。bcryptやjoseより軽量。
- **レート制限 10回/分**: ブルートフォース防止に十分、正常ユーザーに影響しない閾値。
- **usernameをセッションに保存**: GET /me の都度DBクエリを避けるため。ログアウト時に自然に消える。
- **registerSchemaにpasswordを統合**: zValidatorとc.req.json()の二重body読み込みを防ぐため。
- **extractLastSessionCookie()ヘルパー**: hono-sessionsはセッションローテーション時に2つのset-cookieヘッダーを送出するため、テストヘルパーで最後の値を取得する必要がある。

## プランからの逸脱

### 自動修正された問題

**1. [Rule 1 - Bug] パスワードバリデーションをregisterSchemaに統合**
- **発見時点:** Task 1（ルート実装）
- **問題:** パスワードを別途 `c.req.json()` で読み込もうとしたが、zValidatorが既にbodyを読み込んでいるためHonoでは二重読み込みができない
- **修正:** `registerSchema` に `password` フィールドを追加してzValidatorで一括バリデーション
- **変更ファイル:** server/src/routes/auth.ts
- **検証:** パスワードバリデーションテスト2件グリーン
- **コミット先:** 11d54d6（Task 1コミット）

**2. [Rule 1 - Bug] テストヘルパーにextractLastSessionCookie()を追加**
- **発見時点:** Task 2（テスト実行）
- **問題:** セッションローテーション時にhono-sessionsは2つのset-cookieヘッダーを送出するが、テストで `headers.get('set-cookie').split(';')[0]` では最初の（古い）セッションIDを取得してしまい、後続リクエストで401になる
- **修正:** 複数のset-cookieから最後の値を取得する `extractLastSessionCookie()` ヘルパーを作成
- **変更ファイル:** server/tests/auth.test.ts
- **検証:** auto-login, /me, logout の全テストがグリーン
- **コミット先:** eb3e9da（Task 2コミット）

---

**逸脱合計:** 2件自動修正（2件バグ修正）
**プランへの影響:** 両方の修正は正確な動作に必須。スコープクリープなし。

## 発生した問題

- **セッションローテーション後の401**: hono-sessionsがセッションローテーション時に2つのset-cookieを送出する実装になっており、テストヘルパーが古いセッションIDを使っていた。extractLastSessionCookie()ヘルパーで解決。

## ユーザーセットアップが必要

なし - 外部サービスの設定は不要です。

## 次フェーズの準備状況

- **Phase 2 Plan 02（セッション管理API）**: session.repository.tsのenforceSessionLimit等、セッション管理ロジックが確立済み
- **Phase 3（Todo API）**: requireAuthミドルウェアが利用可能。`c.get('userId')` でユーザーIDを取得可能
- **注意**: session.repository.tsのgetUserSessions等はBunSqliteStore使用時のみ動作（MemoryStore使用のテストでは sessions テーブルなし）

---
*Phase: 02-backend-authentication-api*
*Completed: 2026-03-13*
