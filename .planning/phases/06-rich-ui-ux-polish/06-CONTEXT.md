# Phase 6: Rich UI & UX Polish - Context

**Gathered:** 2026-03-14
**Status:** Ready for planning

<domain>
## フェーズ境界

アニメーション・楽観的UI更新を実装し、「リッチなUI・アニメーション充実」の要件を満たすプロダクト品質の体験を提供する。Phase 5で構築済みのTodo UIコンポーネント（TodoItem, TodoList, TodoCreateInput, TodoEditModal）にMotion 12によるアニメーションを追加し、TanStack Queryの楽観的更新パターンでAPI応答前のUI即時反映を実装する。

</domain>

<decisions>
## 実装判断

### チェックボックスの完了演出
- ブラウザデフォルトの`<input type="checkbox">`をカスタムSVGチェックボックスに置き換え
- 形状は円形 — Apple Reminders/Todoist風のモダンな印象
- 未完了: グレーの空の円 → 完了: グリーンに塗りつぶされた円 + 白いチェックマーク
- チェックマークはバウンス/スケールアニメーション（scale 0→1.2→1.0）で現れる
- 取り消し線が左から右にスライド（~200ms）
- テキスト色がgray-900からgray-400にフェード
- 全体で約300ms、「やった！」感のあるポップな演出
- アンチェック時は逆再生（取り消し線が右→左に引っ込み、テキスト色が復元）
- 完了後もTodoはリスト内のその場に残る（移動・消滅なし）

### リスト操作のトランジション
- Todo追加: 上からスライドイン + フェードインで現れる
- Todo削除: 左にスライドアウトで消える + 下の行がスムーズに繰り上がる
- フィルター/ソート切り替え: リスト全体がフェードで入れ替わるトランジション
- Motion 12のAnimatePresenceを活用してenter/exit/layoutアニメーションを管理

### 楽観的UI更新
- 全操作（トグル・作成・削除・編集）に楽観的更新を適用
- TanStack QueryのonMutateでキャッシュを直接操作し、UIを即時反映
- onErrorでロールバック（onMutateで保存したpreviousDataに復元）
- ロールバック時はトースト通知で「更新に失敗しました」等のエラーメッセージを表示
- トースト通知はライブラリ（sonner等）を使用 — 自作しない
- onSuccess/onSettledではinvalidateQueriesでサーバー最新状態に同期

### モーダル・ページ遷移アニメーション
- TodoEditModal・ConfirmDialogの開閉: オーバーレイがフェードイン + モーダルカードがscale 0.95→1.0で現れる。閉じる時は逆再生
- ページ遷移（ログイン→ダッシュボード等）: シンプルなフェードトランジション

### Claudeの裁量
- アニメーションのイージング関数・正確なduration値
- トーストライブラリの具体的な選定（sonner, react-hot-toast等）
- トーストの位置・スタイリング
- ローディング状態のアニメーション（スピナー等）
- Motion 12のReact 19互換性に応じた代替アプローチ

</decisions>

<canonical_refs>
## 正規参照

**下流エージェントはプランニングや実装の前にこれらを必ず読むこと。**

外部仕様なし — 要件は上記の決定とROADMAP.mdのSuccess Criteria、および以下の既存コードで完全にカバー

### 変更対象のTodoコンポーネント（Phase 5で実装済み）
- `client/src/components/todo/TodoItem.tsx` — チェックボックスをカスタムSVGに置き換え、完了アニメーション追加
- `client/src/components/todo/TodoList.tsx` — AnimatePresenceでリストトランジション追加
- `client/src/components/todo/TodoCreateInput.tsx` — 作成時のスライドインアニメーション連携
- `client/src/components/todo/TodoEditModal.tsx` — モーダル開閉アニメーション追加

### 楽観的更新の対象（Phase 5で実装済み）
- `client/src/hooks/useTodos.ts` — 全mutation（create/update/delete/toggle）にonMutate楽観的更新パターン追加
- `client/src/api/todos.ts` — Todo APIクライアント（レスポンス型の確認用）

### モーダル・ダイアログ（Phase 4で実装済み）
- `client/src/components/ui/ConfirmDialog.tsx` — 開閉アニメーション追加
- `client/src/layouts/AppLayout.tsx` — ページ遷移トランジション追加

### フロントエンド基盤
- `client/src/stores/uiStore.ts` — Zustand UIストア（トースト状態管理が必要な場合の参照）
- `client/src/router/index.tsx` — ページ遷移トランジションの統合ポイント

### プロジェクト決定事項
- `.planning/phases/04-frontend-foundation-auth-ui/04-CONTEXT.md` — フロントエンド基盤の決定事項
- `.planning/phases/05-frontend-todo-ui/05-CONTEXT.md` — Todo UI実装の決定事項

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `client/src/hooks/useTodos.ts`: 5つのmutation hook（create/update/delete/toggle + useTodos）— 全てにonMutate/onError/onSettled楽観的更新パターンを追加
- `client/src/components/ui/ConfirmDialog.tsx`: 確認ダイアログ — アニメーション追加対象
- `client/src/stores/uiStore.ts`: Zustand UIストア — editTodoId管理済み、拡張可能

### Established Patterns
- TanStack Query + Zustand の分離パターン（Phase 4-5で確立）
- 現在のmutationは全て `onSuccess: () => queryClient.invalidateQueries({ queryKey: [...TODOS_QUERY_KEY] })` — 楽観的更新に拡張
- Tailwind CSS v4 CSS-first（@import 'tailwindcss'、tailwind.config.js不要）
- Vitest + React Testing Library によるユニットテスト

### Integration Points
- `client/package.json`: Motion 12（motion）とトーストライブラリの依存追加が必要
- `client/src/components/todo/TodoItem.tsx`: `<input type="checkbox">` → カスタムSVGチェックボックスコンポーネントに置き換え
- `client/src/components/todo/TodoList.tsx`: `todos.map()` → `<AnimatePresence>` + `<motion.div>` でラップ
- `client/src/hooks/useTodos.ts`: 各mutationのonSuccess only → onMutate/onError/onSettledの楽観的更新パターンに拡張
- `client/src/App.tsx` or `client/src/layouts/AppLayout.tsx`: トーストプロバイダーとページ遷移トランジションの追加

### Key Concern
- STATE.mdに記録済み: 「Motion 12.x のReact 19対応状況は実装前に公式ドキュメント参照が必要」— リサーチフェーズで確認すべき

</code_context>

<specifics>
## Specific Ideas

- チェックボックスはTodoist/Apple Remindersの円形チェックマークを参考に、グリーンの塗りつぶし + バウンスアニメーション
- 楽観的更新のロールバックはユーザーに気づかれるようトースト通知で明示（静かに戻さない）
- 学習目的のプロジェクト — TanStack Queryの楽観的更新パターンとMotion 12のAnimatePresenceを標準的な方法で実装する

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 06-rich-ui-ux-polish*
*Context gathered: 2026-03-14*
