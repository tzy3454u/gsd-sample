# ロードマップ: Todo App

## 概要

フルスタック構成（フロントエンド → API → DB）の学習を目的としたマルチユーザー対応Todoアプリを段階的に構築する。DBスキーマと認証基盤を最初に確立し、Todo APIを積み重ね、フロントエンドで機能を画面に繋ぎ、最後にリッチなUIで仕上げる。各フェーズが独立して検証可能であり、手戻りを最小化する依存関係順の構成。

## フェーズ

**フェーズ番号付け:**
- 整数フェーズ (1, 2, 3): 計画されたマイルストーン作業
- 小数フェーズ (2.1, 2.2): 緊急挿入（INSERTEDマーク付き）

小数フェーズは数値順で前後の整数の間に配置されます。

- [x] **Phase 1: Foundation & DB Setup** - プロジェクト基盤・DBスキーマ・セキュリティアーキテクチャを確立する
- [x] **Phase 2: Backend Authentication API** - 認証・セッション管理のAPIエンドポイントを実装する (completed 2026-03-13)
- [x] **Phase 3: Backend Todo API** - Todo CRUD・フィルタリング・ソートのAPIエンドポイントを実装する (completed 2026-03-13)
- [x] **Phase 4: Frontend Foundation & Auth UI** - フロントエンド基盤と認証画面を構築し、バックエンドと統合する (completed 2026-03-14)
- [x] **Phase 5: Frontend Todo UI** - Todo管理画面を構築し、APIと統合する (completed 2026-03-14)
- [x] **Phase 6: Rich UI & UX Polish** - アニメーション・楽観的UI更新でリッチな体験を完成させる (completed 2026-03-15)

## フェーズ詳細

### Phase 1: Foundation & DB Setup
**Goal**: プロジェクトの全レイヤーが依存するDB基盤とセキュリティアーキテクチャを確立する
**Depends on**: Nothing (first phase)
**Requirements**: AUTH-04, AUTH-05, AUTH-06, AUTH-07
**Success Criteria** (TRUEでなければならないこと):
  1. セッションCookieにHttpOnly・Secure・SameSite属性が設定された状態でAPIが動作する
  2. セッションに有効期限が存在し、操作中にスライド延長される仕組みが実装されている
  3. CSRF対策ミドルウェアがstate-changing requestに適用されている
  4. ログイン成功時にセッションIDが再生成される（旧IDが無効化される）ことをcurlで確認できる
**Plans:** 2/2 plans executed
Plans:
- [x] 01-01-PLAN.md — Monorepo scaffolding, DB schema, Hono server with CORS and session middleware (AUTH-07, AUTH-04 partial)
- [x] 01-02-PLAN.md — CSRF middleware, sliding session extension, session regeneration helper (AUTH-04, AUTH-05, AUTH-06)

### Phase 2: Backend Authentication API
**Goal**: ユーザーの登録・ログイン・ログアウト・セッション管理のAPIエンドポイントをcurlで検証可能な状態で提供する
**Depends on**: Phase 1
**Requirements**: AUTH-01, AUTH-02, AUTH-03, AUTH-08, AUTH-09
**Success Criteria** (TRUEでなければならないこと):
  1. curlでユーザー登録リクエストを送ると新規ユーザーがDBに作成される
  2. curlでログインリクエストを送るとセッションCookieが発行される
  3. curlでログアウトリクエストを送るとセッションが無効化される
  4. curlでセッション一覧取得APIを呼ぶとデバイス別のアクティブセッション一覧が返る
  5. curlで特定セッション無効化APIを呼ぶとそのセッションが即座に無効化される
**Plans:** 2/2 plans complete
Plans:
- [ ] 02-01-PLAN.md — Register/Login/Logout エンドポイント + 認証インフラ (AUTH-01, AUTH-02, AUTH-03)
- [ ] 02-02-PLAN.md — セッション一覧・セッション無効化エンドポイント (AUTH-08, AUTH-09)

### Phase 3: Backend Todo API
**Goal**: TodoのCRUD・完了切り替え・フィルタリング・ソートのAPIエンドポイントをcurlで検証可能な状態で提供する（IDOR防止を含む）
**Depends on**: Phase 2
**Requirements**: TODO-01, TODO-02, TODO-03, TODO-04, TODO-05, TODO-06, TODO-07, TODO-08, TODO-09, TODO-10
**Success Criteria** (TRUEでなければならないこと):
  1. curlでTodo作成リクエストを送るとタイトル付きTodoがDBに作成される
  2. curlでTodo一覧取得APIを呼ぶと自分のTodoのみが返り、他ユーザーのTodoは含まれない
  3. curlでTodo更新APIを呼ぶとタイトル・説明・期限・優先度・カテゴリが変更される
  4. curlでTodo削除APIを呼ぶとそのTodoが削除され、一覧から消える
  5. curlで完了切り替えAPIを呼ぶとTodoの完了/未完了状態がトグルされる
  6. curlでフィルタリング・ソートパラメータ付きでリクエストすると絞り込まれた結果が返る
