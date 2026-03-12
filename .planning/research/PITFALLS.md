# 落とし穴リサーチ

**Domain:** マルチユーザーTodoアプリ（Node/Bun + SQLite + セッション認証）
**Researched:** 2026-03-12
**Confidence:** HIGH（セキュリティ関連はOWASP・公式ドキュメントで検証済み）

---

## 重大な落とし穴

### 落とし穴1: ログイン後のセッションID未再生成（セッション固定攻撃）

**何が問題になるか:**
ログイン前に発行されたセッションIDをログイン後もそのまま使い続けると、攻撃者があらかじめ既知のセッションIDをユーザーに割り当てることで、ログイン後のセッションを乗っ取れる（セッション固定攻撃）。

**なぜ起こるか:**
`express-session`は`req.session.regenerate()`を提供しているが、呼び出しは開発者の責任。認証ロジックを実装するときに「ユーザー情報をセッションに保存する」ことに集中し、「セッションIDを切り替える」ことを見落とす。

**避ける方法:**
- ログイン成功直後に`req.session.regenerate()`（または相当のAPI）を必ず呼ぶ
- セッション再生成後に必要なセッションデータ（user_id等）を新セッションにコピーする
- パスワード変更・権限昇格のタイミングでも同様に再生成する

```javascript
// ログインハンドラの必須パターン
req.session.regenerate((err) => {
  if (err) return next(err);
  req.session.userId = user.id;  // 再生成後に設定
  res.redirect('/todos');
});
```

**警告サイン:**
- ログイン前後でセッションIDが変わっていない（Cookieの値をDevToolsで確認）
- セッション再生成のコードがログインハンドラに存在しない

**対処すべきフェーズ:** 認証・セッション管理の実装フェーズ

---

### 落とし穴2: IDOR — 他ユーザーのTodoを操作できる認可バグ

**何が問題になるか:**
`GET /todos/:id`や`DELETE /todos/:id`で、ログイン済みであれば誰でも任意のTodo IDを指定してアクセス・操作できてしまう。SQLiteはアプリケーション外部にユーザー分離の仕組みを持たないため、アプリ側で明示的に検証しない限りすべてのデータが横断アクセス可能になる。

**なぜ起こるか:**
「認証済みであれば操作できる」と「自分のリソースだけ操作できる」を混同する。CRUDの実装時に認証チェックを追加したことで安心し、認可（所有権確認）チェックを追加し忘れる。

**避ける方法:**
- すべてのTodo CRUDクエリに`WHERE id = ? AND user_id = ?`を必ず含める（user_idだけのフィルタリングではなく両方）
- 取得結果が0行の場合は404を返す（403でもよいが404の方が情報漏洩リスクが低い）
- カテゴリ・優先度などTodoに紐づくすべてのリソースにも同様の所有権チェックを適用する

```sql
-- 安全なパターン（user_idを必ず条件に含める）
SELECT * FROM todos WHERE id = ? AND user_id = ?
```

**警告サイン:**
- Todo取得・更新・削除のSQL/クエリにuser_id条件がない
- 別ユーザーでログインして他ユーザーのTodo IDを直接叩いたら200が返る

**対処すべきフェーズ:** Todo CRUD実装フェーズ（実装開始時から徹底すること）

---

### 落とし穴3: CSRF対策の欠落または不完全な実装

**何が問題になるか:**
セッションCookieを使った認証では、悪意あるサイトが被害者のブラウザを通じてAPIへ状態変更リクエスト（Todoの削除・作成等）を送信できる（CSRF攻撃）。

**なぜ起こるか:**
- 「SameSite=Laxを設定したから大丈夫」と思い込む（GETリクエストへの攻撃は防げるが、フォームPOSTは一部許容される）
- SPAとAPIが同一オリジンなら不要と判断するが、後でオリジンが分離した際に無防備になる
- フロントエンドとAPIのオリジンが異なる（例: localhost:5173とlocalhost:3000）場合にCSRF保護の要否を見誤る

