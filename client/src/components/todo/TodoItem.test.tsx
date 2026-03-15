import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { TodoItem } from './TodoItem';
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
            if (prop === 'circle') return <circle {...(rest as React.SVGProps<SVGCircleElement>)} />;
            if (prop === 'path') return <path {...(rest as React.SVGProps<SVGPathElement>)} />;
            return <div {...(rest as React.HTMLAttributes<HTMLDivElement>)} />;
          };
        }
      },
    }
  ),
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

import React from 'react';

const baseTodo: Todo = {
  id: 1,
  userId: 1,
  categoryId: null,
  title: 'Test Todo',
  description: null,
  dueAt: '2026-04-01T00:00:00.000Z',
  priority: 'high',
  completed: false,
  completedAt: null,
  createdAt: '2026-03-01T00:00:00.000Z',
  updatedAt: '2026-03-01T00:00:00.000Z',
  category: { id: 1, name: 'Work', color: '#ff0000', icon: null },
};

describe('TodoItem', () => {
  it('Test 1: shows title, priority badge, due date, and category', () => {
    render(
      <TodoItem todo={baseTodo} onToggle={vi.fn()} onEdit={vi.fn()} />
    );

    expect(screen.getByText('Test Todo')).toBeInTheDocument();
    expect(screen.getByText('高')).toBeInTheDocument();
    expect(screen.getByText('Work')).toBeInTheDocument();
    // Due date should be shown in M/d format
    expect(screen.getByText('4/1')).toBeInTheDocument();
  });

  it('Test 2: checkbox click calls onToggle', async () => {
    const mockToggle = vi.fn();
    const user = userEvent.setup();

    render(
      <TodoItem todo={baseTodo} onToggle={mockToggle} onEdit={vi.fn()} />
    );

    const toggleBtn = screen.getByRole('button', { name: /完了にする|未完了に戻す/ });
    await user.click(toggleBtn);

    expect(mockToggle).toHaveBeenCalledWith(1);
  });

  it('Test 3: title click calls onEdit', async () => {
    const mockEdit = vi.fn();
    const user = userEvent.setup();

    render(
      <TodoItem todo={baseTodo} onToggle={vi.fn()} onEdit={mockEdit} />
    );

    await user.click(screen.getByText('Test Todo'));

    expect(mockEdit).toHaveBeenCalledWith(1);
  });

  it('Test 4: completed todo has strikethrough and gray text', () => {
    const completedTodo: Todo = { ...baseTodo, completed: true };

    const { container } = render(
      <TodoItem todo={completedTodo} onToggle={vi.fn()} onEdit={vi.fn()} />
    );

    const title = screen.getByText('Test Todo');
    expect(title.className).toContain('text-gray-400');

    // strikethrough line span has width 100%
    const strikeSpan = container.querySelector('span[style*="width: 100%"]');
    expect(strikeSpan).toBeInTheDocument();
  });

  it('Test 5: dueAt null does not show due date', () => {
    const noDueTodo: Todo = { ...baseTodo, dueAt: null };

    render(
      <TodoItem todo={noDueTodo} onToggle={vi.fn()} onEdit={vi.fn()} />
    );

    expect(screen.queryByText('4/1')).not.toBeInTheDocument();
  });

  it('Test 6: category null does not show category', () => {
    const noCategoryTodo: Todo = { ...baseTodo, category: null };

    render(
      <TodoItem todo={noCategoryTodo} onToggle={vi.fn()} onEdit={vi.fn()} />
    );

    expect(screen.queryByText('Work')).not.toBeInTheDocument();
  });

  it('Test 7: uncompleted todo CheckCircle button has aria-label 完了にする', () => {
    render(
      <TodoItem todo={baseTodo} onToggle={vi.fn()} onEdit={vi.fn()} />
    );

    expect(screen.getByRole('button', { name: '完了にする' })).toBeInTheDocument();
  });

  it('Test 8: completed todo CheckCircle button has aria-label 未完了に戻す', () => {
    const completedTodo: Todo = { ...baseTodo, completed: true };

    render(
      <TodoItem todo={completedTodo} onToggle={vi.fn()} onEdit={vi.fn()} />
    );

    expect(screen.getByRole('button', { name: '未完了に戻す' })).toBeInTheDocument();
  });

  it('Test 9: SVG element is present', () => {
    const { container } = render(
      <TodoItem todo={baseTodo} onToggle={vi.fn()} onEdit={vi.fn()} />
    );

    expect(container.querySelector('svg')).toBeInTheDocument();
  });
});
