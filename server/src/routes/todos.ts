import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import * as todoService from '../services/todo.service';
import { requireAuth } from '../middleware/auth';
import { buildValidationError } from '../helpers/validation';

// バリデーションスキーマ
const createTodoSchema = z.object({
  title: z.string().min(1, 'タイトルは1文字以上で入力してください').max(100, 'タイトルは100文字以内で入力してください'),
  description: z.string().max(1000, '説明は1000文字以内で入力してください').optional(),
  dueAt: z
    .string()
    .datetime({ message: '有効なISO 8601形式の日時を入力してください' })
    .optional()
    .nullable()
    .refine((val) => !val || new Date(val) > new Date(), { message: '期日は未来の日時を指定してください' }),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
  categoryId: z.number().int().positive().optional().nullable(),
});

const updateTodoSchema = z.object({
  title: z.string().min(1, 'タイトルは1文字以上で入力してください').max(100, 'タイトルは100文字以内で入力してください').optional(),
  description: z.string().max(1000, '説明は1000文字以内で入力してください').optional().nullable(),
  dueAt: z
    .string()
    .datetime({ message: '有効なISO 8601形式の日時を入力してください' })
    .optional()
    .nullable()
    .refine(
      (val) => val === undefined || val === null || new Date(val) > new Date(),
      { message: '期日は未来の日時を指定してください' },
    ),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  categoryId: z.number().int().positive().optional().nullable(),
});

const todoRoutes = new Hono();

// クエリパラメータのバリデーションスキーマ
const listTodosQuerySchema = z.object({
  status: z.enum(['active', 'completed', 'all']).default('all'),
  categoryId: z.coerce.number().int().positive().optional(),
  sort: z.enum(['createdAt', 'dueAt', 'priority']).default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

// GET / — Todo一覧取得（フィルタ・ソート・ページネーション対応）
todoRoutes.get(
  '/',
  requireAuth,
  zValidator('query', listTodosQuerySchema, (result, c) => {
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
    const query = c.req.valid('query');
    const result = await todoService.listTodos(userId, query);
    return c.json(result);
  },
);

// POST / — Todo作成
todoRoutes.post(
  '/',
  requireAuth,
  zValidator('json', createTodoSchema, (result, c) => {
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

    const result = await todoService.createTodo(userId, body);

    if ('error' in result) {
      if (result.error === 'INVALID_CATEGORY') {
        return c.json(
          { error: { code: 'CATEGORY_NOT_FOUND', message: '指定されたカテゴリが見つかりません' } },
          400,
        );
      }
      return c.json({ error: { code: 'INTERNAL_ERROR', message: '予期しないエラーが発生しました' } }, 500);
    }

    return c.json(result.data, 201);
  },
);

// GET /:id — Todo詳細取得
todoRoutes.get('/:id', requireAuth, async (c) => {
  const userId = c.get('userId') as number;
  const todoId = Number(c.req.param('id'));

  if (isNaN(todoId)) {
    return c.json({ error: { code: 'INVALID_ID', message: '無効なIDです' } }, 400);
  }

  const result = await todoService.getTodoForUser(todoId, userId);

  if ('error' in result) {
    if (result.error === 'NOT_FOUND') {
      return c.json({ error: { code: 'NOT_FOUND', message: 'Todoが見つかりません' } }, 404);
    }
    if (result.error === 'FORBIDDEN') {
      return c.json({ error: { code: 'FORBIDDEN', message: 'このTodoにアクセスする権限がありません' } }, 403);
    }
  }

  if ('data' in result) {
    return c.json(result.data);
  }

  return c.json({ error: { code: 'INTERNAL_ERROR', message: '予期しないエラーが発生しました' } }, 500);
});

// PATCH /:id — Todo更新
todoRoutes.patch(
  '/:id',
  requireAuth,
  zValidator('json', updateTodoSchema, (result, c) => {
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
    const todoId = Number(c.req.param('id'));

    if (isNaN(todoId)) {
      return c.json({ error: { code: 'INVALID_ID', message: '無効なIDです' } }, 400);
    }

    const body = c.req.valid('json');
    const result = await todoService.updateTodo(todoId, userId, body);

    if ('error' in result) {
      if (result.error === 'NOT_FOUND') {
        return c.json({ error: { code: 'NOT_FOUND', message: 'Todoが見つかりません' } }, 404);
      }
      if (result.error === 'FORBIDDEN') {
        return c.json({ error: { code: 'FORBIDDEN', message: 'このTodoを更新する権限がありません' } }, 403);
      }
      if (result.error === 'INVALID_CATEGORY') {
        return c.json(
          { error: { code: 'CATEGORY_NOT_FOUND', message: '指定されたカテゴリが見つかりません' } },
          400,
        );
      }
      return c.json({ error: { code: 'INTERNAL_ERROR', message: '予期しないエラーが発生しました' } }, 500);
    }

    if ('data' in result) {
      return c.json(result.data);
    }

    return c.json({ error: { code: 'INTERNAL_ERROR', message: '予期しないエラーが発生しました' } }, 500);
  },
);

// DELETE /:id — Todo削除
todoRoutes.delete('/:id', requireAuth, async (c) => {
  const userId = c.get('userId') as number;
  const todoId = Number(c.req.param('id'));

  if (isNaN(todoId)) {
    return c.json({ error: { code: 'INVALID_ID', message: '無効なIDです' } }, 400);
  }

  const result = await todoService.deleteTodo(todoId, userId);

  if ('error' in result) {
    if (result.error === 'NOT_FOUND') {
      return c.json({ error: { code: 'NOT_FOUND', message: 'Todoが見つかりません' } }, 404);
    }
    if (result.error === 'FORBIDDEN') {
      return c.json({ error: { code: 'FORBIDDEN', message: 'このTodoを削除する権限がありません' } }, 403);
    }
  }

  if ('data' in result) {
    return c.json({ message: 'Todoを削除しました' }, 200);
  }

  return c.json({ error: { code: 'INTERNAL_ERROR', message: '予期しないエラーが発生しました' } }, 500);
});

// PATCH /:id/toggle — Todo完了状態反転
todoRoutes.patch('/:id/toggle', requireAuth, async (c) => {
  const userId = c.get('userId') as number;
  const todoId = Number(c.req.param('id'));

  if (isNaN(todoId)) {
    return c.json({ error: { code: 'INVALID_ID', message: '無効なIDです' } }, 400);
  }

  const result = await todoService.toggleTodo(todoId, userId);

  if ('error' in result) {
    if (result.error === 'NOT_FOUND') {
      return c.json({ error: { code: 'NOT_FOUND', message: 'Todoが見つかりません' } }, 404);
    }
    if (result.error === 'FORBIDDEN') {
      return c.json({ error: { code: 'FORBIDDEN', message: 'このTodoを更新する権限がありません' } }, 403);
    }
  }

  if ('data' in result) {
    return c.json(result.data);
  }

  return c.json({ error: { code: 'INTERNAL_ERROR', message: '予期しないエラーが発生しました' } }, 500);
});

export default todoRoutes;
