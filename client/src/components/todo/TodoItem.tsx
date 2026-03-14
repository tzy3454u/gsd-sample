import { format } from 'date-fns';
import { ja } from 'date-fns/locale';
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

export function TodoItem({ todo, onToggle, onEdit }: TodoItemProps) {
  const priority = PRIORITY_STYLES[todo.priority];

  return (
    <div
      className="flex items-center gap-3 py-2 px-3 hover:bg-gray-50 cursor-pointer"
      onClick={() => onEdit(todo.id)}
    >
      <input
        type="checkbox"
        checked={todo.completed}
        onChange={() => onToggle(todo.id)}
        onClick={(e) => e.stopPropagation()}
        className="h-4 w-4 text-blue-600 rounded"
      />
      <span
        className={todo.completed ? 'line-through text-gray-400 flex-1' : 'text-gray-900 flex-1'}
        onClick={() => onEdit(todo.id)}
      >
        {todo.title}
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
