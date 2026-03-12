# アーキテクチャリサーチ

**Domain:** マルチユーザー対応 Todoアプリ（Node/Bun API + SQLite + モダンフロントエンド）
**Researched:** 2026-03-12
**Confidence:** HIGH

## 標準アーキテクチャ

### システム概要

```
┌─────────────────────────────────────────────────────────────────┐
│                      フロントエンド層（ブラウザ）                    │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐   │
│  │  Pages/Views  │  │  Components  │  │  State（Zustand等）   │   │
│  └──────┬───────┘  └──────┬───────┘  └──────────┬───────────┘   │
│         │                 │                      │               │
│  ┌──────┴─────────────────┴──────────────────────┴────────────┐  │
│  │               API クライアント層（fetch / axios）             │  │
│  └───────────────────────────┬────────────────────────────────┘  │
└──────────────────────────────┼──────────────────────────────────┘
                               │ HTTP (REST JSON)
                               │ Cookie（セッションID）
┌──────────────────────────────┼──────────────────────────────────┐
│                     バックエンド層（Node / Bun）                   │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │              HTTPサーバー（Hono / Express）                  │  │
│  │   ┌────────────┐  ┌─────────────────┐  ┌───────────────┐  │  │
│  │   │  Auth MW   │  │   Session MW    │  │  CORS / セキュリティ│  │
│  │   └─────┬──────┘  └────────┬────────┘  └───────────────┘  │  │
│  │         │                  │                               │  │
│  │   ┌─────┴──────────────────┴────────────────────────────┐  │  │
│  │   │                   ルーター                           │  │  │
│  │   │  /api/auth/*   /api/todos/*   /api/categories/*     │  │  │
│  │   └─────────────────────┬───────────────────────────────┘  │  │
│  │                         │                                   │  │
│  │   ┌─────────────────────┴───────────────────────────────┐  │  │
│  │   │              サービス層（ビジネスロジック）             │  │  │
│  │   │  AuthService  │  TodoService  │  CategoryService    │  │  │
│  │   └─────────────────────┬───────────────────────────────┘  │  │
│  │                         │                                   │  │
│  │   ┌─────────────────────┴───────────────────────────────┐  │  │
│  │   │              リポジトリ層（データアクセス）             │  │  │
│  │   │  UserRepo    │  TodoRepo    │  SessionRepo          │  │  │
│  │   └─────────────────────┬───────────────────────────────┘  │  │
│  └───────────────────────────────────────────────────────────┘  │
│                            │                                     │
│  ┌─────────────────────────┴───────────────────────────────┐    │
│  │              Drizzle ORM（SQLクエリビルダー）              │    │
│  └─────────────────────────┬───────────────────────────────┘    │
└──────────────────────────────┼──────────────────────────────────┘
                               │
┌──────────────────────────────┼──────────────────────────────────┐
│                      データ層（SQLite ファイル）                   │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────────────┐  │
│  │  users       │  │  sessions    │  │  todos / categories    │  │
│  └──────────────┘  └──────────────┘  └────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

### コンポーネントの責務

| コンポーネント | 責務 | 典型的な実装 |
|---|---|---|
| フロントエンド Pages/Views | URLルーティング、認証ガード、ページ構成 | React Router + React コンポーネント |
| フロントエンド Components | UIロジック、ユーザーインタラクション、フォーム | React + Tailwind CSS / Framer Motion |
| フロントエンド State | 認証状態・Todoリストのクライアントキャッシュ | Zustand または TanStack Query |
| API クライアント層 | HTTPリクエストの送信、エラー処理、認証Cookieの付与 | fetch + カスタムクライアント |
| HTTPサーバー | リクエスト受信、ミドルウェア適用、ルーティング | Hono（Bun推奨） / Express（Node推奨） |
| Auth Middleware | セッション検証、未認証リクエストの拒否 | express-session / Hono セッションミドルウェア |
| ルーター | エンドポイント定義、リクエストバリデーション（Zod） | app.route() でリソース別に分割 |
| サービス層 | ビジネスロジック（パスワードハッシュ、権限チェック） | 純粋なTypeScript関数・クラス |
| リポジトリ層 | SQLクエリの実行、データ変換 | Drizzle ORM クエリビルダー |
| Drizzle ORM | スキーマ定義、マイグレーション、型安全クエリ | drizzle-orm + better-sqlite3 |
| SQLite | データ永続化 | 単一ファイルDB（app.db, sessions.db） |

## 推奨プロジェクト構造

```
todo-app/
├── backend/                    # APIサーバー（Node/Bun）
│   ├── src/
│   │   ├── routes/             # エンドポイント定義（リソース別）
│   │   │   ├── auth.ts         # POST /api/auth/register, login, logout
│   │   │   ├── todos.ts        # GET/POST/PUT/DELETE /api/todos
│   │   │   └── categories.ts   # GET/POST /api/categories
│   │   ├── services/           # ビジネスロジック層
│   │   │   ├── authService.ts  # パスワードハッシュ、セッション生成
│   │   │   ├── todoService.ts  # Todo操作のビジネスルール
│   │   │   └── categoryService.ts
│   │   ├── repositories/       # データアクセス層
│   │   │   ├── userRepo.ts     # users テーブルのCRUD
│   │   │   ├── todoRepo.ts     # todos テーブルのCRUD
│   │   │   └── sessionRepo.ts  # sessions テーブルの管理
│   │   ├── db/                 # データベース設定
│   │   │   ├── schema.ts       # Drizzle スキーマ定義（テーブル定義）
│   │   │   ├── index.ts        # DB接続インスタンス
│   │   │   └── migrations/     # Drizzle マイグレーションファイル
│   │   ├── middleware/         # カスタムミドルウェア
│   │   │   ├── auth.ts         # セッション検証・認証チェック
│   │   │   └── validate.ts     # Zod スキーマバリデーション
│   │   ├── types/              # TypeScript 型定義
│   │   │   └── index.ts
│   │   └── app.ts              # アプリケーションエントリーポイント
│   ├── drizzle.config.ts       # Drizzle Kit 設定
│   └── package.json
│
└── frontend/                   # Webアプリ（Vite + React + TypeScript）
    ├── src/
    │   ├── features/           # 機能別モジュール（フィーチャーベース構成）
    │   │   ├── auth/           # 認証機能
    │   │   │   ├── LoginPage.tsx
    │   │   │   ├── RegisterPage.tsx
    │   │   │   └── authStore.ts  # Zustand認証状態
    │   │   ├── todos/          # Todo機能
    │   │   │   ├── TodoList.tsx
    │   │   │   ├── TodoItem.tsx
    │   │   │   ├── TodoForm.tsx
    │   │   │   └── useTodos.ts   # TanStack Query フック
    │   │   └── categories/     # カテゴリ機能
    │   │       ├── CategorySelector.tsx
    │   │       └── useCategories.ts
    │   ├── components/         # 共通UIコンポーネント
    │   │   ├── Button.tsx
    │   │   ├── Input.tsx
    │   │   └── Modal.tsx
    │   ├── api/                # APIクライアント
    │   │   ├── client.ts       # fetch ラッパー（認証Cookie付与）
    │   │   ├── auth.ts         # 認証API呼び出し関数
    │   │   └── todos.ts        # Todo API呼び出し関数
    │   ├── router/             # ルーティング設定
    │   │   └── index.tsx       # React Router + 認証ガード
    │   └── main.tsx            # アプリケーションエントリーポイント
    ├── vite.config.ts
    └── package.json
