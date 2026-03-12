# Phase 1: Foundation & DB Setup - Research

**Researched:** 2026-03-12
**Domain:** Bun + Hono + Drizzle ORM + SQLite + Session Security + CSRF
**Confidence:** MEDIUM (core stack HIGH, session ID regeneration gap LOW)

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
| AUTH-04 | セッションに有効期限があり、操作中は自動延長される | hono-sessions の `expireAfterSeconds` + `autoExtendExpiration` で実装。スライド延長ロジックは残り半分（30分）を過ぎた時点でのみ延長するカスタム実装が必要 |
| AUTH-05 | CSRF対策が実装されている（state-changing requestを保護） | HonoビルトインのcsrfミドルウェアはOriginヘッダーベースで要件の「Synchronizer Token Pattern」を満たさない。セッションにCSRFトークンを格納するカスタムミドルウェアが必要 |
| AUTH-06 | ログイン成功時にセッションIDが再生成される（セッション固定攻撃防止） | hono-sessionsは明示的なregenerate APIを持たない（LOW信頼度）。手動でセッション削除→新規作成するワークアラウンドが必要な可能性が高い |
| AUTH-07 | セッションCookieにHttpOnly・Secure・SameSite属性が設定されている | hono-sessions の `cookieOptions` で `httpOnly: true`, `secure: true`, `sameSite: 'Lax'` を設定可能（HIGH信頼度） |
</phase_requirements>

---

## Summary

Phase 1はBun + Hono + Drizzle ORM + SQLiteのスタックで認証基盤を構築するフェーズ。コアスタック（Drizzle ORM、Bun SQLite、Hono CORS）は公式ドキュメントが充実しており信頼度が高い。セッション管理には`hono-sessions`（v0.8.1）を使用し、`BunSqliteStore`でSQLite永続化・`expireAfterSeconds`で1時間の有効期限・`autoExtendExpiration`で自動延長を実現できる。

最大のリスクは2点。第一に、ユーザーが要件とした「Synchronizer Token Pattern」のCSRF対策は、Honoビルトインミドルウェアがヘッダーベースのため対応しておらず、カスタムミドルウェアの実装が必要。第二に、セッション固定攻撃防止（ログイン時のセッションID再生成、AUTH-06）について`hono-sessions`に明示的なAPIが見当たらず、手動でセッションを削除→新規作成するワークアラウンドが必要な可能性がある。

なお、スライド延長ポリシー（「残り30分を切ったら延長」）は`autoExtendExpiration: true`のデフォルト動作（毎リクエスト延長）とは異なる。カスタムロジックでリクエスト毎にセッション残り時間を確認し、30分未満のときのみ`session.touch()`を呼ぶ実装が必要。

**Primary recommendation:** hono-sessions + BunSqliteStore をセッション基盤として使用し、CSRFトークン生成・検証はカスタムミドルウェアで実装、セッションID再生成はログイン処理内で手動実装する。

---

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| hono | 4.12.7 | APIフレームワーク | Bun native、Web Standards準拠、ゼロ依存 |
| drizzle-orm | 0.45.1 (stable) | ORM + スキーマ定義 | TypeScript native、bun:sqlite公式サポート |
| drizzle-kit | latest (dev) | マイグレーションCLI | drizzle-ormと公式ペア |
| hono-sessions | 0.8.1 | セッションミドルウェア | BunSqliteStore内蔵、Bun公式エコシステム |
| bun:sqlite | built-in | SQLiteドライバー | Bunランタイム組み込み、better-sqlite3の3-6倍高速 |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @types/bun | latest (dev) | Bun型定義 | TypeScript開発全般 |
| iron-webcrypto | (hono-sessionsに同梱) | セッション暗号化 | hono-sessionsが内部使用 |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| hono-sessions | hono-kv-session | hono-kv-sessionはregenerate対応が明示的だが、BunSqliteStoreがない |
| hono-sessions | 独自実装 | 信頼性コストが高い。スコープを超える |
| Hono csrf builtin | カスタムCSRFミドルウェア | 要件（Synchronizer Token）には後者が必須 |
| drizzle-orm stable | drizzle-orm@beta (v1.0.0-beta.2) | betaはAPIが変更中のため本プロジェクトはstableを使用 |

**Installation:**
```bash
# root (monorepo root)
bun init -y
# server workspace
mkdir -p server/src client
cd server && bun init -y
bun add hono hono-sessions drizzle-orm
bun add -d drizzle-kit @types/bun
```

---

