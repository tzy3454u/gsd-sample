import * as categoryRepository from '../repositories/category.repository';
import type { Category } from '../db/schema';

export type CategoryServiceResult<T> =
  | { data: T }
  | { error: 'NOT_FOUND' | 'FORBIDDEN' | 'NAME_CONFLICT' };

/**
 * ユーザーのカテゴリ一覧を取得する。
 */
export async function listCategories(userId: number): Promise<Category[]> {
  return categoryRepository.findCategoriesByUser(userId);
}

/**
 * カテゴリを作成する。
 * カテゴリ名はユーザー内で一意。重複時は NAME_CONFLICT を返す。
 */
export async function createCategory(
  userId: number,
  body: { name: string; color?: string | null; icon?: string | null },
): Promise<CategoryServiceResult<Category>> {
  const existing = await categoryRepository.findCategoryByNameAndUser(body.name, userId);
  if (existing) {
    return { error: 'NAME_CONFLICT' };
  }

  const category = await categoryRepository.createCategory({
    userId,
    name: body.name,
    color: body.color,
    icon: body.icon,
  });
  return { data: category };
}

/**
 * カテゴリを更新する。
 * - 存在しない → NOT_FOUND
 * - 他ユーザーのもの → FORBIDDEN
 * - 名前変更時に重複 → NAME_CONFLICT
 */
export async function updateCategory(
  categoryId: number,
  userId: number,
  data: { name?: string; color?: string | null; icon?: string | null },
): Promise<CategoryServiceResult<Category>> {
  // まず所有権チェック: findCategoryByIdAndUser は userId も含めて検索
  const ownedCategory = await categoryRepository.findCategoryByIdAndUser(categoryId, userId);

  if (!ownedCategory) {
    // 存在するが他ユーザーのものか、そもそも存在しないか確認
    const anyCategory = await categoryRepository.findCategoryById(categoryId);
    if (anyCategory) {
      return { error: 'FORBIDDEN' };
    }
    return { error: 'NOT_FOUND' };
  }

  // 名前変更時の重複チェック
  if (data.name && data.name !== ownedCategory.name) {
    const existing = await categoryRepository.findCategoryByNameAndUser(data.name, userId);
    if (existing) {
      return { error: 'NAME_CONFLICT' };
    }
  }

  const updated = await categoryRepository.updateCategory(categoryId, data);
  if (!updated) {
    return { error: 'NOT_FOUND' };
  }
  return { data: updated };
}

/**
 * カテゴリを削除する。
 * - 存在しない → NOT_FOUND
 * - 他ユーザーのもの → FORBIDDEN
 */
export async function deleteCategory(
  categoryId: number,
  userId: number,
): Promise<CategoryServiceResult<{ deleted: true }>> {
  const ownedCategory = await categoryRepository.findCategoryByIdAndUser(categoryId, userId);

  if (!ownedCategory) {
    const anyCategory = await categoryRepository.findCategoryById(categoryId);
    if (anyCategory) {
      return { error: 'FORBIDDEN' };
    }
    return { error: 'NOT_FOUND' };
  }

  await categoryRepository.deleteCategory(categoryId);
  return { data: { deleted: true } };
}
