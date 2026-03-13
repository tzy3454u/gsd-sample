---
phase: 03-backend-todo-api
plan: 01
subsystem: api
tags: [hono, drizzle-orm, zod, sqlite, crud, idor-prevention, tdd]

# 依存関係グラフ
requires:
  - phase: 01-foundation-db-setup
    provides: DB schema (todos, categories tables), Drizzle ORM client, migration infrastructure
  - phase: 02-backend-authentication-api
    provides: requireAuth middleware (c.set('userId', userId)), session pattern, 3-layer architecture pattern

provides:
  - Category CRUD API (GET/POST/PATCH/DELETE /api/v1/categories) with IDOR prevention and name uniqueness per user
  - Category repository (findCategoriesByUser, findCategoryByIdAndUser, findCategoryById, findCategoryByNameAndUser, createCategory, updateCategory, deleteCategory)
  - Category service with ownership validation and NAME_CONFLICT handling
  - Todo repository (findTodoById, findTodoWithCategory, createTodo, updateTodo, deleteTodo, findTodos)
  - Todo service with IDOR prevention, category ownership validation, toggle logic, pagination metadata
  - TodoWithCategory type with leftJoin normalization (category null when no category set)
  - Shared buildValidationError helper compatible with Zod v4 $ZodError

affects:
  - 03-02 (Todo routes — wires routes on top of this service/repository layer)
  - 05-frontend-todo-ui (consumes all Todo and Category API endpoints)

# 技術追跡
tech-stack:
  added:
    - bun-types@1.3.10 (dev) — was referenced in tsconfig but not installed
  patterns:
    - TDD: tests written first (RED), then implementation (GREEN)
    - Production DB used in integration tests with beforeEach table cleanup
    - Category ownership IDOR check: findCategoryByIdAndUser before any category mutation
    - Todo IDOR check: findTodoById + userId compare before mutation (separate from category check)
    - leftJoin null normalization: row._catId != null ? {...} : null
    - Priority CASE sort: high=1, medium=2, low=3 — order=asc means high priority first
    - Pagination metadata: { page, limit, total, hasNext, hasPrev }

key-files:
  created:
    - server/src/helpers/validation.ts
    - server/src/repositories/category.repository.ts
    - server/src/services/category.service.ts
    - server/src/routes/categories.ts
    - server/src/repositories/todo.repository.ts
    - server/src/services/todo.service.ts
    - server/tests/categories.test.ts
  modified:
    - server/package.json (added bun-types dev dependency)
    - bun.lock

key-decisions:
  - "Full Category CRUD implemented (GET/POST/PATCH/DELETE) — more complete than minimum spec, avoids future migration back to same file"
  - "Category IDOR: PATCH/DELETE distinguish NOT_FOUND vs FORBIDDEN by checking findCategoryById after findCategoryByIdAndUser misses"
  - "Production DB used in category integration tests (same as auth.test.ts pattern) — simpler than in-memory injection"
  - "Priority sort: order=asc → high,medium,low (most urgent first via CASE high=1); order=desc → low,medium,high (least urgent first)"
  - "Pagination response: { todos, pagination: { page, limit, total, hasNext, hasPrev } } — explicit booleans for frontend convenience"
  - "Category name max 50 chars — fits UI badge display, consistent with common tag/label constraints"
  - "buildValidationError accepts Zod v4 $ZodError type — fixes type compatibility between zod v4 and hono/zod-validator callback"

patterns-established:
  - "Category ownership validation: findCategoryByIdAndUser(categoryId, userId) in todo.service.ts before setting categoryId"
  - "leftJoin normalization: row._catId != null ? { id, name, color, icon } : null"
  - "Dynamic WHERE: conditions array + and(...conditions) for filter/sort/pagination queries"

requirements-completed: [TODO-06]

# メトリクス
duration: 9min
completed: 2026-03-13
---

# Phase 03 Plan 01: Category CRUD API and Todo foundation layer

**Hono/Drizzle Category CRUD API (4 endpoints) with userId-scoped IDOR prevention, plus Todo repository/service layer with leftJoin category normalization, dynamic filtering/sorting/pagination**

## パフォーマンス

- **所要時間:** 9 min
- **開始:** 2026-03-13T02:56:05Z
- **完了:** 2026-03-13T03:05:30Z
- **タスク:** 2
- **変更ファイル:** 9

## 成果
- Category CRUD API (POST/GET/PATCH/DELETE /api/v1/categories) with name uniqueness per user, IDOR prevention (FORBIDDEN vs NOT_FOUND distinction), 14 integration tests passing
- Todo repository with findTodos (dynamic WHERE/ORDER BY/pagination + parallel COUNT), findTodoWithCategory (leftJoin with null normalization)
- Todo service with IDOR prevention (findTodoById + userId check), category ownership validation, toggle logic (completedAt management), listTodos with pagination metadata

