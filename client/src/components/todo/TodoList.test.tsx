import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { TodoList } from './TodoList';
import { Todo } from '../../api/todos';

vi.mock('motion/react', () => ({
  motion: new Proxy(
    {},
    {
      get: (_target, prop) => {
        if (typeof prop === 'string') {
          return (props: Record<string, unknown>) => {
            const { initial, animate, exit, transition, ...rest } = props;
            void initial; void animate; void exit; void transition;
            return <div {...(rest as React.HTMLAttributes<HTMLDivElement>)} />;
          };
        }
      },
    }
  ),
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('../../hooks/useTodos', () => ({
  useTodos: vi.fn(),
  useToggleTodo: vi.fn(),
}));

vi.mock('../../stores/uiStore', () => ({
  useUiStore: vi.fn((selector: (s: { setEditTodoId: (id: number | null) => void }) => unknown) =>
    selector({ setEditTodoId: vi.fn() })
  ),
}));

import { useTodos, useToggleTodo } from '../../hooks/useTodos';

const mockTodo: Todo = {
  id: 1,
  userId: 1,
  categoryId: null,
  title: 'Sample Todo',
  description: null,
  dueAt: null,
  priority: 'medium',
  completed: false,
  completedAt: null,
  createdAt: '2026-03-01T00:00:00.000Z',
  updatedAt: '2026-03-01T00:00:00.000Z',
  category: null,
};

describe('TodoList', () => {
  beforeEach(() => {
    vi.mocked(useToggleTodo).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    } as any);
  });

  it('Test 1: shows three filter tabs (すべて/未完了/完了済み)', () => {
    vi.mocked(useTodos).mockReturnValue({
      data: { todos: [], pagination: { page: 1, limit: 20, total: 0, hasNext: false, hasPrev: false } },
      isLoading: false,
    } as any);

    render(<TodoList />);

    expect(screen.getByText('すべて')).toBeInTheDocument();
    expect(screen.getByText('未完了')).toBeInTheDocument();
    expect(screen.getByText('完了済み')).toBeInTheDocument();
  });

  it('Test 2: shows sort dropdown', () => {
    vi.mocked(useTodos).mockReturnValue({
      data: { todos: [], pagination: { page: 1, limit: 20, total: 0, hasNext: false, hasPrev: false } },
      isLoading: false,
    } as any);

    render(<TodoList />);

    expect(screen.getByRole('combobox')).toBeInTheDocument();
  });

  it('Test 3: shows loading state when isLoading is true', () => {
    vi.mocked(useTodos).mockReturnValue({
      data: undefined,
      isLoading: true,
    } as any);

    render(<TodoList />);

    expect(screen.getByText('読み込み中...')).toBeInTheDocument();
  });

  it('Test 4: shows empty state when todos is empty', () => {
    vi.mocked(useTodos).mockReturnValue({
      data: { todos: [], pagination: { page: 1, limit: 20, total: 0, hasNext: false, hasPrev: false } },
      isLoading: false,
    } as any);

    render(<TodoList />);

    expect(screen.getByText('Todoがありません')).toBeInTheDocument();
  });

  it('Test 5: renders TodoItems when todos exist', () => {
    vi.mocked(useTodos).mockReturnValue({
      data: { todos: [mockTodo], pagination: { page: 1, limit: 20, total: 1, hasNext: false, hasPrev: false } },
      isLoading: false,
    } as any);

    render(<TodoList />);

    expect(screen.getByText('Sample Todo')).toBeInTheDocument();
  });
});
