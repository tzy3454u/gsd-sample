# Phase 5: Frontend Todo UI - Research

**Researched:** 2026-03-14
**Domain:** React 19 + TanStack Query + Zustand + Tailwind CSS v4 + React Hook Form — Todo CRUD UI
**Confidence:** HIGH

## Summary

Phase 5はすでに確立されたフロントエンド基盤（Phase 4）の上に実装される。TanStack Query・Zustand・React Hook Form・Tailwind CSS v4・apiFetchクライアントはすべて稼働中であり、確認済みのパターンが存在する。リサーチの主な目的は「確立済みパターンを正確に理解し、Todo UI固有の実装判断を行う」ことにある。

バックエンドAPIはすべて実装済みであり（Phase 3完了）、レスポンス形式も既存コードから直接確認できる。フロントエンドの実装に必要な情報は、外部ドキュメント参照よりも既存コードの読み込みで得られるため、信頼度はHIGHに設定できる。

**Primary recommendation:** Phase 4で確立したパターン（useMutation + invalidateQueries、固定オーバーレイモーダル、ConfirmDialog、apiFetch）を一貫して再利用する。新規ライブラリは不要。カテゴリUIはTodo編集モーダル内のドロップダウンとし、カテゴリ管理（CRUD）は同モーダル内のインライン管理とする。

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **レイアウト:** リスト形式 — チェックボックス + タイトルを一行に並べるシンプルなリスト
- **コンパクト表示:** 各行にチェックボックス + タイトル + 優先度バッジ + 期限 + カテゴリを表示。説明はクリックで編集モーダルを開いた時に表示
- **完了済みTodo:** 取り消し線 + テキスト薄色で視覚的に区別
- **Todo作成UI:** インライン入力 — 一覧上部にテキスト入力欄を常時表示。タイトルを入力してEnterで素早く作成
- **作成時:** タイトルのみ必須。期限・優先度・カテゴリ等の詳細は作成後に編集モーダルで設定
- **Todo編集UI:** モーダルで編集 — Todo行をクリックするとモーダルが開き、全フィールド（タイトル・説明・期限・優先度・カテゴリ）を編集可能
- **削除ボタン:** モーダル内に配置。Phase 4のAppLayoutモーダルパターン（固定オーバーレイ + 中央カード）を再利用
- **Todo削除:** 削除前にConfirmDialogで確認（Phase 4のConfirmDialogコンポーネントを再利用）。誤操作防止を優先
- **フィルター:** タブ切り替え — 一覧上部に「すべて | 未完了 | 完了済み」のタブを配置。APIのstatus=all/active/completedパラメータに対応

### Claude's Discretion
- ソートUIの具体的なデザイン（ドロップダウン方式推奨）
- 空の状態の表示デザイン
- カテゴリ管理UIの配置と操作方法
- ページネーションUIの有無と方式（APIはpage/limitをサポート）
- フォームコンポーネントの具体的なスタイリング（Tailwind v4）
- Todo APIクライアント関数の設計

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| TODO-01 | ユーザーがタイトル付きのTodoを作成できる | インライン入力 + Enter → POST /api/v1/todos、useMutation + invalidateQueries(['todos']) |
| TODO-02 | ユーザーが自分のTodo一覧を表示できる | useTodos フック → GET /api/v1/todos、TodoList コンポーネント |
| TODO-03 | ユーザーがTodoを編集できる（タイトル・説明・期限・優先度・カテゴリ） | TodoEditModal + React Hook Form + Zod + PATCH /api/v1/todos/:id |
| TODO-04 | ユーザーがTodoを削除できる | ConfirmDialog再利用 → DELETE /api/v1/todos/:id |
| TODO-05 | ユーザーがTodoの完了/未完了を切り替えられる | チェックボックスクリック → PATCH /api/v1/todos/:id/toggle |
| TODO-06 | ユーザーがTodoにカテゴリを設定できる | 編集モーダル内のカテゴリselect → useCategories フック |
| TODO-07 | ユーザーがTodoに期限を設定できる | 編集モーダル内のdatetime-local input |
| TODO-08 | ユーザーがTodoに優先度（Low/Medium/High）を設定できる | 編集モーダル内のselect（low/medium/high）|
| TODO-09 | ユーザーが完了/未完了でフィルタリングできる | タブUI → status=all/active/completed クエリパラメータ |
| TODO-10 | ユーザーが期限順・優先度順でソートできる | ドロップダウンUI → sort=createdAt/dueAt/priority + order=asc/desc |
</phase_requirements>