## Architecture Patterns

### Recommended Project Structure

```
.                          # monorepo root
├── package.json           # workspaces: ["server", "client"]
├── bun.lock
├── server/
│   ├── package.json
│   ├── tsconfig.json
│   ├── drizzle.config.ts
│   ├── drizzle/           # generated migration files
│   ├── data/
│   │   └── app.db         # SQLite database (sessions + app data)
│   └── src/
│       ├── index.ts       # Bun.serve entry point
│       ├── app.ts         # Hono app + middleware registration
│       ├── db/
│       │   ├── client.ts  # bun:sqlite + Drizzle instance
│       │   └── schema.ts  # Drizzle table definitions
│       ├── middleware/
│       │   ├── csrf.ts    # Synchronizer Token middleware
│       │   └── session.ts # session configuration
│       ├── routes/
│       │   └── index.ts   # route aggregator
│       ├── services/      # ビジネスロジック層
│       └── repositories/  # DB操作層
└── client/
    ├── package.json
    └── ...                # Vite + React (Phase 4)
```

### Pattern 1: Bun SQLite + Drizzle 初期化

**What:** WALモード有効化後にDrizzleインスタンスを生成し、アプリ全体で共有する
**When to use:** サーバー起動時に一度だけ実行

```typescript
// Source: https://orm.drizzle.team/docs/connect-bun-sqlite
// server/src/db/client.ts
import { drizzle } from 'drizzle-orm/bun-sqlite';
import { Database } from 'bun:sqlite';
import * as schema from './schema';

const sqlite = new Database('./data/app.db', { create: true });

// WALモード + パフォーマンスpragma（Claude's Discretion: WAL詳細）
sqlite.run('PRAGMA journal_mode = WAL;');
sqlite.run('PRAGMA synchronous = NORMAL;');
sqlite.run('PRAGMA foreign_keys = ON;');

export const db = drizzle({ client: sqlite, schema });
export { sqlite };
```

### Pattern 2: Drizzle スキーマ定義（SQLite）

**What:** 型安全なスキーマをTypeScriptで定義し、drizzle-kitでマイグレーション生成
**When to use:** すべてのテーブル定義

```typescript
// Source: https://orm.drizzle.team/docs/connect-bun-sqlite
// server/src/db/schema.ts
import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  username: text('username').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
});

export const categories = sqliteTable('categories', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id').notNull().references(() => users.id),
  name: text('name').notNull(),
  color: text('color'),   // #RRGGBB形式
  icon: text('icon'),     // アイコン識別子
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});

export const todos = sqliteTable('todos', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id').notNull().references(() => users.id),
  categoryId: integer('category_id').references(() => categories.id),
  title: text('title').notNull(),
  description: text('description'),
  dueAt: integer('due_at', { mode: 'timestamp' }),
  priority: text('priority', { enum: ['low', 'medium', 'high'] }).notNull().default('medium'),
  completed: integer('completed', { mode: 'boolean' }).notNull().default(false),
  completedAt: integer('completed_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
});
```

### Pattern 3: hono-sessions + BunSqliteStore 設定

**What:** SQLite永続セッション・1時間有効期限・Cookie属性を設定する
**When to use:** Honoアプリのセットアップ時

```typescript
// Source: https://github.com/jcs224/hono_sessions (README)
// server/src/middleware/session.ts
import { sessionMiddleware, CookieStore, Session } from 'hono-sessions';
import { BunSqliteStore } from 'hono-sessions/bun-sqlite-store';
import { sqlite } from '../db/client';

const store = new BunSqliteStore(sqlite);

export const sessionConfig = sessionMiddleware({
  store,
  encryptionKey: process.env.SESSION_ENCRYPTION_KEY!, // 32文字以上
  expireAfterSeconds: 3600, // 1時間
  autoExtendExpiration: false, // 手動でスライド延長ロジックを制御する
  cookieOptions: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'Lax',
    path: '/',
  },
});
```

**注意:** `autoExtendExpiration: false`にし、後述のスライド延長ミドルウェアで「残り30分未満」条件を確認する。

### Pattern 4: スライド延長ロジック

**What:** 残り半分（30分）を切った時点でのみセッションを延長する
**When to use:** すべての認証済みリクエストに適用

