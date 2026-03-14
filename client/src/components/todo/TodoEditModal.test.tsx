import { render, screen, waitFor, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TodoEditModal } from './TodoEditModal';
import { Todo, Category } from '../../api/todos';

vi.mock('../../hooks/useTodos', () => ({
  TODOS_QUERY_KEY: ['todos'],
  useUpdateTodo: vi.fn(),
  useDeleteTodo: vi.fn(),
}));

vi.mock('../../hooks/useCategories', () => ({
  useCategories: vi.fn(),
  useCreateCategory: vi.fn(),
}));

vi.mock('@tanstack/react-query', () => ({
  useQuery: vi.fn(),
  useQueryClient: vi.fn(() => ({ invalidateQueries: vi.fn() })),
}));

import { useUpdateTodo, useDeleteTodo } from '../../hooks/useTodos';
import { useCategories, useCreateCategory } from '../../hooks/useCategories';
import { useQuery } from '@tanstack/react-query';

const mockTodo: Todo = {
  id: 1,
  userId: 1,
  categoryId: null,
  title: 'Test Todo',
  description: 'Test description',
  dueAt: null,
  priority: 'medium',
  completed: false,
  completedAt: null,
  createdAt: '2026-03-01T00:00:00.000Z',
  updatedAt: '2026-03-01T00:00:00.000Z',
  category: null,
};

const mockCategories: Category[] = [
  { id: 1, userId: 1, name: '仕事', color: null, icon: null },
  { id: 2, userId: 1, name: '個人', color: null, icon: null },
];

describe('TodoEditModal', () => {
  beforeEach(() => {
    vi.mocked(useUpdateTodo).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    } as any);
    vi.mocked(useDeleteTodo).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    } as any);
    vi.mocked(useCategories).mockReturnValue({
      data: mockCategories,
    } as any);
    vi.mocked(useCreateCategory).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    } as any);
    vi.mocked(useQuery).mockReturnValue({
      data: mockTodo,
    } as any);
  });

  it('Test 1: does not render modal when todoId is null', () => {
    const onClose = vi.fn();
    const onDelete = vi.fn();

    render(<TodoEditModal todoId={null} onClose={onClose} onDelete={onDelete} />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByText('Test Todo')).not.toBeInTheDocument();
  });

  it('Test 2: renders modal with todo title when todoId is provided', async () => {
    const onClose = vi.fn();
    const onDelete = vi.fn();

    render(<TodoEditModal todoId={1} onClose={onClose} onDelete={onDelete} />);

    await waitFor(() => {
      expect(screen.getByDisplayValue('Test Todo')).toBeInTheDocument();
    });
  });

  it('Test 3: calls updateTodo when save button is clicked', async () => {
    const mockMutate = vi.fn();
    vi.mocked(useUpdateTodo).mockReturnValue({
      mutate: mockMutate,
      isPending: false,
    } as any);

    const user = userEvent.setup();
    const { container } = render(<TodoEditModal todoId={1} onClose={vi.fn()} onDelete={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByDisplayValue('Test Todo')).toBeInTheDocument();
    });

    // Submit form
    await act(async () => {
      const form = container.querySelector('form')!;
      fireEvent.submit(form);
    });

    await waitFor(() => {
      expect(mockMutate).toHaveBeenCalled();
    }, { timeout: 3000 });
  });

  it('Test 4: calls onDelete with todo id when delete button is clicked', async () => {
    const onDelete = vi.fn();
    const user = userEvent.setup();

    render(<TodoEditModal todoId={1} onClose={vi.fn()} onDelete={onDelete} />);

    await waitFor(() => {
      expect(screen.getByDisplayValue('Test Todo')).toBeInTheDocument();
    });

    const deleteButton = screen.getByRole('button', { name: /このTodoを削除/ });
    await user.click(deleteButton);

    expect(onDelete).toHaveBeenCalledWith(1);
  });

  it('Test 5: priority select has low/medium/high options', async () => {
    render(<TodoEditModal todoId={1} onClose={vi.fn()} onDelete={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByDisplayValue('Test Todo')).toBeInTheDocument();
    });

    expect(screen.getByRole('option', { name: '低' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: '中' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: '高' })).toBeInTheDocument();
  });

  it('Test 6: category select shows category list and "カテゴリなし" option', async () => {
    render(<TodoEditModal todoId={1} onClose={vi.fn()} onDelete={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByDisplayValue('Test Todo')).toBeInTheDocument();
    });

    expect(screen.getByRole('option', { name: 'カテゴリなし' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: '仕事' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: '個人' })).toBeInTheDocument();
  });

  it('Test 7: calls onClose when close button is clicked', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();

    render(<TodoEditModal todoId={1} onClose={onClose} onDelete={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByDisplayValue('Test Todo')).toBeInTheDocument();
    });

    const closeButton = screen.getByRole('button', { name: /閉じる/ });
    await user.click(closeButton);

    expect(onClose).toHaveBeenCalled();
  });
});
