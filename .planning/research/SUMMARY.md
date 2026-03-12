# プロジェクトリサーチサマリー

**Project:** マルチユーザー対応 Todo アプリ
**Domain:** フルスタック Web アプリケーション（認証付き CRUD + リッチ UI）
**Researched:** 2026-03-12
**Confidence:** HIGH

## エグゼクティブサマリー

このプロジェクトは「マルチユーザー対応 Todo アプリ」であり、フルスタック Web 開発の学習を目的としている。サーバーサイドセッション認証、SQLite による永続化、React によるリッチな UI を組み合わせた構成が最も適切なアプローチである。専門家であれば Bun + Hono + Drizzle ORM をバックエンドに、Vite + React + Tailwind CSS v4 + Motion をフロントエンドに採用し、ORMによる型安全なクエリとフィーチャーベースのコンポーネント構成で実装する。状態管理はサーバー状態（TanStack Query）とクライアント UI 状態（Zustand）を明示的に分離するパターンが 2025-2026 年のベストプラクティスである。

推奨アプローチは「データ層から上位層へ」という依存関係に沿った段階的構築だ。DBスキーマ定義 → リポジトリ層 → 認証 API → Todo API → フロントエンド基盤 → 認証 UI → Todo UI という 7 ステップの順序で進めることで、各ステップが前のステップに依存する形をとり、手戻りを最小化できる。アーキテクチャは Routes / Services / Repositories の 3 層構造を採用し、各層の責務を明確に分離する。

主なリスクはセキュリティと統合の 2 領域に集中している。セキュリティ面では「セッション固定攻撃（ログイン後のセッション ID 未再生成）」「IDOR（他ユーザーのデータへの不正アクセス）」「CSRF 対策の不完全な実装」の 3 つが重大な落とし穴であり、実装開始時から対策を組み込む必要がある。統合面では SPA + API 構成における CORS と Cookie の設定ミス（`credentials: 'include'` の設定漏れ等）が開発初期に頻繁に問題になる。これらはいずれも対処法が明確であり、チェックリストに従って実装すれば回避可能だ。

## 主要な発見

### 推奨スタック

Bun ランタイムは組み込みの SQLite ドライバ（bun:sqlite）とArgon2id パスワードハッシュを標準搭載しており、外部依存を最小化しながら Node.js より高速な実行環境を提供する。Hono は 14KB・ゼロ依存の Web 標準ベースフレームワークで TypeScript ネイティブ設計、Drizzle ORM は bun:sqlite を公式サポートし SQL に近い記法で型安全なクエリを書ける組み合わせとして、GitHub 上の実装例も最多である。フロントエンドは React 19 + Vite 6 + Tailwind CSS v4 + Motion 12 の組み合わせが 2025-2026 年のスタンダードであり、「リッチなUI・アニメーション充実」の要件に直接応える。

**コア技術:**
- **Bun 1.3.x**: JavaScriptランタイム + パッケージマネージャ — ネイティブSQLiteドライバ内蔵、argon2id組み込み、ゼロ設定
- **Hono 4.12.x**: HTTPフレームワーク — 軽量・TypeScript native・Web標準ベース
- **Drizzle ORM 0.45.x**: TypeScript製SQL ORM — bun:sqlite公式サポート・型安全クエリ
- **React 19.2.x**: UIフレームワーク — 2025年もNo.1エコシステム、Suspense安定化
- **Vite 6.x**: ビルドツール — HMRがミリ秒単位、CRAの正式後継
- **Tailwind CSS 4.x**: ユーティリティCSS — CSS-first設定、最大5倍高速ビルド
- **Motion 12.x**: アニメーション — Reactアニメーションのデファクト標準、120fps対応
- **TanStack Query 5.90.x**: サーバー状態管理 — optimistic updates、React 19 Suspense統合
- **Zustand 5.0.x**: クライアント状態管理 — 認証状態・UIローカル状態専用
- **Zod 4.3.x**: スキーマバリデーション — バックエンド・フロントエンドで同一スキーマ再利用

### 期待される機能

Todo アプリとして「当然あるもの」は認証・セッション管理・Todo CRUD・完了切り替え・フィルタリング・ソートのセットであり、これらすべてが v1 必須となる。プロジェクト要件として「リッチなUI・アニメーション充実」が明示されているため、これも v1 スコープに含まれる。差別化要因となる楽観的UI更新・期限ハイライト・キーボードショートカット・複数セッション管理は v1.x として追加できる。OAuth / ソーシャルログイン・リアルタイム同期・タスク共有は意図的にスコープ外とし、学習目的のコアに集中する。

