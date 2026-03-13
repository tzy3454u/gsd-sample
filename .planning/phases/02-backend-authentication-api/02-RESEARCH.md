# Phase 2: Backend Authentication API - Research

**Researched:** 2026-03-13
**Domain:** Hono authentication routes, password hashing, rate limiting, multi-session management
**Confidence:** HIGH (core stack verified via Bun runtime source, hono-sessions source code inspection)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**登録ルール**
- ユーザー名: 3-30文字、英数字・アンダースコア・ハイフン使用可、先頭は英字
- パスワード: 8文字以上、英字と数字をそれぞれ1文字以上含む
- ユーザー名重複時のエラー: 曖昧なメッセージ（「登録できませんでした」）— ユーザー名の存在を漏らさない
- バリデーションエラーはPhase 1で確定済みの形式: `{ error: { code: "VALIDATION_ERROR", message: "...", details: { field: ["message"] } } }`
- 登録成功後は自動ログイン（セッション発行 + regenerateSession()でセッション固定攻撃防止）

**セッション一覧の情報 (AUTH-08)**
- 各セッションに含める情報: セッションID、作成日時、最終アクセス日時
- User-Agent解析やIPアドレスは保存しない（学習目的にシンプルに保つ）
- 現在のセッションには `current: true` フラグを付与して区別する
- ユーザーが自分のセッションを誤って無効化しないよう、UIで区別できる情報を提供

**ログインセキュリティ**
- IPベースのレート制限: N回/分の制限（具体的な値はClaudeの裁量）
- アカウントロックは実装しない（レート制限で十分）
- 同時セッション数の上限: 5セッション。超過時は最古のセッションを自動無効化
- ログイン成功時は既存の `regenerateSession()` を使用してセッションID再生成

**APIルート設計**
- `POST /api/v1/auth/register` — ユーザー登録
- `POST /api/v1/auth/login` — ログイン
- `POST /api/v1/auth/logout` — ログアウト（現在のセッションのみ無効化）
- `GET /api/v1/auth/sessions` — アクティブセッション一覧
- `POST /api/v1/auth/sessions/:id/revoke` — 特定セッション無効化
- `GET /api/v1/auth/me` — 現在のユーザー情報
- ログアウトは現在のセッションのみ無効化（全セッション一括無効化は提供しない）
- ログイン失敗時のエラーメッセージはPhase 1で確定済み: 「ユーザーが見つかりません」「パスワードが違います」

### Claude's Discretion
- パスワードハッシュアルゴリズムの選択（bcrypt, argon2等）
- レート制限の具体的な閾値（回数/時間枠）
- セッション一覧のレスポンスJSONの詳細な構造
- /auth/meで返すユーザー情報のフィールド

### Deferred Ideas (OUT OF SCOPE)
なし — 議論はフェーズスコープ内に留まりました
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| AUTH-01 | ユーザーがユーザー名とパスワードでアカウントを作成できる | Bun.password.hash() (argon2id)、zValidator でバリデーション、Drizzle usersテーブルへinsert |
| AUTH-02 | ユーザーがログインし、セッションが発行される | Bun.password.verify()、hono-sessionsセッション確立、regenerateSession()でセッションID再生成 |
| AUTH-03 | ユーザーがどのページからでもログアウトできる | session.deleteSession()でBunSqliteStoreから削除、session.deleteSession()呼び出しパターン確認 |
| AUTH-08 | ユーザーがアクティブなセッション一覧を確認できる | BunSqliteStore sessions テーブル(id TEXT, data TEXT)を直接クエリ、data JSONをパース |
| AUTH-09 | ユーザーが特定のセッションを無効化できる | sqlite.query("DELETE FROM sessions WHERE id = $id").run()で直接削除 |
</phase_requirements>

## Summary

Phase 2はPhase 1で確立したセッション・CSRF・Cookie基盤の上に認証APIエンドポイントを実装する。スタックは既に確定しており（Hono + hono-sessions + Drizzle + SQLite + Bun）、新規依存ライブラリは`hono-rate-limiter`のみ追加する。

