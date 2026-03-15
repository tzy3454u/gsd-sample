# Phase 6: Rich UI & UX Polish - Research

**Researched:** 2026-03-15
**Domain:** React Animation (Motion 12) + TanStack Query Optimistic Updates + Toast Notifications
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**チェックボックスの完了演出**
- ブラウザデフォルトの `<input type="checkbox">` をカスタムSVGチェックボックスに置き換え
- 形状は円形 — Apple Reminders/Todoist風のモダンな印象
- 未完了: グレーの空の円 → 完了: グリーンに塗りつぶされた円 + 白いチェックマーク
- チェックマークはバウンス/スケールアニメーション（scale 0→1.2→1.0）で現れる
- 取り消し線が左から右にスライド（~200ms）
- テキスト色がgray-900からgray-400にフェード
- 全体で約300ms、「やった！」感のあるポップな演出
- アンチェック時は逆再生（取り消し線が右→左に引っ込み、テキスト色が復元）
- 完了後もTodoはリスト内のその場に残る（移動・消滅なし）

**リスト操作のトランジション**
- Todo追加: 上からスライドイン + フェードインで現れる
- Todo削除: 左にスライドアウトで消える + 下の行がスムーズに繰り上がる
- フィルター/ソート切り替え: リスト全体がフェードで入れ替わるトランジション
- Motion 12のAnimatePresenceを活用してenter/exit/layoutアニメーションを管理

**楽観的UI更新**
- 全操作（トグル・作成・削除・編集）に楽観的更新を適用
- TanStack QueryのonMutateでキャッシュを直接操作し、UIを即時反映
- onErrorでロールバック（onMutateで保存したpreviousDataに復元）
- ロールバック時はトースト通知で「更新に失敗しました」等のエラーメッセージを表示
- トースト通知はライブラリ（sonner等）を使用 — 自作しない
- onSuccess/onSettledではinvalidateQueriesでサーバー最新状態に同期

**モーダル・ページ遷移アニメーション**
- TodoEditModal・ConfirmDialogの開閉: オーバーレイがフェードイン + モーダルカードがscale 0.95→1.0で現れる。閉じる時は逆再生
- ページ遷移（ログイン→ダッシュボード等）: シンプルなフェードトランジション

### Claude's Discretion
- アニメーションのイージング関数・正確なduration値
- トーストライブラリの具体的な選定（sonner, react-hot-toast等）
- トーストの位置・スタイリング
- ローディング状態のアニメーション（スピナー等）
- Motion 12のReact 19互換性に応じた代替アプローチ

### Deferred Ideas (OUT OF SCOPE)

None — discussion stayed within phase scope
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| UX-01 | UIにアニメーション・トランジションが実装されている（完了チェック、リスト操作など） | Motion 12の`motion/react`パッケージ + AnimatePresenceが標準解。React 19対応済み。カスタムSVGチェックボックス + scale/opacity/x アニメーション、リスト入退場はAnimatePresenceで実装 |
| UX-02 | APIレスポンス前にUIが即時更新される（楽観的UI更新） | TanStack Query v5の onMutate/onError/onSettled パターンが公式標準解。既存の useTodos.ts mutationをこのパターンに拡張する |
</phase_requirements>

---

## Summary

Phase 6はPhase 5で構築済みのTodo UIに、アニメーションと楽観的UI更新の2つの主要な改善を加える。技術的な中心は **Motion 12（`motion/react`）** と **TanStack Query v5の楽観的更新パターン**、そして **sonner**（トースト通知）の3つ。

**Motion 12はReact 19対応済み**（GitHub Issue #2668はClosedで解決済み）。`framer-motion`パッケージから`motion`パッケージへのリブランドが完了しており、インポートは`import { motion, AnimatePresence } from "motion/react"`を使用する。プロジェクトの`client/package.json`にはまだ`motion`パッケージが追加されていないため、インストールが必要。

楽観的UI更新は、既存の`useTodos.ts`の各mutation（`onSuccess`のみ）を、`onMutate`/`onError`/`onSettled`の3フックパターンに拡張する形で実装する。現在のキャッシュ構造（`TODOS_QUERY_KEY = ['todos']`、params付きvariant）を考慮したキャッシュ操作が必要。