```

### 構造の根拠

- **backend/routes/:** リソース別にファイルを分割し、`app.route()`でマウント。Honoの推奨パターン（Railsライクなコントローラを避ける）。
- **backend/services/:** ルーターからビジネスロジックを分離。サービスはリポジトリに依存し、HTTPに依存しない。
- **backend/repositories/:** SQLクエリをサービス層から完全に隠蔽。テスト容易性を確保。
- **backend/db/schema.ts:** Drizzle スキーマが型の唯一のソース（テーブル定義 = TypeScript型）。
- **frontend/features/:** 機能ごとにコンポーネント・状態・APIフックをまとめる。スケール時の見通しが良い。
- **frontend/api/:** バックエンドとの通信を一箇所に集約。認証Cookieの付与やエラーハンドリングを統一。

## アーキテクチャパターン

### パターン1: サーバーサイドセッション（HTTPOnly Cookie）

**What:** セッションIDのみをCookieに保存し、セッションデータはサーバー（SQLite）側で管理する。
**When to use:** JWTよりも推奨。セッション無効化が即時に効き、クライアントに機密情報を渡さない。
**Trade-offs:** サーバーへのDB参照が毎リクエスト必要になる。スケールはシングルサーバー構成が前提（SQLiteの制約と同じ）。

**例:**
```typescript
// backend/app.ts（Express + connect-sqlite3 の場合）
import session from 'express-session';
import connectSQLite3 from 'connect-sqlite3';

