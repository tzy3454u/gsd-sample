# Phase 1: Foundation & DB Setup - Research

**Researched:** 2026-03-12
**Domain:** Bun + Hono + Drizzle ORM + SQLite + Session Security + CSRF
**Confidence:** MEDIUM-HIGH (core stack HIGH; session regenerate API MEDIUM; sliding-expiry custom logic LOW pending verification)

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**DBスキーマ設計**
- セッションデータとアプリデータは同一のSQLiteファイルに保存する
- Todoのカテゴリはマスターテーブル（categoriesテーブル）でユーザーごとに管理する（色やアイコンも付けられる構造）
- DBマイグレーションはDrizzle Kit（drizzle-kit generate / migrate）で管理する
- Todoの削除は物理削除（DELETE文）— 学習目的にシンプル

**セッションポリシー**
- セッション有効期限: 1時間
- スライド延長: 有効期限の残り半分（30分）を過ぎた時点で延長する
- CSRF対策: Synchronizer Token Pattern（CSRFトークン方式）— SameSite Cookieのみより堅牢
- セッション固定攻撃防止: ログイン成功時にセッションIDを再生成
- Cookie属性: HttpOnly + Secure + SameSite=Lax（別オリジン構成のためStrictではなくLax）

**プロジェクト構成**
- モノレポ構成: 1つのリポジトリに`server/`と`client/`を配置
- 別オリジン配信: Vite dev server（フロントエンド）+ Hono（API）を別ポートで起動
- CORS設定が必要（credentials: 'include' + 明示的なオリジン指定）
- APIプレフィックス: `/api/v1`
- バックエンドアーキテクチャ: Routes → Services → Repositories の3層構造

**エラーレスポンス設計**
- 統一された構造化JSON形式: `{ error: { code: string, message: string, details?: object } }`
- 認証失敗時は具体的なメッセージ（「ユーザーが見つかりません」「パスワードが違います」）
- バリデーションエラーはフィールド別: `{ error: { code: "VALIDATION_ERROR", message: "...", details: { field: ["message"] } } }`
- HTTPステータスコードは標準に従う（400, 401, 403, 404, 422, 500）

### Claude's Discretion
- 同時セッション数の制限値
- SQLite WALモード設定の詳細
- Drizzleスキーマの具体的なカラム定義（型、制約）
- CORS設定の具体的な許可オリジン

### Deferred Ideas (OUT OF SCOPE)

None — discussion stayed within phase scope
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| AUTH-04 | セッションに有効期限があり、操作中は自動延長される | hono-sessions の `expireAfterSeconds: 3600` で1時間設定可能（HIGH）。「残り30分以下で延長」は `autoExtendExpiration: false` にしてカスタムロジックで実装（LOW — `session.touch()` の動作要確認） |
| AUTH-05 | CSRF対策が実装されている（state-changing requestを保護） | Hono 組み込み `csrf()` は Origin ヘッダーチェック方式のため Synchronizer Token Pattern ではない（HIGH）。セッション内 csrf_token + `X-CSRF-Token` ヘッダー照合のカスタムミドルウェアが必要（MEDIUM） |
| AUTH-06 | ログイン成功時にセッションIDが再生成される（セッション固定攻撃防止） | hono-sessions の `session.rotateSessionKey()` が BunSqliteStore 使用時に有効と確認（MEDIUM — Wave 0 でメソッド存在確認が必要） |
| AUTH-07 | セッションCookieにHttpOnly・Secure・SameSite属性が設定されている | hono-sessions の `cookieOptions` で `httpOnly: true`, `secure: true`, `sameSite: 'Lax'` を設定可能（HIGH） |
</phase_requirements>

---

## Summary

Phase 1 は Bun + Hono + Drizzle ORM + SQLite の基盤を構築し、セッション管理・CSRF 対策・Cookie セキュリティのミドルウェアを確立するフェーズ。コアスタックはすべて公式ドキュメントで確認済みで信頼度が高い。

**2 つの主要な注意点がある。** 第一に、CSRF 対策として要件に定められた Synchronizer Token Pattern は、Hono 組み込みの `csrf()` ミドルウェアでは実現できない。`csrf()` は Origin ヘッダー / Sec-Fetch-Site ヘッダーのチェック方式であり（CVE-2024-48913 の修正版は Hono 4.6.5+ で使用可能だが、トークンパターンではない）、セッションに CSRF トークンを保存し `X-CSRF-Token` リクエストヘッダーで照合するカスタムミドルウェアを実装する必要がある。第二に、セッションの「残り半分（30分）を過ぎたら延長」ロジックは `autoExtendExpiration: true` のデフォルト（毎リクエスト延長）では実現できず、カスタム条件ロジックが必要。