トースト通知ライブラリとして**sonner v2**を推奨する。軽量・ゼロ設定・React 19対応済みで、`toast.error()`などの型付きバリアントが使いやすく、shadcn/uiとの親和性も高い。react-hot-toastは依然として人気があるが、APIがsonnerより冗長。

**Primary recommendation:** `motion`パッケージ（`motion/react`サブパス）+ sonner の組み合わせで実装する。AnimatePresenceで入退場アニメーションを管理し、layoutプロップで並び替えを処理する。

---

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| motion | ^12.x | アニメーション全般（AnimatePresence、layout、motion.div） | プロジェクト決定済み。React 19対応。`motion/react`サブパスで最小バンドル |
| @tanstack/react-query | ^5.67.3 (既存) | 楽観的更新のキャッシュ操作 | 既存依存、v5でonMutate/setQueryData APIが安定 |
| sonner | ^2.x | ロールバック時のエラートースト通知 | 軽量・ゼロ設定・React 19対応・opinionated設計で実装コストが最小 |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| (なし追加不要) | — | SVGチェックマークはインラインSVGで実装 | カスタムチェックボックスはライブラリ不要、JSX + motion.pathで描画 |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| sonner | react-hot-toast | react-hot-toastはAPIが若干冗長。sonnerはよりモダンなデザイン・スタック志向 |
| motion AnimatePresence | CSS Transitions | CSSはexit animationが困難（DOMから消える前にアニメーションできない）。AnimatePresenceが必須 |
| `motion/react` import | `framer-motion` import | framer-motionは旧パッケージ名。motion/reactが公式推奨の現在のインポートパス |

**Installation:**
```bash
cd client && npm install motion sonner
```

---

## Architecture Patterns

### Recommended Project Structure

変更対象は既存ファイルのみ。新規ディレクトリは不要。

```
client/src/
├── components/todo/
│   ├── TodoItem.tsx          # カスタムSVGチェックボックス + 完了アニメーション追加
│   ├── TodoList.tsx          # AnimatePresence + motion.div でリストアニメーション追加
│   ├── TodoCreateInput.tsx   # (変更最小 — 作成時のスライドインはTodoListが担当)
│   └── TodoEditModal.tsx     # motion.div でモーダル開閉アニメーション追加
├── components/ui/
│   └── ConfirmDialog.tsx     # motion.div でダイアログ開閉アニメーション追加
├── hooks/
│   └── useTodos.ts           # 各mutationにonMutate/onError/onSettled パターン追加
├── layouts/
│   └── AppLayout.tsx         # Sonner <Toaster />追加 + ページ遷移フェード
└── main.tsx                  # (変更なし — Toasterはレイアウト層で配置)
```

### Pattern 1: AnimatePresence でのリスト入退場アニメーション

**What:** AnimatePresenceはReactツリーからアンマウントされる直前にexitアニメーションを実行する。これによりDOM削除前のアニメーションが可能になる。

**When to use:** Todo追加・削除でリストアイテムが現れる/消えるとき。

```typescript
// Source: https://theodorusclarence.com/blog/list-animation (verified pattern)
// TodoList.tsx
import { AnimatePresence, motion } from "motion/react";

// todos.map()のラッパーを AnimatePresence に変更
<AnimatePresence initial={false}>
  {todos.map((todo) => (
    // outerはheightアニメーション（スペースを詰める）
    <motion.div
      key={todo.id}
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: "auto", opacity: 1 }}
      exit={{ height: 0, opacity: 0, x: "-100%" }}
      transition={{ duration: 0.2, ease: "easeOut" }}
    >
      {/* innerはコンテンツのvisual animation */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15, ease: "easeOut" }}
      >
        <TodoItem todo={todo} onToggle={...} onEdit={...} />
      </motion.div>
    </motion.div>
  ))}
</AnimatePresence>
```

**重要:** outerとinnerの2層構造が必要。outerはheightを0にしてスペースを詰め、innerがコンテンツを視覚的にアニメーション。1層だけではheightとopacityが同時に動いてギクシャクする。

### Pattern 2: カスタムSVGチェックボックスのアニメーション

**What:** `<input type="checkbox">`をカスタムSVGコンポーネントに置き換え、motion.circleとmotion.pathでアニメーションを付ける。

**When to use:** TodoItemのチェックボックス部分。

