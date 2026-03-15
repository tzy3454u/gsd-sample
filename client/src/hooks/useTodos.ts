import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { todosApi, TodoListParams, CreateTodoInput, UpdateTodoInput, TodoListResponse, Todo } from '../api/todos';
import { toast } from 'sonner';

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

    onMutate: async (input: CreateTodoInput) => {
      await queryClient.cancelQueries({ queryKey: [...TODOS_QUERY_KEY] });

      const previousData = queryClient.getQueriesData<TodoListResponse>({
        queryKey: [...TODOS_QUERY_KEY],
      });

      const optimisticTodo: Todo = {
        id: Date.now(),
        userId: 0,
        categoryId: null,
        title: input.title,
        description: null,
        dueAt: null,
        priority: 'medium',
        completed: false,
        completedAt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        category: null,
      };

      queryClient.setQueriesData<TodoListResponse>(
        { queryKey: [...TODOS_QUERY_KEY] },
        (old) => {
          if (!old) return old;
          return { ...old, todos: [optimisticTodo, ...old.todos] };
        }
      );

      return { previousData };
    },

    onError: (_err, _input, context) => {
      if (context?.previousData) {
        context.previousData.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
      toast.error('作成に失敗しました。もう一度お試しください。');
    },

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: [...TODOS_QUERY_KEY] });
    },
  });
}

export function useUpdateTodo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateTodoInput }) =>
      todosApi.update(id, data),

    onMutate: async (variables: { id: number; data: UpdateTodoInput }) => {
      await queryClient.cancelQueries({ queryKey: [...TODOS_QUERY_KEY] });

      const previousData = queryClient.getQueriesData<TodoListResponse>({
        queryKey: [...TODOS_QUERY_KEY],
      });

      queryClient.setQueriesData<TodoListResponse>(
        { queryKey: [...TODOS_QUERY_KEY] },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            todos: old.todos.map((t) =>
              t.id === variables.id ? { ...t, ...variables.data } : t
            ),
          };
        }
      );

      return { previousData };
    },

    onError: (_err, _variables, context) => {
      if (context?.previousData) {
        context.previousData.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
      toast.error('更新に失敗しました。もう一度お試しください。');
    },

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: [...TODOS_QUERY_KEY] });
    },
  });
}

export function useDeleteTodo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => todosApi.delete(id),

    onMutate: async (id: number) => {
      await queryClient.cancelQueries({ queryKey: [...TODOS_QUERY_KEY] });

      const previousData = queryClient.getQueriesData<TodoListResponse>({
        queryKey: [...TODOS_QUERY_KEY],
      });

      queryClient.setQueriesData<TodoListResponse>(
        { queryKey: [...TODOS_QUERY_KEY] },
        (old) => {
          if (!old) return old;
          return { ...old, todos: old.todos.filter((t) => t.id !== id) };
        }
      );

      return { previousData };
    },

    onError: (_err, _id, context) => {
      if (context?.previousData) {
        context.previousData.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
      toast.error('削除に失敗しました。もう一度お試しください。');
    },

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: [...TODOS_QUERY_KEY] });
    },
  });
}

export function useToggleTodo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => todosApi.toggle(id),

    onMutate: async (id: number) => {
      await queryClient.cancelQueries({ queryKey: [...TODOS_QUERY_KEY] });

      const previousData = queryClient.getQueriesData<TodoListResponse>({
        queryKey: [...TODOS_QUERY_KEY],
      });

      queryClient.setQueriesData<TodoListResponse>(
        { queryKey: [...TODOS_QUERY_KEY] },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            todos: old.todos.map((t) =>
              t.id === id ? { ...t, completed: !t.completed } : t
            ),
          };
        }
      );

      return { previousData };
    },

    onError: (_err, _id, context) => {
      if (context?.previousData) {
        context.previousData.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
      toast.error('更新に失敗しました。もう一度お試しください。');
    },

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: [...TODOS_QUERY_KEY] });
    },
  });
}
