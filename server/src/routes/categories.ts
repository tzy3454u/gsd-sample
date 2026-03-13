import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import * as categoryService from '../services/category.service';
import { requireAuth } from '../middleware/auth';
import { buildValidationError } from '../helpers/validation';

// バリデーションスキーマ
const createCategorySchema = z.object({
  name: z.string().min(1, 'カテゴリ名は1文字以上で入力してください').max(50, 'カテゴリ名は50文字以内で入力してください'),
  color: z.string().optional(),
  icon: z.string().optional(),
});

const updateCategorySchema = z.object({
  name: z.string().min(1, 'カテゴリ名は1文字以上で入力してください').max(50, 'カテゴリ名は50文字以内で入力してください').optional(),
  color: z.string().nullable().optional(),
  icon: z.string().nullable().optional(),
});

const categoryRoutes = new Hono();

// POST / — カテゴリ作成
categoryRoutes.post(
  '/',
  requireAuth,
  zValidator('json', createCategorySchema, (result, c) => {
    if (!result.success) {
      const details = buildValidationError(result.error);
      return c.json(
        { error: { code: 'VALIDATION_ERROR', message: 'バリデーションエラー', details } },
        400,
      );
    }
  }),
  async (c) => {
    const userId = c.get('userId') as number;
    const body = c.req.valid('json');

    const result = await categoryService.createCategory(userId, body);

    if ('error' in result) {
      if (result.error === 'NAME_CONFLICT') {
        return c.json(
          { error: { code: 'CATEGORY_NAME_CONFLICT', message: '同じ名前のカテゴリが既に存在します' } },
          409,
        );
      }
    }

    if ('data' in result) {
      return c.json(result.data, 201);
    }

    return c.json({ error: { code: 'INTERNAL_ERROR', message: '予期しないエラーが発生しました' } }, 500);
  },
);

// GET / — カテゴリ一覧取得
categoryRoutes.get('/', requireAuth, async (c) => {
  const userId = c.get('userId') as number;
  const cats = await categoryService.listCategories(userId);
  return c.json({ categories: cats });
});

// PATCH /:id — カテゴリ更新
categoryRoutes.patch(
  '/:id',
  requireAuth,
  zValidator('json', updateCategorySchema, (result, c) => {
    if (!result.success) {
      const details = buildValidationError(result.error);
      return c.json(
        { error: { code: 'VALIDATION_ERROR', message: 'バリデーションエラー', details } },
        400,
      );
    }
  }),
  async (c) => {
    const userId = c.get('userId') as number;
    const categoryId = parseInt(c.req.param('id'), 10);
    const body = c.req.valid('json');

    if (isNaN(categoryId)) {
      return c.json({ error: { code: 'NOT_FOUND', message: 'カテゴリが見つかりません' } }, 404);
    }

    const result = await categoryService.updateCategory(categoryId, userId, body);

    if ('error' in result) {
      if (result.error === 'NOT_FOUND') {
        return c.json({ error: { code: 'NOT_FOUND', message: 'カテゴリが見つかりません' } }, 404);
      }
      if (result.error === 'FORBIDDEN') {
        return c.json({ error: { code: 'FORBIDDEN', message: 'このカテゴリを更新する権限がありません' } }, 403);
      }
      if (result.error === 'NAME_CONFLICT') {
        return c.json(
          { error: { code: 'CATEGORY_NAME_CONFLICT', message: '同じ名前のカテゴリが既に存在します' } },
          409,
        );
      }
    }

    if ('data' in result) {
      return c.json(result.data, 200);
    }

    return c.json({ error: { code: 'INTERNAL_ERROR', message: '予期しないエラーが発生しました' } }, 500);
  },
);

// DELETE /:id — カテゴリ削除
categoryRoutes.delete('/:id', requireAuth, async (c) => {
  const userId = c.get('userId') as number;
  const categoryId = parseInt(c.req.param('id'), 10);

  if (isNaN(categoryId)) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'カテゴリが見つかりません' } }, 404);
  }

  const result = await categoryService.deleteCategory(categoryId, userId);

  if ('error' in result) {
    if (result.error === 'NOT_FOUND') {
      return c.json({ error: { code: 'NOT_FOUND', message: 'カテゴリが見つかりません' } }, 404);
    }
    if (result.error === 'FORBIDDEN') {
      return c.json({ error: { code: 'FORBIDDEN', message: 'このカテゴリを削除する権限がありません' } }, 403);
    }
  }

  if ('data' in result) {
    return c.json({ message: 'カテゴリを削除しました' }, 200);
  }

  return c.json({ error: { code: 'INTERNAL_ERROR', message: '予期しないエラーが発生しました' } }, 500);
});

export default categoryRoutes;