const SQLiteStore = connectSQLite3(session);

app.use(session({
  store: new SQLiteStore({ db: 'sessions.db', dir: './data' }),
  secret: process.env.SESSION_SECRET!,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,       // XSS対策: JSからアクセス不可
    secure: process.env.NODE_ENV === 'production',  // HTTPS必須
    sameSite: 'lax',      // CSRF対策
    maxAge: 1000 * 60 * 60 * 24, // 24時間
  },
}));
```

### パターン2: セッション固定攻撃防止（ログイン後のセッション再生成）

**What:** ログイン成功後に必ず旧セッションを破棄し、新しいセッションIDを発行する。
**When to use:** 常に。これを省略するとセッション固定攻撃（Session Fixation）の脆弱性が生じる。
**Trade-offs:** 実装コストはほぼゼロ。省略するリスクは高い。

**例:**
```typescript
// backend/routes/auth.ts
app.post('/api/auth/login', async (req, res) => {
  const user = await authService.verifyCredentials(req.body);
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });

  // セッション固定攻撃防止: ログイン成功後にセッションを再生成
  req.session.regenerate((err) => {
    if (err) return res.status(500).json({ error: 'Session error' });
    req.session.userId = user.id;
    res.json({ user: { id: user.id, username: user.username } });
  });
});
```

### パターン3: リポジトリパターン（データアクセスの抽象化）

**What:** SQLクエリをリポジトリ関数としてカプセル化し、サービス層からDB依存を排除する。
**When to use:** サービス層のテスト容易性を高めたい場合。また、Drizzle ORMのクエリをルーターに直書きしない。
**Trade-offs:** 小規模プロジェクトでは若干のボイラープレートが増える。複雑な結合クエリが増えたとき効果が大きい。

**例:**
```typescript
// backend/repositories/todoRepo.ts
import { db } from '../db';
import { todos } from '../db/schema';
import { eq, and } from 'drizzle-orm';

export const todoRepo = {
  findAllByUserId: (userId: number) =>
    db.select().from(todos).where(eq(todos.userId, userId)),

  create: (data: { userId: number; title: string; dueDate?: Date }) =>
    db.insert(todos).values(data).returning(),

  updateById: (id: number, userId: number, data: Partial<typeof todos.$inferInsert>) =>
    db.update(todos).set(data).where(and(eq(todos.id, id), eq(todos.userId, userId))).returning(),
};
```

## データフロー

### 認証フロー（ログイン）

```
[ユーザーがフォームを送信]
    ↓
[LoginPage.tsx] → POST /api/auth/login（username, password）
    ↓
[auth ルーター] → authService.verifyCredentials()
    ↓
[authService] → userRepo.findByUsername() → DBで照合
    ↓
[authService] → bcrypt.compare(password, hash)
    ↓
[成功] → req.session.regenerate() → セッションIDをCookieに発行
    ↓
[レスポンス] ← { user: { id, username } }
    ↓
[フロントエンド authStore] → isAuthenticated = true → リダイレクト
```

### Todo操作フロー（認証済みユーザー）

```
[ユーザーがTodoを作成]
    ↓
[TodoForm.tsx] → POST /api/todos（title, categoryId, dueDate, priority）
    ↓
[Auth Middleware] → session.userId を検証（未認証なら401）
    ↓
[todos ルーター] → Zod バリデーション
    ↓