セッション ID 再生成（AUTH-06）については、hono-sessions の `session.rotateSessionKey()` が BunSqliteStore 使用時に動作すると確認できた（前バージョン RESEARCH.md では LOW 信頼度だったが MEDIUM に引き上げ）。ただし、メソッド名と非同期性は Wave 0 でインストール後に型定義で確認すること。

**Primary recommendation:** hono-sessions@0.8.1 の BunSqliteStore でセッション永続化を確立し、CSRF はカスタムミドルウェア（セッション内トークン + `X-CSRF-Token` ヘッダー検証）で実装する。WAL モードを有効化して SQLite の並行読み取り性能を確保する。

---

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| hono | 4.12.7 | API フレームワーク（Web Standards ベース） | Bun ネイティブ、型安全、CORS/CSRF ミドルウェア内蔵 |
| hono-sessions | 0.8.1 | セッション管理（BunSqliteStore 内蔵） | Hono 専用、SQLite 永続化サポート、rotateSessionKey 対応 |
| drizzle-orm | 0.45.1 | 型安全 ORM | bun:sqlite 公式サポート、TypeScript native |
| drizzle-kit | 0.30.x (latest) | マイグレーション CLI | drizzle-orm 公式ペア。Note: v1.0.0-beta.2 は API 変更中のため stable を使用 |
| bun:sqlite | built-in | SQLite ドライバ | Bun ランタイム内蔵、better-sqlite3 より 3-6x 高速 |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @hono/zod-validator | latest | リクエストバリデーション | ルートハンドラーの入力検証 |
| zod | ^3.x | スキーマ定義 + 型推論 | バリデーション層全般 |
| @types/bun | latest (dev) | Bun 型定義 | TypeScript 開発全般 |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| hono-sessions BunSqliteStore | hono-kv-session | hono-kv-session は BunSqliteStore なし。hono-sessions を採用 |
| カスタム CSRF ミドルウェア | Hono 組み込み `csrf()` | 組み込みは Synchronizer Token Pattern ではないため要件不適合 |
| drizzle-kit generate + migrate | drizzle-kit push | push は開発専用（スキーマ直接適用）。決定に従い generate + migrate を使用 |
| drizzle-orm stable | drizzle-orm@beta (v1.0.0-beta.2) | beta は API 変更中。本プロジェクトは stable を使用 |

**Installation:**
```bash
# monorepo root
bun init -y

# server ディレクトリ
mkdir -p server/src client
cd server && bun init -y
bun add hono hono-sessions drizzle-orm zod @hono/zod-validator
bun add -D drizzle-kit @types/bun
```

---

## Architecture Patterns

### Recommended Project Structure

```
gsd-sample/                    # monorepo root
├── package.json               # workspaces: ["server", "client"]
├── bun.lock
├── server/
│   ├── package.json
│   ├── tsconfig.json
│   ├── drizzle.config.ts      # drizzle-kit 設定
│   ├── drizzle/               # generated migration SQL files
│   ├── data/
│   │   └── app.db             # SQLite database（sessions + app data）
│   └── src/
│       ├── index.ts           # Bun.serve エントリポイント
│       ├── app.ts             # Hono app + ミドルウェア登録
│       ├── db/
│       │   ├── client.ts      # bun:sqlite + Drizzle インスタンス
│       │   ├── schema.ts      # Drizzle テーブル定義
│       │   └── migrate.ts     # マイグレーション実行スクリプト
│       ├── middleware/
│       │   ├── cors.ts        # CORS 設定
│       │   ├── session.ts     # hono-sessions 設定
│       │   └── csrf.ts        # Synchronizer Token CSRF ミドルウェア
│       ├── routes/
│       │   └── index.ts       # ルート集約（Phase 2+ で充実）
│       ├── services/          # ビジネスロジック層（Phase 2+）
│       └── repositories/      # DB アクセス層（Phase 2+）
└── client/                    # Phase 4+
    └── package.json
```

### Pattern 1: Bun SQLite + WAL モード + Drizzle 初期化

**What:** WAL モード有効化後に Drizzle インスタンスを生成し、アプリ全体で共有する
**When to use:** サーバー起動時に一度だけ実行