パスワードハッシュは**Bun.password（argon2id）**を使用する。外部ライブラリ不要でBunランタイムに組み込まれており、OWASP推奨のArgon2idアルゴリズムを使用できる。レート制限は`hono-rate-limiter`パッケージで実装し、ログインエンドポイントにのみ適用する。

最も設計上の注意が必要なのはマルチセッション管理（AUTH-08/AUTH-09）である。`hono-sessions`のBunSqliteStoreはsessionsテーブルを`id TEXT, data TEXT`の2カラムで管理するため、ユーザーIDによるセッション検索は`data`カラムのJSONをフルスキャンで検索するか、セッションデータにuserIdを含め`LIKE`クエリで抽出する設計が必要。どちらのアプローチも実装可能だが、学習目的でデータ量が少ない前提のもとフルスキャンでも許容範囲内と判断する。

**Primary recommendation:** Bun.password(argon2id) + hono-rate-limiter + BunSqliteStore直接クエリによるマルチセッション管理

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Bun.password (built-in) | Bun 1.x | argon2id パスワードハッシュ/検証 | 外部依存ゼロ、OWASP推奨argon2id、自動ワーカースレッド実行 |
| hono-sessions | 0.8.1 | セッション管理（既存） | Phase 1で確定済み |
| @hono/zod-validator | 0.7.6 | リクエストボディバリデーション（既存） | Phase 1で確定済み |
| zod | 4.3.6 | スキーマ定義（既存） | Phase 1で確定済み |
| drizzle-orm | 0.45.1 | DB操作（既存） | Phase 1で確定済み |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| hono-rate-limiter | latest | IPベースレート制限 | ログインエンドポイントのみに適用 |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Bun.password (argon2id) | bcrypt (外部ライブラリ) | argon2idはOWASP推奨・GPU攻撃耐性高いが、bcryptは歴史が長く安定。学習目的ではBun組み込みを使うのが最適 |
| hono-rate-limiter | カスタムMap実装 | hono-rate-limiterは設定が簡単。カスタムMap実装はシングルプロセス前提で同等機能を提供できるが車輪の再発明 |

**Installation:**
```bash
bun add hono-rate-limiter
```

## Architecture Patterns

### Recommended Project Structure
```
server/src/
├── routes/
│   ├── index.ts          # 既存: /health, /csrf-token
│   └── auth.ts           # 新規: 認証ルート全体
├── services/
│   └── auth.service.ts   # 新規: ビジネスロジック（パスワード検証、セッション管理）
├── repositories/
│   └── user.repository.ts  # 新規: DBアクセス（users テーブル CRUD）
│   └── session.repository.ts  # 新規: sessions テーブル直接クエリ
├── middleware/
│   ├── auth.ts           # 新規: 認証必須ミドルウェア（userId未設定で401）
│   └── rate-limit.ts     # 新規: ログイン用レート制限ミドルウェア
├── helpers/
│   └── session-regenerate.ts  # 既存: ログイン成功時のセッション再生成
└── db/
    ├── schema.ts         # 既存: users/todos/categories テーブル定義
    └── client.ts         # 既存: Drizzle + SQLite クライアント
```

### Pattern 1: Zod バリデーション + カスタムエラーハンドラー
**What:** zValidatorのフックでプロジェクト共通エラー形式を返す
**When to use:** すべてのPOSTエンドポイントのボディバリデーション
**Example:**
```typescript
// Source: @hono/zod-validator official docs
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';

const registerSchema = z.object({
  username: z.string()
    .min(3).max(30)
    .regex(/^[a-zA-Z][a-zA-Z0-9_-]*$/, 'ユーザー名は英字で始まり、英数字・_・-のみ使用可能'),
  password: z.string()
    .min(8)
    .regex(/[a-zA-Z]/, '英字を1文字以上含む必要があります')
    .regex(/[0-9]/, '数字を1文字以上含む必要があります'),
});

routes.post(
  '/register',
  zValidator('json', registerSchema, (result, c) => {
    if (!result.success) {
      const details: Record<string, string[]> = {};
      for (const issue of result.error.issues) {
        const field = issue.path[0] as string;
        if (!details[field]) details[field] = [];
        details[field].push(issue.message);
      }
      return c.json({
        error: { code: 'VALIDATION_ERROR', message: 'バリデーションエラー', details }
      }, 400);
    }
  }),
  async (c) => { /* handler */ }
);
```

