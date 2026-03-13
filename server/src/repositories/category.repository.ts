import { eq, and, desc } from 'drizzle-orm';
import { db } from '../db/client';
import { categories } from '../db/schema';
import type { Category } from '../db/schema';

/**
 * ユーザーのカテゴリ一覧を取得する（作成日時の降順）。
 */
export async function findCategoriesByUser(userId: number): Promise<Category[]> {
  return db
    .select()
    .from(categories)
    .where(eq(categories.userId, userId))
    .orderBy(desc(categories.createdAt));
}

/**
 * IDとユーザーIDでカテゴリを取得する（所有権チェック）。
 */
export async function findCategoryByIdAndUser(
  categoryId: number,
  userId: number,
): Promise<Category | undefined> {
  const result = await db
    .select()
    .from(categories)
    .where(and(eq(categories.id, categoryId), eq(categories.userId, userId)))
    .limit(1);
  return result[0];
}

/**
 * IDでカテゴリを取得する（所有権チェックなし。FORBIDDEN判定に使用）。
 */
export async function findCategoryById(categoryId: number): Promise<Category | undefined> {
  const result = await db
    .select()
    .from(categories)
    .where(eq(categories.id, categoryId))
    .limit(1);
  return result[0];
}

/**
 * ユーザー内でカテゴリ名の重複チェック用に取得する。
 */
export async function findCategoryByNameAndUser(
  name: string,
  userId: number,
): Promise<Category | undefined> {
  const result = await db
    .select()
    .from(categories)
    .where(and(eq(categories.name, name), eq(categories.userId, userId)))
    .limit(1);
  return result[0];
}

/**
 * カテゴリを作成する。
 */
export async function createCategory(data: {
  userId: number;
  name: string;
  color?: string | null;
  icon?: string | null;
}): Promise<Category> {
  const now = new Date();
  const result = await db
    .insert(categories)
    .values({
      userId: data.userId,
      name: data.name,
      color: data.color ?? null,
      icon: data.icon ?? null,
      createdAt: now,
    })
    .returning();
  return result[0];
}

/**
 * カテゴリを更新する（name/color/icon のみ）。
 */
export async function updateCategory(
  categoryId: number,
  data: { name?: string; color?: string | null; icon?: string | null },
): Promise<Category | undefined> {
  const result = await db
    .update(categories)
    .set(data)
    .where(eq(categories.id, categoryId))
    .returning();
  return result[0];
}

/**
 * カテゴリを削除する。
 */
export async function deleteCategory(categoryId: number): Promise<void> {
  await db.delete(categories).where(eq(categories.id, categoryId));
}
