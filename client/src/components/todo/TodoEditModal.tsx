import { useEffect, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { todosApi } from '../../api/todos';
import { TODOS_QUERY_KEY } from '../../hooks/useTodos';
import { useUpdateTodo } from '../../hooks/useTodos';
import { useCategories, useCreateCategory } from '../../hooks/useCategories';

const editTodoSchema = z.object({
  title: z.string().min(1, 'タイトルは1文字以上').max(100, 'タイトルは100文字以内'),
  description: z.string().max(1000, '説明は1000文字以内').optional().nullable(),
  dueAt: z.string().optional().nullable(),
  priority: z.enum(['low', 'medium', 'high']),
  categoryId: z.number().int().positive().optional().nullable(),
});

type EditTodoFormData = z.infer<typeof editTodoSchema>;

interface TodoEditModalProps {
  todoId: number | null;
  onClose: () => void;
  onDelete: (id: number) => void;
}

export function TodoEditModal({ todoId, onClose, onDelete }: TodoEditModalProps) {
  const [newCategoryName, setNewCategoryName] = useState('');
  const [showNewCategory, setShowNewCategory] = useState(false);

  const { data: todo } = useQuery({
    queryKey: [...TODOS_QUERY_KEY, todoId],
    queryFn: () => todosApi.get(todoId!),
    enabled: todoId !== null,
  });

  const updateTodo = useUpdateTodo();
  const { data: categories } = useCategories();
  const createCategory = useCreateCategory();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    formState: { errors },
  } = useForm<EditTodoFormData>({
    resolver: zodResolver(editTodoSchema),
    defaultValues: {
      title: '',
      description: null,
      dueAt: null,
      priority: 'medium',
      categoryId: null,
    },
  });

  // Pitfall 5: reset when todo.id changes (different Todo opened)
  useEffect(() => {
    if (todo) {
      reset({
        title: todo.title,
        description: todo.description ?? '',
        dueAt: todo.dueAt ? todo.dueAt.slice(0, 16) : '',
        priority: todo.priority,
        categoryId: todo.categoryId,
      });
    }
  }, [todo?.id, reset]);

  // Escape key handler
  useEffect(() => {
    if (todoId === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [todoId, onClose]);

  const onSubmit = (data: EditTodoFormData) => {
    if (!todo) return;
    // Pitfall 3: datetime-local → ISO 8601
    const dueAt = data.dueAt ? new Date(data.dueAt).toISOString() : null;
    // Pitfall 4: null = カテゴリ解除 (explicitly include in body)
    const categoryId = data.categoryId ?? null;
    // Empty string → null for description
    const description = data.description || null;
    updateTodo.mutate(
      {
        id: todo.id,
        data: {
          title: data.title,
          description,
          dueAt,
          priority: data.priority,
          categoryId,
        },
      },
      { onSuccess: onClose }
    );
  };

  const handleCreateCategory = () => {
    const name = newCategoryName.trim();
    if (!name) return;
    createCategory.mutate(
      { name },
      {
        onSuccess: (cat) => {
          setValue('categoryId', cat.id);
          setNewCategoryName('');
          setShowNewCategory(false);
        },
      }
    );
  };

  return (
    <AnimatePresence>
      {todoId !== null && (
        <>
          <motion.div
            key="edit-overlay"
            className="fixed inset-0 bg-black/50 z-40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          />
          <div className="fixed inset-0 flex items-center justify-center z-40">
            <motion.div
              key="edit-modal"
              className="bg-white rounded-lg shadow-xl p-6 w-full max-w-lg max-h-[80vh] overflow-y-auto"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900">Todoを編集</h2>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="閉じる"
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-6 w-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
                {/* Title */}
                <div>
                  <label htmlFor="edit-title" className="block text-sm font-medium text-gray-700 mb-1">
                    タイトル
                  </label>
                  <input
                    id="edit-title"
                    type="text"
                    {...register('title')}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {errors.title && (
                    <p className="text-sm text-red-600 mt-1">{errors.title.message}</p>
                  )}
                </div>

                {/* Description */}
                <div>
                  <label
                    htmlFor="edit-description"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    説明
                  </label>
                  <textarea
                    id="edit-description"
                    {...register('description')}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  />
                  {errors.description && (
                    <p className="text-sm text-red-600 mt-1">{errors.description.message}</p>
                  )}
                </div>

                {/* Due At */}
                <div>
                  <label htmlFor="edit-dueAt" className="block text-sm font-medium text-gray-700 mb-1">
                    期限
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="edit-dueAt"
                      type="datetime-local"
                      {...register('dueAt')}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => setValue('dueAt', null)}
                      className="px-3 py-2 text-sm text-gray-600 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
                    >
                      クリア
                    </button>
                  </div>
                </div>

                {/* Priority */}
                <div>
                  <label
                    htmlFor="edit-priority"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    優先度
                  </label>
                  <select
                    id="edit-priority"
                    {...register('priority')}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="low">低</option>
                    <option value="medium">中</option>
                    <option value="high">高</option>
                  </select>
                </div>

                {/* Category - using Controller to avoid setValueAs issues */}
                <div>
                  <label
                    htmlFor="edit-category"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    カテゴリ
                  </label>
                  <div className="flex gap-2">
                    <Controller
                      name="categoryId"
                      control={control}
                      render={({ field }) => (
                        <select
                          id="edit-category"
                          value={field.value === null || field.value === undefined ? '' : String(field.value)}
                          onChange={(e) => {
                            const v = e.target.value;
                            field.onChange(v === '' ? null : Number(v));
                          }}
                          className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="">カテゴリなし</option>
                          {(categories ?? []).map((cat) => (
                            <option key={cat.id} value={cat.id}>
                              {cat.name}
                            </option>
                          ))}
                        </select>
                      )}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewCategory((v) => !v)}
                      className="px-3 py-2 text-sm text-blue-600 bg-blue-50 rounded-md hover:bg-blue-100 transition-colors whitespace-nowrap"
                    >
                      + 新規
                    </button>
                  </div>
                  {showNewCategory && (
                    <div className="flex gap-2 mt-2">
                      <input
                        type="text"
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleCreateCategory();
                          }
                        }}
                        placeholder="カテゴリ名"
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <button
                        type="button"
                        onClick={handleCreateCategory}
                        disabled={createCategory.isPending}
                        className="px-3 py-2 text-sm text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 transition-colors"
                      >
                        作成
                      </button>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => todo && onDelete(todo.id)}
                    className="text-sm text-red-600 hover:text-red-700 transition-colors"
                  >
                    このTodoを削除
                  </button>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
                    >
                      キャンセル
                    </button>
                    <button
                      type="submit"
                      disabled={updateTodo.isPending}
                      className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 transition-colors"
                    >
                      {updateTodo.isPending ? '保存中...' : '保存'}
                    </button>
                  </div>
                </div>
              </form>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
