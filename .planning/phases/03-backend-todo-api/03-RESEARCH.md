# Phase 3: Backend Todo API - Research

**Researched:** 2026-03-13
**Domain:** Hono + Drizzle ORM — RESTful CRUD API with filtering/sorting/pagination, IDOR prevention
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**APIルート設計**
- RESTfulリソーススタイル: `/api/v1/todos` をベースにGET/POST/PATCH/DELETE
- 完了切り替えは専用エンドポイント: `PATCH /api/v1/todos/:id/toggle`（サーバー側でcompleted反転）
- 詳細取得あり: `GET /api/v1/todos/:id`（フロントエンドの編集画面用）
- Todoレスポンスにカテゴリ情報を展開: categoryId + categoryオブジェクト（name, color, icon）を含める
- 全エンドポイントにrequireAuthミドルウェアを適用（IDOR防止: userId照合）

**Todo APIエンドポイント一覧:**
- `GET    /api/v1/todos`            — 一覧取得（フィルタ・ソート・ページネーション対応）
- `POST   /api/v1/todos`            — 作成
- `GET    /api/v1/todos/:id`        — 詳細取得
- `PATCH  /api/v1/todos/:id`        — 部分更新
- `DELETE /api/v1/todos/:id`        — 削除（物理削除）
- `PATCH  /api/v1/todos/:id/toggle` — 完了/未完了切り替え

**フィルタリング・ソート仕様**
- 完了フィルタ: `?status=completed|active|all`（デフォルト: all）
- カテゴリフィルタ: `?categoryId=N`
- ソート: `?sort=dueAt|priority|createdAt&order=asc|desc`（デフォルト: createdAt desc）
- ページネーション: `?page=N&limit=N`（デフォルト: page=1, limit=20）

**カテゴリ管理API（ベース確定）:**
- `GET    /api/v1/categories`      — 一覧取得
- `POST   /api/v1/categories`      — 作成
- `PATCH  /api/v1/categories/:id`  — 更新（Claudeの裁量）
- `DELETE /api/v1/categories/:id`  — 削除（Claudeの裁量）

**バリデーションルール**
- タイトル: 1-100文字、必須
- 説明: 0-1000文字、任意
- 期限: 未来の日付のみ許可（nullで解除可能）
- 優先度: low/medium/high のenum（デフォルト: medium）
- カテゴリID: 存在し、かつ自分のカテゴリであることを検証
- PATCH時: dueAt, categoryIdはnullを送ると解除可能

**エラー形式（確定済み）:**
- 標準: `{ error: { code, message, details? } }`
- バリデーション: `{ error: { code: "VALIDATION_ERROR", details: { field: ["message"] } } }`

**アーキテクチャ（確定済み）:**
- 3層アーキテクチャ（Routes → Services → Repositories）を認証APIと同じパターンで踏襲

### Claude's Discretion
- カテゴリCRUDの範囲（フルCRUD vs 一覧+作成のみ）
- ページネーションのレスポンス形式（total, hasNext等のメタデータ構造）
- カテゴリ名の文字数制限
- 優先度ソートの順序定義（high > medium > low の数値マッピング）
- エラーメッセージの具体的な文面

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| TODO-01 | ユーザーがタイトル付きのTodoを作成できる | POST /api/v1/todos — Zod validation + Drizzle insert pattern |
| TODO-02 | ユーザーが自分のTodo一覧を表示できる | GET /api/v1/todos — Drizzle select with userId WHERE + leftJoin for category |
| TODO-03 | ユーザーがTodoを編集できる（タイトル・説明・期限・優先度・カテゴリ） | PATCH /api/v1/todos/:id — partial update, IDOR guard, null=解除 |
| TODO-04 | ユーザーがTodoを削除できる | DELETE /api/v1/todos/:id — IDOR guard before delete |
| TODO-05 | ユーザーがTodoの完了/未完了を切り替えられる | PATCH /api/v1/todos/:id/toggle — server-side invert + completedAt |
| TODO-06 | ユーザーがTodoにカテゴリを設定できる | categoryId validation (ownership check) + leftJoin in response |
| TODO-07 | ユーザーがTodoに期限を設定できる | dueAt field, future-date validation via Zod refine |
| TODO-08 | ユーザーがTodoに優先度（Low/Medium/High）を設定できる | priority enum in schema — Zod enum validation |
| TODO-09 | ユーザーが完了/未完了でフィルタリングできる | ?status=completed|active|all — Drizzle conditional WHERE |
| TODO-10 | ユーザーが期限順・優先度順でソートできる | ?sort=dueAt|priority — Drizzle asc/desc, priority needs CASE mapping |
</phase_requirements>