```typescript
// Source: motion/react animation pattern (verified approach)
// TodoItem.tsx 内の CheckCircle コンポーネント
import { motion } from "motion/react";

function CheckCircle({ checked, onToggle }: { checked: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); onToggle(); }}
      aria-label={checked ? "未完了に戻す" : "完了にする"}
      className="flex-shrink-0"
    >
      <svg width="20" height="20" viewBox="0 0 20 20">
        {/* 外円 — 状態で色が変わる */}
        <motion.circle
          cx="10" cy="10" r="9"
          fill={checked ? "#22c55e" : "none"}
          stroke={checked ? "#22c55e" : "#d1d5db"}
          strokeWidth="1.5"
          animate={{ scale: checked ? [1, 1.15, 1] : 1 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
        />
        {/* チェックマーク — completedのときだけ現れる */}
        <AnimatePresence>
          {checked && (
            <motion.path
              d="M6 10l3 3 5-5"
              fill="none"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              exit={{ pathLength: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            />
          )}
        </AnimatePresence>
      </svg>
    </button>
  );
}
```

**テキストの取り消し線アニメーション:** Tailwind transitionクラスで十分。motion不要。
```typescript
// テキストの色フェードはCSSトランジションで処理
<span className={`flex-1 transition-colors duration-200 ${
  todo.completed ? "line-through text-gray-400" : "text-gray-900"
}`}>
  {todo.title}
</span>
```

取り消し線のスライドはCSS `text-decoration`のアニメーションがブラウザ間で非推奨。代替として擬似要素（::after）+ scaleX(0→1)がよく使われるが、Tailwindのみでは難しい。**推奨:** インラインCSSでposition:absolute + width 0%→100%のspanを追加してスライド効果を実現。

### Pattern 3: TanStack Query v5 楽観的更新パターン

**What:** onMutateでキャッシュを先に更新、onErrorで戻す、onSettledでサーバー同期。

**When to use:** 全mutation（useCreateTodo, useUpdateTodo, useDeleteTodo, useToggleTodo）。

```typescript
// Source: https://tanstack.com/query/v5/docs/react/guides/optimistic-updates (official docs)
// useTodos.ts — useToggleTodo の例
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

export function useToggleTodo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => todosApi.toggle(id),

    onMutate: async (id: number) => {
      // 進行中のrefetchをキャンセル（競合防止）
      await queryClient.cancelQueries({ queryKey: [...TODOS_QUERY_KEY] });

      // 現在のキャッシュをスナップショット
      const previousData = queryClient.getQueriesData<TodoListResponse>({
        queryKey: [...TODOS_QUERY_KEY],
      });

      // 楽観的更新: completedを反転
      queryClient.setQueriesData<TodoListResponse>(
        { queryKey: [...TODOS_QUERY_KEY] },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            todos: old.todos.map((t) =>
              t.id === id ? { ...t, completed: !t.completed } : t
            ),
          };
        }
      );

      return { previousData };
    },

    onError: (_err, _id, context) => {
      // ロールバック
      if (context?.previousData) {
        context.previousData.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
      toast.error("更新に失敗しました。もう一度お試しください。");
    },

    onSettled: () => {
      // サーバー最新状態に同期
      queryClient.invalidateQueries({ queryKey: [...TODOS_QUERY_KEY] });
    },
  });
}
```

**重要な実装詳細:**
- `getQueriesData` / `setQueriesData`（複数形）を使用 — `useTodos`はparams付きクエリキー（`['todos', params]`）で複数のキャッシュエントリが存在する可能性がある
- `getQueryData`（単数形）は完全一致のキーにしか効かない。prefix matchには`getQueriesData`が必要
- useCreateTodoの楽観的更新: 一時的なIDでtodosを先頭に追加、onSettledでinvalidate
- useDeleteTodoの楽観的更新: フィルタリングでリストから除去

### Pattern 4: モーダル開閉アニメーション

**What:** ConfirmDialog / TodoEditModalに入退場アニメーションを追加。コンポーネントの`if (!open) return null`パターンをAnimatePresenceに移行。

**When to use:** モーダル・ダイアログの開閉。

