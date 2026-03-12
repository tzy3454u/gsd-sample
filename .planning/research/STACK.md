# スタックリサーチ

**Domain:** マルチユーザー対応Todoアプリ（フルスタック：SQLite + Node/Bun + モダンフロントエンド）
**Researched:** 2026-03-12
**Confidence:** HIGH（バックエンド）/ HIGH（フロントエンド）/ MEDIUM（セッション管理）

---

## 推奨スタック

### コア技術（バックエンド）

| 技術 | バージョン | 目的 | 推奨理由 |
|------|-----------|------|---------|
| **Bun** | 1.3.x（安定版） | JavaScriptランタイム + パッケージマネージャ | ネイティブSQLiteドライバ内蔵、Node.jsより3〜6倍速いSQLite実行、ゼロ設定フロントエンドdevサーバー付属。学習目的では外部依存を最小化できる点が特に有効。 |
| **Hono** | 4.12.x | HTTPフレームワーク（APIサーバー） | 14KB・ゼロ依存・Web標準ベースのため将来的にNode/Bun/Cloudflare Workers間で移植可能。Express比で圧倒的に速く、TypeScript native設計。Bun+SQLite+HonoはGitHub上の実装例が最多の組み合わせ。 |
| **bun:sqlite** | Bun内蔵 | SQLiteドライバ | Bun標準組み込み。better-sqlite3より3〜6倍高速。追加インストール不要。 |
| **Drizzle ORM** | 0.45.x | TypeScript製SQL ORM | bun:sqlite を公式サポート。SQLに近い記法で型安全クエリを書ける（学習目的に適す）。Prismaの100倍以上速いケースあり。drizzle-kitでマイグレーションも完結。 |

### コア技術（フロントエンド）

| 技術 | バージョン | 目的 | 推奨理由 |
|------|-----------|------|---------|
| **React** | 19.2.x | UIフレームワーク | 2025年も求人・エコシステム・ライブラリの量でNo.1。React 19でuseSuspense安定化、Actions API等が加わり開発体験が向上。アニメーションライブラリとの連携資料が圧倒的に豊富。 |
| **Vite** | 6.x | ビルドツール / devサーバー | 2025年のReactスタンダード。CRA（非推奨）の後継。HMRがミリ秒単位で動作し、Node.js 20.19+ / 22.12+ 以降を要求。 |
| **Tailwind CSS** | 4.x | ユーティリティCSS | 2025年1月にv4リリース。設定ファイル不要（CSS内にCSS-first設定）、フルビルドが最大5倍速に。@propertyやcascade layersなどモダンCSS機能活用。 |
| **Motion（旧Framer Motion）** | 12.x | アニメーション | 「リッチなUI・アニメーション充実」要件に直接応える。React向けアニメーションライブラリのデファクト標準。WAAPI + ScrollTimeline で120fps。フック（useScroll, useVelocity）、レイアウトアニメーション、ジェスチャーが全て揃う。 |

### 認証・バリデーション

| 技術 | バージョン | 目的 | 推奨理由 |
|------|-----------|------|---------|
| **Zod** | 4.3.x | スキーマバリデーション | v4でパース速度6.5倍向上。バックエンド（リクエスト検証）・フロントエンド（フォームバリデーション）の両方で同一スキーマを再利用可能。HonoのZodバリデータミドルウェアと公式連携。 |
| **Bun.password（argon2id）** | Bun内蔵 | パスワードハッシュ | OWASPおよびNISTがArgon2idを最優先推奨。Bun 1.x はargon2idをネイティブサポート（外部ライブラリ不要）。bcryptは新規プロジェクトでは使用しない。 |

### サポートライブラリ