```typescript
// server/src/middleware/session.ts （スライド延長部分）
// ※ hono-sessionsのセッション内部データ構造に依存するため検証が必要（LOW信頼度）
export const slidingSessionMiddleware = createMiddleware(async (c, next) => {
  await next();
  const session = c.get('session');
  if (!session) return;

  const userId = session.get('userId');
  if (!userId) return; // 未認証リクエストはスキップ

  // セッション内に次回延長タイムスタンプを保存する方式
  const extendAfter = session.get('extendAfter') as number | undefined;
  const now = Date.now();
  if (!extendAfter || now >= extendAfter) {
    // 30分後を次回延長タイミングとして設定
    session.set('extendAfter', now + 30 * 60 * 1000);
    session.touch(); // 有効期限を1時間リセット
  }
});
```

### Pattern 5: CSRFトークン（Synchronizer Token Pattern）カスタムミドルウェア

**What:** セッションにCSRFトークンを格納し、state-changingリクエストで検証する
**When to use:** POST/PUT/PATCH/DELETEすべてに適用

```typescript
// server/src/middleware/csrf.ts
import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';

const UNSAFE_METHODS = ['POST', 'PUT', 'PATCH', 'DELETE'];

export const csrfMiddleware = createMiddleware(async (c, next) => {
  const session = c.get('session');
  if (!session) return next();

  // CSRFトークンがセッションになければ生成
  if (!session.get('csrfToken')) {
    const token = crypto.randomUUID();
    session.set('csrfToken', token);
  }

  // state-changingリクエストのみ検証
  if (UNSAFE_METHODS.includes(c.req.method)) {
    const requestToken =
      c.req.header('X-CSRF-Token') ?? (await c.req.parseBody())['_csrf'];
    const sessionToken = session.get('csrfToken');

    if (!requestToken || requestToken !== sessionToken) {
      throw new HTTPException(403, { message: 'Invalid CSRF token' });
    }
  }

  return next();
});

// CSRFトークンをクライアントに返すヘルパー
export const getCsrfToken = (c: any) => c.get('session').get('csrfToken');
```

### Pattern 6: セッションID再生成（セッション固定攻撃防止）

**What:** ログイン成功時に旧セッションを削除し新しいセッションIDを発行する
**When to use:** ログイン認証成功後、ユーザーIDをセッションに書き込む前

```typescript
// server/src/services/auth.service.ts (ログイン処理内)
// 注意: hono-sessionsのregenerate APIは未確認のため、以下は推奨ワークアラウンド（LOW信頼度）
// 実装前にhono-sessions v0.8.1のAPIを必ず確認すること

// アプローチ: 既存セッションデータをクリアして新しいセッションとして扱う
// hono-sessionsに session.deleteSession() または session.regenerate() が存在する場合はそれを使用
// 存在しない場合:
async function regenerateSession(session: any, store: BunSqliteStore, userId: number) {
  // 1. セッションの全データを削除
  const keys = Object.keys(session._data || {});
  keys.forEach(k => session.forget(k));

  // 2. 新しいCSRFトークンを生成（古いトークンを無効化）
  session.set('csrfToken', crypto.randomUUID());

  // 3. ユーザーIDを設定（これが「新セッション」の開始）
  session.set('userId', userId);
  session.set('loginAt', Date.now());
}
```

**重要:** この実装はhono-sessionsの内部APIに依存する可能性がある。Wave 0でhono-sessions v0.8.1のソースを確認し、`deleteSession()`や`regenerate()`が存在する場合はそちらを使用すること。

### Pattern 7: Hono CORS設定（別オリジン構成）

**What:** フロントエンド(Vite)とバックエンド(Hono)が別ポートで動作する際のCORS設定
**When to use:** app.ts のミドルウェア設定

```typescript
// Source: https://hono.dev/docs/middleware/builtin/cors
// server/src/app.ts
import { Hono } from 'hono';
import { cors } from 'hono/cors';

const app = new Hono();

app.use('/api/*', cors({
  origin: process.env.NODE_ENV === 'production'
    ? process.env.FRONTEND_URL!            // 本番: 明示的なオリジン
    : ['http://localhost:5173'],           // 開発: Viteデフォルトポート（Claude's Discretion: 具体的なオリジン）
  allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'X-CSRF-Token'],
  credentials: true, // Cookie送受信に必須
  maxAge: 3600,
}));
```

### Anti-Patterns to Avoid

