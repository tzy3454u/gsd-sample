import { create } from 'zustand';

interface UiState {
  authTab: 'login' | 'register';
  sessionModalOpen: boolean;
  editTodoId: number | null;
  deleteTodoId: number | null;
  setAuthTab: (tab: 'login' | 'register') => void;
  setSessionModalOpen: (open: boolean) => void;
  setEditTodoId: (id: number | null) => void;
  setDeleteTodoId: (id: number | null) => void;
}

export const useUiStore = create<UiState>((set) => ({
  authTab: 'login',
  sessionModalOpen: false,
  editTodoId: null,
  deleteTodoId: null,
  setAuthTab: (tab) => set({ authTab: tab }),
  setSessionModalOpen: (open) => set({ sessionModalOpen: open }),
  setEditTodoId: (id) => set({ editTodoId: id }),
  setDeleteTodoId: (id) => set({ deleteTodoId: id }),
}));