**必須（テーブルステークス）:**
- ユーザー登録・ログイン・ログアウト — 認証がないとマルチユーザーにならない
- セッション管理（有効期限・CSRF対策・セッション固定攻撃防止・Cookieフラグ） — プロジェクト要件として明示
- Todo CRUD（タイトル・説明・期限・優先度・カテゴリ） — コアの API 設計・DB 設計学習
- 完了/未完了の切り替え — Todo アプリの核心
- 一覧表示・フィルタリング・ソート — クエリ設計の学習
- リッチな UI（アニメーション・インタラクション充実） — プロジェクト要件として明示

**あるべき（競争力）:**
- 楽観的 UI 更新 — 体感速度の向上、TanStack Query の optimistic updates で実現
- 期限切れ・本日期限のハイライト — 緊急タスクの見逃し防止
- キーボードショートカット — パワーユーザー向け UX 改善
- 複数セッション管理（デバイス別） — セキュリティ学習の深化

**延期（v2+）:**
- タスクのサブタスク対応 — 階層構造は DB 設計の複雑化を伴う
- ラベル / タグ機能 — カテゴリで十分な間は不要
- OAuth / ソーシャルログイン — 学習目的のスコープ外

### アーキテクチャアプローチ

バックエンドは Routes / Services / Repositories の 3 層アーキテクチャを採用する。ルーターは HTTP とバリデーションのみを担当し、ビジネスロジックはサービス層、SQLクエリはリポジトリ層に集約する。セッションは HTTPOnly Cookie + SQLite ストアによるサーバーサイドセッションで管理し、フロントエンドとは REST JSON API で通信する。フロントエンドはフィーチャーベース構成（`features/auth/`、`features/todos/`）で機能ごとにコンポーネント・状態・APIフックをまとめ、状態管理はサーバー状態（TanStack Query）とクライアント UI 状態（Zustand）を明示的に分離する。

**主要コンポーネント:**
1. **データ層（SQLite + Drizzle ORM）** — スキーマ定義が型の唯一のソース、マイグレーションは drizzle-kit で管理
2. **リポジトリ層** — SQLクエリをカプセル化、userIdを必須引数にしてIDOR防止
3. **サービス層** — パスワードハッシュ・セッション生成・権限チェック等のビジネスロジック
4. **Hono ルーター + ミドルウェア** — 認証ミドルウェア・Zodバリデーション・CSRF保護
5. **フロントエンド State（TanStack Query + Zustand）** — サーバー状態とUIローカル状態の分離
6. **フロントエンド UI（React + Tailwind CSS + Motion）** — フィーチャーベース構成、アニメーション充実

### 重大な落とし穴

1. **セッション固定攻撃（ログイン後のセッションID未再生成）** — ログイン成功直後に必ず `req.session.regenerate()` を呼び出し、旧セッションIDを廃棄する。認証実装フェーズで組み込む。
2. **IDOR（他ユーザーのTodoへの不正アクセス）** — すべての Todo CRUD クエリに `WHERE id = ? AND user_id = ?` を必ず含める。リポジトリ層で userIdを必須引数にする設計で防止。
3. **CSRF対策の不完全な実装** — Cookie に `SameSite=Lax` または `Strict` を設定。Hono 組み込みの `csrf()` ミドルウェアを使用する。認証実装フェーズで Cookie 設定時に組み込む。
4. **SQLite WALモード未設定** — DB セットアップ時に必ず `db.pragma('journal_mode = WAL')` と `db.pragma('busy_timeout = 5000')` を設定する。設定しないと同時書き込み時に `SQLITE_BUSY` エラーが頻発する。
5. **SPA+APIのCORS・Cookie設定ミスマッチ** — 開発時は Vite プロキシ設定でAPIリクエストを同一オリジンに見せる。全APIリクエストに `credentials: 'include'` を設定する。フロントエンド統合フェーズで検証する。

## ロードマップへの影響

リサーチに基づく推奨フェーズ構成:

### フェーズ1: プロジェクト基盤・DBセットアップ
**根拠:** すべての上位レイヤーが依存する基盤であり、最初に確定させる必要がある。セッションシークレットの環境変数管理・SQLite WALモード設定もここで行う。
**成果物:** DBスキーマ定義（users / sessions / todos / categories テーブル）、Drizzle マイグレーション、環境変数設定、WALモード設定
**対処する機能:** DB スキーマはすべての機能の基盤（todos・categories の属性設計を含む）
**回避する落とし穴:** セッションシークレットのハードコーディング防止、SQLite WALモード未設定防止

