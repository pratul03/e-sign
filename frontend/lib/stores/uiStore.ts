import { create } from 'zustand';

export interface Toast {
  id: string;
  title?: string;
  description?: string;
  type: 'success' | 'error' | 'warning' | 'info';
  duration?: number;
}

export interface UIState {
  theme: 'light' | 'dark' | 'system';
  isSidebarOpen: boolean;
  toasts: Toast[];
  isLoading: boolean;
  
  // Actions
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  addToast: (toast: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;
  setIsLoading: (loading: boolean) => void;
}

let toastId = 0;

export const useUIStore = create<UIState>((set) => ({
  theme: 'system',
  isSidebarOpen: true,
  toasts: [],
  isLoading: false,

  setTheme: (theme: 'light' | 'dark' | 'system') => {
    set({ theme });
    if (typeof window !== 'undefined') {
      localStorage.setItem('theme', theme);
    }
  },

  toggleSidebar: () => {
    set((state) => {
      const newState = !state.isSidebarOpen;
      if (typeof window !== 'undefined') {
        localStorage.setItem('sidebarOpen', String(newState));
      }
      return { isSidebarOpen: newState };
    });
  },

  setSidebarOpen: (open: boolean) => {
    set({ isSidebarOpen: open });
    if (typeof window !== 'undefined') {
      localStorage.setItem('sidebarOpen', String(open));
    }
  },

  addToast: (toast: Omit<Toast, 'id'>) => {
    const id = `toast-${toastId++}`;
    set((state) => ({
      toasts: [...state.toasts, { ...toast, id }],
    }));

    // Auto-remove after duration
    if (toast.duration !== 0) {
      setTimeout(() => {
        set((state) => ({
          toasts: state.toasts.filter((t) => t.id !== id),
        }));
      }, toast.duration || 3000);
    }
  },

  removeToast: (id: string) => {
    set((state) => ({
      toasts: state.toasts.filter((toast) => toast.id !== id),
    }));
  },

  setIsLoading: (loading: boolean) => set({ isLoading: loading }),
}));
