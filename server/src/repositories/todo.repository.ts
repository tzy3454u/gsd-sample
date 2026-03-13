import { eq, and, asc, desc, count, sql } from 'drizzle-orm';
import { db } from '../db/client';
import { todos, categories } from '../db/schema';
import type { Todo, Category } from '../db/schema';

/**
 * TodoとカテゴリのJOINデータ型。
 * カテゴリが設定されていない場合は category: null。
 */
export type TodoWithCategory = Todo & {
  category: Pick<Category, 'id' | 'name' | 'color' | 'icon'> | null;
};

/**
 * IDでTodoを取得する（所有権チェックなし。IDOR判定に使用）。
 */
export async function findTodoById(todoId: number): Promise<Todo | undefined> {
  const result = await db
    .select()
    .from(todos)
    .where(eq(todos.id, todoId))
    .limit(1);
  return result[0];
}

/**
 * IDでTodoをカテゴリJOIN付きで取得する。
 * カテゴリが存在しない場合は category: null に正規化する。
 */
export async function findTodoWithCategory(todoId: number): Promise<TodoWithCategory | undefined> {
  const result = await db
    .select({
      id: todos.id,
      userId: todos.userId,
      categoryId: todos.categoryId,
      title: todos.title,
      description: todos.description,
      dueAt: todos.dueAt,
      priority: todos.priority,
      completed: todos.completed,
      completedAt: todos.completedAt,
      createdAt: todos.createdAt,
      updatedAt: todos.updatedAt,
      _catId: categories.id,
      _catName: categories.name,
      _catColor: categories.color,
      _catIcon: categories.icon,
    })
    .from(todos)
    .leftJoin(categories, eq(todos.categoryId, categories.id))
    .where(eq(todos.id, todoId))
    .limit(1);

  const row = result[0];
  if (!row) return undefined;

  return {
    id: row.id,
    userId: row.userId,
    categoryId: row.categoryId,
    title: row.title,
    description: row.description,
    dueAt: row.dueAt,
    priority: row.priority,
    completed: row.completed,
    completedAt: row.completedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    // leftJoin で category が存在しない場合は id が null になる
    category: row._catId != null
      ? { id: row._catId, name: row._catName!, color: row._catColor, icon: row._catIcon }
      : null,
  };
}

/**
 * Todoを作成する。作成後にカテゴリJOIN付きで返す。
 */
export async function createTodo(data: {
  userId: number;
  title: string;
  description?: string | null;
  dueAt?: Date | null;
  priority?: 'low' | 'medium' | 'high';
  categoryId?: number | null;
}): Promise<TodoWithCategory> {
  const now = new Date();
  const result = await db
    .insert(todos)
    .values({
      userId: data.userId,
      categoryId: data.categoryId ?? null,
      title: data.title,
      description: data.description ?? null,
      dueAt: data.dueAt ?? null,
      priority: data.priority ?? 'medium',
      completed: false,
      completedAt: null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  const created = result[0];
  const withCategory = await findTodoWithCategory(created.id);
  // returning() の後なので必ず存在する
  return withCategory!;
}

/**
 * Todoを部分更新する。
 */
export async function updateTodo(
  todoId: number,
  data: Partial<{
    title: string;
    description: string | null;
    dueAt: Date | null;
    priority: 'low' | 'medium' | 'high';
    categoryId: number | null;
    completed: boolean;
    completedAt: Date | null;
    updatedAt: Date;
  }>,
): Promise<Todo | undefined> {
  const result = await db
    .update(todos)
    .set(data)
    .where(eq(todos.id, todoId))
    .returning();
  return result[0];
}

/**
 * Todoを削除する。
 */
export async function deleteTodo(todoId: number): Promise<void> {
  await db.delete(todos).where(eq(todos.id, todoId));
}

/**
 * Todo一覧をフィルタ・ソート・ページネーション付きで取得する。
 * 総件数も並行取得して返す。
 */
export async function findTodos(params: {
  userId: number;
  status: 'active' | 'completed' | 'all';
  categoryId: number | null;
  sort: 'createdAt' | 'dueAt' | 'priority';
  order: 'asc' | 'desc';
  page: number;
  limit: number;
}): Promise<{ rows: TodoWithCategory[]; total: number }> {
  const conditions = [eq(todos.userId, params.userId)];

  if (params.status === 'active')    conditions.push(eq(todos.completed, false));
  if (params.status === 'completed') conditions.push(eq(todos.completed, true));
  if (params.categoryId != null)     conditions.push(eq(todos.categoryId, params.categoryId));

  // 優先度ソート: high=1 (最緊急), medium=2, low=3 (最低緊急)
  // order=asc → 高優先度順 (high, medium, low)
  // order=desc → 低優先度順 (low, medium, high)
  const priorityOrder = sql`CASE ${todos.priority}
    WHEN 'high'   THEN 1
    WHEN 'medium' THEN 2
    WHEN 'low'    THEN 3
    ELSE 4
  END`;

  const orderExpr =
    params.sort === 'priority'
      ? params.order === 'asc' ? asc(priorityOrder) : desc(priorityOrder)
    : params.sort === 'dueAt'
      ? params.order === 'asc' ? asc(todos.dueAt) : desc(todos.dueAt)
    : params.order === 'asc' ? asc(todos.createdAt) : desc(todos.createdAt);

  const whereClause = and(...conditions);
  const offset = (params.page - 1) * params.limit;

  const [rowsRaw, countResult] = await Promise.all([
    db
      .select({
        id: todos.id,
        userId: todos.userId,
        categoryId: todos.categoryId,
        title: todos.title,
        description: todos.description,
        dueAt: todos.dueAt,
        priority: todos.priority,
        completed: todos.completed,
        completedAt: todos.completedAt,
        createdAt: todos.createdAt,
        updatedAt: todos.updatedAt,
        _catId: categories.id,
        _catName: categories.name,
        _catColor: categories.color,
        _catIcon: categories.icon,
      })
      .from(todos)
      .leftJoin(categories, eq(todos.categoryId, categories.id))
      .where(whereClause)
      .orderBy(orderExpr)
      .limit(params.limit)
      .offset(offset),
    db.select({ total: count() }).from(todos).where(whereClause),
  ]);

  const rows: TodoWithCategory[] = rowsRaw.map((r) => ({
    id: r.id,
    userId: r.userId,
    categoryId: r.categoryId,
    title: r.title,
    description: r.description,
    dueAt: r.dueAt,
    priority: r.priority,
    completed: r.completed,
    completedAt: r.completedAt,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    category: r._catId != null
      ? { id: r._catId, name: r._catName!, color: r._catColor, icon: r._catIcon }
      : null,
  }));

  return { rows, total: countResult[0].total };
}