```typescript
// Source: https://bun.com/docs/runtime/sqlite + https://orm.drizzle.team/docs/connect-bun-sqlite
// server/src/db/client.ts
import { drizzle } from 'drizzle-orm/bun-sqlite';
import { Database, constants } from 'bun:sqlite';
import * as schema from './schema';

export const sqlite = new Database('./data/app.db', {
  create: true,
});

// WAL モードで並行読み取り性能向上（読み込みを書き込みがブロックしない）
sqlite.run('PRAGMA journal_mode = WAL;');
// WAL ファイルが macOS でアプリ終了後も残留しないよう設定
sqlite.fileControl(constants.SQLITE_FCNTL_PERSIST_WAL, 0);
// 外部キー制約を有効化（SQLite はデフォルト無効）
sqlite.run('PRAGMA foreign_keys = ON;');
// WAL モード用の推奨同期設定（データ安全性とパフォーマンスのバランス）
sqlite.run('PRAGMA synchronous = NORMAL;');

export const db = drizzle({ client: sqlite, schema });
```

### Pattern 2: Drizzle スキーマ定義（全テーブル）

**What:** Phase 1 で確立するすべてのテーブル定義（Drizzle の型安全スキーマ）
**When to use:** `server/src/db/schema.ts` に集約

```typescript
// Source: https://orm.drizzle.team/docs/column-types/sqlite
// server/src/db/schema.ts
import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core';

// ユーザーテーブル（Phase 2 で insert/query を使用）
export const users = sqliteTable('users', {
  id:           integer('id').primaryKey({ autoIncrement: true }),
  username:     text('username').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt:    integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt:    integer('updated_at', { mode: 'timestamp' }).notNull(),
});

// カテゴリテーブル（ユーザーごと管理。色・アイコンあり）
export const categories = sqliteTable('categories', {
  id:        integer('id').primaryKey({ autoIncrement: true }),
  userId:    integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name:      text('name').notNull(),
  color:     text('color'),    // 例: '#FF5733'（任意）
  icon:      text('icon'),     // 例: 'work', 'home'（任意）
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});

// Todo テーブル（Phase 3 で CRUD 実装）
export const todos = sqliteTable('todos', {
  id:          integer('id').primaryKey({ autoIncrement: true }),
  userId:      integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  categoryId:  integer('category_id').references(() => categories.id, { onDelete: 'set null' }),
  title:       text('title').notNull(),
  description: text('description'),
  dueAt:       integer('due_at', { mode: 'timestamp' }),
  priority:    text('priority', { enum: ['low', 'medium', 'high'] }).notNull().default('medium'),
  completed:   integer('completed', { mode: 'boolean' }).notNull().default(false),
  completedAt: integer('completed_at', { mode: 'timestamp' }),
  createdAt:   integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt:   integer('updated_at', { mode: 'timestamp' }).notNull(),
});

// 型エクスポート（サービス層での型安全）
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Todo = typeof todos.$inferSelect;
export type NewTodo = typeof todos.$inferInsert;
export type Category = typeof categories.$inferSelect;
```

> **Note on sessions table:** BunSqliteStore は自動的に `sessions` テーブルを作成する。Drizzle スキーマに手動定義は不要。同一 SQLite ファイルに共存することを確認済み。

### Pattern 3: hono-sessions + BunSqliteStore 設定

**What:** SQLite 永続セッション・1 時間有効期限・Cookie セキュリティ属性の設定
**When to use:** Hono アプリのミドルウェア設定時

```typescript
// Source: https://github.com/jcs224/hono_sessions
// server/src/middleware/session.ts
import { sessionMiddleware } from 'hono-sessions';
import { BunSqliteStore } from 'hono-sessions/bun-sqlite-store';
import { sqlite } from '../db/client';

// BunSqliteStore は Drizzle と同一の SQLite インスタンスを共有できる
const store = new BunSqliteStore(sqlite);

export const sessionConfig = sessionMiddleware({
  store,
  encryptionKey: process.env.SESSION_ENCRYPTION_KEY!, // 必須: 32文字以上のランダム文字列
  expireAfterSeconds: 3600, // 1時間
  autoExtendExpiration: false, // カスタムスライド延長ロジックを使うため無効
  sessionCookieName: 'session',
  cookieOptions: {
    httpOnly: true,                                         // AUTH-07: XSS からセッション ID を保護
    secure: process.env.NODE_ENV === 'production',          // AUTH-07: HTTPS 必須（開発時は false）
    sameSite: 'Lax',                                        // AUTH-07: 別オリジン構成のため Lax
    path: '/',                                              // hono-sessions が要求
  },
});
```

### Pattern 4: スライド延長ミドルウェア（残り 30 分以下で延長）

**What:** 認証済みリクエストで、セッション残り時間が 30 分未満になったときのみ 1 時間延長する
**When to use:** session ミドルウェアの直後、CSRF ミドルウェアの前に適用

