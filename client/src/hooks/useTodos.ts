import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { todosApi, TodoListParams, CreateTodoInput, UpdateTodoInput } from '../api/todos';

export const TODOS_QUERY_KEY = ['todos'] as const;

export function useTodos(params: TodoListParams = {}) {
  return useQuery({
    queryKey: [...TODOS_QUERY_KEY, params],
    queryFn: () => todosApi.list(params),
    staleTime: 30_000,
  });
}

export function useCreateTodo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTodoInput) => todosApi.create(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [...TODOS_QUERY_KEY] }),
  });
}

export function useUpdateTodo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateTodoInput }) =>
      todosApi.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [...TODOS_QUERY_KEY] }),
  });
}

export function useDeleteTodo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => todosApi.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [...TODOS_QUERY_KEY] }),
  });
}

export function useToggleTodo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => todosApi.toggle(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [...TODOS_QUERY_KEY] }),
  });
}