| ライブラリ | バージョン | 目的 | 使用タイミング |
|-----------|-----------|------|--------------|
| **@tanstack/react-query** | 5.90.x | サーバー状態管理（キャッシュ・再フェッチ） | TodoのCRUD操作すべてで使用。optimistic updates（即時UI反映）でリッチなUX実現。React 19のSuspenseと統合済み。 |
| **Zustand** | 5.0.x | クライアント状態管理（UIローカル状態） | 認証状態（ログイン済みユーザー情報）や選択中フィルターなどUIローカル状態の管理。TanStack Queryと分離して使う（サーバー状態はTQ、UIはZustand）。 |
| **hono-sessions** | 最新版 | セッションミドルウェア | CookieStoreベースのセッション管理。暗号化キー設定・SameSite=Lax・HttpOnly対応。CSRF対策はHono組み込みのcsrf()ミドルウェアと組み合わせて使う。 |
| **drizzle-kit** | 0.30.x | DBマイグレーションCLI | スキーマ変更のマイグレーションファイル生成。`drizzle-kit push`で開発中のスキーマを即時反映（プロト向け）。 |

### 開発ツール

| ツール | 目的 | 備考 |
|------|------|------|
| **TypeScript** | 型安全性 | bun/tsc両方で使用可能。Hono・Drizzle・TanStack Queryすべてがfirst-class TS対応。 |
| **@vitejs/plugin-react** | ViteでReactのJSXとFast Refreshを有効化 | Vite 6公式プラグイン |
| **Vitest** | ユニットテスト | Vite 6と連携、Vitest 3以降が対応。Bunのbun:testでバックエンドテスト。 |

---

## インストール

```bash
# バックエンド（Bunプロジェクト）
bun add hono drizzle-orm zod hono-sessions
bun add -d drizzle-kit typescript

# フロントエンド（Viteプロジェクト）
npm create vite@latest frontend -- --template react-ts
cd frontend
npm install @tanstack/react-query zustand motion zod
npm install -D tailwindcss @vitejs/plugin-react vitest
```

---

## 検討した代替案

| 推奨 | 代替案 | 代替案を使うべき場合 |
|------|--------|-------------------|
| Bun | Node.js (v22 LTS) | 本番環境でNodeの実績が必須なチーム、またはBunのNode互換性でハマるライブラリを使う場合 |
| Hono | Express 5.x | Honoに不慣れで既存のExpressコードを流用する必要がある場合 |
| Drizzle ORM | 生SQL（bun:sqlite直接） | ORMを学ばず生SQLを徹底的に学びたい場合（学習目的に合う選択肢） |
| Drizzle ORM | Prisma | チームがPrismaに慣れており、型安全なクライアント生成を重視する場合（ただしSQLiteとの相性はDrizzleが優位） |
| React | Svelte | バンドルサイズとアニメーション性能を最大化したい場合（ただしエコシステムはReactが大きい） |
| Motion (Framer Motion) | CSS Animations + @keyframes | アニメーションが単純なフェードや位置移動のみ、外部依存を減らしたい場合 |
| TanStack Query | SWR | より小さく単純なデータフェッチライブラリで十分な場合（SWRはTQより機能が限定的） |
| Tailwind CSS v4 | Tailwind CSS v3 | 既存プロジェクトでv3を使っており移行コストを避けたい場合 |

---

## 使うべきでないもの

| 避けるべきもの | 理由 | 代わりに使うもの |
|--------------|------|----------------|
| **Create React App (CRA)** | 2023年にメンテナンス終了。Webpackベースで低速、2025年では完全に非推奨。 | Vite 6 |
| **bcrypt** | 新規プロジェクトではArgon2idを使うべき。bcryptは72バイト超のパスワードに脆弱性あり。 | Bun.password（argon2id） |
| **Prisma + SQLite** | Bun環境でのPrismaはSQLiteとの相性問題が報告あり、起動が重い。DX面でもDrizzleが優位。 | Drizzle ORM |
| **JWT（セッション代替）** | 学習プロジェクトでサーバーサイドセッションを実装する要件があるため不適切。JWTはステートレスでセッション無効化が困難。 | hono-sessionsによるサーバーサイドセッション |
| **better-sqlite3** | Bunネイティブドライバ（bun:sqlite）がより高速で設定不要。Node.jsでしか動かない。 | bun:sqlite |
| **Redux / Redux Toolkit** | Todoアプリのような小〜中規模ではボイラープレートが多すぎる。 | Zustand（UIローカル状態） + TanStack Query（サーバー状態） |

