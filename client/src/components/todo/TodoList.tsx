import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useTodos, useToggleTodo } from '../../hooks/useTodos';
import { useUiStore } from '../../stores/uiStore';
import { TodoListParams } from '../../api/todos';
import { TodoItem } from './TodoItem';

const FILTER_TABS: { label: string; value: NonNullable<TodoListParams['status']> }[] = [
  { label: 'すべて', value: 'all' },
  { label: '未完了', value: 'active' },
  { label: '完了済み', value: 'completed' },
];

const SORT_OPTIONS = [
  { label: '作成日（新→古）', sort: 'createdAt', order: 'desc' },
  { label: '作成日（古→新）', sort: 'createdAt', order: 'asc' },
  { label: '期限（近→遠）', sort: 'dueAt', order: 'asc' },
  { label: '期限（遠→近）', sort: 'dueAt', order: 'desc' },
  { label: '優先度（高→低）', sort: 'priority', order: 'asc' },
  { label: '優先度（低→高）', sort: 'priority', order: 'desc' },
] as const;

export function TodoList() {
  const [status, setStatus] = useState<NonNullable<TodoListParams['status']>>('all');
  const [sort, setSort] = useState<NonNullable<TodoListParams['sort']>>('createdAt');
  const [order, setOrder] = useState<NonNullable<TodoListParams['order']>>('desc');

  const { data, isLoading } = useTodos({ status, sort, order });
  const toggleTodo = useToggleTodo();
  const setEditTodoId = useUiStore((s) => s.setEditTodoId);

  const todos = data?.todos ?? [];

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const [newSort, newOrder] = e.target.value.split(',') as [
      NonNullable<TodoListParams['sort']>,
      NonNullable<TodoListParams['order']>,
    ];
    setSort(newSort);
    setOrder(newOrder);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex gap-1 border-b border-gray-200">
          {FILTER_TABS.map((tab) => (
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
        <select
          value={`${sort},${order}`}
          onChange={handleSortChange}
          className="text-sm border border-gray-200 rounded px-2 py-1 text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={`${opt.sort},${opt.order}`} value={`${opt.sort},${opt.order}`}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {isLoading && (
        <p className="text-sm text-gray-500 py-4 text-center">読み込み中...</p>
      )}

      {!isLoading && todos.length === 0 && (
        <div className="py-8 text-center">
          <p className="text-gray-500 text-sm">Todoがありません</p>
          <p className="text-gray-400 text-xs mt-1">上の入力欄からタスクを追加しましょう</p>
        </div>
      )}

      {!isLoading && todos.length > 0 && (
        /* Outer AnimatePresence: filter/sort change fade transition */
        <AnimatePresence mode="wait">
          <motion.div
            key={`${status}-${sort}-${order}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            <div className="divide-y divide-gray-100">
              {/* Inner AnimatePresence: individual todo enter/exit animation */}
              <AnimatePresence initial={false}>
                {todos.map((todo) => (
                  <motion.div
                    key={todo.id}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0, x: '-100%' }}
                    transition={{ duration: 0.2, ease: 'easeOut' }}
                    className="overflow-hidden"
                  >
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.15 }}
                    >
                      <TodoItem
                        todo={todo}
                        onToggle={(id) => toggleTodo.mutate(id)}
                        onEdit={setEditTodoId}
                      />
                    </motion.div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
