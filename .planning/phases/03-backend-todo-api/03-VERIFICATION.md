---
phase: 03-backend-todo-api
verified: 2026-03-13T05:00:00Z
status: passed
score: 19/19 must-haves verified
re_verification: false
---

# フェーズ03：Backend Todo API 検証レポート

**フェーズ目標：** TodoのCRUD・完了切り替え・フィルタリング・ソートのAPIエンドポイントをcurlで検証可能な状態で提供する（IDOR防止を含む）
**検証日：** 2026-03-13
**ステータス：** passed
**再検証：** いいえ — 初回検証

---

## 目標達成

### 観察可能なTruths

全3プランのmust_havesをゴールから逆算して検証する。

#### Plan 01 Truths（Category CRUD + Todo foundation）

| # | Truth | ステータス | 証拠 |
|---|-------|-----------|------|
| 1 | POST /api/v1/categories creates a category owned by the authenticated user | VERIFIED | categories.ts:40-52、requireAuth + userId取得 + categoryService.createCategory(userId, body)、テスト14件通過 |
| 2 | GET /api/v1/categories returns only the authenticated user's categories | VERIFIED | categories.ts:60-63、findCategoriesByUser(userId)で userId スコープ、テストで2ユーザー分離確認 |
| 3 | PATCH /api/v1/categories/:id updates a category only if owned by the user | VERIFIED | category.service.ts:49-58、findCategoryByIdAndUser で所有権チェック後更新、テストで403確認 |
| 4 | DELETE /api/v1/categories/:id removes a category (todos get categoryId=NULL) | VERIFIED | category.service.ts:84-95、DBスキーマ onDelete:'set null' により自動NULL化、テストで404確認 |
| 5 | Category name is unique per user (duplicate name returns conflict error) | VERIFIED | category.service.ts:23-26、findCategoryByNameAndUser で重複チェック、テストで409確認 |
| 6 | Todo repository foundation exists for Plan 02 to build routes on | VERIFIED | todo.repository.ts全226行、findTodos/findTodoWithCategory/createTodo/updateTodo/deleteTodo実装済み |

#### Plan 02 Truths（Todo CRUD routes）

| # | Truth | ステータス | 証拠 |
|---|-------|-----------|------|
| 7 | POST /api/v1/todos creates a todo with title and returns 201 | VERIFIED | todos.ts:72-101、POST / ハンドラで createTodo→201返却、テスト通過 |
| 8 | GET /api/v1/todos/:id returns a single todo with expanded category | VERIFIED | todos.ts:105-129、getTodoForUser→findTodoWithCategory でカテゴリ展開、テストで category オブジェクト確認 |
| 9 | PATCH /api/v1/todos/:id updates title/description/dueAt/priority/categoryId | VERIFIED | todos.ts:132-176、updateTodoSchema + todoService.updateTodo、テストで各フィールド更新確認 |
| 10 | DELETE /api/v1/todos/:id removes the todo and returns 200 | VERIFIED | todos.ts:180-203、deleteTodo→200返却、テストで削除後404確認 |
| 11 | PATCH /api/v1/todos/:id/toggle inverts completed and sets/clears completedAt | VERIFIED | todos.ts:207-231、toggleTodo でフラグ反転+completedAt管理、テストで双方向確認 |
| 12 | GET /api/v1/todos returns only the authenticated user's todos | VERIFIED | todo.service.ts:173でuserIdフィルタ、テストで2ユーザー分離確認 |
| 13 | All mutation endpoints reject requests for another user's todo (IDOR) | VERIFIED | todo.service.ts:35-36, 92-93, 124-126, 141-143 でuserIdチェック→FORBIDDEN、テスト3件(PATCH/DELETE/toggle)で403確認 |
| 14 | dueAt only accepts future ISO 8601 datetime, null clears it | VERIFIED | todos.ts:12-17(create)、25-32(update)でrefineによる未来日チェック、テストで過去日400確認 |
| 15 | priority defaults to medium, accepts only low/medium/high | VERIFIED | todos.ts:18、createTodoSchema z.enum + .default('medium')、テスト通過 |

#### Plan 03 Truths（Filtering/Sorting/Pagination）

| # | Truth | ステータス | 証拠 |
|---|-------|-----------|------|
| 16 | GET /api/v1/todos?status=active/completed returns correct subset | VERIFIED | todos.ts:54で zValidator('query', listTodosQuerySchema)、todo.repository.ts:156-157で動的WHERE、テスト通過 |
| 17 | GET /api/v1/todos?sort=dueAt&order=asc / sort=priority returns correct order | VERIFIED | todo.repository.ts:163-175でSQL CASE priority順・dueAt順、テストで順序確認 |
| 18 | GET /api/v1/todos?page=2&limit=5 returns correct page with pagination metadata | VERIFIED | todo.service.ts:183-192で{todos, pagination:{page,limit,total,hasNext,hasPrev}}返却、テスト通過 |
| 19 | Todo responses include expanded category object when categoryId is set | VERIFIED | todo.repository.ts:70-72でleftJoin + null正規化、テストで category:{id,name,color,icon}確認 |