---

## Summary

Phase 3 extends the established 3-layer architecture (Routes → Services → Repositories) to Todo and Category CRUD. The existing codebase (Hono 4.12, Drizzle ORM 0.45, Zod 4.3, `@hono/zod-validator`) is already in place and proven by Phase 2; no new libraries are required. The DB schema is fully migrated — `todos` and `categories` tables exist with correct foreign keys and cascade rules.

The key technical challenges are: (1) building a Drizzle `leftJoin` query that expands category inline in the Todo response, (2) implementing dynamic WHERE/ORDER BY for filtering and sorting without resorting to raw SQL, (3) enforcing IDOR prevention consistently across every mutating endpoint, and (4) priority sort requiring a SQL CASE expression since SQLite has no native enum ordering.

All patterns have direct parallels in the Phase 2 `auth.ts` route file and `user.repository.ts`. Test infrastructure is established — Bun test + `createTestApp()` + `createTestDb()` — and covers the exact patterns needed for Todo API tests.

**Primary recommendation:** Follow the auth route/service/repository split exactly. Add `todo.repository.ts`, `todo.service.ts`, `src/routes/todos.ts`, `category.repository.ts`, `category.service.ts`, `src/routes/categories.ts`, then register both in `app.ts` under `requireAuth`.

---

## Standard Stack

### Core (already installed — no new dependencies)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| hono | 4.12.7 | HTTP framework, routing, context | Project standard |
| @hono/zod-validator | 0.7.6 | Request body/query validation middleware | Project standard |
| zod | 4.3.6 | Schema definition and parsing | Project standard |
| drizzle-orm | 0.45.1 | Type-safe SQLite queries | Project standard |

### Supporting (already installed)

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| bun:sqlite | built-in | SQLite engine | Via `db/client.ts` — already configured |
| bun:test | built-in | Test runner | All tests |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Drizzle dynamic WHERE | Raw SQL string | Raw SQL loses type safety; Drizzle's `and()` / `or()` handles dynamic conditions |
| leftJoin for category | Separate query per todo | N+1 problem; leftJoin is one query |
| Zod `.refine()` for future date | Manual check in service | Refine keeps validation co-located with schema |

**Installation:** No new packages needed — all dependencies already in `server/package.json`.

---

## Architecture Patterns

### Recommended File Structure (new files only)

```
server/src/
├── routes/
│   ├── auth.ts          # existing
│   ├── todos.ts         # NEW — Todo CRUD + toggle endpoints
│   └── categories.ts    # NEW — Category CRUD endpoints
├── services/
│   ├── auth.service.ts  # existing
│   ├── todo.service.ts  # NEW — business logic (validation, IDOR, toggle logic)
│   └── category.service.ts  # NEW — category ownership validation
├── repositories/
│   ├── user.repository.ts      # existing
│   ├── session.repository.ts   # existing
│   ├── todo.repository.ts      # NEW — Drizzle queries for todos
│   └── category.repository.ts  # NEW — Drizzle queries for categories
server/tests/
├── todos.test.ts        # NEW — TODO-01..10 integration tests
└── categories.test.ts   # NEW — Category CRUD tests
```