```typescript
// server/src/middleware/session.ts（スライド延長部分）
// LOW 信頼度: session.touch() の動作は Wave 0 で実機検証が必要
import { createMiddleware } from 'hono/factory';

const SESSION_DURATION_MS = 3600 * 1000;     // 1時間
const EXTEND_THRESHOLD_MS = 30 * 60 * 1000;  // 30分

export const slidingSessionMiddleware = createMiddleware(async (c, next) => {
  await next();

  const session = c.get('session');
  if (!session) return;

  const userId = session.get('userId');
  if (!userId) return; // 未認証リクエストはスキップ

  // セッション内に「次回延長タイミング」タイムスタンプを保存する方式
  // （hono-sessions の内部有効期限は直接読み取れないため自前管理）
  const extendAfter = session.get('_extendAfter') as number | undefined;
  const now = Date.now();

  if (!extendAfter || now >= extendAfter) {
    // 30 分後を次回延長タイミングとして設定（次の 30 分は延長しない）
    session.set('_extendAfter', now + EXTEND_THRESHOLD_MS);
    // Cookie の有効期限を 1 時間リセット
    session.touch(); // ← Wave 0 で動作確認必須
  }
});
```

### Pattern 5: CSRF Synchronizer Token Pattern カスタムミドルウェア

**What:** セッションに CSRF トークンを格納し、state-changing リクエストで `X-CSRF-Token` ヘッダーを照合する
**When to use:** POST/PUT/PATCH/DELETE に適用（session ミドルウェアの後に登録）

```typescript
// Source: OWASP CSRF Prevention Cheat Sheet — https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html
// server/src/middleware/csrf.ts
import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';

const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export const csrfMiddleware = createMiddleware(async (c, next) => {
  const session = c.get('session');
  if (!session) return next();

  // セッションに CSRF トークンがなければ生成（crypto.randomUUID はブラウザ・Bun で利用可能）
  if (!session.get('csrfToken')) {
    session.set('csrfToken', crypto.randomUUID());
  }

  // state-changing リクエストのみ検証
  if (UNSAFE_METHODS.has(c.req.method)) {
    const requestToken = c.req.header('X-CSRF-Token');
    const sessionToken = session.get('csrfToken') as string;

    if (!requestToken || requestToken !== sessionToken) {
      throw new HTTPException(403, {
        message: 'Invalid CSRF token',
        res: c.json({ error: { code: 'FORBIDDEN', message: 'Invalid CSRF token' } }, 403),
      });
    }
  }

  return next();
});
```

**フロントエンド側の実装（Phase 4 参照）:**
1. GET リクエストのレスポンスヘッダーから `X-CSRF-Token` を読み取る（CORS で `exposeHeaders` に指定）
2. state-changing リクエストの `X-CSRF-Token` ヘッダーに設定して送信
3. 専用エンドポイント `GET /api/v1/csrf-token` でトークンを配布することも可能

### Pattern 6: セッション ID 再生成（セッション固定攻撃防止）

**What:** ログイン成功後にセッション ID を新しい値に変更し、ログイン前のセッション ID を無効化する
**When to use:** 認証成功直後（Phase 2 の login ルートで呼び出す）

```typescript
// Source: https://github.com/jcs224/hono_sessions — rotateSessionKey() の言及あり
// Phase 2 の login ルート内での使用例（AUTH-06）
app.post('/api/v1/auth/login', async (c) => {
  // ... 認証処理（パスワード検証など）...

  const session = c.get('session');

  // セッション固定攻撃防止: ログイン前のセッション ID を無効化して新規発行
  // BunSqliteStore 使用時のみ有効（CookieStore では機能しない）
  // MEDIUM 信頼度: Wave 0 でメソッド存在とシグネチャを型定義で確認すること
  await session.rotateSessionKey();

  // 新しいセッション ID でユーザー情報を設定
  session.set('userId', user.id);
  session.set('loginAt', Date.now());
  // スライド延長タイムスタンプもリセット
  session.set('_extendAfter', Date.now() + 30 * 60 * 1000);
  // CSRF トークンも再生成（ログイン前のトークンを無効化）
  session.set('csrfToken', crypto.randomUUID());

  return c.json({ message: 'Login successful' });
});
```

### Pattern 7: CORS 設定（別オリジン構成）

**What:** Vite dev server（ポート 5173）と Hono API（ポート 3000）が別オリジンの場合の設定
**When to use:** すべてのミドルウェアより前に適用

```typescript
// Source: https://hono.dev/docs/middleware/builtin/cors
// server/src/middleware/cors.ts
import { cors } from 'hono/cors';

export const corsConfig = cors({
  // Claude's Discretion: 具体的なオリジン（開発は Vite default port を想定）
  origin: process.env.NODE_ENV === 'production'
    ? process.env.FRONTEND_URL!          // 本番: 環境変数で指定
    : ['http://localhost:5173'],         // 開発: Vite デフォルトポート
  allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'X-CSRF-Token'],
  exposeHeaders: ['X-CSRF-Token'],  // フロントエンドが CSRF トークンを読み取れるよう公開
  credentials: true,                // Cookie 送受信に必須（origin: '*' とは組み合わせ不可）
  maxAge: 3600,
});
```