### フェーズ2: バックエンド認証
**根拠:** Todo を含む他のすべてのエンドポイントが認証に依存するため、認証が先に来る必要がある。セキュリティの核心であり、ここで落とし穴を踏むとすべてに影響する。
**成果物:** ユーザー登録・ログイン・ログアウト API、セッション管理（有効期限・スライド延長）、セッション固定攻撃防止、CSRF対策、Cookieセキュリティフラグ設定
**使用技術:** Hono 4.12.x + hono-sessions + Bun.password（argon2id） + Zod
**回避する落とし穴:** セッション固定攻撃、CSRF対策不完全、セッションシークレット管理、MemoryStore使用

### フェーズ3: バックエンドTodo API
**根拠:** 認証ミドルウェアが確立されてから保護 API を構築する。リポジトリ層で userId を必須引数にするパターンを徹底してIDORを防ぐ。
**成果物:** Todo CRUD エンドポイント（作成・一覧・更新・削除・完了切り替え）、カテゴリ API、フィルタリング・ソート対応クエリ、userId インデックス設定
**使用技術:** Hono ルーター + Drizzle ORM + Zod バリデーション
**回避する落とし穴:** IDOR（不正アクセス）、N+1 クエリ、SQLインジェクション

### フェーズ4: フロントエンド基盤・認証UI
**根拠:** フロントエンドの全機能の土台となる基盤（APIクライアント・ルーティング・状態管理設定）と、バックエンド認証との統合を同フェーズで行う。CORS・Cookie 設定の問題は統合直後に発見・修正できる。
**成果物:** Vite + React + Tailwind CSS v4 セットアップ、APIクライアント（credentials: 'include'）、React Router + 認証ガード、Zustand 認証ストア、ログイン・登録画面
**使用技術:** React 19 + Vite 6 + Tailwind CSS v4 + Zustand + TanStack Query
**回避する落とし穴:** CORS・Cookie設定ミスマッチ（Viteプロキシで早期解決）

### フェーズ5: フロントエンドTodo UI（コア）
**根拠:** API と認証 UI が揃った後に構築する。ここでコアの UX を確立し、次のフェーズでアニメーション・インタラクションを乗せる。
**成果物:** Todo 一覧・作成・編集・削除・完了切り替え UI、カテゴリフィルタリング・ソート、TanStack Query による状態管理とキャッシュ
**使用技術:** React + TanStack Query + Tailwind CSS v4
**実装するもの:** features/todos/ コンポーネント群、useTodos カスタムフック

### フェーズ6: リッチUI・アニメーション・UX仕上げ
**根拠:** コア機能が動作してから UI の品質を高める。プロジェクト要件として「リッチなUI・アニメーション充実」が明示されているため、このフェーズはスキップ不可。
**成果物:** Motion によるチェックアニメーション・リスト更新アニメーション、期限切れ・本日期限のハイライト、楽観的UI更新（optimistic updates）、レスポンシブデザイン対応
**使用技術:** Motion 12.x + TanStack Query（optimistic updates）
**実装するもの:** アニメーション付き TodoItem、ハイライト色分け、optimistic mutations

### フェーズ順序の根拠

- **DB → 認証 → Todo API → フロントエンド:** ARCHITECTURE.md が推奨する依存関係に沿った構築順序。各レイヤーが直前のレイヤーに依存するため、この順序が手戻りを最小化する。
- **認証を最初に完成させる:** FEATURES.md の依存関係グラフ通り、セッション管理が Todo CRUD 全ての前提条件。認証が不完全な状態で Todo 機能を作ると後から認証を追加するコストが高くなる。
- **コア UI とアニメーション UI を分離:** フェーズ5でコア機能の動作を確認してからフェーズ6でアニメーションを追加することで、デバッグのノイズを低減できる。
- **セキュリティ落とし穴は早期対処:** PITFALLS.md の重大な落とし穴（セッション固定・IDOR・CSRF）は該当フェーズの実装開始時点から組み込む。後から追加するのではなく、設計段階で盛り込む。

### リサーチフラグ

計画中に詳細なリサーチが必要になりそうなフェーズ:
- **フェーズ2（バックエンド認証）:** hono-sessions の具体的な API と CSRF ミドルウェアの設定方法は公式ドキュメントの確認が推奨。セッション固定攻撃防止の実装が Hono のセッション API とどう統合するか要確認。
- **フェーズ6（アニメーション）:** Motion 12.x の React 19 対応状況と具体的なアニメーション API（layout animations, shared element transitions）は、実装前に公式ドキュメントを参照すること。

