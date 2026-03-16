# Phase 2: Backend Authentication API - Context

**Gathered:** 2026-03-13
**Status:** Ready for planning

<domain>
## フェーズ境界

ユーザーの登録・ログイン・ログアウト・セッション管理のAPIエンドポイントをcurlで検証可能な状態で提供する。Phase 1で確立したセッション基盤・CSRF対策・Cookie設定の上に構築する。フロントエンドのUI実装はPhase 4で行う。

</domain>

<decisions>
## 実装判断

### 登録ルール
- ユーザー名: 3-30文字、英数字・アンダースコア・ハイフン使用可、先頭は英字
- パスワード: 8文字以上、英字と数字をそれぞれ1文字以上含む
- ユーザー名重複時のエラー: 曖昧なメッセージ（「登録できませんでした」）— ユーザー名の存在を漏らさない
- バリデーションエラーはPhase 1で確定済みの形式: `{ error: { code: "VALIDATION_ERROR", message: "...", details: { field: ["message"] } } }`
- 登録成功後は自動ログイン（セッション発行 + regenerateSession()でセッション固定攻撃防止）

### セッション一覧の情報 (AUTH-08)
- 各セッションに含める情報: セッションID、作成日時、最終アクセス日時
- User-Agent解析やIPアドレスは保存しない（学習目的にシンプルに保つ）
- 現在のセッションには `current: true` フラグを付与して区別する
- ユーザーが自分のセッションを誤って無効化しないよう、UIで区別できる情報を提供

### ログインセキュリティ
- IPベースのレート制限: N回/分の制限（具体的な値はClaudeの裁量）
- アカウントロックは実装しない（レート制限で十分）
- 同時セッション数の上限: 5セッション。超過時は最古のセッションを自動無効化
- ログイン成功時は既存の `regenerateSession()` を使用してセッションID再生成

### APIルート設計
- authプレフィックスで統一したアクションベースのURL設計:
  - `POST /api/v1/auth/register` — ユーザー登録
  - `POST /api/v1/auth/login` — ログイン
  - `POST /api/v1/auth/logout` — ログアウト（現在のセッションのみ無効化）
  - `GET /api/v1/auth/sessions` — アクティブセッション一覧
  - `POST /api/v1/auth/sessions/:id/revoke` — 特定セッション無効化
  - `GET /api/v1/auth/me` — 現在のユーザー情報
- ログアウトは現在のセッションのみ無効化（全セッション一括無効化は提供しない）
- ログイン失敗時のエラーメッセージはPhase 1で確定済み: 「ユーザーが見つかりません」「パスワードが違います」

### Claudeの裁量
- パスワードハッシュアルゴリズムの選択（bcrypt, argon2等）
- レート制限の具体的な閾値（回数/時間枠）
- セッション一覧のレスポンスJSONの詳細な構造
- /auth/meで返すユーザー情報のフィールド

</decisions>

<specifics>
## 具体的なアイデア

- セキュリティはしっかり実装する方針（PROJECT.mdの明確な要望）だが、学習目的のため過度に複雑にはしない
- 認証失敗時は具体的なメッセージ（Phase 1で確定）、登録重複時は曖昧なメッセージ — 使い分けに注意
- 登録→自動ログインのフローでregenrateSession()を必ず呼ぶ（セッション固定攻撃防止）

</specifics>

<code_context>
## 既存コードの知見

### 再利用可能なアセット
- `server/src/helpers/session-regenerate.ts`: ログイン・登録成功時のセッション再生成ヘルパー。`c.set('session_key_rotation', true)` + CSRFトークン再生成 + スライド延長タイムスタンプリセットを実行
- `server/src/middleware/csrf.ts`: CSRFミドルウェア（state-changing requestを保護）
- `server/src/middleware/session.ts`: セッションミドルウェア + スライド延長
- `server/src/middleware/cors.ts`: CORS設定

### 確立されたパターン
- 3層アーキテクチャ: Routes → Services → Repositories（Phase 1で確定）
- エラーレスポンス形式: `{ error: { code: string, message: string, details?: object } }`
- ミドルウェアチェーン順: CORS → Session → Sliding → CSRF → Routes
- hono-sessions v0.8.1使用、セッションID再生成は `c.set("session_key_rotation", true)` 経由

### 統合ポイント
- `server/src/routes/index.ts`: 現在 /health と /csrf-token のみ。認証ルートを追加する
- `server/src/db/schema.ts`: usersテーブル定義済み。sessionsテーブルはhono-sessionsが管理
- `server/src/app.ts`: ミドルウェアチェーン。認証済みルートと未認証ルートの区別が必要になる可能性あり
- Phase 3（Todo API）がこのフェーズの認証ミドルウェアに依存

</code_context>

<deferred>
## 先送りのアイデア

なし — 議論はフェーズスコープ内に留まりました

</deferred>

---

*Phase: 02-backend-authentication-api*
*Context gathered: 2026-03-13*