### Pattern 8: drizzle.config.ts

```typescript
// Source: https://orm.drizzle.team/docs/drizzle-config-file
// server/drizzle.config.ts
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'sqlite',
  schema: './src/db/schema.ts',
  out: './drizzle',
  dbCredentials: {
    url: './data/app.db',
  },
  verbose: true,
});
```

```bash
# マイグレーション生成（schema.ts 変更後）
bunx drizzle-kit generate

# マイグレーション実行
bunx drizzle-kit migrate

# スキーマ確認（開発時）
bunx drizzle-kit studio
```

### Pattern 9: Hono アプリ ミドルウェア適用順序

**What:** CORS → Session → Sliding-expiry → CSRF の順序が重要
**When to use:** `server/src/app.ts`

```typescript
// server/src/app.ts
import { Hono } from 'hono';
import { corsConfig } from './middleware/cors';
import { sessionConfig, slidingSessionMiddleware } from './middleware/session';
import { csrfMiddleware } from './middleware/csrf';

const app = new Hono();

// 1. CORS（最初: preflight OPTIONS リクエストを処理するため）
app.use('/api/*', corsConfig);

// 2. セッション（CSRF より先: CSRF はセッションからトークンを読むため）
app.use('/api/*', sessionConfig);

// 3. スライド延長（セッション確立後: ユーザーが認証済みかを確認するため）
app.use('/api/*', slidingSessionMiddleware);

// 4. CSRF（セッション確立後: セッションからトークンを読む）
app.use('/api/*', csrfMiddleware);

// 5. ルート（Phase 2+ で充実）
// app.route('/api/v1', routes);

export default app;
```

### Pattern 10: Bun エントリポイント

```typescript
// server/src/index.ts
import app from './app';

export default {
  port: Number(process.env.PORT) || 3000,
  fetch: app.fetch,
};
```

### Anti-Patterns to Avoid

- **`autoExtendExpiration: true` をそのまま使用:** 毎リクエストで 1 時間にリセットされ「残り 30 分で延長」ポリシーが実現できない。`false` にしてカスタムロジックを実装すること。
- **CookieStore でセッション永続化:** サーバーサイドにステートがないため `rotateSessionKey()` が無効。BunSqliteStore を必ず使用する。
- **Hono 組み込み `csrf()` を Synchronizer Token Pattern として使用:** Origin ヘッダーチェック方式であり要件不適合。
- **`origin: '*'` と `credentials: true` の組み合わせ:** ブラウザが拒否する。明示的なオリジン URL を指定する。
- **セッション暗号化キーのハードコード:** `SESSION_ENCRYPTION_KEY` は必ず環境変数で管理。最低 32 文字のランダム文字列。
- **同一 SQLite インスタンスへの並行クエリ（Bun 1.2.0 の問題）:** Bun 1.2.0 で並行ステートメント実行の既知問題あり。最新 Bun バージョンを使用し、問題が発生した場合は Sessions 用に別インスタンスを検討する。

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| セッション暗号化 / 署名 | 独自暗号化実装 | hono-sessions (iron-webcrypto 内蔵) | タイミング攻撃対策など実装の罠が多い |
| DB マイグレーション追跡 | マイグレーション状態テーブル自前実装 | drizzle-kit generate + migrate | drizzle が `__drizzle_migrations` テーブルで自動管理 |
| CSRF トークン生成 | `Math.random()` ベース | `crypto.randomUUID()` (Bun / Web 標準) | Math.random() は暗号的に安全でない |
| タイムスタンプ管理 | `Date.now()` を文字列変換して格納 | Drizzle `{ mode: 'timestamp' }` | タイムゾーン依存バグを防ぐ（UTC 保証）|
| パスワードハッシュ（Phase 2） | SHA-256 等 | `Bun.password.hash()` (bcrypt) | ストレッチング・ソルト自動管理 |

**Key insight:** セキュリティ関連コードは「シンプルに見えて複雑」な実装が多い。既存ライブラリで確立されたパターンを使い、カスタマイズが必要な部分（CSRF トークン方式、スライド延長ロジック）のみ自作する。

---

## Common Pitfalls

### Pitfall 1: `autoExtendExpiration` の誤解

