import { create } from 'zustand';

interface UiState {
  authTab: 'login' | 'register';
  sessionModalOpen: boolean;
  setAuthTab: (tab: 'login' | 'register') => void;
  setSessionModalOpen: (open: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  authTab: 'login',
  sessionModalOpen: false,
  setAuthTab: (tab) => set({ authTab: tab }),
  setSessionModalOpen: (open) => set({ sessionModalOpen: open }),
}));
