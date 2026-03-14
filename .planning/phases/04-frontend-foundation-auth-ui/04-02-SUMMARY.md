---
phase: 04-frontend-foundation-auth-ui
plan: 02
subsystem: ui
tags: [react, react-hook-form, zod, tailwindcss, vitest, testing-library, typescript]

# 依存関係グラフ
requires:
  - phase: 04-01
    provides: useLogin/useRegister hooks, useUiStore (authTab/setAuthTab), ProtectedRoute, Vitest test infrastructure
  - phase: 02-backend-authentication-api
    provides: API error response format (AUTH_FAILED, REGISTRATION_FAILED, VALIDATION_ERROR)
provides:
  - LoginForm component with RHF+Zod validation, password toggle, API error display
  - RegisterForm component with server-matching validation rules
  - LoginPage with tab switching (login/register), redirect-on-success, authenticated redirect
  - Unit tests for LoginForm (6), RegisterForm (4), ProtectedRoute (3)
affects:
  - 04-03 (session management UI builds on same auth UI foundation)
  - 05-frontend-todo-ui (uses LoginPage for auth flow)

# 技術追跡
tech-stack:
  added: []
  patterns:
    - "Pattern: RHF useForm with zodResolver + mode:onChange for real-time validation"
    - "Pattern: useState<boolean> showPassword toggle with aria-label for accessibility"
    - "Pattern: ApiError cast (mutation.error as ApiError) for typed error message display"
    - "Pattern: onSuccess callback prop for parent-controlled post-auth navigation"
    - "Pattern: Navigate component for immediate redirect when already authenticated"

key-files:
  created:
    - client/src/components/auth/LoginForm.tsx
    - client/src/components/auth/RegisterForm.tsx
    - client/src/components/auth/LoginForm.test.tsx
    - client/src/components/auth/RegisterForm.test.tsx
    - client/src/router/ProtectedRoute.test.tsx
  modified:
    - client/src/pages/LoginPage.tsx

key-decisions:
  - "Login schema uses min(1) only — server handles auth-specific validation (username/password correctness)"
  - "Register schema mirrors server validation exactly: min(3)/max(30) + regex, min(8) + letters + digits"
  - "getByLabelText('パスワード') exact string required — /パスワード/i regex matches aria-label on toggle button too"
  - "Validation test triggers via form submit, not blur — mode:onChange only fires on change events, not initial empty state"

# メトリクス
duration: 3min
completed: 2026-03-14
---

# Phase 04 Plan 02: Auth Forms サマリー

**React Hook Form + Zodによるリアルタイムバリデーション付きログイン・登録フォームとLoginPageタブ切り替えUIの実装**

## パフォーマンス

- **所要時間:** 3 min
- **開始:** 2026-03-14T13:49:56Z
- **完了:** 2026-03-14T13:52:56Z
- **タスク:** 1
- **変更ファイル:** 6

## 成果

- LoginForm: React Hook Form + zodResolver、mode:onChange リアルタイムバリデーション、パスワード表示/非表示トグル（aria-label付き）、APIエラーアラート表示
- RegisterForm: サーバーバリデーションと完全一致するZodスキーマ（ユーザー名 regex + 長さ制限、パスワード英字+数字要件）、同じUXパターン
- LoginPage: プレースホルダーをLoginForm/RegisterFormに置き換え、タブ切り替え実装、ログイン済み時の即時リダイレクト（Navigate）
- ProtectedRoute.test.tsx: 3テスト（ローディングスピナー、nullリダイレクト、認証済みレンダリング）
- LoginForm.test.tsx: 6テスト（レンダリング、バリデーション、パスワードトグル、送信中状態、APIエラー）
- RegisterForm.test.tsx: 4テスト（レンダリング、username regex、password digit、トグル）
- 全13テスト通過

## タスクコミット

各タスクはアトミックにコミットされました:

1. **Task 1: ログイン・登録フォームコンポーネント + LoginPage タブ切り替え** - `f17c9e7` (feat)

**Plan metadata:** (docs commit below)

## 作成/変更ファイル

- `client/src/components/auth/LoginForm.tsx` - RHF+Zod、mode:onChange、パスワードトグル、APIエラー表示
- `client/src/components/auth/RegisterForm.tsx` - サーバー一致Zodスキーマ、同UXパターン
- `client/src/pages/LoginPage.tsx` - タブ切り替え、NavigateでログInNOT済みリダイレクト、handleSuccess navigate
- `client/src/components/auth/LoginForm.test.tsx` - 6テスト（vitest + testing-library）
- `client/src/components/auth/RegisterForm.test.tsx` - 4テスト
- `client/src/router/ProtectedRoute.test.tsx` - 3テスト

## 行われた決定

- **Loginスキーマはmin(1)のみ**: ログインはサーバー側でauth検証（資格情報の正当性）を行うため、フロントエンドでは入力必須チェックのみ
- **Registerスキーマはサーバーと完全一致**: ユーザーがサーバーエラーを受ける前にクライアント側でフィードバックを提供
- **テストでgetByLabelText正確文字列を使用**: `/パスワード/i` regexはaria-label="パスワードを表示"にもマッチするため完全一致が必要
- **バリデーションテストはフォーム送信でトリガー**: mode:onChangeは変更イベントでのみ発火するため、初期空フィールドにはsubmit経由でvalidationをトリガー

## TDDフロー

- **RED**: テストファイル3本作成後、コンポーネント未存在でimportエラーとなり失敗確認
- **GREEN**: LoginForm.tsx / RegisterForm.tsx 実装後、テストクエリの問題（パスワードlabelの曖昧マッチ、validationトリガー方法）を修正して全13テスト通過

## プランからの逸脱

None - plan executed exactly as written.

## 発生した問題

- `getByLabelText(/パスワード/i)` がinput要素とaria-label="パスワードを表示"ボタンの両方にマッチして複数要素エラー → 完全一致文字列 `'パスワード'` に変更して解決（ルール1 - バグ修正）
- バリデーションエラーがblur後に表示されない → mode:onChangeの動作を確認し、submitクリックでトリガーするようテスト変更（ルール1 - バグ修正）

## ユーザーセットアップが必要

なし

## 次フェーズの準備状況

- Plan 02完了。/loginページにログイン・登録タブが動作、リアルタイムバリデーション、パスワードトグル、APIエラー表示がすべて実装済み
- Plan 03でセッション管理UI（セッション一覧・取り消し）の実装が可能
- 全13ユニットテスト通過

## Self-Check: PASSED

- LoginForm.tsx: FOUND
- RegisterForm.tsx: FOUND
- LoginPage.tsx: FOUND (modified)
- LoginForm.test.tsx: FOUND
- RegisterForm.test.tsx: FOUND
- ProtectedRoute.test.tsx: FOUND
- Commit f17c9e7: FOUND

---
*Phase: 04-frontend-foundation-auth-ui*
*Completed: 2026-03-14*
