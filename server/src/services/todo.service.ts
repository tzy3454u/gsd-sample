import * as todoRepository from '../repositories/todo.repository';
import * as categoryRepository from '../repositories/category.repository';
import type { TodoWithCategory } from '../repositories/todo.repository';

export type TodoServiceResult<T> =
  | { data: T }
  | { error: 'NOT_FOUND' | 'FORBIDDEN' | 'INVALID_CATEGORY' };

export type ListTodosParams = {
  status?: 'active' | 'completed' | 'all';
  categoryId?: number | null;
  sort?: 'createdAt' | 'dueAt' | 'priority';
  order?: 'asc' | 'desc';
  page?: number;
  limit?: number;
};

export type PaginationMeta = {
  page: number;
  limit: number;
  total: number;
  hasNext: boolean;
  hasPrev: boolean;
};

/**
 * ユーザーのTodoをIDで取得する。
 * 存在しない → NOT_FOUND、他ユーザーのもの → FORBIDDEN。
 */
export async function getTodoForUser(
  todoId: number,
  userId: number,
): Promise<TodoServiceResult<TodoWithCategory>> {
  const todo = await todoRepository.findTodoById(todoId);
  if (!todo) return { error: 'NOT_FOUND' };
  if (todo.userId !== userId) return { error: 'FORBIDDEN' };

  const withCategory = await todoRepository.findTodoWithCategory(todoId);
  if (!withCategory) return { error: 'NOT_FOUND' };
  return { data: withCategory };
}

/**
 * Todoを作成する。
 * categoryId が指定された場合は所有権を検証する。
 */
export async function createTodo(
  userId: number,
  body: {
    title: string;
    description?: string | null;
    dueAt?: string | null;
    priority?: 'low' | 'medium' | 'high';
    categoryId?: number | null;
  },
): Promise<TodoServiceResult<TodoWithCategory>> {
  // カテゴリ所有権の検証
  if (body.categoryId != null) {
    const cat = await categoryRepository.findCategoryByIdAndUser(body.categoryId, userId);
    if (!cat) return { error: 'INVALID_CATEGORY' };
  }

  const todo = await todoRepository.createTodo({
    userId,
    title: body.title,
    description: body.description,
    dueAt: body.dueAt ? new Date(body.dueAt) : null,
    priority: body.priority,
    categoryId: body.categoryId,
  });

  return { data: todo };
}

/**
 * Todoを更新する。
 * 所有権チェック後、categoryId が指定された場合は所有権を検証する。
 */
export async function updateTodo(
  todoId: number,
  userId: number,
  body: {
    title?: string;
    description?: string | null;
    dueAt?: string | null;
    priority?: 'low' | 'medium' | 'high';
    categoryId?: number | null;
  },
): Promise<TodoServiceResult<TodoWithCategory>> {
  // 所有権チェック
  const existing = await todoRepository.findTodoById(todoId);
  if (!existing) return { error: 'NOT_FOUND' };
  if (existing.userId !== userId) return { error: 'FORBIDDEN' };

  // カテゴリ所有権の検証（null は解除を意味するため検証不要）
  if (body.categoryId != null) {
    const cat = await categoryRepository.findCategoryByIdAndUser(body.categoryId, userId);
    if (!cat) return { error: 'INVALID_CATEGORY' };
  }

  const now = new Date();
  await todoRepository.updateTodo(todoId, {
    ...(body.title !== undefined && { title: body.title }),
    ...(body.description !== undefined && { description: body.description }),
    ...(body.dueAt !== undefined && { dueAt: body.dueAt ? new Date(body.dueAt) : null }),
    ...(body.priority !== undefined && { priority: body.priority }),
    ...('categoryId' in body && { categoryId: body.categoryId }),
    updatedAt: now,
  });

  const updated = await todoRepository.findTodoWithCategory(todoId);
  if (!updated) return { error: 'NOT_FOUND' };
  return { data: updated };
}

/**
 * Todoを削除する。
 * 所有権チェックを行ってから削除する。
 */
export async function deleteTodo(
  todoId: number,
  userId: number,
): Promise<TodoServiceResult<{ deleted: true }>> {
  const existing = await todoRepository.findTodoById(todoId);
  if (!existing) return { error: 'NOT_FOUND' };
  if (existing.userId !== userId) return { error: 'FORBIDDEN' };

  await todoRepository.deleteTodo(todoId);
  return { data: { deleted: true } };
}

/**
 * Todoの完了状態を反転する。
 * 完了 → 未完了: completedAt を null にする。
 * 未完了 → 完了: completedAt を現在時刻にする。
 */
export async function toggleTodo(
  todoId: number,
  userId: number,
): Promise<TodoServiceResult<TodoWithCategory>> {
  const existing = await todoRepository.findTodoById(todoId);
  if (!existing) return { error: 'NOT_FOUND' };
  if (existing.userId !== userId) return { error: 'FORBIDDEN' };

  const now = new Date();
  const newCompleted = !existing.completed;

  await todoRepository.updateTodo(todoId, {
    completed: newCompleted,
    completedAt: newCompleted ? now : null,
    updatedAt: now,
  });

  const updated = await todoRepository.findTodoWithCategory(todoId);
  if (!updated) return { error: 'NOT_FOUND' };
  return { data: updated };
}

/**
 * Todo一覧をフィルタ・ソート・ページネーション付きで取得する。
 */
export async function listTodos(
  userId: number,
  params: ListTodosParams,
): Promise<{ todos: TodoWithCategory[]; pagination: PaginationMeta }> {
  const page = params.page ?? 1;
  const limit = params.limit ?? 20;
  const status = params.status ?? 'all';
  const sort = params.sort ?? 'createdAt';
  const order = params.order ?? 'desc';
  const categoryId = params.categoryId ?? null;

  const { rows, total } = await todoRepository.findTodos({
    userId,
    status,
    categoryId,
    sort,
    order,
    page,
    limit,
  });

  return {
    todos: rows,
    pagination: {
      page,
      limit,
      total,
      hasNext: page * limit < total,
      hasPrev: page > 1,
    },
  };
}