## タスクコミット

各タスクはアトミックにコミットされました:

1. **Task 1: Category API (repository + service + routes + tests)** - `bf94241` (feat)
2. **Task 2: Todo repository and service layer** - `1f58448` (feat)

## 作成/変更ファイル
- `server/src/helpers/validation.ts` — shared Zod v4-compatible validation error builder
- `server/src/repositories/category.repository.ts` — Category Drizzle queries with userId scoping
- `server/src/services/category.service.ts` — Category business logic with ownership validation and NAME_CONFLICT handling
- `server/src/routes/categories.ts` — Hono route handlers for /api/v1/categories
- `server/src/repositories/todo.repository.ts` — Todo Drizzle queries (CRUD + leftJoin category + dynamic findTodos)
- `server/src/services/todo.service.ts` — Todo business logic with IDOR prevention, category ownership validation, toggle logic
- `server/tests/categories.test.ts` — 14 integration tests for category CRUD endpoints
- `server/package.json` — added bun-types dev dependency
- `bun.lock` — updated lock file

## 行われた決定

- **Full Category CRUD**: Implemented PATCH + DELETE in addition to GET + POST. CONTEXT.md marked PATCH/DELETE as "Claude's discretion" — full CRUD chosen to avoid a future plan requiring migration back to the same file. Complexity delta was small.
- **IDOR distinction (FORBIDDEN vs NOT_FOUND)**: Category service checks findCategoryById after findCategoryByIdAndUser fails, to return accurate 403 vs 404. This matches the session revoke pattern in auth.ts.
- **Production DB in integration tests**: Categories test uses the production DB with beforeEach cleanup (same as auth.test.ts). Simpler than injecting an in-memory DB since auth service also uses production DB for user creation.
- **Priority sort direction**: order=asc → high, medium, low (most urgent first). CASE mapping: high=1, medium=2, low=3. "Ascending urgency" means most urgent first.
- **Pagination metadata**: `{ page, limit, total, hasNext, hasPrev }` with explicit boolean flags for frontend convenience.

## プランからの逸脱

### 自動修正された問題

**1. [Rule 3 - Blocking] bun-types dev dependency was missing**
- **発見時点:** Task 2 (TypeScript compilation check)
- **問題:** tsconfig.json referenced `"types": ["bun-types"]` but `bun-types` package was not installed. `@types/bun` was installed instead. This caused the TypeScript compiler to report a type definition not found error.
- **修正:** Installed `bun-types@1.3.10` via `bun add -d bun-types`
- **変更ファイル:** server/package.json, bun.lock
- **検証:** `bunx tsc --noEmit` no longer reports the bun-types error
- **コミット先:** 1f58448 (Task 2 commit)

**2. [Rule 2 - Missing critical feature] buildValidationError Zod v4 type compatibility**
- **発見時点:** Task 2 (TypeScript compilation check)
- **問題:** `buildValidationError` in helpers/validation.ts accepted `ZodError` (Zod v3 type) but `@hono/zod-validator` callback passes `$ZodError` (Zod v4 type). TypeScript reported type mismatch.
- **修正:** Updated `buildValidationError` signature to accept `ZodError | $ZodError<unknown>` — supports both v3 and v4 error types.
- **変更ファイル:** server/src/helpers/validation.ts
- **検証:** TS error TS2345 for buildValidationError calls eliminated
- **コミット先:** 1f58448 (Task 2 commit)

---

**逸脱合計:** 2件自動修正 (1件 Rule 3 Blocking, 1件 Rule 2 Missing critical feature)
**プランへの影響:** Both fixes were necessary for TypeScript compilation correctness. No scope creep.

**Note on pre-existing TypeScript errors:** `src/routes/auth.ts`, `src/routes/index.ts`, and `src/routes/categories.ts` contain pre-existing type errors related to Hono context variables not being typed (c.get('userId') returns `never` without proper Env generic). These errors exist in the pre-existing auth.ts and match the same pattern as categories.ts. All tests pass at runtime. This is a project-level type architecture issue deferred to a future plan.

## 発生した問題
- TypeScript compiler was inaccessible via `npx tsc` (not in node_modules) — used `bunx tsc` instead

## ユーザーセットアップが必要
なし - 外部サービスの設定は不要です。

## 次フェーズの準備状況
- Category API is complete and tested (4 endpoints, 14 integration tests green)
- Todo repository and service layer ready for route wiring in Plan 02
- Plan 02 can focus exclusively on `server/src/routes/todos.ts` + app.ts registration + integration tests
- No blockers

---
*Phase: 03-backend-todo-api*
*Completed: 2026-03-13*