- **`autoExtendExpiration: true`のデフォルト使用:** 毎リクエスト延長になりスライドポリシー（残り30分）を実装できない。必ず`false`にして手動制御する。
- **CookieStoreの使用:** サーバーサイドステートがないためセッションID再生成が機能しない。BunSqliteStoreを使用すること。
- **HonoビルトインCSRFミドルウェア:** Originヘッダーベースでありユーザーが要求するSynchronizer Token Patternではない。カスタム実装が必要。
- **セッション暗号化キーのハードコード:** `SESSION_ENCRYPTION_KEY`は必ず環境変数で管理。最低32文字。
- **WALモードなしのSQLite:** 書き込み中に読み込みがブロックされる。必ずWALモードを有効化する。
- **sessions テーブルを別ファイルにする:** 決定通り同一のSQLiteファイルに格納すること。

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| セッションの暗号化・署名 | 独自暗号化 | hono-sessions (iron-webcrypto) | タイミング攻撃・鍵管理の複雑さ |
| DBマイグレーション管理 | 独自マイグレーションスクリプト | drizzle-kit generate/migrate | スキーマdiff計算・競合検出 |
| CSRFトークン生成 | Math.random() | crypto.randomUUID() | 暗号論的擬似乱数が必要 |
| タイムスタンプ管理 | Date.now()の直接格納 | Drizzleの`{ mode: 'timestamp' }` | タイムゾーンバグ（UTC+Nで3時間ずれる等）を防ぐ |
| パスワードハッシュ（Phase 2） | SHA-256等 | Bun.password.hash() (bcrypt) | ストレッチング、ソルト自動管理 |

**Key insight:** セキュリティ関連のコードは「シンプルに見えて複雑」な実装が多い。既存ライブラリの使用が望ましい。

---

## Common Pitfalls

### Pitfall 1: セッションスライド延長の誤実装

**What goes wrong:** `autoExtendExpiration: true`をそのまま使うと、毎リクエストで1時間にリセットされ「残り30分で延長」ポリシーが実現できない。
**Why it happens:** ライブラリのデフォルト動作とユーザー要件が異なる。
**How to avoid:** `autoExtendExpiration: false`にして、セッション内に`extendAfter`タイムスタンプを保存し、手動で`session.touch()`を呼ぶ。
**Warning signs:** テスト中にセッションが毎リクエストで延長されている場合。

### Pitfall 2: CSRFトークン検証バイパス

**What goes wrong:** Content-TypeヘッダーなしのリクエストでHonoビルトインCSRFが回避される（CVE-2024-48913）。
**Why it happens:** HonoビルトインCSRFはContent-TypeとOriginヘッダーの組み合わせで判断するため、ヘッダーなしリクエストに脆弱。
**How to avoid:** カスタムSynchronizer Token Pattern（セッションにトークン格納 + リクエストヘッダーで検証）を使用する。
**Warning signs:** curlで`-H "Content-Type:" `なしのPOSTが通過する場合。

### Pitfall 3: SameSite=Strict では別オリジンCookieが送信されない

**What goes wrong:** フロントエンドとAPIが別ポート（別オリジン）の場合、`SameSite=Strict`だとフロントエンドからCookieが送信されない。
**Why it happens:** Strictは同一サイトリクエストのみCookieを送る。`localhost:5173`から`localhost:3000`は別オリジン扱い。
**How to avoid:** `SameSite=Lax`を使用する（ユーザーの決定通り）。
**Warning signs:** ログイン後のAPIリクエストで`401 Unauthorized`が返り続ける場合。

### Pitfall 4: セッション暗号化キーが短すぎる / 未設定

**What goes wrong:** `encryptionKey`が32文字未満 or 未設定だとhono-sessionsが起動時エラーまたはセキュリティ低下。
**Why it happens:** iron-webcryptoが要求する最低鍵長を満たさない。
**How to avoid:** `openssl rand -base64 32`等で生成した64文字以上のランダム文字列を`.env`に設定。
**Warning signs:** サーバー起動時のエラーメッセージ。

### Pitfall 5: タイムゾーンによるセッション有効期限バグ

**What goes wrong:** UTCを明示しないとタイムゾーンオフセット分ずれてセッション有効期限が誤動作する（UTC+9環境では9時間ずれる可能性）。
**Why it happens:** `new Date().getTime()`はUTCだが、比較ロジックで文字列変換を挟むと環境依存になる。
**How to avoid:** `Date.now()`（UTCミリ秒）のみを使用し、文字列への変換を避ける。Drizzleの`{ mode: 'timestamp' }`は`Date`オブジェクトで扱いUTCが保証される。
**Warning signs:** セッションが予想より早く/遅く切れる場合。

### Pitfall 6: hono-sessionsのセッションID再生成API未確認