**避ける方法:**
- セッションCookieに`SameSite=Strict`を設定する（同一オリジンの場合はこれが最も強力）
- SPA+別オリジンAPIの場合はDouble Submit Cookie（HMAC署名付き）パターンを採用（`csrf-csrf`パッケージ推奨）
- ステート変更操作にはGETを使用しない（DELETEはフォームから実行しないのでSPA的には問題ないが原則として守る）
- XSSを防ぐことがCSRF対策の前提条件（XSSがあるとCSRFトークンも無効化される）

**警告サイン:**
- CookieにSameSite属性が設定されていない
- セッションCookieがHttpOnlyでない（XSSでの窃取リスク）
- 状態変更APIがCSRFトークン検証をスキップしている

**対処すべきフェーズ:** 認証・セッション管理の実装フェーズ（Cookie設定時）

---

### 落とし穴4: SQLite WALモード未設定による「database is locked」エラー

**何が問題になるか:**
デフォルトのロールバックジャーナルモードでは、書き込みトランザクション中は他のすべての読み取り・書き込みがブロックされる。複数のリクエストが同時に到達する環境（通常のWebアプリ）では`SQLITE_BUSY`エラーが頻発し、アプリが断続的にエラーを返す。

**なぜ起こるか:**
開発中は1ユーザーが順番にリクエストするため発生しない。少し負荷が増えると突然クラッシュする。WALモードの存在自体を知らないか、「あとで設定しよう」と先送りする。

**避ける方法:**
- アプリ起動時に必ずWALモードとbusy_timeoutを設定する

```javascript
// 起動時の必須PRAGMA設定
db.pragma('journal_mode = WAL');
db.pragma('busy_timeout = 5000');  // ms
```

- 書き込みを伴うトランザクションは`BEGIN IMMEDIATE`で開始する（通常のBEGINは後でSQLITE_BUSYになり得る）
- トランザクションは必要最小限の短時間で完結させる

**警告サイン:**
- ログに`SQLITE_BUSY`または`database is locked`が散見される
- 開発では問題ないが負荷テストやステージング環境でエラーが出る
- `PRAGMA journal_mode`を設定するコードが存在しない

**対処すべきフェーズ:** DBセットアップ・マイグレーション初期フェーズ（最初から設定）

---

### 落とし穴5: セッションシークレットのハードコーディングまたは弱い値

**何が問題になるか:**
セッションシークレットが`'secret'`や`'keyboard cat'`のような固定文字列の場合、攻撃者がセッションCookieを偽造できる。コードをGitHubに公開した瞬間にシークレットが漏洩する。

**なぜ起こるか:**
チュートリアルのサンプルコードをそのまま流用する。`.env`ファイルのロード（`dotenv`の設定）を忘れて`process.env.SESSION_SECRET`がundefinedになり、undefined→文字列として動いてしまう。

**避ける方法:**
- シークレットは必ず環境変数で管理する（`.env`を`.gitignore`に追加）
- 最低32バイトのランダムな値を使用する: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
- アプリ起動時にシークレットの存在を検証してundefinedなら起動失敗させる

```javascript
if (!process.env.SESSION_SECRET) {
  throw new Error('SESSION_SECRET environment variable is required');
}
```

**警告サイン:**
- `secret: 'some-string'`がコード中にハードコードされている
- `.env`ファイルが`.gitignore`に含まれていない
- 起動時にSESSION_SECRETの検証コードがない

**対処すべきフェーズ:** プロジェクト初期セットアップフェーズ（最初から）

---

### 落とし穴6: SPA+APIのCORSとCookie設定のミスマッチ

**何が問題になるか:**
フロントエンド（例: Vite dev server `localhost:5173`）とAPIサーバー（例: `localhost:3000`）がオリジンを分ける構成では、`credentials: 'include'`と`Access-Control-Allow-Credentials: true`と`Access-Control-Allow-Origin`（ワイルドカード不可）の三点セットが揃わないとCookieが送受信できない。ログインは成功するのにAPIを叩くたびにセッションが消える症状が発生する。