**スコア：** 19/19 truthsが検証済み

---

### 必須成果物

| 成果物 | 期待 | ステータス | 詳細 |
|--------|------|----------|------|
| `server/src/repositories/category.repository.ts` | Category CRUD Drizzle queries | VERIFIED | 103行、findCategoriesByUser/findCategoryByIdAndUser/findCategoryById/findCategoryByNameAndUser/createCategory/updateCategory/deleteCategory 全7関数実装 |
| `server/src/services/category.service.ts` | Category business logic with ownership validation | VERIFIED | 96行、listCategories/createCategory/updateCategory/deleteCategory 実装、NAME_CONFLICT/NOT_FOUND/FORBIDDEN返却 |
| `server/src/routes/categories.ts` | Hono route handlers for /api/v1/categories | VERIFIED | 141行、GET/POST/PATCH/DELETE全4エンドポイント、requireAuth + zValidator適用 |
| `server/src/repositories/todo.repository.ts` | Todo Drizzle queries (CRUD + leftJoin category) | VERIFIED | 226行、findTodoById/findTodoWithCategory/createTodo/updateTodo/deleteTodo/findTodos 全6関数、TodoWithCategory型定義 |
| `server/src/services/todo.service.ts` | Todo business logic with IDOR prevention | VERIFIED | 193行、getTodoForUser/createTodo/updateTodo/deleteTodo/toggleTodo/listTodos 全6関数、カテゴリ所有権チェック実装 |
| `server/src/routes/todos.ts` | Hono route handlers for all 6 Todo endpoints | VERIFIED | 233行、GET list/POST create/GET :id/PATCH :id/DELETE :id/PATCH :id/toggle 全6エンドポイント |
| `server/src/app.ts` | Updated app with todo + category routes registered | VERIFIED | app.route('/api/v1/todos', todoRoutes) 28行目、app.route('/api/v1/categories', categoryRoutes) 29行目 |
| `server/src/helpers/validation.ts` | Shared Zod v4-compatible validation error builder | VERIFIED | 19行、ZodError | $ZodError 両型対応 |
| `server/tests/categories.test.ts` | Integration tests for category CRUD endpoints | VERIFIED | 14テスト全通過 |
| `server/tests/todos.test.ts` | Integration tests covering TODO-01..10 + IDOR | VERIFIED | 44テスト全通過 |

---

### キーリンク検証

| From | To | Via | ステータス | 詳細 |
|------|----|-----|----------|------|
| `server/src/routes/categories.ts` | `server/src/services/category.service.ts` | import + categoryService.* 呼び出し | WIRED | categories.ts:4でimport、40/62/88/122行目でcategoryService.createCategory等呼び出し |
| `server/src/services/category.service.ts` | `server/src/repositories/category.repository.ts` | import + categoryRepository.* 呼び出し | WIRED | category.service.ts:1でimport、findCategoriesByUser/findCategoryByIdAndUser等全関数呼び出し |
| `server/src/services/todo.service.ts` | `server/src/repositories/category.repository.ts` | category ownership validation on todo create/update | WIRED | todo.service.ts:59, 97行目でfindCategoryByIdAndUser呼び出し |
| `server/src/routes/todos.ts` | `server/src/services/todo.service.ts` | import + todoService.* 呼び出し | WIRED | todos.ts:4でimport、66/88/113/153/188/215行目で全サービス関数呼び出し |
| `server/src/app.ts` | `server/src/routes/todos.ts` | app.route('/api/v1/todos', todoRoutes) | WIRED | app.ts:28行目 |
| `server/src/app.ts` | `server/src/routes/categories.ts` | app.route('/api/v1/categories', categoryRoutes) | WIRED | app.ts:29行目 |
| `server/src/routes/todos.ts GET /` | `server/src/services/todo.service.ts listTodos` | passes parsed query params to service | WIRED | todos.ts:66行目 `await todoService.listTodos(userId, query)` |
| `server/src/services/todo.service.ts listTodos` | `server/src/repositories/todo.repository.ts findTodos` | delegates with dynamic WHERE/ORDER BY | WIRED | todo.service.ts:173行目 `await todoRepository.findTodos({...})` |

---

### 要件カバレッジ

