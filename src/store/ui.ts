import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DateOnly, Gid } from '@/types';

export interface QuickAddDefaults {
  project?: Gid | null;
  section?: Gid | null;
  due_on?: DateOnly | null;
  assignee?: Gid | null;
}

export interface Toast {
  id: number;
  text: string;
  action?: { label: string; href: string };
}

interface UiState {
  sidebarCollapsed: boolean;
  quickAdd: QuickAddDefaults | null;
  createProjectOpen: boolean;
  inviteOpen: boolean;
  messageOpen: boolean;
  celebration: number;
  celebrationsEnabled: boolean;
  toasts: Toast[];
  toggleSidebar: () => void;
  openQuickAdd: (defaults?: QuickAddDefaults) => void;
  closeQuickAdd: () => void;
  setCreateProjectOpen: (open: boolean) => void;
  setInviteOpen: (open: boolean) => void;
  setMessageOpen: (open: boolean) => void;
  celebrate: () => void;
  setCelebrationsEnabled: (enabled: boolean) => void;
  toast: (text: string, action?: Toast['action']) => void;
  dismissToast: (id: number) => void;
}

let toastId = 0;

export const useUi = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      quickAdd: null,
      createProjectOpen: false,
      inviteOpen: false,
      messageOpen: false,
      celebration: 0,
      celebrationsEnabled: true,
      toasts: [],
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      openQuickAdd: (defaults = {}) => set({ quickAdd: defaults }),
      closeQuickAdd: () => set({ quickAdd: null }),
      setCreateProjectOpen: (open) => set({ createProjectOpen: open }),
      setInviteOpen: (open) => set({ inviteOpen: open }),
      setMessageOpen: (open) => set({ messageOpen: open }),
      celebrate: () => set((s) => (s.celebrationsEnabled ? { celebration: s.celebration + 1 } : {})),
      setCelebrationsEnabled: (enabled) => set({ celebrationsEnabled: enabled }),
      toast: (text, action) => {
        const id = ++toastId;
        set((s) => ({ toasts: [...s.toasts, { id, text, action }] }));
        setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 5000);
      },
      dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
    }),
    {
      name: 'tasklane-ui',
      partialize: (s) => ({ sidebarCollapsed: s.sidebarCollapsed, celebrationsEnabled: s.celebrationsEnabled }),
    },
  ),
);