**Plans:** 3/3 plans complete
Plans:
- [ ] 03-01-PLAN.md — Category CRUD API + Todo repository/service foundation (TODO-06)
- [ ] 03-02-PLAN.md — Todo CRUD + toggle routes, app.ts registration, integration tests (TODO-01, TODO-02, TODO-03, TODO-04, TODO-05, TODO-07, TODO-08)
- [ ] 03-03-PLAN.md — Todo filtering/sorting/pagination + full regression tests (TODO-02, TODO-06, TODO-09, TODO-10)

### Phase 4: Frontend Foundation & Auth UI
**Goal**: フロントエンド基盤を構築し、バックエンドの認証機能をブラウザから使えるUIとして提供する
**Depends on**: Phase 2
**Requirements**: (Phase 1-2の要件をブラウザで観察可能にする。新規要件ID割り当てなし)
**Success Criteria** (TRUEでなければならないこと):
  1. ユーザーがブラウザでユーザー名・パスワードを入力してアカウントを作成できる
  2. ユーザーがログインしてブラウザのセッション間でログイン状態を維持できる
  3. ユーザーがどのページからでもログアウトボタンを押してログアウトできる
  4. ユーザーがアクティブなセッション一覧をデバイス別に確認し、特定セッションを無効化できる
  5. 認証が必要なページへの未認証アクセスがログインページにリダイレクトされる
**Plans:** 3/3 plans complete
Plans:
- [ ] 04-01-PLAN.md — Viteスキャフォールド + APIクライアント(CSRF対応) + ルーティング基盤 + テストインフラ
- [ ] 04-02-PLAN.md — ログイン/登録フォーム (RHF+Zod) + LoginPageタブ切り替え + ユニットテスト
- [ ] 04-03-PLAN.md — セッション管理UI + ユーザーメニュー + ブラウザ検証チェックポイント

### Phase 5: Frontend Todo UI
**Goal**: バックエンドのTodo APIをブラウザから使えるUIとして提供し、全CRUD操作・フィルタリング・ソートを画面から実行できる状態にする
**Depends on**: Phase 3, Phase 4
**Requirements**: (Phase 3の要件をブラウザで観察可能にする。新規要件ID割り当てなし)
**Success Criteria** (TRUEでなければならないこと):
  1. ユーザーがブラウザからタイトル付きTodoを作成でき、作成後すぐに一覧に表示される
  2. ユーザーがTodoをクリックして編集し、タイトル・説明・期限・優先度・カテゴリを変更して保存できる
  3. ユーザーがTodoを削除でき、削除後すぐに一覧から消える
  4. ユーザーがチェックボックスをクリックしてTodoの完了/未完了を切り替えられる
  5. ユーザーが完了/未完了フィルターおよび期限順・優先度順ソートを操作できる
**Plans:** 2/2 plans complete
Plans:
- [ ] 05-01-PLAN.md — Todo APIクライアント + TanStack Queryフック + TodoList/TodoItem/TodoCreateInputコンポーネント (TODO-01, TODO-02, TODO-05, TODO-09, TODO-10)
- [ ] 05-02-PLAN.md — TodoEditModal + DashboardPage統合 + ブラウザ検証チェックポイント (TODO-03, TODO-04, TODO-06, TODO-07, TODO-08)

### Phase 6: Rich UI & UX Polish
**Goal**: アニメーション・楽観的UI更新を実装し、「リッチなUI・アニメーション充実」の要件を満たすプロダクト品質の体験を提供する
**Depends on**: Phase 5
**Requirements**: UX-01, UX-02
**Success Criteria** (TRUEでなければならないこと):
  1. Todoのチェックボックスをクリックするとアニメーションがトリガーされ、視覚的フィードバックが即座に現れる
  2. Todoの作成・削除・並び替えに滑らかなトランジションアニメーションが付いている
  3. APIレスポンスを待たずにUIが即時更新され（楽観的UI更新）、エラー時は自動的にロールバックされる
**Plans:** 2/2 plans complete
Plans:
- [ ] 06-01-PLAN.md — 楽観的UI更新 (TanStack Query onMutate/onError/onSettled) + Sonnerトースト通知 + motion/sonner依存追加 (UX-02)
- [ ] 06-02-PLAN.md — Motion 12アニメーション: カスタムSVGチェックボックス + AnimatePresenceリスト入退場 + モーダル開閉アニメーション + 目視検証 (UX-01)

## 進捗

**実行順序:**
フェーズは数値順に実行: 1 → 2 → 3 → 4 → 5 → 6

| フェーズ | プラン完了 | ステータス | 完了日 |
|-------|----------------|--------|-----------|
| 1. Foundation & DB Setup | 2/2 | Complete | 2026-03-12 |
| 2. Backend Authentication API | 2/2 | Complete   | 2026-03-13 |
| 3. Backend Todo API | 3/3 | Complete   | 2026-03-13 |
| 4. Frontend Foundation & Auth UI | 3/3 | Complete   | 2026-03-14 |
| 5. Frontend Todo UI | 2/2 | Complete   | 2026-03-14 |
| 6. Rich UI & UX Polish | 2/2 | Complete   | 2026-03-15 |
