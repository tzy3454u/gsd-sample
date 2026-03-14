import { useRef } from 'react';
import { useCreateTodo } from '../../hooks/useTodos';

export function TodoCreateInput() {
  const createTodo = useCreateTodo();
  const inputRef = useRef<HTMLInputElement>(null);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    const value = e.currentTarget.value.trim();
    if (!value) return;
    createTodo.mutate(
      { title: value },
      {
        onSuccess: () => {
          if (inputRef.current) inputRef.current.value = '';
        },
      }
    );
  };

  return (
    <input
      type="text"
      placeholder="新しいTodoを追加..."
      ref={inputRef}
      onKeyDown={handleKeyDown}
      disabled={createTodo.isPending}
      className="w-full px-4 py-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
    />
  );
}
