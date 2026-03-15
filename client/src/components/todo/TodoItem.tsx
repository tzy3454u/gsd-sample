import { format } from 'date-fns';
import { ja } from 'date-fns/locale';
import { motion, AnimatePresence } from 'motion/react';
import { Todo } from '../../api/todos';

interface TodoItemProps {
  todo: Todo;
  onToggle: (id: number) => void;
  onEdit: (id: number) => void;
}

const PRIORITY_STYLES: Record<Todo['priority'], { className: string; label: string }> = {
  high: { className: 'bg-red-100 text-red-700', label: '高' },
  medium: { className: 'bg-yellow-100 text-yellow-700', label: '中' },
  low: { className: 'bg-gray-100 text-gray-500', label: '低' },
};

function CheckCircle({ checked, onToggle }: { checked: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      aria-label={checked ? '未完了に戻す' : '完了にする'}
      className="flex-shrink-0"
    >
      <svg width="20" height="20" viewBox="0 0 20 20">
        <motion.circle
          cx="10"
          cy="10"
          r="9"
          fill={checked ? '#22c55e' : 'none'}
          stroke={checked ? '#22c55e' : '#d1d5db'}
          strokeWidth="1.5"
          animate={{ scale: checked ? [1, 1.15, 1] : 1 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
        />
        <AnimatePresence>
          {checked && (
            <motion.path
              d="M6 10l3 3 5-5"
              fill="none"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0, opacity: 0, scale: 0 }}
              animate={{ pathLength: 1, opacity: 1, scale: [0, 1.2, 1.0] }}
              exit={{ pathLength: 0, opacity: 0, scale: 0 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
            />
          )}
        </AnimatePresence>
      </svg>
    </button>
  );
}

export function TodoItem({ todo, onToggle, onEdit }: TodoItemProps) {
  const priority = PRIORITY_STYLES[todo.priority];

  return (
    <div
      className="flex items-center gap-3 py-2 px-3 hover:bg-gray-50 cursor-pointer"
      onClick={() => onEdit(todo.id)}
    >
      <CheckCircle checked={todo.completed} onToggle={() => onToggle(todo.id)} />
      <span className="relative flex-1">
        <span
          className={`transition-colors duration-200 ${
            todo.completed ? 'text-gray-400' : 'text-gray-900'
          }`}
        >
          {todo.title}
        </span>
        <span
          className="absolute left-0 top-1/2 h-px bg-gray-400 transition-all duration-200"
          style={{ width: todo.completed ? '100%' : '0%' }}
        />
      </span>
      <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${priority.className}`}>
        {priority.label}
      </span>
      {todo.dueAt && (
        <span className="text-xs text-gray-500">
          {format(new Date(todo.dueAt), 'M/d', { locale: ja })}
        </span>
      )}
      {todo.category && (
        <span className="text-xs text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">
          {todo.category.name}
        </span>
      )}
    </div>
  );
}