**What goes wrong:** `autoExtendExpiration: true` のまま使うと、毎リクエストでセッション有効期限が 1 時間にリセットされ「残り 30 分を切ったら延長」ポリシーが実現できない。
**Why it happens:** ライブラリのデフォルト動作（絶対延長）とユーザー要件（条件付き延長）の不一致。
**How to avoid:** `autoExtendExpiration: false` に設定し、セッション内に `_extendAfter` タイムスタンプを保存して手動制御する。
**Warning signs:** テスト中にすべてのリクエストで Set-Cookie の有効期限が更新される。

### Pitfall 2: Hono 組み込み CSRF と Synchronizer Token Pattern の混同

**What goes wrong:** `import { csrf } from 'hono/csrf'` を使えば Synchronizer Token Pattern が実装できると思う。
**Why it happens:** 「CSRF ミドルウェア」と名付けられているが、実装が Origin ヘッダーチェック方式。
**How to avoid:** カスタム CSRF ミドルウェア（Pattern 5）を実装する。Hono の `csrf()` は追加で重ねても良いが、要件の「Synchronizer Token Pattern」は満たさない。
**Warning signs:** `X-CSRF-Token` ヘッダーなしの POST リクエストが 200 を返す。

### Pitfall 3: CookieStore でのセッション再生成の無効

**What goes wrong:** CookieStore 使用時に `session.rotateSessionKey()` を呼んでも何も起きない。
**Why it happens:** CookieStore はサーバーサイドにセッションデータを持たないため、ID 再生成の概念がない。
**How to avoid:** BunSqliteStore（サーバーサイドストア）を使用すること。AUTH-06 の要件はサーバーサイドストア前提。
**Warning signs:** ログイン前後で Set-Cookie の値（セッション ID）が同じ。

### Pitfall 4: 別オリジン構成での Cookie 送受信失敗

**What goes wrong:** フロントエンド（localhost:5173）から API（localhost:3000）を呼ぶとき、セッション Cookie が送信されない / ログイン状態が維持されない。
**Why it happens:** CORS の `credentials: true` 設定と、クライアント側の `fetch(..., { credentials: 'include' })` の両方が必要。`origin: '*'` と `credentials: true` の組み合わせはブラウザが拒否する。
**How to avoid:** CORS の `origin` に明示的なオリジン URL を指定し（`'*'` 不可）、`credentials: true` を設定。フロントエンド側も `{ credentials: 'include' }` を必ず設定する。
**Warning signs:** DevTools の Network タブでリクエストに Cookie が含まれない / Preflight が 4xx を返す。

### Pitfall 5: セッション暗号化キーの長さ不足

**What goes wrong:** `encryptionKey` が 32 文字未満だとエラーまたはセキュリティ低下。
**Why it happens:** hono-sessions が内部で使用する iron-webcrypto の最低鍵長要件。
**How to avoid:** `openssl rand -base64 32` 等で 64 文字以上のランダム文字列を生成し `.env` に設定。
**Warning signs:** サーバー起動時のエラーメッセージ。

### Pitfall 6: SQLite WAL ファイル残留（macOS）

**What goes wrong:** DB クローズ後も `app.db-wal` ファイルが残り、次回起動時に問題が起きる場合がある。
**Why it happens:** macOS のシステム SQLite の設定で WAL ファイルがデフォルト永続化される。
**How to avoid:** `sqlite.fileControl(constants.SQLITE_FCNTL_PERSIST_WAL, 0)` を DB 接続直後に呼ぶ（Pattern 1 参照）。
**Warning signs:** `data/app.db-wal` ファイルが残留する。

### Pitfall 7: 外部キー制約の未有効化

**What goes wrong:** SQLite はデフォルトで外部キー制約が無効のため、`userId` が存在しないユーザー ID でも Todo を作成できてしまう。
**Why it happens:** SQLite の後方互換設計。
**How to avoid:** 接続後すぐに `PRAGMA foreign_keys = ON;` を実行する（Pattern 1 参照）。
**Warning signs:** 存在しないユーザー ID で Todo が作成できてしまう。

---

## Code Examples

Verified patterns from official sources:

### マイグレーション実行スクリプト

```typescript
// Source: https://bun.com/docs/guides/ecosystem/drizzle
// server/src/db/migrate.ts
import { migrate } from 'drizzle-orm/bun-sqlite/migrator';
import { drizzle } from 'drizzle-orm/bun-sqlite';
import { Database } from 'bun:sqlite';

const sqlite = new Database('./data/app.db', { create: true });
sqlite.run('PRAGMA journal_mode = WAL;');
sqlite.run('PRAGMA foreign_keys = ON;');

const db = drizzle({ client: sqlite });
migrate(db, { migrationsFolder: './drizzle' });

console.log('Migrations applied successfully');
sqlite.close();
```

### Bun workspaces 設定