標準的なパターンを持つフェーズ（research-phase をスキップ可能）:
- **フェーズ1（DBセットアップ）:** Drizzle ORM の公式ドキュメントが充実、bun:sqlite との統合手順が明確。WALモード設定も定型コードのみ。
- **フェーズ3（Todo CRUD API）:** Hono の REST API パターンが確立されており、Drizzle クエリビルダーのドキュメントも充実。リポジトリパターンの実装例多数。
- **フェーズ4（フロントエンド基盤）:** Vite + React + Tailwind CSS v4 のセットアップは公式ドキュメントと豊富な事例で迷わない。
- **フェーズ5（Todo UI コア）:** TanStack Query の CRUD パターンは最もドキュメントが整備された領域の一つ。

## 信頼度評価

| 領域 | 信頼度 | 備考 |
|------|------------|-------|
| Stack | HIGH | バージョン番号・互換性・インストールコマンドまで公式ドキュメントで検証済み |
| Features | HIGH（コア）/ MEDIUM（差別化） | コア機能はOWASP・標準Todoアプリ分析から高信頼。差別化要因はユーザー反応の推定を含む |
| Architecture | HIGH | OWASP・Hono公式・Drizzle公式等の権威ある情報源で検証済み |
| Pitfalls | HIGH | セキュリティ関連はOWASP・公式ドキュメントで検証。SQLite WALモードは実装経験則も豊富 |

**総合信頼度:** HIGH

### 対処すべきギャップ

- **hono-sessions の本番実用性:** hono-sessions パッケージは MEDIUM 信頼度。セッションストアのSQLite永続化が hono-sessions で直接サポートされているか、または custom store の実装が必要かを実装フェーズで確認する。代替として express-session + connect-sqlite3 の組み合わせも検討。
- **Tailwind CSS v4 の Vite 統合:** Tailwind v4 は PostCSS プラグイン不要で Vite プラグイン直接使用とされているが、`@vitejs/plugin-react` との組み合わせでの設定詳細は実装時に公式ドキュメントを参照すること。
- **Bun 1.3.x の Node 互換性:** Bun 1.2.x では並列クエリ実行時のバグが報告されており、1.3.x 以上を必ず使用すること。本番 Bun 使用時の残存互換性問題は実装中に注意が必要。
- **セッション有効期限のスライド延長実装:** hono-sessions での自動スライド延長（操作ごとに有効期限をリセット）の具体的な実装方法はリサーチ未確定。express-session の `rolling: true` 相当機能の有無を確認する。

## 情報源

### プライマリ（HIGH信頼度）
- [Bun公式 SQLiteドキュメント](https://bun.com/docs/runtime/sqlite) — bun:sqlite の性能・API
- [Hono公式ドキュメント](https://hono.dev/docs/) — v4.12.x、ルーター構成・ベストプラクティス
- [Drizzle ORM公式 bun:sqlite](https://orm.drizzle.team/docs/connect-bun-sqlite) — 公式サポート確認
- [OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) — セッションセキュリティ標準
- [OWASP CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) — CSRF対策標準実装
- [React v19リリース](https://react.dev/blog/2024/12/05/react-19) — 最新v19.2.4確認
- [Tailwind CSS v4.0リリース](https://tailwindcss.com/blog/tailwindcss-v4) — CSS-first設定確認
- [Zod v4リリースノート](https://zod.dev/v4) — v4.3.6、パース速度6.5倍向上確認
- [SQLite Concurrent Writes and "database is locked" errors](https://tenthousandmeters.com/blog/sqlite-concurrent-writes-and-database-is-locked-errors/) — WALモードと並行書き込み
- [Session Fixation Attack Vulnerabilities — Sourcery](https://www.sourcery.ai/vulnerabilities/session-fixation-attack) — セッション固定攻撃の解説

### セカンダリ（MEDIUM信頼度）
- [hono-sessions npm](https://www.npmjs.com/package/hono-sessions) — セッションミドルウェア確認
- [React State Management 2025](https://www.developerway.com/posts/react-state-management-2025) — 状態管理選択の根拠
- [Building Production-Ready Hono APIs](https://medium.com/@yannick.burkard/building-production-ready-hono-apis-a-modern-architecture-guide-fed8a415ca96) — レイヤードアーキテクチャパターン
- [GitHub: bun-hono-drizzle-sqlite starter](https://github.com/ajalzahrani/bun-hono-drizzle-sqlite) — 実装例パターン
- [Password Hashing Guide 2025](https://guptadeepak.com/the-complete-guide-to-password-hashing-argon2-vs-bcrypt-vs-scrypt-vs-pbkdf2-2026/) — Argon2idのOWASP推奨確認
- [How to fix cookies not persisting using CORS](https://minhajuddin.com/2025/02/17/how-to-fix-cookies-not-persisting-in-cors/) — SPA+APIのCORS Cookie問題

---
*リサーチ完了: 2026-03-12*
*ロードマップ作成準備: 完了*