**What goes wrong:** `hono-sessions v0.8.1`に明示的な`regenerate()`が存在しない場合、ログイン時のセッション固定攻撃防止（AUTH-06）が正しく実装できない。
**Why it happens:** 公式ドキュメントでregenerate APIの確認ができていない（LOW信頼度）。
**How to avoid:** Wave 0でhono-sessions v0.8.1のソースコード（`node_modules/hono-sessions`）を確認し、APIが存在するかチェックする。存在しない場合は手動でセッションデータクリア + 新規セッション作成を実装する。
**Warning signs:** ログイン前のセッションIDとログイン後のセッションIDが同じ場合（curlのSet-Cookieヘッダーで確認）。

---

## Code Examples

Verified patterns from official sources:

### drizzle.config.ts（マイグレーション設定）

```typescript
// Source: https://orm.drizzle.team/docs/connect-bun-sqlite
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'sqlite',
  schema: './src/db/schema.ts',
  out: './drizzle',
  dbCredentials: {
    url: './data/app.db',
  },
});
```

```bash
# マイグレーション生成（スキーマ変更後）
bunx drizzle-kit generate

# マイグレーション実行
bunx drizzle-kit migrate
```

### Honoアプリ エントリーポイント

```typescript
// Source: https://hono.dev/docs/ (構成パターン)
// server/src/index.ts
import app from './app';

const server = Bun.serve({
  port: process.env.PORT ?? 3000,
  fetch: app.fetch,
});

console.log(`Server running on port ${server.port}`);
```

### Hono CORS + Session ミドルウェア登録順序

```typescript
// server/src/app.ts
// 重要: CORSはセッションより先に登録すること（preflight対応）
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { sessionConfig } from './middleware/session';
import { csrfMiddleware } from './middleware/csrf';

const app = new Hono();

// 1. CORS（最初に登録 - preflightリクエスト対応）
app.use('/api/*', cors({ ... }));

// 2. セッション
app.use('/api/*', sessionConfig);

// 3. CSRF（セッションの後に登録 - セッションからトークンを読むため）
app.use('/api/*', csrfMiddleware);

export default app;
```

### Bun workspaces 設定