### Pattern 2: Bun.password によるパスワードハッシュ
**What:** Bun組み込みAPIでArgon2idハッシュを生成/検証
**When to use:** 登録時（hash）、ログイン時（verify）
**Example:**
```typescript
// Source: https://bun.com/docs/guides/util/hash-a-password
// 登録時
const hash = await Bun.password.hash(password);
// → argon2id がデフォルト。memoryCost/timeCost はデフォルト値で十分

// ログイン時
const isMatch = await Bun.password.verify(password, storedHash);
// → ハッシュにアルゴリズム情報が埋め込まれているため、アルゴリズム指定不要
```

### Pattern 3: hono-rate-limiter でIPベースレート制限
**What:** ログインエンドポイントに対してIP単位でリクエスト数を制限
**When to use:** POST /api/v1/auth/login にのみ適用
**Example:**
```typescript
// Source: https://github.com/rhinobase/hono-rate-limiter
import { rateLimiter } from 'hono-rate-limiter';
import { getConnInfo } from 'hono/bun';

export const loginRateLimiter = rateLimiter({
  windowMs: 60 * 1000,   // 1分
  limit: 10,             // 1分あたり10回まで（推奨閾値）
  standardHeaders: 'draft-6',
  keyGenerator: (c) => {
    try {
      const info = getConnInfo(c);
      return info.remote.address ?? 'unknown';
    } catch {
      return 'unknown';
    }
  },
  message: (c) => c.json({
    error: { code: 'RATE_LIMITED', message: 'リクエストが多すぎます。しばらくお待ちください' }
  }, 429),
});
```

### Pattern 4: マルチセッション管理（BunSqliteStore直接クエリ）
**What:** hono-sessionsが管理するsessionsテーブルを直接クエリしてユーザーのセッション一覧を取得
**When to use:** GET /sessions（一覧）、POST /sessions/:id/revoke（無効化）

**重要な発見:** BunSqliteStoreのsessionsテーブルスキーマは次の通り（ソースコード確認済み）:
```sql
CREATE TABLE IF NOT EXISTS sessions (
  id   TEXT PRIMARY KEY,
  data TEXT   -- JSON文字列: { userId, csrfToken, _extendAfter, ... }
)
```

**セッション一覧取得アプローチ:**
```typescript
// Source: BunSqliteStore ソースコード検査 (/c/Users/tzy34/.bun/install/cache/hono-sessions@0.8.1@@@1)
import { sqlite } from '../db/client'; // 共有SQLiteインスタンス

// ユーザーの全セッション取得（フルスキャン - 学習目的で許容）
function getUserSessions(userId: number): SessionRecord[] {
  const rows = sqlite.query<{id: string, data: string}, []>(
    'SELECT id, data FROM sessions'
  ).all();

  return rows
    .map(row => ({ id: row.id, ...JSON.parse(row.data) }))
    .filter(session => session.userId === userId);
}

// 特定セッション削除
function deleteSession(sessionId: string): void {
  sqlite.query('DELETE FROM sessions WHERE id = $id').run({ $id: sessionId });
}
```

**セッションデータ内のメタデータ保存:** セッションに作成日時・最終アクセス日時を保存するには、ログイン時に `session.set('createdAt', Date.now())` をセットする。`_extendAfter` は最終アクセスタイムスタンプとして流用可能（= _extendAfter - 30分 ≒ 最終延長時刻）。シンプルにするため `lastAccessedAt` を別途セット。

### Pattern 5: 認証ミドルウェア（Phase 3以降で再利用）
**What:** セッションにuserIdがなければ401を返すミドルウェア
**When to use:** 認証が必要なエンドポイント（/sessions, /me, /logout等）
**Example:**
```typescript
import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';

export const requireAuth = createMiddleware(async (c, next) => {
  const session = c.get('session');
  const userId = session.get('userId') as number | undefined;
  if (!userId) {
    throw new HTTPException(401, {
      res: new Response(
        JSON.stringify({ error: { code: 'UNAUTHORIZED', message: '認証が必要です' } }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      ),
    });
  }
  c.set('userId', userId); // 下流ハンドラーで利用可能にする
  return next();
});
```

