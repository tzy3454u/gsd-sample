import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { useToggleTodo, useDeleteTodo, useCreateTodo, useUpdateTodo, TODOS_QUERY_KEY } from '../useTodos';
import type { TodoListResponse } from '../../api/todos';

// Mock sonner
vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
  },
}));

// Mock todosApi
vi.mock('../../api/todos', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/todos')>();
  return {
    ...actual,
    todosApi: {
      list: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      toggle: vi.fn(),
      get: vi.fn(),
    },
  };
});

import { todosApi } from '../../api/todos';
import { toast } from 'sonner';

const mockTodo = {
  id: 1,
  userId: 1,
  categoryId: null,
  title: 'Test Todo',
  description: null,
  dueAt: null,
  priority: 'medium' as const,
  completed: false,
  completedAt: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  category: null,
};

const mockTodoListResponse: TodoListResponse = {
  todos: [mockTodo],
  pagination: { page: 1, limit: 20, total: 1, hasNext: false, hasPrev: false },
};

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  // Pre-populate cache with todos data
  queryClient.setQueryData([...TODOS_QUERY_KEY, {}], mockTodoListResponse);

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  return { wrapper, queryClient };
}

describe('useToggleTodo', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls cancelQueries on mutate', async () => {
    const { wrapper, queryClient } = createWrapper();
    const cancelSpy = vi.spyOn(queryClient, 'cancelQueries');

    vi.mocked(todosApi.toggle).mockResolvedValue({ ...mockTodo, completed: true });

    const { result } = renderHook(() => useToggleTodo(), { wrapper });
    result.current.mutate(1);

    await waitFor(() => expect(cancelSpy).toHaveBeenCalledWith({ queryKey: [...TODOS_QUERY_KEY] }));
  });

  it('calls toast.error on API error', async () => {
    const { wrapper } = createWrapper();
    vi.mocked(todosApi.toggle).mockRejectedValue(new Error('Network error'));

    const { result } = renderHook(() => useToggleTodo(), { wrapper });
    result.current.mutate(1);

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('更新に失敗しました。もう一度お試しください。')
    );
  });
});

describe('useDeleteTodo', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls toast.error on API error', async () => {
    const { wrapper } = createWrapper();
    vi.mocked(todosApi.delete).mockRejectedValue(new Error('Network error'));

    const { result } = renderHook(() => useDeleteTodo(), { wrapper });
    result.current.mutate(1);

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('削除に失敗しました。もう一度お試しください。')
    );
  });
});

describe('useCreateTodo', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls toast.error on API error', async () => {
    const { wrapper } = createWrapper();
    vi.mocked(todosApi.create).mockRejectedValue(new Error('Network error'));

    const { result } = renderHook(() => useCreateTodo(), { wrapper });
    result.current.mutate({ title: 'New Todo' });

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('作成に失敗しました。もう一度お試しください。')
    );
  });
});

describe('useUpdateTodo', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls toast.error on API error', async () => {
    const { wrapper } = createWrapper();
    vi.mocked(todosApi.update).mockRejectedValue(new Error('Network error'));

    const { result } = renderHook(() => useUpdateTodo(), { wrapper });
    result.current.mutate({ id: 1, data: { title: 'Updated' } });

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('更新に失敗しました。もう一度お試しください。')
    );
  });
});

describe('mutation onSettled', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls invalidateQueries on success (onSettled)', async () => {
    const { wrapper, queryClient } = createWrapper();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    vi.mocked(todosApi.toggle).mockResolvedValue({ ...mockTodo, completed: true });

    const { result } = renderHook(() => useToggleTodo(), { wrapper });
    result.current.mutate(1);

    await waitFor(() =>
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: [...TODOS_QUERY_KEY] })
    );
  });
});