## Standard Stack

### Core（新規追加なし — すべて既存の依存関係）
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| @tanstack/react-query | ^5.67.3 | サーバー状態管理（Todoリスト取得・mutations） | Phase 4で確立済み |
| zustand | ^5.0.3 | UIローカル状態（編集モーダル開閉、削除対象ID） | Phase 4で確立済み |
| react-hook-form | ^7.55.0 | Todo作成・編集フォーム管理 | Phase 4のLoginForm/RegisterFormで確立済み |
| zod | ^3.24.2 | フォームバリデーションスキーマ | Phase 4で確立済み（zod v3を使用、v4はhookform互換性問題あり） |
| @hookform/resolvers | ^3.10.0 | RHF + Zod統合 | Phase 4で確立済み |
| tailwindcss | ^4.0.12 | スタイリング（CSS-first、@import 'tailwindcss'） | Phase 4で確立済み |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| date-fns | ^4.1.0 | 日付フォーマット（期限表示） | Phase 4のSessionListで使用済み。期限の表示に再利用 |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| React Hook Form | uncontrolled inputs | RHFは既存パターンと一致。Todoタイトルのインライン作成のみならシンプルなonChangeで十分だが、編集モーダルには複数フィールドがあるためRHFを使用 |
| TanStack Query invalidation | manual state update | invalidateQueriesパターンが確立済み。楽観的更新はPhase 6のスコープ |

**Installation:** 新規パッケージのインストール不要。すべての依存関係はすでにclient/package.jsonに含まれている。

## Architecture Patterns

### Recommended Project Structure
```
client/src/
├── api/
│   ├── client.ts          # 既存 — 変更なし
│   └── todos.ts           # 新規: Todo + Category APIクライアント関数
├── hooks/
│   ├── useTodos.ts        # 新規: useTodos, useCreateTodo, useUpdateTodo, useDeleteTodo, useToggleTodo
│   └── useCategories.ts   # 新規: useCategories, useCreateCategory, useUpdateCategory, useDeleteCategory
├── stores/
│   └── uiStore.ts         # 既存 + 拡張: todoEditId, deleteTodoId 追加
├── pages/
│   └── DashboardPage.tsx  # プレースホルダー → TodoPage として全面置き換え
└── components/
    └── todo/
        ├── TodoList.tsx           # Todo一覧 + フィルタータブ + ソートUI
        ├── TodoItem.tsx           # 各行: チェックボックス + タイトル + バッジ + 期限
        ├── TodoCreateInput.tsx    # インラインタイトル入力 + Enter送信
        ├── TodoEditModal.tsx      # 全フィールド編集モーダル（削除ボタン含む）
        └── CategoryManager.tsx    # カテゴリ選択ドロップダウン（モーダル内）
```

### Pattern 1: TanStack Query フック（useTodos）
**What:** サーバー状態をuseQuery + useMutationで管理し、操作後にinvalidateQueriesでリフレッシュ
**When to use:** すべてのTodo/Category API呼び出しに使用

```typescript
// Source: client/src/hooks/useSessions.ts (確立済みパターン)
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { todosApi } from '../api/todos';

export const TODOS_QUERY_KEY = ['todos'] as const;

export function useTodos(params: TodoListParams) {
  return useQuery({
    queryKey: [...TODOS_QUERY_KEY, params],
    queryFn: () => todosApi.list(params),
    staleTime: 30_000,
  });
}

export function useCreateTodo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateTodoInput) => todosApi.create(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [...TODOS_QUERY_KEY] }),
  });
}

export function useToggleTodo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => todosApi.toggle(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [...TODOS_QUERY_KEY] }),
  });
}

export function useUpdateTodo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateTodoInput }) => todosApi.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [...TODOS_QUERY_KEY] }),
  });
}

export function useDeleteTodo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => todosApi.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [...TODOS_QUERY_KEY] }),
  });
}
```