### Pattern 1: Route Handler with requireAuth + Zod Validation

Mirror the established auth route pattern exactly:

```typescript
// server/src/routes/todos.ts
import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth';
import * as todoService from '../services/todo.service';

const todosRoutes = new Hono();

const createTodoSchema = z.object({
  title: z.string().min(1).max(100),
  description: z.string().max(1000).optional(),
  dueAt: z.string().datetime().optional().nullable()
    .refine((val) => {
      if (!val) return true; // null / undefined OK
      return new Date(val) > new Date();
    }, { message: '期限は未来の日時を指定してください' }),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
  categoryId: z.number().int().positive().optional().nullable(),
});

todosRoutes.post(
  '/',
  requireAuth,
  zValidator('json', createTodoSchema, (result, c) => {
    if (!result.success) {
      const details = buildValidationError(result.error);
      return c.json({ error: { code: 'VALIDATION_ERROR', message: 'バリデーションエラー', details } }, 400);
    }
  }),
  async (c) => {
    const userId = c.get('userId') as number;
    const body = c.req.valid('json');
    const todo = await todoService.createTodo(userId, body);
    if (!todo) {
      return c.json({ error: { code: 'CATEGORY_NOT_FOUND', message: '指定されたカテゴリが見つかりません' } }, 400);
    }
    return c.json(todo, 201);
  },
);

export default todosRoutes;
```

### Pattern 2: IDOR Prevention (ownership check before mutate)

```typescript
// In todo.service.ts — used by PATCH, DELETE, toggle
export async function getTodoForUser(todoId: number, userId: number) {
  const todo = await todoRepository.findById(todoId);
  if (!todo) return { error: 'NOT_FOUND' as const };
  if (todo.userId !== userId) return { error: 'FORBIDDEN' as const };
  return { todo };
}
```

Every mutating route calls this first, then proceeds. This mirrors the session revoke IDOR pattern in `auth.ts`.

### Pattern 3: Drizzle leftJoin for Todo + Category response

```typescript
// In todo.repository.ts
import { db } from '../db/client';
import { todos, categories } from '../db/schema';
import { eq, and, desc, asc, sql } from 'drizzle-orm';

export async function findTodoWithCategory(todoId: number) {
  const result = await db
    .select({
      id: todos.id,
      userId: todos.userId,
      title: todos.title,
      description: todos.description,
      dueAt: todos.dueAt,
      priority: todos.priority,
      completed: todos.completed,
      completedAt: todos.completedAt,
      createdAt: todos.createdAt,
      updatedAt: todos.updatedAt,
      categoryId: todos.categoryId,
      category: {
        id: categories.id,
        name: categories.name,
        color: categories.color,
        icon: categories.icon,
      },
    })
    .from(todos)
    .leftJoin(categories, eq(todos.categoryId, categories.id))
    .where(eq(todos.id, todoId))
    .limit(1);
  return result[0];
}
```

When `categoryId` is NULL, the leftJoin returns `category: { id: null, name: null, ... }`. Normalize in service: `category: null` if `category.id === null`.

### Pattern 4: Dynamic Filtering + Sorting

Drizzle supports dynamic `where` and `orderBy` via `and()` and array conditions:

```typescript
// In todo.repository.ts
import { and, eq, isNull, isNotNull, asc, desc, sql } from 'drizzle-orm';

export async function findTodos(params: {
  userId: number;
  status?: 'active' | 'completed' | 'all';
  categoryId?: number | null;
  sort?: 'createdAt' | 'dueAt' | 'priority';
  order?: 'asc' | 'desc';
  page: number;
  limit: number;
}) {
  const conditions = [eq(todos.userId, params.userId)];

  if (params.status === 'active')    conditions.push(eq(todos.completed, false));
  if (params.status === 'completed') conditions.push(eq(todos.completed, true));
  if (params.categoryId != null)     conditions.push(eq(todos.categoryId, params.categoryId));

  // Priority sort: high=1, medium=2, low=3 — CASE expression for custom enum order
  const priorityOrder = sql`CASE ${todos.priority}
    WHEN 'high'   THEN 1
    WHEN 'medium' THEN 2
    WHEN 'low'    THEN 3
  END`;

  const orderExpr = params.sort === 'priority'
    ? (params.order === 'asc' ? asc(priorityOrder) : desc(priorityOrder))
    : params.sort === 'dueAt'
    ? (params.order === 'asc' ? asc(todos.dueAt) : desc(todos.dueAt))
    : (params.order === 'asc' ? asc(todos.createdAt) : desc(todos.createdAt));

  const offset = (params.page - 1) * params.limit;

  const rows = await db
    .select({ /* ... */ })
    .from(todos)
    .leftJoin(categories, eq(todos.categoryId, categories.id))
    .where(and(...conditions))
    .orderBy(orderExpr)
    .limit(params.limit)
    .offset(offset);

  return rows;
}
```

### Pattern 5: Pagination Metadata Response