```typescript
// Source: motion/react AnimatePresence pattern
// ConfirmDialog.tsx — AnimatePresenceに移行
import { AnimatePresence, motion } from "motion/react";

// 親で AnimatePresence でラップするか、内部で制御
// 内部制御パターン（変更最小）:
export function ConfirmDialog({ open, ...props }: ConfirmDialogProps) {
  // if (!open) return null; を AnimatePresence に変更
  return (
    <AnimatePresence>
      {open && (
        <>
          {/* オーバーレイ */}
          <motion.div
            className="fixed inset-0 bg-black/50 z-50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          />
          {/* モーダルカード */}
          <div className="fixed inset-0 flex items-center justify-center z-50">
            <motion.div
              className="bg-white rounded-lg shadow-xl p-6 w-full max-w-sm mx-4"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
            >
              {/* コンテンツ */}
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
```

**注意:** AnimatePresenceは「`open`を`false`にして非表示」ではなく、「条件付きレンダリングで`null`を返す」前にexitアニメーションを実行する。`if (!open) return null`をAnimatePresenceの内側の条件式に移行する必要がある。

### Pattern 5: Sonnerトースト設定

```typescript
// Source: https://sonner.emilkowal.ski (official docs)
// AppLayout.tsx
import { Toaster } from "sonner";

export function AppLayout() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Toaster position="top-right" richColors duration={4000} />
      {/* 既存コンテンツ */}
    </div>
  );
}

// 使用時（useTodos.ts内）
import { toast } from "sonner";
toast.error("更新に失敗しました。もう一度お試しください。");
```

### Anti-Patterns to Avoid

- **`key={index}`の使用:** AnimatePresenceはkeyで追跡するため、配列インデックスをkeyにするとアニメーションが誤動作する。必ず`key={todo.id}`を使う
- **AnimatePresenceをモーダルのラッパーとしてではなく条件内に書く:** `<AnimatePresence>{condition && <motion.div>}</AnimatePresence>`が正しい。`{condition && <AnimatePresence><motion.div></AnimatePresence>}`はexitアニメーションが動かない
- **getQueryData（単数形）でprefix matchしようとする:** `['todos']`キーで`['todos', params]`を取得しようとすると`undefined`になる。`getQueriesData`を使う
- **onMutateでcancelQueriesを忘れる:** cancelせずに楽観的更新すると、進行中のfetchがロールバック後に古いデータを上書きする競合が発生する
- **import { motion } from "framer-motion":** 旧パッケージ名。現在は`import { motion } from "motion/react"`が正しい

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Exit animations (リスト削除) | DOM削除前にCSSクラスを付ける + timeoutで削除 | AnimatePresence | タイミング管理が複雑、React状態との同期が困難 |
| Toast notifications | カスタムトーストコンポーネント + Zustand状態 | sonner | z-index管理、スタック表示、アクセシビリティ（aria-live）が全部込み |
| Optimistic update context | mutationのexternal stateで管理 | onMutateの返り値（context） | TanStack Queryが自動的にonErrorとonSettledにcontextを渡す |
| SVG path animation | requestAnimationFrame + 手動 pathLength 操作 | motion.path + pathLength | motion.pathはSVGのstrokeDashoffset最適化を内部で処理 |

**Key insight:** アニメーションのexit phaseとReact状態の同期は自前実装が特に困難。AnimatePresenceはこの問題の唯一の実用的な解。

---

## Common Pitfalls

### Pitfall 1: `motion/react` vs `framer-motion` インポートパス

**What goes wrong:** `import { motion } from "framer-motion"` はpackage.jsonに`framer-motion`がなければ動かない。プロジェクトは`motion`パッケージを使用する。

**Why it happens:** 2024年にframer-motionが`motion`パッケージにリブランド。インポートパスも変わった。

**How to avoid:** 常に`import { motion, AnimatePresence } from "motion/react"`を使う（サブパスimport）。

**Warning signs:** TypeScriptが`Cannot find module 'motion/react'`と報告する → `npm install motion`が必要。

### Pitfall 2: AnimatePresence のキー不整合

**What goes wrong:** リスト内のアイテムのkeyが変わると、motionは新規アイテムとして扱いinitialアニメーションが再実行される。

**Why it happens:** AnimatePresenceはkeyの変化でexit/enterを判断する。

**How to avoid:** `key={todo.id}`（数値ID）を使う。ソート順変更でも同じIDのアイテムは同じmotionインスタンスと判断される。

**Warning signs:** ソート切り替え時に全アイテムがinitialアニメーションを再実行する。