[todoService.create()] → todoRepo.create({ userId: session.userId, ... })
    ↓
[Drizzle ORM] → INSERT INTO todos ... → SQLite
    ↓
[レスポンス] ← 作成されたTodo（JSON）
    ↓
[TanStack Query] → キャッシュを無効化 → リスト再取得 → UI更新
```

### 状態管理

```
[Zustand authStore]
    ↓ （セッション状態を保持）
[Router ガード] → 未認証なら /login にリダイレクト

[TanStack Query]
    ↓ （サーバー状態を管理）
[useTodos hook] ←→ [API client] → [バックエンド]
    ↓
[TodoList, TodoItem] が自動的にキャッシュから描画
```

### 主要なデータフロー

1. **認証フロー:** クライアント → API → セッション検証 → SQLite users → セッションCookie発行
2. **保護APIアクセス:** クライアント（Cookie付き） → Auth Middleware → セッション照合 → ビジネスロジック → DB
3. **Todo CRUD:** フロントエンドMutation → APIリクエスト → サービス → リポジトリ → SQLite → レスポンス → キャッシュ無効化
4. **セッション延長:** リクエストごとに `req.session.touch()` でセッション有効期限をリセット（操作中の自動延長）

## コンポーネント境界と通信

| 境界 | 通信方法 | 注意点 |
|---|---|---|
| フロントエンド ↔ バックエンド | HTTP REST（JSON）+ HTTPOnly Cookie | Cookieは`credentials: 'include'`必須 |
| ルーター ↔ サービス | 直接関数呼び出し（TypeScript） | サービスはHTTPを知らない |
| サービス ↔ リポジトリ | 直接関数呼び出し（TypeScript） | リポジトリはビジネスロジックを知らない |
| リポジトリ ↔ SQLite | Drizzle ORM経由 | スキーマ定義が型の唯一のソース |
| セッションミドルウェア ↔ セッションDB | セッションストア（SQLite） | セッションIDのみCookieに保存 |

## 推奨構築順序（依存関係に基づく）

フェーズ設計の根拠：依存が少ないレイヤーから順に構築する。

```
1. データ層（DBスキーマ + マイグレーション）
   └─ 理由：すべての上位レイヤーが依存する基盤

2. リポジトリ層（データアクセス関数）
   └─ 理由：スキーマが確定しないと書けない

3. バックエンド認証（セッション管理 + ユーザー登録・ログイン）
   └─ 理由：他のすべてのエンドポイントが認証に依存する

4. バックエンドTodo API（CRUD エンドポイント）
   └─ 理由：認証ミドルウェアが確立されてから保護APIを構築

5. フロントエンド基盤（Vite + React Router + APIクライアント）
   └─ 理由：すべてのフロントエンド機能の土台

6. フロントエンド認証UI（ログイン・登録画面）
   └─ 理由：フロントエンド基盤と バックエンド認証が揃ってから

7. フロントエンドTodo UI（Todo管理画面）
   └─ 理由：APIと認証UIが揃ってから構築。ここでUXを磨く