### Pattern 6: 同時セッション数上限（5セッション超過時に最古削除）
**What:** ログイン成功後、同一ユーザーのセッション数が5を超えたら最古を削除
**When to use:** POST /login の regenerateSession() 呼び出し後
**Example:**
```typescript
function enforceSessionLimit(userId: number, currentSessionId: string, limit = 5): void {
  const userSessions = getUserSessions(userId)
    .sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));

  // 現在のセッションを除いた古いセッションを削除
  const toDelete = userSessions
    .filter(s => s.id !== currentSessionId)
    .slice(0, Math.max(0, userSessions.length - limit));

  for (const s of toDelete) {
    deleteSession(s.id);
  }
}
```

### Anti-Patterns to Avoid
- **セッションIDをURLパラメータに含める:** セッションIDがURLに露出するとRefererヘッダーでリークする。`POST /sessions/:id/revoke` のIDはセッションIDではなく opaque な識別子として扱い、所有者確認を必ず行う
- **ユーザー名重複チェックとユーザー名存在確認を別エラーメッセージで返す:** ユーザー名の存在が推測可能になるためCONTEXT.mdで「曖昧なメッセージ」と確定済み
- **BunSqliteStore.deleteSession() をimportして呼ぶ:** BunSqliteStoreはpublicメソッドを提供しているが、hono-sessionsの内部APIなので直接インポートより共有sqliteインスタンスへのクエリの方が安定
- **他ユーザーのセッションを削除できてしまう:** revoke前に必ずセッションの所有者確認（data.userId === currentUserId）を行う

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| パスワードハッシュ | sha256/md5カスタム実装 | Bun.password（argon2id） | ソルト管理・反復コスト・GPU耐性など多くの落とし穴 |
| レート制限 | Map+setIntervalカスタム実装 | hono-rate-limiter | ウィンドウ境界・競合状態・メモリリークなど多数のエッジケース |
| リクエストバリデーション | 手動if/typeof チェック | zod + @hono/zod-validator | 型推論・詳細エラーメッセージ・ネスト構造対応が自動 |

**Key insight:** パスワードハッシュは特に「知らない落とし穴が多い」ドメイン。Bun組み込みAPIを使えば外部依存ゼロで安全なargon2idが使える。

## Common Pitfalls

### Pitfall 1: セッションIDによるリボーク時の所有者未確認
**What goes wrong:** `POST /sessions/:id/revoke` でIDを受け取って無条件に削除すると、任意のユーザーのセッションを削除できる（IDOR脆弱性）
**Why it happens:** SQLiteの `DELETE WHERE id = $id` はユーザーフィルターなしで全削除する
**How to avoid:** 削除前に `getUserSessions(currentUserId)` でフィルターし、対象セッションが本人のものか確認する
**Warning signs:** テストで別ユーザーのセッションIDを指定してrevokeが200を返す

### Pitfall 2: regenerateSession() 後のセッションIDが旧IDのまま
**What goes wrong:** `c.set("session_key_rotation", true)` はレスポンス返却後に実行されるため、同一リクエスト内でセッションIDを読み取っても旧IDが返る
**Why it happens:** hono-sessionsのsession_key_rotationはミドルウェアのafter-responseフックで処理
**How to avoid:** ログイン成功レスポンスにセッションIDを含める必要がある場合は、Set-CookieヘッダーをクライアントがキャプチャするのでAPI側では含めない（レスポンスボディにはセッションIDを返さない）
**Warning signs:** ログイン後に古いCookieでリクエストが通る

### Pitfall 3: BunSqliteStoreのデータ取得でsqliteクライアントが未共有
**What goes wrong:** `new Database('app.db')` を別途開くとWALモードでも書き込みロック競合が発生する
**Why it happens:** Phase 1でBunSqliteStoreはDrizzleと同一sqliteインスタンスを共有（確定済み）
**How to avoid:** `server/src/db/client.ts` からimportした同一 `sqlite` インスタンスを使ってsessionsテーブルをクエリする
**Warning signs:** "database is locked" エラー

