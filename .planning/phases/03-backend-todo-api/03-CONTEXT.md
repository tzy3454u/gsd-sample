# Phase 3: Backend Todo API - Context

**Gathered:** 2026-03-13
**Status:** Ready for planning

<domain>
## Phase Boundary

TodoのCRUD・完了切り替え・フィルタリング・ソートのAPIエンドポイントをcurlで検証可能な状態で提供する（IDOR防止を含む）。Phase 1で確立したDBスキーマ・3層アーキテクチャ、Phase 2で実装した認証ミドルウェアの上に構築する。フロントエンドのUI実装はPhase 5で行う。

</domain>

<decisions>
## Implementation Decisions

### APIルート設計
- RESTfulリソーススタイル: `/api/v1/todos` をベースにGET/POST/PATCH/DELETE
- 完了切り替えは専用エンドポイント: `PATCH /api/v1/todos/:id/toggle`（サーバー側でcompleted反転）
- 詳細取得あり: `GET /api/v1/todos/:id`（フロントエンドの編集画面用）
- Todoレスポンスにカテゴリ情報を展開: categoryId + categoryオブジェクト（name, color, icon）を含める
- 全エンドポイントにrequireAuthミドルウェアを適用（IDOR防止: userId照合）

**Todo APIエンドポイント一覧:**
- `GET    /api/v1/todos`           — 一覧取得（フィルタ・ソート・ページネーション対応）
- `POST   /api/v1/todos`           — 作成
- `GET    /api/v1/todos/:id`       — 詳細取得
- `PATCH  /api/v1/todos/:id`       — 部分更新
- `DELETE /api/v1/todos/:id`       — 削除（物理削除 — Phase 1で決定済み）
- `PATCH  /api/v1/todos/:id/toggle` — 完了/未完了切り替え

### フィルタリング・ソート仕様
- 完了フィルタ: `?status=completed|active|all`（デフォルト: all）
- カテゴリフィルタ: `?categoryId=N`（要件外だがカテゴリ機能に自然な拡張として追加）
- ソート: `?sort=dueAt|priority|createdAt&order=asc|desc`（デフォルト: createdAt desc）
- ページネーション: `?page=N&limit=N`（デフォルト: page=1, limit=20）
- 組み合わせ可能: `?status=active&sort=priority&order=desc&page=1&limit=20`

### カテゴリ管理API
- CRUDの範囲はClaudeの裁量（フルCRUDまたは一覧+作成のみ — 下流で判断）
- カテゴリ削除時: SET NULL（DB定義通り）— Todoは残り、カテゴリのみ解除
- カテゴリ名はユーザー内で一意制約（同名カテゴリ不可）

**カテゴリAPIエンドポイント（ベース）:**
- `GET    /api/v1/categories`      — 一覧取得
- `POST   /api/v1/categories`      — 作成
- `PATCH  /api/v1/categories/:id`  — 更新（Claudeの裁量で含めるか判断）
- `DELETE /api/v1/categories/:id`  — 削除（Claudeの裁量で含めるか判断）

### バリデーションルール
- タイトル: 1-100文字、必須
- 説明: 0-1000文字、任意
- 期限: 未来の日付のみ許可（新規設定・変更時）。nullで期限解除可能
- 優先度: low/medium/high のenum（スキーマ定義済み、デフォルト: medium）
- カテゴリID: 存在し、かつ自分のカテゴリであることを検証
- PATCH時: dueAt, categoryIdはnullを送ると解除可能

### Claude's Discretion
- カテゴリCRUDの範囲（フルCRUD vs 一覧+作成のみ）
- ページネーションのレスポンス形式（total, hasNext等のメタデータ構造）
- カテゴリ名の文字数制限
- 優先度ソートの順序定義（high > medium > low の数値マッピング）
- エラーメッセージの具体的な文面

</decisions>

<specifics>
## Specific Ideas

- エラーレスポンスはPhase 1で確定済みの形式を踏襲: `{ error: { code, message, details? } }`
- バリデーションエラーはフィールド別: `{ error: { code: "VALIDATION_ERROR", details: { field: ["message"] } } }`
- 3層アーキテクチャ（Routes → Services → Repositories）を認証APIと同じパターンで踏襲
- 学習目的のプロジェクトなので、RESTful APIの標準的なパターンを意識して実装する

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `server/src/middleware/auth.ts`: requireAuthミドルウェア — セッションからuserIdを取得しc.set('userId', userId)
- `server/src/db/schema.ts`: todos, categoriesテーブル定義済み（全カラム・型・制約・リレーション）
- `server/src/db/client.ts`: Drizzle ORMクライアント
- `server/src/helpers/session-regenerate.ts`: セッション再生成ヘルパー（認証で使用中）

### Established Patterns
- 3層アーキテクチャ: Routes → Services → Repositories（user.repository.ts, auth.service.ts, auth.tsが実例）
- エラーレスポンス形式: `{ error: { code: string, message: string, details?: object } }`
- ミドルウェアチェーン: CORS → Session → Sliding → CSRF → Routes
- Drizzle ORM: sqliteTableでスキーマ定義、型推論（$inferSelect/$inferInsert）
- テスト: MemoryStoreを使用したセッションテスト分離パターン

### Integration Points
- `server/src/app.ts`: 認証ルートの隣にTodoルート・カテゴリルートを追加（requireAuth適用）
- `server/src/routes/auth.ts`: 認証ルートの実装パターンを参考にTodoルートを構築
- Phase 5（Frontend Todo UI）がこのフェーズのAPIエンドポイントに依存

</code_context>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 03-backend-todo-api*
*Context gathered: 2026-03-13*