**なぜ起こるか:**
- 本番では同一オリジン配信を想定しているが開発中はオリジン分離になる
- `cors({ origin: '*' })`と`credentials: true`を同時に設定するとエラー（ブラウザが拒否）
- フロントエンドのfetch/axiosで`credentials: 'include'`を忘れる

**避ける方法:**
- 開発時はViteのプロキシ設定でAPIリクエストを同一オリジンに見せる（最も簡単）
- プロキシを使わない場合はCORSを正しく設定: `origin: 'http://localhost:5173'`（具体的なオリジン）+ `credentials: true`
- すべてのAPIリクエストに`credentials: 'include'`を設定する
- 本番では同一オリジン配信（フロントエンドをAPIサーバーから配信）でこの問題を完全回避できる

**警告サイン:**
- ログインAPIは200を返すがその後のAPIコールで401が返る
- DevToolsのNetworkでSet-CookieがあるのにCookieが送信されていない
- `Access-Control-Allow-Origin: *`と`Access-Control-Allow-Credentials: true`が同時に設定されている

**対処すべきフェーズ:** フロントエンドとAPIの統合フェーズ

---

## 技術的負債パターン

合理的に見えるが長期的に問題を生むショートカット。

| ショートカット | 短期的メリット | 長期的コスト | 許容される場合 |
|----------|-------------------|----------------|-----------------|
| デフォルトのMemoryStoreでセッション管理 | 設定不要ですぐ動く | プロセス再起動でセッション全消滅、メモリリーク（本番では使用不可） | 開発時のみ（本番では必ずSQLite/Redis等のストアを使用） |
| マイグレーションなしで`CREATE TABLE IF NOT EXISTS`でスキーマ管理 | シンプル | スキーマ変更のたびに手動対応が必要、チームで環境差異が発生 | 最初のプロトタイプのみ（早期にmigrationツール導入） |
| SQLiteの相対パス（`./db.sqlite`）でDB接続 | コード短い | `npm start`を実行するディレクトリによってDBファイルの場所が変わる | 決して許容しない（`path.join(__dirname, 'db.sqlite')`を使う） |
| bcryptのラウンド数を低く設定（8以下） | ハッシュ速い、テスト速い | 総当たり攻撃への耐性が低下 | テストコード内のみ（本番は12以上） |
| セッションの有効期限を設定しない | 実装省略 | 永続セッションがDB肥大化を招く、セキュリティリスク | 決して許容しない |

---

## インテグレーションの落とし穴

外部コンポーネントに接続する際のよくある間違い。

| インテグレーション | よくある間違い | 正しいアプローチ |
|-------------|----------------|------------------|
| better-sqlite3 + Bun | BunでNODE_MODULE_VERSIONミスマッチによりコンパイルエラーになる | BunランタイムならBun組み込みの`bun:sqlite`を使う（3-6倍高速）。NodeならそのままOK |
| フロントエンドフレームワーク + 開発サーバー | 開発時のCORSエラーを個別対応し続ける | Vite/Webpack dev serverのproxyを設定して開発時から同一オリジンに統一 |
| SQLiteセッションストア | セッションテーブルが自動作成されず起動エラー | ライブラリ（`better-sqlite3-session-store`等）のREADMEに従いスキーマを初期化するコードを追加 |
| express-session + SQLite | セッション期限切れレコードが自動削除されずDBが肥大化 | `express-session-sqlite`等の定期クリーンアップ機能を有効化、またはcronで定期削除 |

---

## パフォーマンスの罠

小規模では動作するが使用量の増加で失敗するパターン。

| 罠 | 症状 | 予防策 | 破綻するスケール |
|------|----------|------------|----------------|
| WALモード未設定での同時書き込み | 断続的な500エラー、`SQLITE_BUSY` | 起動時に`PRAGMA journal_mode=WAL`を設定 | 同時書き込みが2リクエスト以上の時点 |
| Todosクエリにuser_idインデックスなし | ユーザー数増加で検索が全テーブルスキャンになる | `CREATE INDEX idx_todos_user_id ON todos(user_id)` | 数千件のTodo登録時 |
| N+1クエリ（Todoリスト取得でカテゴリを別クエリで取得） | レスポンスタイムがTodo件数に比例して増加 | JOINで一括取得するSQLに変更 | 1ユーザーあたり50件超 |
| セッション検索にインデックスなし | 全リクエストのセッション検索が遅くなる | セッションテーブルの`sid`カラムにUNIQUEインデックス（通常ライブラリが自動作成するが確認） | アクティブセッション数が数百以上 |