### Pitfall 3: 楽観的更新でのキャッシュキーの不一致

**What goes wrong:** `queryClient.getQueryData(['todos'])`が`undefined`を返し、楽観的更新が無効化される。

**Why it happens:** `useTodos({ status, sort, order })`は`['todos', { status, sort, order }]`というキーでキャッシュを持つ。`['todos']`のみとは完全一致しない。

**How to avoid:** `getQueriesData({ queryKey: ['todos'] })`（prefix match）を使う。複数のキャッシュエントリ全てに`setQueriesData`で更新を適用する。

**Warning signs:** 楽観的更新が画面に反映されない → getQueryDataがundefined → contextのpreviousDataがundefined。

### Pitfall 4: AnimatePresence で `if (!open) return null` を外部に置く

**What goes wrong:** `if (todoId === null) return null`をAnimatePresenceの外に書くと、exitアニメーションが動かない（コンポーネント自体が即座にアンマウントされる）。

**Why it happens:** AnimatePresenceはchildrenのキーの変化を監視する。コンポーネントが即座にunmountされるとexitは実行されない。

**How to avoid:** 条件チェックをAnimatePresenceの内側に移動する:
```typescript
// Wrong
if (todoId === null) return null;
return <AnimatePresence>...</AnimatePresence>;

// Correct
return (
  <AnimatePresence>
    {todoId !== null && (
      <motion.div key="modal" ...>...</motion.div>
    )}
  </AnimatePresence>
);
```

**Warning signs:** モーダルを閉じるときにアニメーションなしで即座に消える。

### Pitfall 5: ConfirmDialog の Escape キーハンドラとアニメーションの競合

**What goes wrong:** Escapeキーでモーダルを閉じる際、アニメーション完了前に他のイベントが発火する。

**Why it happens:** 既存のConfirmDialogはEscapeキーでonCancelを呼び出す。アニメーション中も同様。通常は問題なし。

**How to avoid:** アニメーション時間（150ms）は十分短いので競合は実質的に起きない。現在の実装を維持する。

### Pitfall 6: motion + Tailwind CSS v4 の width/height アニメーション

**What goes wrong:** `height: "auto"` から `height: 0` へのアニメーションが動かないケースがある。

**Why it happens:** CSSでheight: autoは直接アニメーションできないが、Motionはこれを内部的に処理している。

**How to avoid:** AnimatePresenceのouterでheightアニメーションを使う場合は必ず`overflow: hidden`を設定する（Tailwind: `overflow-hidden`クラス）。

---

## Code Examples

Verified patterns from official sources:

### TanStack Query v5 楽観的更新（useToggleTodo 完全実装）

```typescript
// Source: TanStack Query v5 official docs pattern
// client/src/hooks/useTodos.ts
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { todosApi, TodoListParams, CreateTodoInput, UpdateTodoInput } from "../api/todos";
import { toast } from "sonner";

export const TODOS_QUERY_KEY = ["todos"] as const;

// TodoListResponseの型（todosApi.listの戻り値に合わせる）
type TodoListResponse = Awaited<ReturnType<typeof todosApi.list>>;
type Todo = TodoListResponse["todos"][number];

export function useTodos(params: TodoListParams = {}) {
  return useQuery({
    queryKey: [...TODOS_QUERY_KEY, params],
    queryFn: () => todosApi.list(params),
    staleTime: 30_000,
  });
}

export function useToggleTodo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => todosApi.toggle(id),

    onMutate: async (id: number) => {
      await queryClient.cancelQueries({ queryKey: [...TODOS_QUERY_KEY] });

      // prefix matchですべてのtodosキャッシュエントリを取得
      const previousData = queryClient.getQueriesData<TodoListResponse>({
        queryKey: [...TODOS_QUERY_KEY],
      });

      // すべてのキャッシュエントリに楽観的更新を適用
      queryClient.setQueriesData<TodoListResponse>(
        { queryKey: [...TODOS_QUERY_KEY] },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            todos: old.todos.map((t) =>
              t.id === id ? { ...t, completed: !t.completed } : t
            ),
          };
        }
      );

      return { previousData };
    },

    onError: (_err, _id, context) => {
      if (context?.previousData) {
        context.previousData.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
      toast.error("更新に失敗しました。もう一度お試しください。");
    },

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: [...TODOS_QUERY_KEY] });
    },
  });
}
```