| 要件 | ソースプラン | 説明 | ステータス | 証拠 |
|------|------------|------|----------|------|
| TODO-01 | 03-02 | ユーザーがタイトル付きのTodoを作成できる | SATISFIED | POST /api/v1/todos、todos.test.ts L96 "TODO-01: creates a todo with title and returns 201" 通過 |
| TODO-02 | 03-02, 03-03 | ユーザーが自分のTodo一覧を表示できる | SATISFIED | GET /api/v1/todos with userId scoping、todos.test.ts L234 "TODO-02: returns only authenticated user's todos" 通過 |
| TODO-03 | 03-02 | ユーザーがTodoを編集できる（タイトル・説明・期限・優先度・カテゴリ） | SATISFIED | PATCH /api/v1/todos/:id、todos.test.ts L346 "TODO-03: updates title, description, priority individually" 通過 |
| TODO-04 | 03-02 | ユーザーがTodoを削除できる | SATISFIED | DELETE /api/v1/todos/:id、todos.test.ts L448 "TODO-04: removes todo and returns 200, subsequent GET returns 404" 通過 |
| TODO-05 | 03-02 | ユーザーがTodoの完了/未完了を切り替えられる | SATISFIED | PATCH /api/v1/todos/:id/toggle、todos.test.ts L487 "TODO-05: flips completed false->true and sets completedAt" 通過 |
| TODO-06 | 03-01, 03-03 | ユーザーがTodoにカテゴリを設定できる | SATISFIED | categoryId フィールド + leftJoin展開、todos.test.ts L1003 "Todo category expansion (TODO-06)" 通過 |
| TODO-07 | 03-02 | ユーザーがTodoに期限を設定できる | SATISFIED | dueAt フィールド + 未来日バリデーション、todos.test.ts L146 "TODO-07: POST with future dueAt succeeds" 通過 |
| TODO-08 | 03-02 | ユーザーがTodoに優先度（Low/Medium/High）を設定できる | SATISFIED | priority enum + medium デフォルト、todos.test.ts L114 "TODO-08: priority defaults to medium" 通過 |
| TODO-09 | 03-03 | ユーザーが完了/未完了でフィルタリングできる | SATISFIED | GET ?status=active/completed/all、todos.test.ts L556 "TODO-09: status=active returns only incomplete todos" 通過 |
| TODO-10 | 03-03 | ユーザーが期限順・優先度順でソートできる | SATISFIED | GET ?sort=dueAt/priority&order=asc/desc、todos.test.ts L711 "TODO-10: sort=priority&order=desc returns high, medium, low" 通過 |

**カバレッジ：** 10/10 フェーズ3要件（TODO-01〜TODO-10）が全てSATISFIED

---

### 検出されたアンチパターン

| ファイル | 行 | パターン | 重要度 | 影響 |
|---------|-----|---------|-------|------|
| `server/src/routes/todos.ts` | 132, 207 | PATCH /:id が PATCH /:id/toggle より前に登録 | INFO | Hono はリテラルセグメント(/toggle)をパラメータセグメント(:id)より優先するため実害なし。実際のテストで全toggle操作が正常動作を確認済み。 |
| 全ルートファイル | 複数 | c.get('userId') が TypeScript で never 型エラー | INFO | プロジェクト全体のHono型設定の問題（Phase 2から継続）。ランタイムは正常動作。50件のTS型エラーはauth.ts起源のプリエグジスティングな型アーキテクチャ問題。 |

スタブ・TODO/FIXME・プレースホルダーは検出されなかった。

---

### 人間による検証が必要

以下の項目は自動テストで網羅されているが、本番稼働前に人間が確認することを推奨する。

#### 1. curlによるエンドツーエンドAPI確認

**テスト：** 実際に `bun run server/index.ts` を起動してcurlでAPIを叩く
**期待：** フェーズ目標「curlで検証可能な状態」を直接確認できる
**人間が必要な理由：** テストはインメモリで完結しており、実際のHTTPサーバーとして起動した際の動作は自動検証範囲外

#### 2. 優先度ソート方向の直感性確認

**テスト：** GET /api/v1/todos?sort=priority&order=asc のレスポンスを確認
**期待：** 実装では order=asc → high,medium,low（最緊急優先）。この挙動がユーザーにとって直感的かを判断する
**人間が必要な理由：** SUMMARY.mdで「ascending urgency means most urgent first」と記載されているが、一般的な「昇順」の直感（low→high）と逆。テストは通過しているが、フロントエンド連携時に混乱の可能性がある。

---

### ギャップサマリー

ギャップは検出されなかった。フェーズ3の全目標が達成されている。

- **全100テスト通過**（8ファイル：smoke-health, csrf, session, cookie-attrs, auth, auth-sessions, categories, todos）
- **全キーリンク接続済み**（routes→services→repositories の3層アーキテクチャが完全）
- **IDOR防止実装済み**（PATCH/DELETE/toggleの全ミューテーションエンドポイントでuserIdチェック）
- **TODO-01〜TODO-10 全10要件SATISFIED**

---

*検証日：2026-03-13*
*検証者：Claude (gsd-verifier)*