---

## セキュリティの間違い

| 間違い | リスク | 予防策 |
|---------|------|------------|
| セッションCookieにHttpOnly未設定 | XSSでCookieが盗まれセッション乗っ取り | `httpOnly: true`をCookieオプションに明示的に設定（デフォルトはfalseのライブラリがある） |
| セッションCookieにSecure未設定（本番） | HTTP経由でCookieが平文送信される | `secure: true`を設定、または`secure: process.env.NODE_ENV === 'production'`で環境分岐 |
| ユーザー名の存在確認でタイミング差が出るログインエラー | タイミング攻撃で有効なユーザー名を列挙できる | ユーザーが存在しない場合もダミーのbcryptハッシュと比較する（常に同じ時間を消費させる） |
| パスワードリセットなしでの平文パスワードの一時保存 | DB漏洩時に平文パスワードが露出 | このプロジェクトではパスワードリセット非対応なので実装しない（スコープ外を実装しない） |
| SQLインジェクション（文字列結合でクエリ構築） | 任意のデータ操作・漏洩 | プレースホルダー（`?`またはnamed params）を必ず使用。文字列連結でSQLを組み立てない |
| ログインAPIにレートリミットなし | パスワード総当たり攻撃（ブルートフォース） | `express-rate-limit`でログインエンドポイントに回数制限を設ける |

---

## UXの落とし穴

このドメインでよくあるユーザーエクスペリエンスの間違い。

| 落とし穴 | ユーザーへの影響 | より良いアプローチ |
|---------|-------------|-----------------|
| セッション期限切れをフロントエンドで検知せず | APIが401を返してもUIが反応しない、ユーザーが操作不能になる | 401レスポンスをグローバルにインターセプトしてログインページにリダイレクト |
| Todoの楽観的更新なし（APIレスポンス待ちでUIが固まる） | チェックボックスをクリックしても反応が遅く感じる | 完了切り替えは楽観的にUIを更新し、エラー時にロールバック |
| フォームバリデーションがサーバー側のみ | ネットワーク遅延のたびにバリデーションエラーが遅れて表示 | クライアント側でも最低限のバリデーション（空チェック等）を実装 |
| ログアウト後もブラウザバックで画面が見える | 機密情報（Todoリスト）がキャッシュから表示される | APIレスポンスに`Cache-Control: no-store`を設定 |

---

## 「完成に見えるが実はまだ」チェックリスト

- [ ] **セッション再生成:** ログイン処理後のセッションIDがログイン前と異なる — DevToolsでCookie値の変化を確認
- [ ] **IDOR防止:** 別ユーザーのTodo IDを使ったAPIリクエストが404/403を返す — 手動テストまたはテストケースで確認
- [ ] **SQLite WALモード:** `PRAGMA journal_mode`の確認クエリが`wal`を返す — `db.pragma('journal_mode')`で確認
- [ ] **セッションストアが永続化:** サーバー再起動後もセッションが継続する（MemoryStoreでない）— サーバー再起動して再ログイン不要なことを確認
- [ ] **Cookieセキュリティ属性:** 本番環境でSecure+HttpOnly+SameSiteが設定されている — ブラウザDevToolsのCookieタブで確認
- [ ] **セッションシークレットが環境変数:** `SESSION_SECRET`が`.env`から読み込まれ、コードにハードコードされていない
- [ ] **SQLインジェクション対策:** すべてのクエリがプレースホルダーを使用している — コードレビューで文字列連結クエリがないことを確認

---

## リカバリ戦略

予防にもかかわらず落とし穴が発生した場合のリカバリ方法。

