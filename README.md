# Todo App

SQLite をデータストアとしたマルチユーザー対応の Todo アプリケーション。
フルスタック構成（フロントエンド → API → DB）を学習する目的で構築。

## 技術スタック

| レイヤー | 技術 |
|---------|------|
| ランタイム | Bun |
| サーバー | Hono, Drizzle ORM, Zod |
| データベース | SQLite |
| クライアント | React 19, Vite, TanStack Query, Zustand |
| スタイリング | Tailwind CSS v4 |
| アニメーション | Motion 12 |
| フォーム | React Hook Form + Zod |
| テスト | Vitest, Testing Library |

## セットアップ

### 前提条件

- [Bun](https://bun.sh/) がインストールされていること

### インストール

```bash
bun install
```

### 環境変数

`server/.env.example` を `server/.env` にコピーして編集する。

```bash
cp server/.env.example server/.env
```

| 変数 | 説明 | デフォルト |
|------|------|-----------|
| `SESSION_ENCRYPTION_KEY` | セッション暗号化キー（32文字以上） | なし（必須） |
| `PORT` | サーバーポート | `3000` |
| `NODE_ENV` | 実行環境 | `development` |
| `FRONTEND_URL` | フロントエンドURL | `http://localhost:5173` |

### データベースのマイグレーション

```bash
bun run migrate
```

### 開発サーバーの起動

ターミナルを2つ開いて、それぞれ実行する。

```bash
# サーバー（ポート 3000）
bun run dev:server

# クライアント（ポート 5173）
bun run dev:client
```

ブラウザで http://localhost:5173 を開く。

## 機能

- **認証** — ユーザー登録・ログイン・ログアウト、セッション管理（スライド延長・CSRF対策）
- **Todo CRUD** — 作成・表示・編集・削除、完了/未完了の切り替え
- **カテゴリ** — Todo にカテゴリを設定
- **期限・優先度** — Todo に期限と優先度を設定
- **フィルタリング・ソート** — 完了状態・期限・優先度で絞り込み/並び替え
- **楽観的 UI 更新** — API レスポンスを待たずに即時反映、エラー時は自動ロールバック
- **アニメーション** — チェックボックス・リスト操作・モーダル開閉にトランジション

## API エンドポイント

| メソッド | パス | 説明 |
|---------|------|------|
| `POST` | `/api/v1/auth/register` | ユーザー登録 |
| `POST` | `/api/v1/auth/login` | ログイン |
| `POST` | `/api/v1/auth/logout` | ログアウト |
| `GET` | `/api/v1/auth/me` | 現在のユーザー情報 |
| `GET` | `/api/v1/auth/sessions` | アクティブセッション一覧 |
| `POST` | `/api/v1/auth/sessions/:id/revoke` | セッション無効化 |
| `GET` | `/api/v1/todos` | Todo 一覧（フィルタ・ソート対応） |
| `POST` | `/api/v1/todos` | Todo 作成 |
| `PATCH` | `/api/v1/todos/:id` | Todo 更新 |
| `DELETE` | `/api/v1/todos/:id` | Todo 削除 |
| `PATCH` | `/api/v1/todos/:id/toggle` | 完了/未完了の切り替え |
| `GET` | `/api/v1/categories` | カテゴリ一覧 |
| `POST` | `/api/v1/categories` | カテゴリ作成 |
| `PATCH` | `/api/v1/categories/:id` | カテゴリ更新 |
| `DELETE` | `/api/v1/categories/:id` | カテゴリ削除 |

## プロジェクト構成

```
todo-app/
├── server/           # Hono API サーバー
│   ├── src/
│   │   ├── db/       # スキーマ・マイグレーション
│   │   ├── middleware/  # CORS, CSRF, セッション
│   │   ├── routes/   # APIルート
│   │   ├── services/ # ビジネスロジック
│   │   └── repositories/  # データアクセス
│   └── drizzle/      # マイグレーションファイル
├── client/           # React SPA
│   ├── src/
│   │   ├── api/      # APIクライアント
│   │   ├── components/  # UIコンポーネント
│   │   ├── hooks/    # カスタムフック
│   │   ├── pages/    # ページコンポーネント
│   │   ├── stores/   # Zustand ストア
│   │   └── router/   # ルーティング
│   └── tests/
└── package.json      # ワークスペース設定
```