```json
// package.json (monorepo root)
// Source: https://bun.com/docs/pm/workspaces
{
  "name": "todo-app",
  "workspaces": ["server", "client"],
  "scripts": {
    "dev:server": "cd server && bun run dev",
    "dev:client": "cd client && bun run dev"
  }
}
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| better-sqlite3 + Node.js | bun:sqlite (built-in) | Bun 1.0 (2023) | 3-6x高速、インストール不要 |
| express + express-session | Hono + hono-sessions | 2023-2024 | Web Standards準拠、Edge対応 |
| drizzle-kit v2 | drizzle-kit v3 (移行中) | 2024 | migrationフォルダ構造変更 |
| drizzle-orm@stable (0.x) | drizzle-orm@beta (v1.0.0-beta.2) | 2025-02 | betaは本プロジェクトでは使用しない |

**Deprecated/outdated:**
- `drizzle-kit push`: 本番環境での直接スキーマ変更 — 学習環境でもgenerate/migrateフローを使うこと（決定事項）
- Hono built-in csrf middleware for Synchronizer Token Pattern: ヘッダーベースのため要件不適合

---

## Open Questions

1. **hono-sessions v0.8.1 の session regenerate API**
   - What we know: セッション固定攻撃防止にはログイン時のセッションID再生成が必要（AUTH-06）
   - What's unclear: `hono-sessions`に`regenerate()`または等価のAPIが存在するか確認できていない
   - Recommendation: Wave 0のタスクとしてインストール後に`node_modules/hono-sessions`のソースを確認。存在しない場合は手動クリア方式を採用する。

2. **スライド延長の実装詳細**
   - What we know: `autoExtendExpiration: true`は毎リクエスト延長（要件と不一致）、`touch()`で手動延長可能
   - What's unclear: hono-sessionsがセッションの残り有効期限を内部から取得するAPIを持つか
   - Recommendation: セッション内に`extendAfter`タイムスタンプを自前で保存し、それを基準に延長判断する。

3. **BunSqliteStore と Drizzle db の SQLite インスタンス共有**
   - What we know: BunSqliteStoreは`bun:sqlite`の`Database`インスタンスを受け取る。Drizzleも同じインスタンスを使える。
   - What's unclear: 同一インスタンスを共有した場合のWAL設定との相互作用
   - Recommendation: 1つの`Database`インスタンスを`db/client.ts`で作成し、BunSqliteStoreとDrizzleの両方に渡す方式を採用。

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Bun built-in test runner (bun:test) |
| Config file | none — see Wave 0 |
| Quick run command | `cd server && bun test --timeout 5000` |
| Full suite command | `cd server && bun test` |

**Note:** Bunにはテストランナーが組み込まれているため追加インストール不要。`import { test, expect, describe, beforeEach } from 'bun:test'`で使用可能。

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| AUTH-04 | 1時間でセッション期限切れ | unit | `bun test tests/session.test.ts` | Wave 0 |
| AUTH-04 | 残り30分で自動延長される | unit | `bun test tests/session.test.ts` | Wave 0 |
| AUTH-05 | POST/PUT/PATCH/DELETEにCSRFトークンが必要 | integration | `bun test tests/csrf.test.ts` | Wave 0 |
| AUTH-05 | GET/HEADはCSRFトークン不要 | integration | `bun test tests/csrf.test.ts` | Wave 0 |
| AUTH-06 | ログイン前後でセッションIDが変わる | integration | `bun test tests/auth-security.test.ts` | Wave 0 |
| AUTH-07 | レスポンスにSet-Cookie: HttpOnly; Secure; SameSite=Lax | integration | `bun test tests/cookie-attrs.test.ts` | Wave 0 |

**Note:** AUTH-06はcurlでの確認が成功基準に含まれるため、integrationテスト + 手動curlコマンドの両方で検証する。

### Sampling Rate

- **Per task commit:** `cd server && bun test --timeout 5000`
- **Per wave merge:** `cd server && bun test`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps

- [ ] `server/tests/session.test.ts` — AUTH-04カバー（有効期限・スライド延長）
- [ ] `server/tests/csrf.test.ts` — AUTH-05カバー（CSRFトークン検証）
- [ ] `server/tests/auth-security.test.ts` — AUTH-06カバー（セッションID再生成）
- [ ] `server/tests/cookie-attrs.test.ts` — AUTH-07カバー（Cookie属性）
- [ ] `server/tests/helpers/db.ts` — テスト用インメモリSQLite設定（`:memory:`使用）

---

## Sources

### Primary (HIGH confidence)

- `https://orm.drizzle.team/docs/connect-bun-sqlite` — Drizzle + bun:sqlite セットアップ、スキーマ定義、マイグレーション設定
- `https://bun.com/docs/runtime/sqlite` — WALモード設定、PRAGMA実行、Databaseコンストラクタオプション
- `https://hono.dev/docs/middleware/builtin/cors` — CORS設定オプション全項目、credentials設定
- `https://hono.dev/docs/middleware/builtin/csrf` — Honoビルトインcsrfの動作（Originヘッダーベース）と制限事項

### Secondary (MEDIUM confidence)

- `https://github.com/jcs224/hono_sessions` — BunSqliteStore使用法、sessionMiddlewareオプション（expireAfterSeconds, autoExtendExpiration, cookieOptions）、touch()メソッド
- `https://bun.com/docs/pm/workspaces` — Bunワークスペース設定構文
- `https://github.com/stevedylandev/bhvr` — Bun + Hono + Vite モノレポ構造の実装例
- `https://github.com/honojs/hono/security/advisories/GHSA-rpfr-3m35-5vx5` — HonoビルトインCSRFのバイパス脆弱性（CVE-2024-48913）

### Tertiary (LOW confidence)

- hono-sessions v0.8.1 の `regenerate()` API: 複数の非公式ソースで言及されるが、公式ドキュメントで確認できていない。Wave 0でソース確認が必要。
- スライド延長カスタムロジック（`extendAfter`パターン）: hono-sessionsの内部構造への依存あり。実装前に検証が必要。

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — 全ライブラリが公式ドキュメントで確認済み、バージョン確認済み
- Architecture: HIGH — 公式パターンとモノレポ実例に基づく
- Session cookie attrs (AUTH-07): HIGH — hono-sessions cookieOptionsで設定可能と確認
- Session expiry (AUTH-04): MEDIUM — expireAfterSeconds確認済み、スライド延長カスタムロジックは未検証
- CSRF Synchronizer Token (AUTH-05): MEDIUM — カスタム実装パターンは標準的、hono-sessionsとの統合は未検証
- Session regeneration (AUTH-06): LOW — hono-sessionsのregenerate APIが未確認

**Research date:** 2026-03-12
**Valid until:** 2026-04-12 (stable libraries; hono-sessions changelogを確認推奨)