### useDeleteTodo 楽観的更新（フィルタリングパターン）

```typescript
export function useDeleteTodo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => todosApi.delete(id),

    onMutate: async (id: number) => {
      await queryClient.cancelQueries({ queryKey: [...TODOS_QUERY_KEY] });
      const previousData = queryClient.getQueriesData<TodoListResponse>({
        queryKey: [...TODOS_QUERY_KEY],
      });
      queryClient.setQueriesData<TodoListResponse>(
        { queryKey: [...TODOS_QUERY_KEY] },
        (old) => {
          if (!old) return old;
          return { ...old, todos: old.todos.filter((t) => t.id !== id) };
        }
      );
      return { previousData };
    },

    onError: (_err, _id, context) => {
      context?.previousData?.forEach(([queryKey, data]) => {
        queryClient.setQueryData(queryKey, data);
      });
      toast.error("削除に失敗しました。もう一度お試しください。");
    },

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: [...TODOS_QUERY_KEY] });
    },
  });
}
```

### useCreateTodo 楽観的更新（一時IDパターン）

```typescript
export function useCreateTodo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTodoInput) => todosApi.create(input),

    onMutate: async (input: CreateTodoInput) => {
      await queryClient.cancelQueries({ queryKey: [...TODOS_QUERY_KEY] });
      const previousData = queryClient.getQueriesData<TodoListResponse>({
        queryKey: [...TODOS_QUERY_KEY],
      });
      // 一時的なIDで楽観的に先頭に追加
      const optimisticTodo: Todo = {
        id: Date.now(), // 一時ID（onSettledで実際のデータに置き換え）
        userId: 0,
        categoryId: null,
        title: input.title,
        description: null,
        dueAt: null,
        priority: "medium",
        completed: false,
        completedAt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        category: null,
      };
      queryClient.setQueriesData<TodoListResponse>(
        { queryKey: [...TODOS_QUERY_KEY] },
        (old) => {
          if (!old) return old;
          return { ...old, todos: [optimisticTodo, ...old.todos] };
        }
      );
      return { previousData };
    },

    onError: (_err, _input, context) => {
      context?.previousData?.forEach(([queryKey, data]) => {
        queryClient.setQueryData(queryKey, data);
      });
      toast.error("作成に失敗しました。もう一度お試しください。");
    },

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: [...TODOS_QUERY_KEY] });
    },
  });
}
```

### AnimatePresence リストアニメーション（TodoList.tsx）

```typescript
// Source: verified pattern from theodorusclarence.com/blog/list-animation
import { AnimatePresence, motion } from "motion/react";

// todos.map()部分を置き換え
<div className="divide-y divide-gray-100">
  <AnimatePresence initial={false}>
    {todos.map((todo) => (
      <motion.div
        key={todo.id}
        initial={{ height: 0, opacity: 0 }}
        animate={{ height: "auto", opacity: 1 }}
        exit={{ height: 0, opacity: 0, x: "-100%" }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        className="overflow-hidden" // height: 0 アニメーションに必須
      >
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <TodoItem key={todo.id} todo={todo} onToggle={...} onEdit={...} />
        </motion.div>
      </motion.div>
    ))}
  </AnimatePresence>
</div>
```

### Sonner セットアップ