### Pattern 2: Todo APIクライアント（todos.ts）
**What:** apiFetchをラップしてTodo/Category操作関数を提供
**When to use:** すべてのAPI呼び出しをこのファイルに集約する

```typescript
// Source: client/src/api/auth.ts (確立済みパターン)
import { apiFetch } from './client';

export interface Todo {
  id: number;
  userId: number;
  categoryId: number | null;
  title: string;
  description: string | null;
  dueAt: string | null;   // ISO 8601文字列（サーバーはDate型だがJSONでstring）
  priority: 'low' | 'medium' | 'high';
  completed: boolean;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  category: { id: number; name: string; color: string | null; icon: string | null } | null;
}

export interface Category {
  id: number;
  userId: number;
  name: string;
  color: string | null;
  icon: string | null;
}

export interface TodoListResponse {
  todos: Todo[];
  pagination: { page: number; limit: number; total: number; hasNext: boolean; hasPrev: boolean };
}

export interface TodoListParams {
  status?: 'all' | 'active' | 'completed';
  sort?: 'createdAt' | 'dueAt' | 'priority';
  order?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export const todosApi = {
  list: async (params: TodoListParams = {}): Promise<TodoListResponse> => {
    const qs = new URLSearchParams();
    if (params.status) qs.set('status', params.status);
    if (params.sort) qs.set('sort', params.sort);
    if (params.order) qs.set('order', params.order);
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    const res = await apiFetch(`/todos?${qs}`);
    if (!res.ok) throw await res.json();
    return res.json();
  },
  create: async (data: { title: string }): Promise<Todo> => {
    const res = await apiFetch('/todos', { method: 'POST', body: JSON.stringify(data) });
    if (!res.ok) throw await res.json();
    return res.json();
  },
  update: async (id: number, data: Partial<Omit<Todo, 'id'|'userId'|'category'|'createdAt'|'updatedAt'|'completedAt'>>): Promise<Todo> => {
    const res = await apiFetch(`/todos/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
    if (!res.ok) throw await res.json();
    return res.json();
  },
  delete: async (id: number): Promise<void> => {
    const res = await apiFetch(`/todos/${id}`, { method: 'DELETE' });
    if (!res.ok) throw await res.json();
  },
  toggle: async (id: number): Promise<Todo> => {
    const res = await apiFetch(`/todos/${id}/toggle`, { method: 'PATCH' });
    if (!res.ok) throw await res.json();
    return res.json();
  },
};