### Pitfall 4: hono-rate-limiterのkeyGeneratorでgetConnInfoが例外を投げる
**What goes wrong:** テスト環境（`app.fetch(new Request(...))`）ではgetConnInfoが接続情報を取得できず例外が発生する
**Why it happens:** `hono/bun` のgetConnInfoはBunのHTTPサーバーコンテキストが必要
**How to avoid:** try/catchでラップしてフォールバック値（'unknown'）を返す。テストではレート制限ミドルウェアをモックするか、keyGeneratorをDI可能にする
**Warning signs:** テストでUnhandled error: Cannot read properties of undefined

### Pitfall 5: Zod v4 と @hono/zod-validator の互換性
**What goes wrong:** zod 4.x系はいくつかのAPIが変更されており、issuesの構造が異なる場合がある
**Why it happens:** package.jsonではzod@4.3.6、@hono/zod-validator@0.7.6が使用されている。コミュニティで互換性問題が報告されている（GitHub issue #2304）
**How to avoid:** result.error.issuesのパースはzod 4のZodIssue型に合わせる。issue.pathは配列なので`issue.path[0]`でフィールド名を取得
**Warning signs:** バリデーション失敗時に details フィールドが空オブジェクトになる

## Code Examples

Verified patterns from official sources:

### POST /auth/register — 登録フロー全体
```typescript
// 参照: Phase 1確定パターン + Bun.password公式ドキュメント
routes.post('/register', zValidator('json', registerSchema, validationErrorHandler), async (c) => {
  const { username, password } = c.req.valid('json');
  const session = c.get('session');

  // 1. パスワードハッシュ（argon2id、外部ライブラリ不要）
  const passwordHash = await Bun.password.hash(password);

  // 2. ユーザー作成（重複は曖昧エラー）
  try {
    const [user] = await db.insert(users).values({
      username,
      passwordHash,
      createdAt: new Date(),
      updatedAt: new Date(),
    }).returning();

    // 3. 自動ログイン（セッション固定攻撃防止）
    session.set('userId', user.id);
    session.set('createdAt', Date.now());
    session.set('lastAccessedAt', Date.now());
    regenerateSession(c, session);

    return c.json({ id: user.id, username: user.username }, 201);
  } catch (e) {
    // UNIQUE制約違反 → 曖昧メッセージ
    return c.json({ error: { code: 'REGISTRATION_FAILED', message: '登録できませんでした' } }, 400);
  }
});
```

### POST /auth/login — ログインフロー
```typescript
routes.post('/login', loginRateLimiter, zValidator('json', loginSchema, validationErrorHandler), async (c) => {
  const { username, password } = c.req.valid('json');
  const session = c.get('session');

  // 1. ユーザー検索
  const user = await userRepository.findByUsername(username);
  if (!user) {
    return c.json({ error: { code: 'AUTH_FAILED', message: 'ユーザーが見つかりません' } }, 401);
  }

  // 2. パスワード検証（Source: https://bun.com/docs/guides/util/hash-a-password）
  const isValid = await Bun.password.verify(password, user.passwordHash);
  if (!isValid) {
    return c.json({ error: { code: 'AUTH_FAILED', message: 'パスワードが違います' } }, 401);
  }

  // 3. セッション設定
  session.set('userId', user.id);
  session.set('createdAt', Date.now());
  session.set('lastAccessedAt', Date.now());

  // 4. セッション再生成（AUTH-06）
  regenerateSession(c, session);

  // 5. 同時セッション数上限チェック（ログイン後に旧セッションIDで検索）
  // 注意: session_key_rotationはレスポンス後に実行されるため、
  // 上限チェックは旧セッションデータで実行。次回リクエスト時に自動整理するか、
  // ログイン時点でsessions全体をuserIdでスキャンして削除する。

  return c.json({ id: user.id, username: user.username });
});
```