```json
// package.json (monorepo root)
// Source: https://bun.com/docs/pm/workspaces
{
  "name": "todo-app",
  "workspaces": ["server", "client"],
  "scripts": {
    "dev:server": "cd server && bun run --hot src/index.ts",
    "dev:client": "cd client && bun run dev",
    "migrate": "cd server && bun run src/db/migrate.ts"
  }
}
```

### テスト用インメモリ DB セットアップ（Wave 0 ギャップ）

```typescript
// server/tests/helpers/db.ts
// テスト用: ディスクに書き込まない（:memory:）
import { drizzle } from 'drizzle-orm/bun-sqlite';
import { Database } from 'bun:sqlite';
import { migrate } from 'drizzle-orm/bun-sqlite/migrator';
import * as schema from '../../src/db/schema';

export function createTestDb() {
  const sqlite = new Database(':memory:');
  sqlite.run('PRAGMA foreign_keys = ON;');
  const db = drizzle({ client: sqlite, schema });
  migrate(db, { migrationsFolder: './drizzle' });
  return { db, sqlite };
}
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| better-sqlite3 + Node.js | bun:sqlite (built-in) | Bun 1.0 (2023) | 3-6x 高速、インストール不要 |
| express + express-session | Hono + hono-sessions | 2023-2024 | Web Standards 準拠、Edge 対応 |
| drizzle-orm@beta (v1.0.0-beta.2) | drizzle-orm stable (0.45.1) | 現在 | beta は API 変更中のため本プロジェクトでは stable を使用 |
| JWT ステートレス認証 | サーバーサイドセッション（今回の選択） | — | セッション即座無効化が可能 |

**Deprecated/outdated:**
- `drizzle-kit push` を本番環境で使用: スキーマ直接適用のため、`generate + migrate` ワークフローを必ず使用すること（決定事項）
- Hono 組み込み `csrf()` を Synchronizer Token Pattern として使用: Origin チェック方式のため要件不適合

---

## Open Questions

1. **hono-sessions v0.8.1 の `session.rotateSessionKey()` の正確なシグネチャ**
   - What we know: 複数のソースで `rotateSessionKey` の言及があり、BunSqliteStore 使用時に機能することが確認されている
   - What's unclear: メソッドが非同期（`await` が必要か）かどうか、正確なメソッド名（タイポリスクあり）
   - Recommendation: `bun add hono-sessions` 後に `node_modules/hono-sessions/dist/` の型定義ファイルでシグネチャを確認すること

2. **`session.touch()` の Cookie 有効期限更新の挙動**
   - What we know: `touch()` メソッドはドキュメントに記載あり、有効期限を手動更新できる
   - What's unclear: `autoExtendExpiration: false` のとき、`touch()` が Set-Cookie ヘッダー（Max-Age）も更新するかどうか
   - Recommendation: Wave 0 で実際のリクエストのレスポンスヘッダーを確認して検証する

3. **BunSqliteStore と Drizzle による同一 SQLite インスタンス共有の並行安全性**
   - What we know: Bun 1.2.0 で並行クエリ実行の既知問題がある（GitHub Issue 追跡中）
   - What's unclear: WAL モード下で同一 Database インスタンスを複数ハンドラーから共有した場合の挙動
   - Recommendation: 初期実装後に `bun test` で並行リクエストのストレステストを実施。問題が出れば Sessions 用に別 Database インスタンスを使用する（同一 `.db` ファイルでも別インスタンスは可能）

---

## Validation Architecture

`workflow.nyquist_validation: true` のため、テスト戦略を定義する。

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Bun 組み込みテストランナー (`bun:test`) |
| Config file | なし — `bun test` で自動検出（`*.test.ts` / `*.spec.ts`）|
| Quick run command | `cd server && bun test --timeout 5000` |
| Full suite command | `cd server && bun test` |

> **Note:** Bun にはテストランナーが組み込まれているため追加インストール不要。`import { test, expect, describe, beforeEach } from 'bun:test'` で使用可能。

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| AUTH-04 | セッションが expireAfterSeconds: 3600 で設定される | unit | `bun test server/tests/session.test.ts` | Wave 0 |
| AUTH-04 | 残り 30 分以下でスライド延長される（`_extendAfter` ロジック） | unit | `bun test server/tests/session.test.ts` | Wave 0 |
| AUTH-05 | POST/PUT/PATCH/DELETE に X-CSRF-Token なしで 403 を返す | integration | `bun test server/tests/csrf.test.ts` | Wave 0 |
| AUTH-05 | 正しい X-CSRF-Token があれば通過する | integration | `bun test server/tests/csrf.test.ts` | Wave 0 |
| AUTH-05 | GET/HEAD/OPTIONS は CSRF 検証をスキップする | integration | `bun test server/tests/csrf.test.ts` | Wave 0 |
| AUTH-06 | ログイン前後でセッション ID（Cookie 値）が変わる | integration | `bun test server/tests/auth-security.test.ts` + curl 手動確認 | Wave 0 |
| AUTH-07 | Set-Cookie に HttpOnly; Secure; SameSite=Lax が含まれる | integration | `bun test server/tests/cookie-attrs.test.ts` | Wave 0 |

**Note:** AUTH-06 の成功基準に「curlで確認できる」が含まれるため、integration テスト + 手動 curl コマンドの両方で検証する。

### Sampling Rate

- **Per task commit:** `cd server && bun test --timeout 5000`
- **Per wave merge:** `cd server && bun test`
- **Phase gate:** フルスイートグリーン確認後に `/gsd:verify-work` を実行

### Wave 0 Gaps

- [ ] `server/tests/session.test.ts` — AUTH-04（有効期限・スライド延長ロジック）
- [ ] `server/tests/csrf.test.ts` — AUTH-05（CSRF トークン検証）
- [ ] `server/tests/auth-security.test.ts` — AUTH-06（セッション ID 再生成）
- [ ] `server/tests/cookie-attrs.test.ts` — AUTH-07（Cookie 属性確認）
- [ ] `server/tests/helpers/db.ts` — テスト用インメモリ SQLite セットアップ（`:memory:` 使用）

---

## Sources

### Primary (HIGH confidence)

- [Bun SQLite docs](https://bun.com/docs/runtime/sqlite) — WAL モード設定、fileControl、Database コンストラクタオプション
- [Drizzle connect-bun-sqlite](https://orm.drizzle.team/docs/connect-bun-sqlite) — Bun SQLite 接続セットアップ
- [Drizzle column types SQLite](https://orm.drizzle.team/docs/column-types/sqlite) — 全 SQLite カラム型オプション（integer modes, text enum, boolean）
- [Drizzle config file](https://orm.drizzle.team/docs/drizzle-config-file) — drizzle.config.ts オプション
- [Drizzle migrations](https://orm.drizzle.team/docs/migrations) — generate + migrate ワークフロー
- [Bun + Drizzle guide](https://bun.com/docs/guides/ecosystem/drizzle) — 統合セットアップ手順、migrate スクリプト
- [Hono CSRF middleware](https://hono.dev/docs/middleware/builtin/csrf) — 組み込み CSRF の動作（Origin チェック方式）と制限事項
- [Hono CORS middleware](https://hono.dev/docs/middleware/builtin/cors) — CORS 設定全オプション
- [Hono best practices](https://hono.dev/docs/guides/best-practices) — app.route() パターン、ミドルウェア構成

### Secondary (MEDIUM confidence)

- [hono_sessions GitHub](https://github.com/jcs224/hono_sessions) — BunSqliteStore セットアップ、sessionMiddleware オプション（expireAfterSeconds, autoExtendExpiration, cookieOptions）、rotateSessionKey の言及
- [GitHub Advisory GHSA-2234-fmw7-43wr](https://github.com/advisories/GHSA-2234-fmw7-43wr) — CVE-2024-48913: Hono CSRF バイパス脆弱性（Hono 4.6.5 で修正済み）
- [Drizzle WAL Issue #4968](https://github.com/drizzle-team/drizzle-orm/issues/4968) — WAL モードの挙動確認
- [OWASP CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) — Synchronizer Token Pattern の標準的な実装パターン

### Tertiary (LOW confidence)

- WebSearch のみ: hono-sessions v0.8.1 の正確なバージョン番号（npm ページ直接確認を推奨）
- `session.touch()` の Cookie 有効期限更新挙動（Wave 0 で実機検証が必要）
- スライド延長カスタムロジック（`_extendAfter` パターン）— hono-sessions の内部構造への依存あり

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — Bun / Hono / Drizzle はすべて公式ドキュメントで確認済み、バージョン確認済み
- Architecture: HIGH — Hono best practices + Drizzle 公式パターンに準拠
- AUTH-07 (Cookie 属性): HIGH — hono-sessions cookieOptions で設定可能と確認済み
- AUTH-04 (expiry): MEDIUM — expireAfterSeconds 確認済み。スライド延長カスタムロジックは `session.touch()` 動作確認待ち
- AUTH-05 (CSRF Synchronizer Token): MEDIUM — カスタム実装パターンは OWASP 標準。hono-sessions との統合は未検証
- AUTH-06 (session regeneration): MEDIUM — rotateSessionKey() の言及確認済み。メソッドシグネチャは Wave 0 で要確認

**Research date:** 2026-03-12
**Valid until:** 2026-04-12（Hono は活発に更新中のため 30 日。hono-sessions の changelog を確認推奨）