```

## スケーリングの考慮事項

| スケール | アーキテクチャの調整 |
|---|---|
| 0-100ユーザー | 現構成（SQLite単一ファイル、モノリポ）で十分。追加構成不要 |
| 100-1,000ユーザー | SQLiteはシングルライター制約あり。読み取り多数ならWALモード有効化で対応可能 |
| 1,000+ユーザー | SQLiteをPostgreSQLに移行。セッションストアをRedisに分離。この規模はスコープ外 |

### スケーリングの優先順位

1. **最初のボトルネック:** SQLiteのシングルライター制約 — 書き込みが集中する場合はWALモード（`PRAGMA journal_mode = WAL`）を先に有効化
2. **次のボトルネック:** セッション照合の毎リクエストDB読み取り — キャッシュ層（メモリ）の追加、またはDBをPostgreSQL + Redisに移行

## アンチパターン

### アンチパターン1: セッション再生成の省略

**やりがちなこと:** ログイン成功後に既存セッションにuserIdを書き込むだけで終わらせる。
**なぜ問題か:** セッション固定攻撃（Session Fixation）の脆弱性。攻撃者が事前に取得したセッションIDを使用してログイン後のセッションを乗っ取れる。
**代わりにすべきこと:** 必ず`req.session.regenerate()`を呼び出してから新しいセッションにuserIdをセットする。

### アンチパターン2: ルーターに直接SQLクエリを書く

**やりがちなこと:** routes/todos.ts の中で `db.select().from(todos).where(...)` を直接呼び出す。
**なぜ問題か:** 認証チェック漏れ（userId でフィルタリングを忘れる）のリスク。他ユーザーのデータが漏洩する。また、テストが困難になる。
**代わりにすべきこと:** サービス → リポジトリの層を経由する。`todoRepo.findAllByUserId(session.userId)` のようにuserIdを必須引数にする。

### アンチパターン3: フロントエンドでCookieをJavaScriptから操作しようとする

**やりがちなこと:** セッションCookieをlocalStorageやdocument.cookieで管理しようとする。
**なぜ問題か:** HTTPOnly Cookieはブラウザが自動的に送受信する。JSから触れると却って脆弱になる（XSSリスク増加）。
**代わりにすべきこと:** fetchリクエストに`credentials: 'include'`を付けるだけ。Cookieの管理はブラウザとサーバーに任せる。

### アンチパターン4: MemoryStoreをセッションストアに使う

**やりがちなこと:** express-sessionのデフォルト設定（MemoryStore）をそのまま本番利用する。
**なぜ問題か:** サーバー再起動でセッションが全滅する。メモリリークの原因になる。
**代わりにすべきこと:** connect-sqlite3 または better-sqlite3-session-store を使い、セッションをSQLiteファイルに永続化する。

## インテグレーションポイント

### 外部サービス

| サービス | インテグレーションパターン | 注意点 |
|---|---|---|
| なし（学習目的のため外部依存を最小化） | — | スコープ外 |

### 内部境界

| 境界 | 通信方法 | 注意点 |
|---|---|---|
| フロントエンド ↔ バックエンドAPI | HTTP fetch（credentials: 'include'） | CORS設定でフロントエンドオリジンを明示的に許可 |
| バックエンド ↔ セッションストア（SQLite） | connect-sqlite3 / better-sqlite3-session-store | セッション用DBとアプリ用DBは同一でも分離でも可 |
| バックエンド ↔ アプリDB（SQLite） | Drizzle ORM + better-sqlite3（同期ドライバ） | better-sqlite3は同期APIのため非同期処理と混在しない |
| Drizzle ORM ↔ スキーマ | schema.tsが型の唯一のソース | マイグレーションはdrizzle-kitで管理 |

## 情報源

- [Hono Best Practices](https://hono.dev/docs/guides/best-practices) — ルーター構成、コントローラを避けるべき理由（HIGH信頼度）
- [Building Production-Ready Hono APIs](https://medium.com/@yannick.burkard/building-production-ready-hono-apis-a-modern-architecture-guide-fed8a415ca96) — レイヤードアーキテクチャパターン（MEDIUM信頼度）
- [express-session-sqlite npm](https://www.npmjs.com/package/express-session-sqlite) — SQLiteセッションストア実装（HIGH信頼度）
- [OWASP CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) — CSRF対策パターン（HIGH信頼度）
- [Session Management Best Practices - WorkOS](https://workos.com/blog/session-management-best-practices) — セッション固定攻撃防止（HIGH信頼度）
- [Drizzle ORM SQLite Docs](https://orm.drizzle.team/docs/get-started-sqlite) — スキーマ定義・クエリパターン（HIGH信頼度）
- [React Folder Structure 2025 - Robin Wieruch](https://www.robinwieruch.de/react-folder-structure/) — フィーチャーベース構成（HIGH信頼度）
- [React State Management 2025](https://www.developerway.com/posts/react-state-management-2025) — 状態管理選択の根拠（MEDIUM信頼度）

---
*アーキテクチャリサーチ対象: マルチユーザー対応 Todoアプリ（Node/Bun + SQLite + モダンフロントエンド）*
*リサーチ日: 2026-03-12*