### GET /auth/sessions — セッション一覧
```typescript
// BunSqliteStore sessionsテーブルスキーマ: id TEXT, data TEXT
// Source: ソースコード直接検査 (hono-sessions@0.8.1 BunSqliteStore.js)
routes.get('/sessions', requireAuth, (c) => {
  const currentUserId = c.get('userId') as number;
  const currentSessionId = /* Cookieからセッション名で取得 */ '';

  const rows = sqlite.query<{id: string; data: string}, []>(
    'SELECT id, data FROM sessions'
  ).all();

  const sessions = rows
    .map(row => {
      try {
        const data = JSON.parse(row.data);
        return { id: row.id, ...data };
      } catch { return null; }
    })
    .filter(s => s && s.userId === currentUserId)
    .map(s => ({
      id: s.id,
      createdAt: s.createdAt,
      lastAccessedAt: s.lastAccessedAt,
      current: s.id === currentSessionId,
    }));

  return c.json({ sessions });
});
```

### バリデーションエラーハンドラー（共通）
```typescript
// Phase 1確定形式: { error: { code, message, details } }
function validationErrorHandler(result: SafeParseReturnType<unknown, unknown>, c: Context) {
  if (!result.success) {
    const details: Record<string, string[]> = {};
    for (const issue of result.error.issues) {
      const field = String(issue.path[0] ?? 'general');
      if (!details[field]) details[field] = [];
      details[field].push(issue.message);
    }
    return c.json({
      error: { code: 'VALIDATION_ERROR', message: 'バリデーションエラー', details }
    }, 400);
  }
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| bcrypt (外部ライブラリ) | Bun.password (argon2id built-in) | Bun v0.6.8+ | 外部依存ゼロ、自動ワーカースレッド、OWASPを満たす |
| express-rate-limit | hono-rate-limiter | 2023〜 | Hono向けに設計、keyGenerator関数で柔軟なキー生成 |
| セッション無効化のための独自セッションテーブル | BunSqliteStore直接クエリ | — | hono-sessionsのsessionsテーブルをsqliteで直接参照可能 |

**Deprecated/outdated:**
- `hono-sessions session.rotateSessionKey()`: hono-sessions v0.8.1には存在しない（Phase 1確認済み）。代わりに `c.set("session_key_rotation", true)` を使用

## Open Questions

1. **セッションID取得方法（現在セッションのIDの特定）**
   - What we know: CookieはHTTPOnlyのためJavaScriptから読めない。サーバー側でリクエストのCookieヘッダーをパースすることでセッションIDを取得可能
   - What's unclear: hono-sessionsがセッションIDをコンテキストに公開するAPIがあるか未確認
   - Recommendation: `c.req.header('Cookie')` からsessionCookieName（'session'）の値をパースするヘルパーを実装。または `session.sessionId` があるか hono-sessions ソースで確認（HIGH優先度）

2. **hono-rate-limiterのBun+テスト環境での動作**
   - What we know: getConnInfoはBunのHTTPサーバーコンテキストが必要（テスト環境では利用不可）
   - What's unclear: hono-rate-limiterのMemoryStoreはテスト間で状態を保持する可能性がある
   - Recommendation: テストではrateLimiterミドルウェアをスキップするか、keyGeneratorをDI経由で差し替え可能にする

3. **同時セッション上限の実施タイミング**
   - What we know: `c.set("session_key_rotation", true)` はレスポンス後に新IDを生成するため、ログインハンドラー内では旧IDしかわからない
   - What's unclear: 新セッションIDが生成された後に上限チェックを行う方法
   - Recommendation: ログイン時は旧セッション含むユーザー全セッションをスキャンし、limit+1を超えたら最古のものを削除する（現在のセッションが旧IDでも削除されるリスクを避けるため「超過分を古い順に削除」ロジックを採用）

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | bun:test (Bun built-in) |
| Config file | none — bun --test でファイル自動検出 |
| Quick run command | `cd server && bun test tests/auth.test.ts --timeout 10000` |
| Full suite command | `cd server && bun test --timeout 10000` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| AUTH-01 | POST /register でユーザーが作成される | integration | `cd server && bun test tests/auth.test.ts -t "register" --timeout 10000` | Wave 0 |
| AUTH-01 | 無効なユーザー名/パスワードで400 VALIDATION_ERROR | integration | `cd server && bun test tests/auth.test.ts -t "validation" --timeout 10000` | Wave 0 |
| AUTH-01 | 重複ユーザー名で曖昧エラー | integration | `cd server && bun test tests/auth.test.ts -t "duplicate" --timeout 10000` | Wave 0 |
| AUTH-02 | POST /login で Set-Cookie が返る | integration | `cd server && bun test tests/auth.test.ts -t "login" --timeout 10000` | Wave 0 |
| AUTH-02 | 存在しないユーザーで401 | integration | `cd server && bun test tests/auth.test.ts -t "not found" --timeout 10000` | Wave 0 |
| AUTH-02 | 誤パスワードで401 | integration | `cd server && bun test tests/auth.test.ts -t "wrong password" --timeout 10000` | Wave 0 |
| AUTH-03 | POST /logout でセッションが無効化される | integration | `cd server && bun test tests/auth.test.ts -t "logout" --timeout 10000` | Wave 0 |
| AUTH-08 | GET /sessions でセッション一覧が返る | integration | `cd server && bun test tests/auth.test.ts -t "sessions list" --timeout 10000` | Wave 0 |
| AUTH-08 | 未認証で GET /sessions が401 | integration | `cd server && bun test tests/auth.test.ts -t "unauthorized" --timeout 10000` | Wave 0 |
| AUTH-09 | POST /sessions/:id/revoke で特定セッション削除 | integration | `cd server && bun test tests/auth.test.ts -t "revoke" --timeout 10000` | Wave 0 |
| AUTH-09 | 他ユーザーのセッションのrevokeが拒否される | integration | `cd server && bun test tests/auth.test.ts -t "revoke other" --timeout 10000` | Wave 0 |

### Sampling Rate
- **Per task commit:** `cd server && bun test tests/auth.test.ts --timeout 10000`
- **Per wave merge:** `cd server && bun test --timeout 10000`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `server/tests/auth.test.ts` — AUTH-01/02/03/08/09 の統合テスト（全要件をカバー）
- [ ] `server/src/routes/auth.ts` — 認証ルート実装
- [ ] `server/src/services/auth.service.ts` — 認証ビジネスロジック
- [ ] `server/src/repositories/user.repository.ts` — users テーブル CRUD
- [ ] `server/src/repositories/session.repository.ts` — sessions テーブル直接クエリ
- [ ] `server/src/middleware/auth.ts` — requireAuth ミドルウェア
- [ ] `server/src/middleware/rate-limit.ts` — loginRateLimiter
- [ ] `bun add hono-rate-limiter` — インストール

## Sources

### Primary (HIGH confidence)
- BunSqliteStore.js ソースコード直接検査 (`hono-sessions@0.8.1` bun cache) — sessionsテーブルスキーマ（id TEXT, data TEXT）、CRUD操作の確認
- `https://bun.com/docs/guides/util/hash-a-password` — Bun.password.hash/verify API、argon2idデフォルト、bcrypt設定オプション
- `https://hono.dev/docs/helpers/conninfo` — getConnInfo from 'hono/bun'、remote.address取得方法
- Phase 1確定コード: session-regenerate.ts, csrf.ts, session.ts, tests/helpers/ — 再利用可能パターン確認済み

### Secondary (MEDIUM confidence)
- `https://github.com/rhinobase/hono-rate-limiter` — rateLimiter設定（windowMs, limit, keyGenerator, standardHeaders）
- `https://hono.dev/docs/guides/validation` — zValidator フック、c.req.valid('json')パターン
- OWASP Argon2id推奨設定（memoryCost: 19MiB, iterations: 2, parallelism: 1） — 複数ソースで一致

### Tertiary (LOW confidence)
- hono-sessionsのセッションIDをContextから取得するAPI — 未確認（Wave 0で要調査）
- hono-rate-limiterのテスト環境での動作 — 未検証（要実装確認）

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — Bun.password/hono-sessions/Drizzle/Zod はソースコード/公式ドキュメントで確認済み
- Architecture: HIGH — 3層アーキテクチャはPhase 1で確定、BunSqliteStoreスキーマはソースコード直接確認
- Pitfalls: HIGH — IDOR/session_key_rotation動作はソースコードから確認。Zod v4互換性はMEDIUM（コミュニティ報告あり）

**Research date:** 2026-03-13
**Valid until:** 2026-04-13（hono-sessions/hono-rate-limiterはマイナーバージョン変更に注意）