---

## バリエーション別スタックパターン

**Bunではなく Node.js を使う場合:**
- bun:sqlite の代わりに `better-sqlite3` を使用
- `argon2` パッケージを別途インストール（`npm install argon2`）
- Hono + Drizzle + Zod の組み合わせは変わらない

**バックエンドとフロントエンドをモノレポにまとめる場合:**
- Bun workspaces機能を使用（Bun 1.x以降でサポート）
- `package.json` の `workspaces` フィールドで `["backend", "frontend"]` を指定

**アニメーション要件が軽い場合:**
- Motion の代わりに `@headlessui/react` + CSS Transitionsで十分な場合もある
- ただし本プロジェクトは「リッチなUI・アニメーション充実」が明示要件のため Motion を推奨

---

## バージョン互換性

| パッケージ | 互換性のあるもの | 備考 |
|-----------|----------------|------|
| React 19.x | Motion 12.x | React 19のconcurrent renderingでMotionのレイアウトアニメーションが改善済み |
| React 19.x | TanStack Query 5.x | React 18以上が必須 |
| Vite 6.x | Vitest 3.x | Vitest 3がVite 6の最初の対応バージョン |
| Bun 1.2.x | drizzle-orm | Bun 1.2.0では並列クエリ実行時のバグ報告あり → 1.3.x 以上を使用すること |
| Tailwind CSS 4.x | @vitejs/plugin-react | Tailwind v4はPostCSSプラグイン不要（Vite plugin直接使用）|

---

## 情報源

- [Bun公式 SQLiteドキュメント](https://bun.com/docs/runtime/sqlite) — bun:sqliteの性能・API確認（HIGH信頼度）
- [Bun 1.3リリースブログ](https://bun.com/blog/bun-v1.3) — ゼロ設定フロントエンドdevサーバー、統合SQLite API確認（HIGH信頼度）
- [Hono公式ドキュメント](https://hono.dev/docs/) — バージョン4.12.x、CSRF組み込みミドルウェア確認（HIGH信頼度）
- [Drizzle ORM公式 bun:sqlite](https://orm.drizzle.team/docs/connect-bun-sqlite) — Drizzle + bun:sqlite公式サポート確認（HIGH信頼度）
- [Drizzle ORM npm](https://www.npmjs.com/package/drizzle-orm) — 最新バージョン0.45.1確認（HIGH信頼度）
- [Motion公式ドキュメント](https://motion.dev/docs/react) — React向けアニメーションライブラリ、v12.35.x（HIGH信頼度）
- [TanStack Query npm](https://www.npmjs.com/package/@tanstack/react-query) — v5.90.21確認（HIGH信頼度）
- [Zustand npm](https://www.npmjs.com/package/zustand) — v5.0.11確認（HIGH信頼度）
- [Zod v4リリースノート](https://zod.dev/v4) — v4.3.6、パース速度6.5倍向上確認（HIGH信頼度）
- [Tailwind CSS v4.0リリース](https://tailwindcss.com/blog/tailwindcss-v4) — 2025年1月22日リリース、CSS-first設定確認（HIGH信頼度）
- [React v19リリース](https://react.dev/blog/2024/12/05/react-19) — 最新v19.2.4（HIGH信頼度）
- [Password Hashing Guide 2025](https://guptadeepak.com/the-complete-guide-to-password-hashing-argon2-vs-bcrypt-vs-scrypt-vs-pbkdf2-2026/) — Argon2idのOWASP推奨確認（MEDIUM信頼度）
- [hono-sessions npm](https://www.npmjs.com/package/hono-sessions) — セッションミドルウェア確認（MEDIUM信頼度）
- [GitHub: bun-hono-drizzle-sqlite starter](https://github.com/ajalzahrani/bun-hono-drizzle-sqlite) — 実装例パターン確認（MEDIUM信頼度）

---
*スタックリサーチ対象: マルチユーザー対応Todoアプリ（SQLite + Bun + React）*
*リサーチ日: 2026-03-12*
