# Phase 1: Foundation & DB Setup - Context

**Gathered:** 2026-03-12
**Status:** Ready for planning

<domain>
## Phase Boundary

プロジェクト基盤・DBスキーマ・セキュリティアーキテクチャを確立する。Bun + Hono + Drizzle ORM のプロジェクト構造を作成し、SQLiteスキーマを定義し、セッション管理・CSRF対策・Cookie設定のセキュリティミドルウェアを実装する。ユーザー登録・ログインのAPIエンドポイントは Phase 2 で実装する。

</domain>

<decisions>
## Implementation Decisions

### DBスキーマ設計
- セッションデータとアプリデータは同一のSQLiteファイルに保存する
- Todoのカテゴリはマスターテーブル（categoriesテーブル）でユーザーごとに管理する（色やアイコンも付けられる構造）
- DBマイグレーションはDrizzle Kit（drizzle-kit generate / migrate）で管理する
- Todoの削除は物理削除（DELETE文）— 学習目的にシンプル

### セッションポリシー
- セッション有効期限: 1時間
- スライド延長: 有効期限の残り半分（30分）を過ぎた時点で延長する
- 同時セッション数: Claudeの裁量（合理的な制限を設けるかどうかはリサーチ・計画で決定）
- CSRF対策: Synchronizer Token Pattern（CSRFトークン方式）— SameSite Cookieのみより堅牢
- セッション固定攻撃防止: ログイン成功時にセッションIDを再生成
- Cookie属性: HttpOnly + Secure + SameSite=Lax（別オリジン構成のためStrictではなくLax）

### プロジェクト構成
- モノレポ構成: 1つのリポジトリに`server/`と`client/`を配置
- 別オリジン配信: Vite dev server（フロントエンド）+ Hono（API）を別ポートで起動
- CORS設定が必要（credentials: 'include' + 明示的なオリジン指定）
- APIプレフィックス: `/api/v1`
- バックエンドアーキテクチャ: Routes → Services → Repositories の3層構造

### エラーレスポンス設計
- 統一された構造化JSON形式: `{ error: { code: string, message: string, details?: object } }`
- 認証失敗時は具体的なメッセージ（「ユーザーが見つかりません」「パスワードが違います」）
- バリデーションエラーはフィールド別: `{ error: { code: "VALIDATION_ERROR", message: "...", details: { field: ["message"] } } }`
- HTTPステータスコードは標準に従う（400, 401, 403, 404, 422, 500）

### Claude's Discretion
- 同時セッション数の制限値
- SQLite WALモード設定の詳細
- Drizzleスキーマの具体的なカラム定義（型、制約）
- CORS設定の具体的な許可オリジン

</decisions>

<specifics>
## Specific Ideas

- フレームワーク・ライブラリはすべて可能な限り最新バージョンを使用する（PROJECT.mdの制約）
- セッション管理はセキュリティを重視してしっかり作る（ユーザーの明確な要望）
- 認証自体はシンプル（user + password hash）に保つ

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- なし（グリーンフィールドプロジェクト — 初回フェーズ）

### Established Patterns
- なし（このフェーズでパターンを確立する）

### Integration Points
- このフェーズが全後続フェーズの基盤となる
- Phase 2（Authentication API）がこのフェーズのセッション基盤に直接依存
- Phase 3（Todo API）がこのフェーズのDBスキーマとリポジトリ層に依存
- Phase 4（Frontend）がこのフェーズのCORS設定に依存

</code_context>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 01-foundation-db-setup*
*Context gathered: 2026-03-12*