```typescript
// Source: https://sonner.emilkowal.ski (official)
// AppLayout.tsx
import { Toaster } from "sonner";

export function AppLayout() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Toaster
        position="top-right"
        richColors
        duration={4000}
      />
      {/* 既存のheader, main, modal */}
    </div>
  );
}
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `import { motion } from "framer-motion"` | `import { motion } from "motion/react"` | Motion v10+（2024） | 旧パッケージも動くが非推奨。`motion`パッケージが正式 |
| `onSuccess: () => invalidateQueries()` のみ | `onMutate` + `onError` + `onSettled` 三点セット | TanStack Query v5（2023） | 楽観的更新の公式パターンが確立 |
| react-hot-toast | sonner | 2023年頃 | より少ないボイラープレート、スタック表示、モダンデザイン |
| 手動DOM操作でexit animation | AnimatePresence | framer-motion v1+ | React treeから削除される前のアニメーションが容易に |

**Deprecated/outdated:**
- `framer-motion` パッケージ名: `motion`パッケージが推奨（後方互換はあり）
- `useMutation`のonSuccessのみのパターン: 楽観的更新には不十分

---

## Open Questions

1. **取り消し線アニメーションの実装方法**
   - What we know: Tailwind CSSのline-throughはCSSのtext-decoration-lineプロパティで、直接アニメーションできない
   - What's unclear: span::after疑似要素での実装がTailwind CSS v4（CSS-first）で扱いやすいか
   - Recommendation: `position: relative`の親内に`position: absolute`のdivを追加し、width 0%→100%でスライドさせる。Tailwindのarbitrary values使用 or インラインスタイル

2. **フィルター/ソート切り替え時のアニメーション**
   - What we know: データが変わると全Todo要素が異なるキーで再レンダリングされる
   - What's unclear: `AnimatePresence mode="wait"`でリスト全体がフェードで入れ替わるかどうか（リスト全体ではなく各アイテムが個別にアニメーションする）
   - Recommendation: フィルタータブやソートセレクトの`onChange`のタイミングで、`<motion.div key={currentFilter}>`でリスト全体をラップし`mode="wait"`を検討。または単純にfadeのみでTodoListコンテナにアニメーション追加で十分かもしれない

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 3.x + React Testing Library 16.x |
| Config file | `client/vite.config.ts`（testブロック内） |
| Quick run command | `cd client && npm test` |
| Full suite command | `cd client && npm test` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| UX-01 | カスタムSVGチェックボックスがrenderされる | unit | `cd client && npm test -- TodoItem` | ✅ (更新) |
| UX-01 | チェック状態でSVGのchecked属性/classが変わる | unit | `cd client && npm test -- TodoItem` | ✅ (更新) |
| UX-01 | AnimatePresenceがTodoListに存在する | unit | `cd client && npm test -- TodoList` | ✅ (更新) |
| UX-01 | モーダル開閉がAnimatePresenceでラップされる | unit | `cd client && npm test -- ConfirmDialog` | ✅ (更新) |
| UX-02 | toggleMutationがonMutateを持つ | unit | `cd client && npm test -- useTodos` | ❌ Wave 0 |
| UX-02 | APIエラー時にキャッシュがロールバックされる | unit | `cd client && npm test -- useTodos` | ❌ Wave 0 |
| UX-02 | ロールバック時にtoast.errorが呼ばれる | unit | `cd client && npm test -- useTodos` | ❌ Wave 0 |

**備考:** 既存のTodoItem.test.tsx、TodoList.test.tsx はコンポーネント変更に伴い更新が必要。useTodos.tsのテストは現時点で存在しないため、Wave 0で作成が必要。

### Sampling Rate
- **Per task commit:** `cd client && npm test`
- **Per wave merge:** `cd client && npm test`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `client/src/hooks/useTodos.test.ts` — 楽観的更新のロールバック動作をカバー (UX-02)
  - `npm install motion sonner` 依存追加が必要（UX-01のために）

---

## Sources

### Primary (HIGH confidence)
- [motion.dev official docs](https://motion.dev/docs/react) — AnimatePresence API、motion component
- [TanStack Query v5 Optimistic Updates](https://tanstack.com/query/v5/docs/react/guides/optimistic-updates) — onMutate/onError/onSettled pattern
- [sonner official docs](https://sonner.emilkowal.ski) — Toaster / toast API
- GitHub Issue #2668 motiondivision/motion — React 19互換性の解決確認（CLOSED）

### Secondary (MEDIUM confidence)
- [theodorusclarence.com/blog/list-animation](https://theodorusclarence.com/blog/list-animation) — AnimatePresenceリストパターン（公式ドキュメントで原則確認済み）
- WebSearch results 2025-2026 — motion 12 + React 19 動作確認（複数ソース一致）

### Tertiary (LOW confidence)
- なし

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — motion/react React 19対応確認済み、sonner v2公式ドキュメント確認済み
- Architecture: HIGH — AnimatePresenceとonMutateパターンは公式ドキュメントベース
- Pitfalls: HIGH — 既存コードベース（useTodos.ts、TodoList.tsx）を直接読んで特定

**Research date:** 2026-03-15
**Valid until:** 2026-09-15（motion/react安定版のため6か月。TanStack Query v5 APIは変化なし）