export const categoriesApi = {
  list: async (): Promise<{ categories: Category[] }> => {
    const res = await apiFetch('/categories');
    if (!res.ok) throw await res.json();
    return res.json();
  },
  create: async (data: { name: string; color?: string; icon?: string }): Promise<Category> => {
    const res = await apiFetch('/categories', { method: 'POST', body: JSON.stringify(data) });
    if (!res.ok) throw await res.json();
    return res.json();
  },
  update: async (id: number, data: { name?: string; color?: string | null; icon?: string | null }): Promise<Category> => {
    const res = await apiFetch(`/categories/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
    if (!res.ok) throw await res.json();
    return res.json();
  },
  delete: async (id: number): Promise<void> => {
    const res = await apiFetch(`/categories/${id}`, { method: 'DELETE' });
    if (!res.ok) throw await res.json();
  },
};
```

### Pattern 3: Zustand UIストア拡張
**What:** 既存uiStoreにTodo UI状態（編集対象ID、削除対象ID）を追加
**When to use:** モーダル開閉・対象Todo特定に使用

```typescript
// Source: client/src/stores/uiStore.ts (既存 + 拡張)
// revokeTarget: string | null パターン（Phase 4のSessionListで確立）を踏襲
interface UiState {
  // 既存...
  authTab: 'login' | 'register';
  sessionModalOpen: boolean;
  setAuthTab: (tab: 'login' | 'register') => void;
  setSessionModalOpen: (open: boolean) => void;
  // Phase 5追加
  editTodoId: number | null;       // null=非表示, id=編集対象
  deleteTodoId: number | null;     // null=非表示, id=削除対象（ConfirmDialog用）
  setEditTodoId: (id: number | null) => void;
  setDeleteTodoId: (id: number | null) => void;
}
```

### Pattern 4: モーダルパターン（AppLayout再利用）
**What:** `fixed inset-0 bg-black/50 flex items-center justify-center z-40` の固定オーバーレイ + 中央カード
**When to use:** TodoEditModal（編集フォーム）

```typescript
// Source: client/src/layouts/AppLayout.tsx (確立済みパターン)
{editTodoId !== null && (
  <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-40">
    <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-lg max-h-[80vh] overflow-y-auto">
      {/* 編集フォーム */}
    </div>
  </div>
)}
```

### Pattern 5: React Hook Form + Zod（編集モーダル）
**What:** zodResolverでバリデーション、useFormでフォーム管理
**When to use:** TodoEditModal内の全フィールド編集フォーム

```typescript
// Source: client/src/components/auth/LoginForm.tsx (確立済みパターン)
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const editTodoSchema = z.object({
  title: z.string().min(1, 'タイトルは1文字以上').max(100),
  description: z.string().max(1000).optional().nullable(),
  dueAt: z.string().optional().nullable(),  // datetime-local input はstring
  priority: z.enum(['low', 'medium', 'high']),
  categoryId: z.number().int().positive().optional().nullable(),
});

// useEffectでreset — 編集対象Todoが変わった時にフォームを初期化
useEffect(() => {
  if (todo) reset({ title: todo.title, priority: todo.priority, ... });
}, [todo, reset]);
```

### Pattern 6: インライン作成（TodoCreateInput）
**What:** 制御なしシンプル入力 — onKeyDownでEnter検知 → createTodo呼び出し
**When to use:** 一覧上部の常時表示テキスト入力（タイトルのみ）

```typescript
// React Hook Form不要 — シンプルなonSubmit
const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
  if (e.key === 'Enter' && e.currentTarget.value.trim()) {
    createTodo.mutate({ title: e.currentTarget.value.trim() });
    e.currentTarget.value = '';
  }
};
```

### Pattern 7: ConfirmDialog再利用（削除確認）
**What:** 既存ConfirmDialogコンポーネントをそのまま使用
**When to use:** Todo削除確認

```typescript
// Source: client/src/components/ui/ConfirmDialog.tsx (確立済みコンポーネント)
<ConfirmDialog
  open={deleteTodoId !== null}
  title="Todoの削除"
  message="このTodoを削除しますか？この操作は取り消せません。"
  confirmLabel="削除"
  onConfirm={() => { deleteTodo.mutate(deleteTodoId!); setDeleteTodoId(null); }}
  onCancel={() => setDeleteTodoId(null)}
  loading={deleteTodo.isPending}
/>
```

### Anti-Patterns to Avoid
- **Todoリストをローカルstateで管理:** TanStack Queryがサーバー状態を持つ。`useState<Todo[]>`を作らない
- **useQuery queryKeyにオブジェクトを直接渡す:** `[...TODOS_QUERY_KEY, params]`でparams全体をキーに含める（フィルター/ソート変更でrefetchされる）
- **mutationのonSuccessでUIを手動更新:** `invalidateQueries`に任せる（楽観的更新はPhase 6）
- **zod v4の使用:** `@hookform/resolvers`との互換性問題あり（STATE.md記録済み）。zod v3を使用する
- **モーダルをコンポーネント内に閉じ込める:** 削除とTodoEditは両方のモーダルが同時に開く可能性があるため（編集→削除フロー）、AppLayout相当の場所（DashboardPage/TodoPageレベル）でレンダリングする
- **カテゴリを都度APIから取得:** `useCategories`フックで一度取得・キャッシュし、編集モーダル内で参照する

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| フォームバリデーション | カスタムvalidation関数 | React Hook Form + Zod | 既存パターン、バリデーションエラー表示が無料でつく |
| サーバー状態同期 | setStateでTodo配列を管理 | TanStack Query useQuery/useMutation | キャッシュ・ローディング状態・エラー状態が組み込み済み |
| APIエラーハンドリング | try/catchを各コンポーネントで書く | mutation.isError + error.error.message | useMutationのerror stateを使う |
| モーダルのESCキー閉じ | カスタムkeydownリスナー | ConfirmDialogが実装済み（Escapeキーハンドラ内蔵） | 既存コンポーネントを再利用 |
| 日付フォーマット | カスタム日付変換 | date-fns（既にインストール済み） | Phase 4のSessionListで使用中 |

**Key insight:** このフェーズで必要なものはほぼすべてPhase 4で確立済み。新しいライブラリを導入せず、パターンの一貫性を最優先にする。

## Common Pitfalls

### Pitfall 1: queryKeyのフィルター/ソートパラメータ
**What goes wrong:** `queryKey: ['todos']`固定にすると、フィルター/ソートを変更してもrefetchされない
**Why it happens:** TanStack Queryはqueryキーが変わった時にのみ再フェッチする
**How to avoid:** `queryKey: [...TODOS_QUERY_KEY, { status, sort, order, page }]`でパラメータ全体をキーに含める
**Warning signs:** フィルタータブを切り替えてもリストが変わらない

### Pitfall 2: TanStack QueryキーのinvalidationスコープMismatch
**What goes wrong:** `invalidateQueries({ queryKey: ['todos'] })`でパラメータ違いのキャッシュが無効化されない（または全消えする）
**Why it happens:** TanStack Query v5のinvalidationはprefixマッチ。`['todos']`は`['todos', params]`をすべて無効化するので問題ない
**How to avoid:** `TODOS_QUERY_KEY`定数（`['todos']`）でinvalidateすれば全フィルター状態がリフレッシュされる。意図通り

### Pitfall 3: dueAtのISO形式変換
**What goes wrong:** `<input type="datetime-local">`の値は`2026-03-14T12:00`形式（秒なし、タイムゾーンなし）。サーバーはISO 8601（`2026-03-14T12:00:00.000Z`）を要求
**Why it happens:** datetime-local inputは`YYYY-MM-DDTHH:mm`形式のローカル時間文字列を返す。サーバーのzodは`.datetime()`でUTC ISO文字列を検証
**How to avoid:** 送信前に変換: `new Date(dueAtString).toISOString()`。また`null`（期限なし）はPATCHで`dueAt: null`として明示送信する（省略≠null クリア）
**Warning signs:** 期限設定時に`400 VALIDATION_ERROR`が発生する

### Pitfall 4: categoryId=nullと省略の違い（PATCH）
**What goes wrong:** 編集モーダルでカテゴリを「なし」に変更して保存しても反映されない
**Why it happens:** `updateTodo`サービスは`'categoryId' in body`でnull送信を検出する。keyが存在しない場合はスキップ、`categoryId: null`は「カテゴリ解除」
**How to avoid:** カテゴリ未選択時は`categoryId: null`を明示的にPATCHボディに含める
**Warning signs:** カテゴリを削除（なしに変更）しても保存後に元のカテゴリが残る

### Pitfall 5: 編集モーダルのフォーム初期化
**What goes wrong:** 別のTodoを編集しようとしたら前のTodoの値が残っている
**Why it happens:** React Hook Formはアンマウント時以外はリセットされない
**How to avoid:** `useEffect(() => { if (todo) reset(toFormValues(todo)); }, [todo?.id, reset])`でTodo IDが変わった時にリセット
**Warning signs:** TodoAを編集モーダルで開き閉じ、TodoBを開くと値がTodoAのまま

### Pitfall 6: 優先度ソートの「asc」方向
**What goes wrong:** sort=priority&order=asc期待して「高優先度順」になると仮定すると逆になる
**Why it happens:** サーバー実装：priority order=asc → high(1), medium(2), low(3) — 最緊急が先頭（STATE.md記録済み）
**How to avoid:** ソートUI設計時に「優先度順（高→低）」=`priority,asc`と表示する
**Warning signs:** ソートドロップダウンの表示と実際の並び順が逆

### Pitfall 7: 同一zIndexでモーダル重なり
**What goes wrong:** 編集モーダルとConfirmDialogが同じz-indexで描画されて表示が壊れる
**Why it happens:** AppLayoutのセッションモーダルはz-40。ConfirmDialogはz-50（既存コード確認済み）
**How to avoid:** TodoEditModalはz-40、ConfirmDialogはz-50のまま再利用。レイヤー順: 編集モーダル(40) → 削除確認ダイアログ(50)
**Warning signs:** 削除確認ダイアログが編集モーダルの下に隠れる

## Code Examples

Verified patterns from existing codebase:

### フィルタータブUI
```typescript
// ロック済み決定: タブ切り替え
const FILTER_TABS = [
  { label: 'すべて', value: 'all' as const },
  { label: '未完了', value: 'active' as const },
  { label: '完了済み', value: 'completed' as const },
] satisfies { label: string; value: 'all' | 'active' | 'completed' }[];

// Tailwind v4 CSS-first (no config needed)
<div className="flex gap-1 border-b border-gray-200">
  {FILTER_TABS.map(tab => (
    <button
      key={tab.value}
      onClick={() => setStatus(tab.value)}
      className={`px-4 py-2 text-sm font-medium transition-colors ${
        status === tab.value
          ? 'border-b-2 border-blue-500 text-blue-600'
          : 'text-gray-500 hover:text-gray-700'
      }`}
    >
      {tab.label}
    </button>
  ))}
</div>
```

### ソートドロップダウンUI（Claudeの裁量）
```typescript
// 推奨: select要素によるドロップダウン
<select
  value={`${sort},${order}`}
  onChange={(e) => {
    const [newSort, newOrder] = e.target.value.split(',');
    setSort(newSort as SortField);
    setOrder(newOrder as SortOrder);
  }}
  className="text-sm border border-gray-200 rounded px-2 py-1"
>
  <option value="createdAt,desc">作成日（新→古）</option>
  <option value="createdAt,asc">作成日（古→新）</option>
  <option value="dueAt,asc">期限（近→遠）</option>
  <option value="dueAt,desc">期限（遠→近）</option>
  <option value="priority,asc">優先度（高→低）</option>
  <option value="priority,desc">優先度（低→高）</option>
</select>
```

### TodoItem（一覧行）
```typescript
// ロック済み決定: チェックボックス + タイトル + 優先度バッジ + 期限 + カテゴリ
const PRIORITY_BADGE = {
  high:   { label: '高', className: 'bg-red-100 text-red-700' },
  medium: { label: '中', className: 'bg-yellow-100 text-yellow-700' },
  low:    { label: '低', className: 'bg-gray-100 text-gray-500' },
};

<div className="flex items-center gap-3 py-2 px-3 hover:bg-gray-50 cursor-pointer">
  <input
    type="checkbox"
    checked={todo.completed}
    onChange={() => toggleTodo.mutate(todo.id)}
    onClick={(e) => e.stopPropagation()}  // 行クリックとの競合防止
    className="h-4 w-4 text-blue-600 rounded"
  />
  <span
    className={`flex-1 text-sm ${todo.completed ? 'line-through text-gray-400' : 'text-gray-900'}`}
    onClick={() => setEditTodoId(todo.id)}
  >
    {todo.title}
  </span>
  <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${PRIORITY_BADGE[todo.priority].className}`}>
    {PRIORITY_BADGE[todo.priority].label}
  </span>
  {todo.dueAt && (
    <span className="text-xs text-gray-400">
      {format(new Date(todo.dueAt), 'M/d', { locale: ja })}
    </span>
  )}
  {todo.category && (
    <span className="text-xs text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">
      {todo.category.name}
    </span>
  )}
</div>
```

### 空の状態（Claudeの裁量）
```typescript
// 推奨: シンプルなメッセージ + 作成誘導
{todos.length === 0 && (
  <div className="text-center py-12">
    <p className="text-gray-400 text-sm">Todoがありません</p>
    <p className="text-gray-300 text-xs mt-1">上の入力欄からタスクを追加しましょう</p>
  </div>
)}
```

### カテゴリUI（Claudeの裁量）
```typescript
// 推奨: 編集モーダル内のselectドロップダウン
// カテゴリCRUDは編集モーダル外の別セクション（またはページ）に分離
// 理由: 編集モーダルを複雑にしない
<select
  {...register('categoryId', { valueAsNumber: true, setValueAs: (v) => v === '' ? null : Number(v) })}
  className="..."
>
  <option value="">カテゴリなし</option>
  {categories.map(cat => (
    <option key={cat.id} value={cat.id}>{cat.name}</option>
  ))}
</select>
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Redux for server state | TanStack Query v5 | 2023+ | Phase 4で採用済み。サーバー状態とUI状態を分離 |
| CSS-in-JS (Emotion/styled) | Tailwind CSS v4 CSS-first | 2024+ | `@import 'tailwindcss'`のみ。tailwind.config.js不要 |
| Class components | Function components + hooks | 2019+ | すべての既存コンポーネントがfunction component |
| React Router v5 useHistory | React Router v7 useNavigate | 2022+ | Phase 4で採用。router/index.tsxで確認済み |

**Deprecated/outdated:**
- `zod v4`: `@hookform/resolvers`互換性問題あり（STATE.md記録済み）。zod v3（^3.24.2）を使用
- `tailwind.config.js`: Tailwind v4はCSS-firstアプローチ。設定ファイル不要

## Open Questions

1. **ページネーションUIの有無**
   - What we know: バックエンドAPIはpage/limitをサポート（デフォルトlimit=20）
   - What's unclear: Phase 5で無限スクロール/ページネーションUIを実装するか、最初の20件を表示するだけで十分か（Claudeの裁量）
   - Recommendation: Phase 5では最初の20件を表示するのみ（ページネーションUI省略）。20件は学習目的のTodoアプリには十分な量。実装複雑度を下げる。Phase 6以降で検討

2. **カテゴリ管理UIの配置**
   - What we know: カテゴリAPIはCRUD全対応。Claudeの裁量
   - What's unclear: カテゴリ作成・編集・削除UIをどこに配置するか
   - Recommendation: DashboardPage（TodoPage）内にカテゴリ管理セクションを追加するのではなく、TodoEditModal内に「カテゴリ選択」selectと「新規カテゴリを作成」インラインフォームを組み込む。理由: ユーザーがTodo編集中にカテゴリを作成する操作が最も自然

3. **selectのvalueAsNumberとnull値**
   - What we know: React Hook FormのregisterはvalueAsNumberオプションを持つ。空文字→null変換が必要
   - What's unclear: `register('categoryId', { valueAsNumber: true })`が空文字列をNaNに変換する可能性
   - Recommendation: `setValueAs: (v) => v === '' || v === 'null' ? null : Number(v)`でカスタム変換を使用

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 3.0.8 + React Testing Library 16.2.0 |
| Config file | `client/vite.config.ts` (test.globals, environment: jsdom, setupFiles: ./src/test/setup.ts) |
| Quick run command | `cd client && npx vitest run --reporter=verbose src/components/todo` |
| Full suite command | `cd client && npx vitest run` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| TODO-01 | インラインEnterでTodoが作成される | unit | `cd client && npx vitest run src/components/todo/TodoCreateInput.test.tsx` | Wave 0 |
| TODO-02 | Todo一覧が表示される（ローディング/データあり/空） | unit | `cd client && npx vitest run src/components/todo/TodoList.test.tsx` | Wave 0 |
| TODO-03 | 編集モーダルで全フィールドを変更して保存できる | unit | `cd client && npx vitest run src/components/todo/TodoEditModal.test.tsx` | Wave 0 |
| TODO-04 | 削除ConfirmDialogが開き、確認後に削除される | unit | `cd client && npx vitest run src/components/todo/TodoEditModal.test.tsx` | Wave 0 |
| TODO-05 | チェックボックスクリックでtoggle mutationが呼ばれる | unit | `cd client && npx vitest run src/components/todo/TodoItem.test.tsx` | Wave 0 |
| TODO-06 | 編集モーダルのカテゴリselectで選択できる | unit | `cd client && npx vitest run src/components/todo/TodoEditModal.test.tsx` | Wave 0 |
| TODO-07 | 編集モーダルの期限入力が反映される | unit | `cd client && npx vitest run src/components/todo/TodoEditModal.test.tsx` | Wave 0 |
| TODO-08 | 編集モーダルの優先度selectが反映される | unit | `cd client && npx vitest run src/components/todo/TodoEditModal.test.tsx` | Wave 0 |
| TODO-09 | フィルタータブクリックでクエリパラメータが変わる | unit | `cd client && npx vitest run src/components/todo/TodoList.test.tsx` | Wave 0 |
| TODO-10 | ソートドロップダウン変更でクエリパラメータが変わる | unit | `cd client && npx vitest run src/components/todo/TodoList.test.tsx` | Wave 0 |

**テスト方針:** Phase 4と同様に、フックはvi.mockでモック。`useTodos`, `useCreateTodo`等をモックして、コンポーネントの振る舞いをテストする。

### Sampling Rate
- **Per task commit:** `cd client && npx vitest run src/components/todo`
- **Per wave merge:** `cd client && npx vitest run`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `client/src/components/todo/TodoCreateInput.test.tsx` — covers TODO-01
- [ ] `client/src/components/todo/TodoList.test.tsx` — covers TODO-02, TODO-09, TODO-10
- [ ] `client/src/components/todo/TodoItem.test.tsx` — covers TODO-05（完了toggle）
- [ ] `client/src/components/todo/TodoEditModal.test.tsx` — covers TODO-03, TODO-04, TODO-06, TODO-07, TODO-08
- [ ] `client/src/api/todos.ts` — APIクライアント（テスト対象ではなくモック元）
- [ ] `client/src/hooks/useTodos.ts` — フック（テスト対象ではなくモック元）
- [ ] `client/src/hooks/useCategories.ts` — フック（テスト対象ではなくモック元）

## Sources

### Primary (HIGH confidence)
- `client/src/api/client.ts` — apiFetchパターン（CSRF、credentials、エラー処理）確認
- `client/src/api/auth.ts` — APIクライアント関数の設計パターン確認
- `client/src/hooks/useAuth.ts`, `useSessions.ts` — TanStack Query フックパターン確認
- `client/src/stores/uiStore.ts` — Zustand store構造確認
- `client/src/layouts/AppLayout.tsx` — モーダルパターン（fixed inset-0 z-40）確認
- `client/src/components/ui/ConfirmDialog.tsx` — 再利用コンポーネントのProps・実装確認
- `server/src/routes/todos.ts`, `categories.ts` — APIエンドポイント・バリデーション規則確認
- `server/src/services/todo.service.ts` — レスポンス形式（TodoWithCategory）確認
- `server/src/repositories/todo.repository.ts` — TodoWithCategory型の完全な定義確認
- `client/package.json` — 実際の依存関係とバージョン確認
- `client/vite.config.ts` — Vitestの設定確認
- `.planning/STATE.md` — プロジェクト全体の決定事項（zod v3必須、priority sort方向等）確認

### Secondary (MEDIUM confidence)
- `.planning/REQUIREMENTS.md` — TODO-01〜TODO-10の要件定義

### Tertiary (LOW confidence)
- なし

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — package.jsonで実際のバージョン確認済み、新規依存なし
- Architecture: HIGH — 既存コードのパターンを直接確認済み
- Pitfalls: HIGH — STATE.mdの記録済み決定（zod v3、priority sort、dueAt null semantics）から導出
- API contract: HIGH — server/src/routes/todos.ts + services + repositoriesを直接読み込み確認

**Research date:** 2026-03-14
**Valid until:** 2026-04-14（安定したコードベース。外部ライブラリ変更リスク低）
