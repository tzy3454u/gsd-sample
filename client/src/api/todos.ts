import { apiFetch } from './client';

export interface Todo {
  id: number;
  userId: number;
  categoryId: number | null;
  title: string;
  description: string | null;
  dueAt: string | null;
  priority: 'low' | 'medium' | 'high';
  completed: boolean;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  category: { id: number; name: string; color: string | null; icon: string | null } | null;
}

export interface Category {
  id: number;
  userId: number;
  name: string;
  color: string | null;
  icon: string | null;
}

export interface TodoListResponse {
  todos: Todo[];
  pagination: { page: number; limit: number; total: number; hasNext: boolean; hasPrev: boolean };
}

export interface TodoListParams {
  status?: 'all' | 'active' | 'completed';
  sort?: 'createdAt' | 'dueAt' | 'priority';
  order?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export type CreateTodoInput = { title: string };
export type UpdateTodoInput = Partial<{
  title: string;
  description: string | null;
  dueAt: string | null;
  priority: 'low' | 'medium' | 'high';
  categoryId: number | null;
}>;

export type CreateCategoryInput = { name: string; color?: string; icon?: string };
export type UpdateCategoryInput = Partial<{ name: string; color: string; icon: string }>;

export const todosApi = {
  list: async (params: TodoListParams = {}): Promise<TodoListResponse> => {
    const query = new URLSearchParams();
    if (params.status) query.set('status', params.status);
    if (params.sort) query.set('sort', params.sort);
    if (params.order) query.set('order', params.order);
    if (params.page !== undefined) query.set('page', String(params.page));
    if (params.limit !== undefined) query.set('limit', String(params.limit));
    const qs = query.toString();
    const res = await apiFetch(`/todos${qs ? `?${qs}` : ''}`);
    if (!res.ok) throw await res.json();
    return res.json() as Promise<TodoListResponse>;
  },

  create: async (input: CreateTodoInput): Promise<Todo> => {
    const res = await apiFetch('/todos', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    if (!res.ok) throw await res.json();
    return res.json() as Promise<Todo>;
  },

  update: async (id: number, input: UpdateTodoInput): Promise<Todo> => {
    const res = await apiFetch(`/todos/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
    if (!res.ok) throw await res.json();
    return res.json() as Promise<Todo>;
  },

  delete: async (id: number): Promise<void> => {
    const res = await apiFetch(`/todos/${id}`, { method: 'DELETE' });
    if (!res.ok) throw await res.json();
  },

  toggle: async (id: number): Promise<Todo> => {
    const res = await apiFetch(`/todos/${id}/toggle`, { method: 'PATCH' });
    if (!res.ok) throw await res.json();
    return res.json() as Promise<Todo>;
  },

  get: async (id: number): Promise<Todo> => {
    const res = await apiFetch(`/todos/${id}`);
    if (!res.ok) throw await res.json();
    return res.json() as Promise<Todo>;
  },
};

export const categoriesApi = {
  list: async (): Promise<{ categories: Category[] }> => {
    const res = await apiFetch('/categories');
    if (!res.ok) throw await res.json();
    return res.json() as Promise<{ categories: Category[] }>;
  },

  create: async (input: CreateCategoryInput): Promise<Category> => {
    const res = await apiFetch('/categories', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    if (!res.ok) throw await res.json();
    return res.json() as Promise<Category>;
  },

  update: async (id: number, input: UpdateCategoryInput): Promise<Category> => {
    const res = await apiFetch(`/categories/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
    if (!res.ok) throw await res.json();
    return res.json() as Promise<Category>;
  },

  delete: async (id: number): Promise<void> => {
    const res = await apiFetch(`/categories/${id}`, { method: 'DELETE' });
    if (!res.ok) throw await res.json();
  },
};