Recommended structure (Claude's discretion — this follows REST conventions):

```typescript
// GET /api/v1/todos response shape
{
  todos: [...],
  pagination: {
    page: 1,
    limit: 20,
    total: 42,
    hasNext: true,
    hasPrev: false
  }
}
```

`total` requires a COUNT query. Run it with the same WHERE conditions as the main query. In Drizzle:

```typescript
import { count } from 'drizzle-orm';

const [{ total }] = await db
  .select({ total: count() })
  .from(todos)
  .where(and(...conditions));
```

### Pattern 6: Toggle completed (server-side invert)

```typescript
// In todo.service.ts
export async function toggleTodo(todoId: number, userId: number) {
  const result = await getTodoForUser(todoId, userId);
  if ('error' in result) return result;

  const { todo } = result;
  const now = new Date();
  const newCompleted = !todo.completed;

  return todoRepository.updateTodo(todoId, {
    completed: newCompleted,
    completedAt: newCompleted ? now : null,
    updatedAt: now,
  });
}
```

### Pattern 7: Category Ownership Validation

Before setting `categoryId` on a Todo, verify the category belongs to the user:

```typescript
// In category.repository.ts
export async function findCategoryByIdAndUser(categoryId: number, userId: number) {
  const result = await db
    .select()
    .from(categories)
    .where(and(eq(categories.id, categoryId), eq(categories.userId, userId)))
    .limit(1);
  return result[0];
}
```

Call this in `todo.service.ts` whenever `categoryId` is non-null in create/update requests.

### Pattern 8: Register routes in app.ts

```typescript
// server/src/app.ts additions
import todoRoutes from './routes/todos';
import categoryRoutes from './routes/categories';

// After existing authRoutes registration:
app.route('/api/v1/todos', todoRoutes);
app.route('/api/v1/categories', categoryRoutes);
```

All routes in `todos.ts` and `categories.ts` apply `requireAuth` per-handler (not globally on the router) to keep the pattern consistent with `auth.ts`.

### Anti-Patterns to Avoid

- **Skipping IDOR check on partial update:** Always fetch the Todo first and verify `userId` before running `UPDATE`. Never trust the client to send the correct `userId`.
- **Building ORDER BY with string concatenation:** Use Drizzle's `asc()`/`desc()` + `sql` template. String concatenation risks SQL injection.
- **Returning leftJoin nulls directly:** When `categoryId IS NULL`, the leftJoin produces `category: { id: null, name: null, ... }`. Normalize this to `category: null` in the service/repository layer before returning.
- **Running COUNT in every list request unconditionally:** For large datasets COUNT can be expensive. Since this is a learning project, always include it. Note this as a future optimization point.
- **Using `z.coerce.number()` on query params without bounds:** Query params arrive as strings. Use `z.coerce.number().int().min(1)` for `page` and `limit`. Cap `limit` at a reasonable max (e.g., 100) to prevent abuse.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Request validation | Manual field checks | `@hono/zod-validator` with Zod schema | Type inference, consistent error shape, already in use |
| Dynamic WHERE clauses | String SQL template | Drizzle `and(...conditions)` | Type-safe, no injection risk |
| Priority enum ordering | Custom comparator | SQL CASE expression via `drizzle-orm/sql` | SQLite has no native enum order; CASE is idiomatic |
| Pagination count | Manual SQL | Drizzle `count()` aggregate | Type-safe, same ORM |
| Date parsing/validation | Manual regex | Zod `.datetime()` + `.refine()` | Handles ISO 8601, timezone, future-date check |

**Key insight:** All necessary primitives already exist in the installed stack. The gap is only wiring — new repository functions, service functions, and route handlers following the auth pattern.

---

## Common Pitfalls

### Pitfall 1: Drizzle leftJoin returns null fields for missing category

**What goes wrong:** When a Todo has no category, `leftJoin` returns an object with all category columns as `null` (e.g., `{ id: null, name: null, color: null, icon: null }`). If returned as-is, the client receives `"category": { "id": null, ... }` instead of `"category": null`.

**Why it happens:** SQL LEFT JOIN semantics — the right-side row doesn't exist, so all right-side columns become NULL.

**How to avoid:** In the repository (or service), check `row.category.id === null` and normalize: `category: row.category?.id != null ? row.category : null`.

**Warning signs:** Tests for categoryless todos receive `category: { id: null, ... }` instead of `category: null`.

### Pitfall 2: Query param coercion for page/limit/categoryId

**What goes wrong:** Hono query params are always strings. `parseInt` returns `NaN` for missing params. Passing `NaN` to `limit()` or `offset()` causes SQLite errors.

**Why it happens:** JavaScript string-to-number coercion is implicit and silently fails for missing/malformed values.

**How to avoid:** Use Zod query validation with `z.coerce.number().int().min(1).default(1)`. Apply `zValidator('query', querySchema)` the same way body validation is applied.

**Warning signs:** Passing no `?page=` parameter crashes the endpoint.

### Pitfall 3: PATCH allowing any user to update any todo

**What goes wrong:** A PATCH handler that updates by `todoId` alone (without checking `userId`) allows user A to modify user B's todos — classic IDOR.

**Why it happens:** The developer adds `WHERE id = :id` but forgets `AND user_id = :userId`.

**How to avoid:** Always call `getTodoForUser(todoId, userId)` before any mutation. Return 404 for not-found, 403 for wrong owner (consistent with auth sessions pattern). Never add `userId` to the UPDATE WHERE as the sole guard — do the select-first check.

**Warning signs:** A test using a second user's session can mutate the first user's todos.

### Pitfall 4: Future date validation breaks on timezone

**What goes wrong:** `new Date(isoString) > new Date()` compares UTC correctly for ISO 8601 strings with timezone offset, but a bare date string like `"2026-03-13"` is parsed as UTC midnight, which may be in the past in JST (+9:00).

**Why it happens:** JavaScript `Date` parsing is inconsistent for partial ISO strings.

**How to avoid:** Require full ISO 8601 datetime strings (`z.string().datetime()`) for `dueAt`. Reject bare date strings at the Zod schema level.

**Warning signs:** `dueAt: "2026-03-14"` passes validation in UTC+9 but fails in UTC+10.

### Pitfall 5: Priority sort direction confusion

**What goes wrong:** `ORDER BY priority ASC` sorts alphabetically: `high, low, medium` — not the intended `high > medium > low`.

**Why it happens:** SQLite stores priority as TEXT enum, and `ASC`/`DESC` sort TEXT alphabetically.

**How to avoid:** Use the SQL CASE expression shown in Pattern 4. Define `high=1, medium=2, low=3` so `ORDER BY ... ASC` gives `high` first (most urgent).

**Warning signs:** `?sort=priority&order=desc` returns `medium, low, high` instead of `low, medium, high`.

### Pitfall 6: Category name uniqueness — missing user scope

**What goes wrong:** Category name uniqueness is scoped per user (user A and user B can both have a "Work" category), but a naive UNIQUE constraint on `name` alone would be global.

**Why it happens:** The schema has no unique index on `(user_id, name)`.

**How to avoid:** Enforce uniqueness at the service layer by querying for existing categories with the same `(userId, name)` before insert. Return `{ code: 'CATEGORY_NAME_CONFLICT' }` on duplicate. (The schema migration does not add a unique index, so application-level check is required.)

**Warning signs:** User A's "Work" category insert fails because user B already has "Work".

---

## Code Examples

### List todos with filters (complete repository function)

```typescript
// Source: drizzle-orm/bun-sqlite docs + existing codebase pattern
import { db } from '../db/client';
import { todos, categories } from '../db/schema';
import { and, eq, asc, desc, count, sql } from 'drizzle-orm';
import type { Todo, Category } from '../db/schema';

export type TodoWithCategory = Todo & {
  category: Pick<Category, 'id' | 'name' | 'color' | 'icon'> | null;
};

export async function findTodos(params: {
  userId: number;
  status: 'active' | 'completed' | 'all';
  categoryId: number | null;
  sort: 'createdAt' | 'dueAt' | 'priority';
  order: 'asc' | 'desc';
  page: number;
  limit: number;
}): Promise<{ rows: TodoWithCategory[]; total: number }> {
  const conditions = [eq(todos.userId, params.userId)];
  if (params.status === 'active')    conditions.push(eq(todos.completed, false));
  if (params.status === 'completed') conditions.push(eq(todos.completed, true));
  if (params.categoryId != null)     conditions.push(eq(todos.categoryId, params.categoryId));

  const priorityOrder = sql`CASE ${todos.priority}
    WHEN 'high' THEN 1 WHEN 'medium' THEN 2 WHEN 'low' THEN 3 END`;

  const orderExpr =
    params.sort === 'priority' ? (params.order === 'asc' ? asc(priorityOrder) : desc(priorityOrder))
    : params.sort === 'dueAt'  ? (params.order === 'asc' ? asc(todos.dueAt)   : desc(todos.dueAt))
    :                             (params.order === 'asc' ? asc(todos.createdAt): desc(todos.createdAt));

  const whereClause = and(...conditions);
  const offset = (params.page - 1) * params.limit;

  const [rowsRaw, [{ total }]] = await Promise.all([
    db.select({
      id: todos.id, userId: todos.userId, categoryId: todos.categoryId,
      title: todos.title, description: todos.description,
      dueAt: todos.dueAt, priority: todos.priority,
      completed: todos.completed, completedAt: todos.completedAt,
      createdAt: todos.createdAt, updatedAt: todos.updatedAt,
      _catId: categories.id, _catName: categories.name,
      _catColor: categories.color, _catIcon: categories.icon,
    })
      .from(todos)
      .leftJoin(categories, eq(todos.categoryId, categories.id))
      .where(whereClause)
      .orderBy(orderExpr)
      .limit(params.limit)
      .offset(offset),
    db.select({ total: count() }).from(todos).where(whereClause),
  ]);

  const rows: TodoWithCategory[] = rowsRaw.map((r) => ({
    id: r.id, userId: r.userId, categoryId: r.categoryId,
    title: r.title, description: r.description,
    dueAt: r.dueAt, priority: r.priority,
    completed: r.completed, completedAt: r.completedAt,
    createdAt: r.createdAt, updatedAt: r.updatedAt,
    category: r._catId != null
      ? { id: r._catId, name: r._catName!, color: r._catColor, icon: r._catIcon }
      : null,
  }));

  return { rows, total };
}
```

### Zod query validation schema for list endpoint

```typescript
const listTodosQuerySchema = z.object({
  status: z.enum(['active', 'completed', 'all']).default('all'),
  categoryId: z.coerce.number().int().positive().optional(),
  sort: z.enum(['createdAt', 'dueAt', 'priority']).default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
```

### IDOR-safe delete

```typescript
// In todos.ts route
todosRoutes.delete('/:id', requireAuth, async (c) => {
  const userId = c.get('userId') as number;
  const todoId = Number(c.req.param('id'));
  if (isNaN(todoId)) return c.json({ error: { code: 'INVALID_ID', message: '無効なIDです' } }, 400);

  const result = await todoService.deleteTodo(todoId, userId);
  if (result.error === 'NOT_FOUND') return c.json({ error: { code: 'NOT_FOUND', message: 'Todoが見つかりません' } }, 404);
  if (result.error === 'FORBIDDEN') return c.json({ error: { code: 'FORBIDDEN', message: 'このTodoを削除する権限がありません' } }, 403);

  return c.json({ message: '削除しました' }, 200);
});
```

### Test helper pattern (mirrors auth tests)

```typescript
// server/tests/todos.test.ts — skeleton
import { describe, it, expect, beforeEach } from 'bun:test';
import { createTestApp } from './helpers/app';
import { createTestDb } from './helpers/db';
import todoRoutes from '../src/routes/todos';

describe('TODO API', () => {
  let app: ReturnType<typeof createTestApp>;

  beforeEach(() => {
    const { db } = createTestDb();
    app = createTestApp({
      addRoutes: (a) => {
        // inject test db via context if needed
        a.route('/api/v1/todos', todoRoutes);
      },
    });
  });

  // Tests use the established CSRF + session cookie helpers from auth.test.ts
});
```

**Note:** Todo routes use the real `db` from `db/client.ts` (not injected), same as Phase 2 auth tests. Use unique usernames per test and clean up `todos` + `users` tables in `beforeEach` via `db.delete(todos)` etc.

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Drizzle `where(eq(...))` only | `and(...conditions[])` for dynamic multi-condition | drizzle-orm 0.29+ | Dynamic filters without raw SQL |
| Manual `count` query string | `import { count } from 'drizzle-orm'` | drizzle-orm 0.29+ | Type-safe aggregation |
| Separate JOIN queries | `.leftJoin()` in same query builder | drizzle-orm early | Single-round-trip with type inference |

**No deprecated patterns in use.** The current Drizzle 0.45 + Zod 4.3 + Hono 4.12 stack is all current as of research date.

---

## Open Questions

1. **Category CRUD scope — full CRUD vs list+create only?**
   - What we know: CONTEXT.md locks `GET /categories` + `POST /categories` as baseline; PATCH and DELETE are Claude's discretion
   - Recommendation: **Implement full CRUD** (PATCH + DELETE). The category ownership/IDOR pattern is already designed (SET NULL on delete). Full CRUD avoids a future Phase requiring a migration back to the same file. The complexity delta is small.

2. **Pagination metadata format**
   - What we know: Shape is Claude's discretion
   - Recommendation: Use `{ todos, pagination: { page, limit, total, hasNext, hasPrev } }`. `hasNext = (page * limit) < total`. Explicit booleans are more useful to frontend (Phase 5) than arithmetic.

3. **Category name character limit**
   - What we know: Not specified in CONTEXT.md
   - Recommendation: 1-50 characters. Short names fit UI badges (Phase 5). Consistent with common tag/label constraints.

4. **Priority sort order definition**
   - What we know: `high > medium > low` is natural for urgency, but "ascending priority" is ambiguous
   - Recommendation: `order=asc` → `low, medium, high` (least urgent first); `order=desc` → `high, medium, low` (most urgent first). Map: high=1, medium=2, low=3 in CASE, then apply direction. Document in code comments.

---

## Validation Architecture

> nyquist_validation is enabled in config.json

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Bun test (built-in) |
| Config file | none — Bun discovers `tests/**/*.test.ts` automatically |
| Quick run command | `cd server && bun test tests/todos.test.ts` |
| Full suite command | `cd server && bun test` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| TODO-01 | POST /todos creates Todo with title | integration | `bun test tests/todos.test.ts` | ❌ Wave 0 |
| TODO-02 | GET /todos returns only current user's todos | integration | `bun test tests/todos.test.ts` | ❌ Wave 0 |
| TODO-03 | PATCH /todos/:id updates title/description/dueAt/priority/categoryId | integration | `bun test tests/todos.test.ts` | ❌ Wave 0 |
| TODO-04 | DELETE /todos/:id removes todo | integration | `bun test tests/todos.test.ts` | ❌ Wave 0 |
| TODO-05 | PATCH /todos/:id/toggle flips completed + completedAt | integration | `bun test tests/todos.test.ts` | ❌ Wave 0 |
| TODO-06 | categoryId set on create/update, validated as own category | integration | `bun test tests/todos.test.ts` | ❌ Wave 0 |
| TODO-07 | dueAt accepts future ISO datetime, rejects past | integration | `bun test tests/todos.test.ts` | ❌ Wave 0 |
| TODO-08 | priority accepts low/medium/high, defaults medium | integration | `bun test tests/todos.test.ts` | ❌ Wave 0 |
| TODO-09 | ?status=active returns only incomplete todos | integration | `bun test tests/todos.test.ts` | ❌ Wave 0 |
| TODO-10 | ?sort=dueAt, ?sort=priority returns sorted results | integration | `bun test tests/todos.test.ts` | ❌ Wave 0 |
| IDOR | PATCH/DELETE/toggle returns 403 for another user's todo | integration | `bun test tests/todos.test.ts` | ❌ Wave 0 |

### Sampling Rate

- **Per task commit:** `cd server && bun test tests/todos.test.ts --bail`
- **Per wave merge:** `cd server && bun test`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps

- [ ] `server/tests/todos.test.ts` — covers TODO-01..10 + IDOR
- [ ] `server/tests/categories.test.ts` — covers category CRUD + ownership
- [ ] No framework install needed — `bun:test` is built-in

---

## Sources

### Primary (HIGH confidence)

- Existing codebase: `server/src/routes/auth.ts`, `server/src/repositories/user.repository.ts`, `server/src/services/auth.service.ts` — direct pattern reference
- Existing codebase: `server/src/db/schema.ts` — confirmed todos/categories table columns, constraints, and foreign key rules
- Existing codebase: `server/tests/helpers/app.ts`, `server/tests/helpers/db.ts` — test infrastructure patterns
- Existing codebase: `server/drizzle/0000_robust_centennial.sql` — confirmed migration is applied, schema is live
- `server/package.json` — confirmed installed versions: hono 4.12.7, drizzle-orm 0.45.1, zod 4.3.6, @hono/zod-validator 0.7.6

### Secondary (MEDIUM confidence)

- Drizzle ORM documentation — `and()` for dynamic WHERE, `count()` aggregate, `leftJoin()` builder, `sql` template tag for CASE expressions (patterns verified against existing Drizzle 0.45 usage in codebase)
- Hono documentation — `zValidator('query', schema)` for query string validation (same pattern as `zValidator('json', schema)` already used)

### Tertiary (LOW confidence)

- None — all key patterns are directly observable in the existing codebase.

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all libraries installed and in active use; no new dependencies
- Architecture: HIGH — 3-layer pattern fully established by Phase 2; Todo routes are a direct extension
- Pitfalls: HIGH — IDOR check, leftJoin null normalization, and query param coercion are all verified against actual Drizzle/Hono behavior in the project
- Test infrastructure: HIGH — Bun test + createTestApp + createTestDb all exist and functional

**Research date:** 2026-03-13
**Valid until:** 2026-04-13 (stable stack — Drizzle/Hono/Zod patch versions may change but API is stable)
