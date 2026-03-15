# Requirements: Todo App

**Defined:** 2026-03-12
**Core Value:** SQLiteにアクセスするAPIサーバーと、それを利用するWebアプリケーションのフルスタック構成を通じて、API設計・DB設計・フロントエンド連携の全体像を理解できること。

## v1 要件

初回リリースの要件。それぞれがロードマップのフェーズに対応。

### Authentication

- [x] **AUTH-01**: ユーザーがユーザー名とパスワードでアカウントを作成できる
- [x] **AUTH-02**: ユーザーがログインし、セッションが発行される
- [x] **AUTH-03**: ユーザーがどのページからでもログアウトできる
- [x] **AUTH-04**: セッションに有効期限があり、操作中は自動延長される
- [x] **AUTH-05**: CSRF対策が実装されている（state-changing requestを保護）
- [x] **AUTH-06**: ログイン成功時にセッションIDが再生成される（セッション固定攻撃防止）
- [x] **AUTH-07**: セッションCookieにHttpOnly・Secure・SameSite属性が設定されている
- [x] **AUTH-08**: ユーザーがアクティブなセッション一覧を確認できる（デバイス別）
- [x] **AUTH-09**: ユーザーが特定のセッションを無効化できる

### Todo Management

- [x] **TODO-01**: ユーザーがタイトル付きのTodoを作成できる
- [x] **TODO-02**: ユーザーが自分のTodo一覧を表示できる
- [x] **TODO-03**: ユーザーがTodoを編集できる（タイトル・説明・期限・優先度・カテゴリ）
- [x] **TODO-04**: ユーザーがTodoを削除できる
- [x] **TODO-05**: ユーザーがTodoの完了/未完了を切り替えられる
- [x] **TODO-06**: ユーザーがTodoにカテゴリを設定できる
- [x] **TODO-07**: ユーザーがTodoに期限を設定できる
- [x] **TODO-08**: ユーザーがTodoに優先度（Low/Medium/High）を設定できる
- [x] **TODO-09**: ユーザーが完了/未完了でフィルタリングできる
- [x] **TODO-10**: ユーザーが期限順・優先度順でソートできる

### User Experience

- [x] **UX-01**: UIにアニメーション・トランジションが実装されている（完了チェック、リスト操作など）
- [x] **UX-02**: APIレスポンス前にUIが即時更新される（楽観的UI更新）

## v2 要件

将来のリリースに先送り。追跡されるが現在のロードマップには含まれない。

### User Experience

- **UX-03**: キーボードショートカット（N=新規作成、Enter=確定、Esc=キャンセル）
- **UX-04**: 期限切れ・本日期限のハイライト表示（色分けで視覚的に区別）

## スコープ外

明示的に除外。スコープクリープを防ぐために文書化。

| 機能 | 理由 |
|------|------|
| OAuth/ソーシャルログイン | 学習目的のためシンプルな認証に集中 |
| メール認証・パスワードリセット | メールサーバーのセットアップがスコープを超える |
| リアルタイム同期（WebSocket） | コアの学習目標（API設計・DB設計）を埋没させる |
| タスク共有・コラボレーション | 権限管理の複雑さがスコープを超える |
| モバイルアプリ | Webアプリに集中 |
| サブタスク | 階層構造はDB設計の複雑化を伴うためv2+に先送り |

## トレーサビリティ

どのフェーズがどの要件をカバーするか。ロードマップ作成時に更新。

| 要件 | フェーズ | ステータス |
|------|---------|----------|
| AUTH-01 | Phase 2 | Complete |
| AUTH-02 | Phase 2 | Complete |
| AUTH-03 | Phase 2 | Complete |
| AUTH-04 | Phase 1 | Complete |
| AUTH-05 | Phase 1 | Complete |
| AUTH-06 | Phase 1 | Complete |
| AUTH-07 | Phase 1 | Complete |
| AUTH-08 | Phase 2 | Complete |
| AUTH-09 | Phase 2 | Complete |
| TODO-01 | Phase 3 | Complete |
| TODO-02 | Phase 3 | Complete |
| TODO-03 | Phase 3 | Complete |
| TODO-04 | Phase 3 | Complete |
| TODO-05 | Phase 3 | Complete |
| TODO-06 | Phase 3 | Complete |
| TODO-07 | Phase 3 | Complete |
| TODO-08 | Phase 3 | Complete |
| TODO-09 | Phase 3 | Complete |
| TODO-10 | Phase 3 | Complete |
| UX-01 | Phase 6 | Complete |
| UX-02 | Phase 6 | Complete |

**カバレッジ:**
- v1要件: 合計21
- フェーズに対応済み: 21
- 未対応: 0 ✓

---
*Requirements defined: 2026-03-12*
*Last updated: 2026-03-12 after roadmap creation*