| 落とし穴 | リカバリコスト | リカバリ手順 |
|---------|---------------|----------------|
| セッション固定攻撃の見落とし | LOW | ログインハンドラに`req.session.regenerate()`を追加するだけ。既存コードへの影響は最小 |
| IDORバグの発見 | MEDIUM | 全CRUDエンドポイントを列挙してuser_id条件を追加。テストケースも追加して再発防止 |
| SQLite WALモード未設定 | LOW | 起動スクリプトにPRAGMA設定を1行追加するだけ。既存データへの影響なし |
| セッションシークレット漏洩 | HIGH | 全ユーザーの既存セッションを無効化（セッションテーブルをTRUNCATEまたはDBシークレット変更）、新しいシークレットを生成 |
| MemoryStoreを本番で使用していた | MEDIUM | SQLiteセッションストアに移行。ユーザーは再ログインが必要になる（事前告知推奨） |
| マイグレーション管理をしていなかった | HIGH | 現在のスキーマを初期マイグレーションとして記録、以降はマイグレーションツールで管理。手戻りが大きい |

---

## 落とし穴とフェーズの対応表

ロードマップのフェーズがこれらの落とし穴にどう対処すべきか。

| 落とし穴 | 予防フェーズ | 検証方法 |
|---------|------------------|--------------|
| セッション固定攻撃 | 認証実装フェーズ | ログイン前後でCookieの値が変わることをDevToolsで確認 |
| IDOR（不正アクセス） | Todo CRUD実装フェーズ | 異なるユーザーアカウントで相互アクセスを試みるテスト |
| CSRF対策 | 認証実装フェーズ（Cookie設定時） | SameSite属性がDevToolsで確認できる |
| SQLite WALモード | DBセットアップフェーズ（最初） | `PRAGMA journal_mode`クエリで`wal`を確認 |
| セッションシークレット管理 | プロジェクト初期セットアップ | `.env`が`.gitignore`に入り、コードにハードコードがないことを確認 |
| CORS+Cookie設定ミス | フロントエンド統合フェーズ | ログイン後の認証済みAPIコールが成功することを確認 |
| MemoryStoreの使用 | 認証実装フェーズ | サーバー再起動後にセッションが維持されることを確認 |
| SQLインジェクション | DB実装フェーズ（全体） | 全クエリのコードレビュー、入力に`'; DROP TABLE todos; --`を試みる |
| better-sqlite3 vs bun:sqlite | プロジェクト初期セットアップ | ランタイム確定時に適切なドライバーを選択する |

---

## 情報源

- [OWASP CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) — CSRF防止パターン（HIGH信頼度）
- [Poor Express Authentication Patterns — Liran Tal](https://lirantal.com/blog/poor-express-authentication-patterns-nodejs) — Expressセッション管理の実際の落とし穴（HIGH信頼度）
- [SQLite Concurrent Writes and "database is locked" errors](https://tenthousandmeters.com/blog/sqlite-concurrent-writes-and-database-is-locked-errors/) — WALモードと並行書き込み（HIGH信頼度）
- [Session Fixation Attack Vulnerabilities — Sourcery](https://www.sourcery.ai/vulnerabilities/session-fixation-attack) — セッション固定攻撃の解説（HIGH信頼度）
- [better-sqlite3 GitHub Discussions #1057](https://github.com/WiseLibs/better-sqlite3/discussions/1057) — Bun vs better-sqlite3パフォーマンス比較（MEDIUM信頼度）
- [Express-session GitHub Repo](https://github.com/expressjs/session) — セッション管理の公式ドキュメント（HIGH信頼度）
- [Snyk: How to protect Node.js apps from CSRF attacks](https://snyk.io/blog/how-to-protect-node-js-apps-from-csrf-attacks/) — Node.js固有のCSRF対策（HIGH信頼度）
- [How to fix cookies not persisting using CORS — Simplicity](https://minhajuddin.com/2025/02/17/how-to-fix-cookies-not-persisting-in-cors/) — SPA+APIのCORS Cookie問題（MEDIUM信頼度）

---
*落とし穴リサーチ対象: マルチユーザーTodoアプリ（Node/Bun + SQLite + セッション認証）*
*リサーチ日: 2026-03-12*
