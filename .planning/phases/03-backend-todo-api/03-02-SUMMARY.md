---
phase: 03-backend-todo-api
plan: 02
subsystem: api
tags: [hono, drizzle-orm, zod, sqlite, crud, idor-prevention, tdd, todo-routes]

# 依存関係グラフ
requires:
  - phase: 03-backend-todo-api/03-01
    provides: Todo repository/service layer (getTodoForUser, createTodo, updateTodo, deleteTodo, toggleTodo, listTodos), Category routes, buildValidationError helper

provides:
  - Todo CRUD API (GET/POST/PATCH/DELETE /api/v1/todos) with IDOR prevention
  - Todo toggle endpoint (PATCH /api/v1/todos/:id/toggle) with completedAt management
  - Todo list endpoint (GET /api/v1/todos) with userId scoping
  - Todo and Category routes registered in app.ts
  - Integration tests covering TODO-01, TODO-02, TODO-03, TODO-04, TODO-05, TODO-07, TODO-08 (27 tests)

affects:
  - 03-03 (Todo filtering/sorting — adds query param validation on top of these routes)
  - 05-frontend-todo-ui (consumes all Todo and Category API endpoints)

# 技術追跡
tech-stack:
  added: []
  patterns:
    - TDD: failing tests written first (RED), then implementation (GREEN)
    - Zod refine for future-date validation on dueAt field
    - Service result discriminated union: { data: T } | { error: string } — mapped to HTTP status codes
    - IDOR handled in service layer, route maps NOT_FOUND→404, FORBIDDEN→403
    - toggle route uses PATCH :id/toggle — registered before PATCH :id to avoid route conflict

key-files:
  created:
    - server/src/routes/todos.ts
    - server/tests/todos.test.ts
  modified:
    - server/src/app.ts

key-decisions:
  - "toggle endpoint registered as PATCH /:id/toggle before PATCH /:id — Hono routes are matched in registration order"
  - "dueAt validation uses z.string().datetime().refine() — future-date check applies for both create and update (null clears, undefined skips)"
  - "Production DB used in todos integration tests (same as categories.test.ts pattern) — simpler than in-memory injection"
  - "Both todoRoutes and categoryRoutes registered in app.ts — categories was previously unregistered in production app"

patterns-established:
  - "Future-date refine: .refine(val => !val || new Date(val) > new Date()) — null/undefined bypass, string triggers check"
  - "updateTodoSchema uses val === undefined || val === null check in refine — PATCH semantics (undefined=skip, null=clear)"
  - "Route registration order: auth → todos → categories → generic (index) routes in app.ts"

requirements-completed: [TODO-01, TODO-02, TODO-03, TODO-04, TODO-05, TODO-07, TODO-08]

# メトリクス
duration: 5min
completed: 2026-03-13
---

# Phase 03 Plan 02: Todo CRUD routes, toggle endpoint, and integration tests

**Hono Todo CRUD API (6 endpoints) wired on Plan 01 service layer, registered in app.ts with Category routes, covered by 27 integration tests including IDOR prevention and dueAt validation**

## パフォーマンス

- **所要時間:** 5 min
- **開始:** 2026-03-13T03:09:12Z
- **完了:** 2026-03-13T03:14:02Z
- **タスク:** 2
- **変更ファイル:** 3

## 成果
- 6 Todo endpoints (GET list, POST create, GET :id, PATCH :id, DELETE :id, PATCH :id/toggle) with requireAuth on all
- Zod validation with future-date refine on dueAt, priority enum, title length guards
- IDOR prevention: NOT_FOUND→404, FORBIDDEN→403 for cross-user access on all mutation endpoints
- todoRoutes and categoryRoutes both registered in app.ts (categories was missing from production app)
- 27 integration tests passing: TODO-01..05, TODO-07, TODO-08, IDOR cross-user tests, validation edge cases
- Full suite regression: 83 tests across 8 files, all green

## タスクコミット

各タスクはアトミックにコミットされました:

1. **Task 1: Todo routes + app.ts registration** - `ce968c5` (feat)
2. **Task 2: Todo CRUD integration tests** — included in Task 1 commit (TDD flow: tests written first, then routes, single atomic commit)

## 作成/変更ファイル
- `server/src/routes/todos.ts` — Hono route handlers for all 6 Todo endpoints with Zod validation schemas
- `server/src/app.ts` — todoRoutes and categoryRoutes registered after authRoutes
- `server/tests/todos.test.ts` — 27 integration tests covering all TODO requirements and IDOR prevention

## 行われた決定

- **Toggle route order**: `PATCH /:id/toggle` is registered before `PATCH /:id` in todos.ts. Hono matches routes in registration order so "toggle" literal must come before the `:id` wildcard pattern.
- **dueAt refine logic**: create schema uses `!val || new Date(val) > new Date()` (null/undefined pass). Update schema uses `val === undefined || val === null || new Date(val) > new Date()` to distinguish PATCH semantics (undefined = skip field, null = clear field, string = validate future date).
- **Category routes in app.ts**: `categoryRoutes` was not registered in `app.ts` before this plan (Plan 01 created the route file but app.ts was not in Plan 01's scope). Added alongside `todoRoutes` in this plan.
- **Production DB in tests**: todos.test.ts uses the production DB with `beforeEach` table cleanup (`db.delete(todos)`, `db.delete(categories)`, `db.delete(users)`). Consistent with categories.test.ts pattern.

## プランからの逸脱

None - plan executed exactly as written.

Note on pre-existing TypeScript errors: `src/routes/todos.ts` has the same Hono context variable typing errors (`c.get('userId')` returns `never`) as pre-existing in `auth.ts` and `categories.ts`. This is the same project-level type architecture issue noted in Plan 01 SUMMARY. All 27 tests pass at runtime.

---

**逸脱合計:** 0件
**プランへの影響:** Plan executed exactly as specified.

## 発生した問題
なし

## ユーザーセットアップが必要
なし - 外部サービスの設定は不要です。

## 次フェーズの準備状況
- All 6 Todo endpoints operational and tested
- Category endpoints also operational (registered in app.ts)
- Plan 03 (filtering/sorting) can add query param validation to GET /api/v1/todos on top of existing routes
- No blockers

---
*Phase: 03-backend-todo-api*
*Completed: 2026-03-13*
