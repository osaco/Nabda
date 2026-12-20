import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemeMode = 'dark' | 'light';

export interface LiteModeState {
  liteMode: boolean;
  hasSeenLiteExplainer: boolean;
  theme: ThemeMode;
  toggleLiteMode: () => void;
  setLiteMode: (enabled: boolean) => void;
  dismissLiteExplainer: () => void;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
}

export function applyDocumentPreferences(liteMode: boolean, theme: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-lite-mode', String(liteMode));
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', theme === 'dark' ? '#060B10' : '#F5F9FB');
  }
}

export const useLiteModeStore = create<LiteModeState>()(
  persist(
    (set, get) => ({
      liteMode: true,
      hasSeenLiteExplainer: false,
      theme: 'dark',
      toggleLiteMode: () => {
        const next = !get().liteMode;
        set({ liteMode: next });
        applyDocumentPreferences(next, get().theme);
      },
      setLiteMode: (enabled) => {
        set({ liteMode: enabled });
        applyDocumentPreferences(enabled, get().theme);
      },
      dismissLiteExplainer: () => {
        set({ hasSeenLiteExplainer: true });
      },
      toggleTheme: () => {
        const next: ThemeMode = get().theme === 'dark' ? 'light' : 'dark';
        set({ theme: next });
        applyDocumentPreferences(get().liteMode, next);
      },
      setTheme: (theme) => {
        set({ theme });
        applyDocumentPreferences(get().liteMode, theme);
      },
    }),
    {
      name: 'nabda-preferences-v1',
      onRehydrateStorage: () => (state) => {
        if (state) {
          applyDocumentPreferences(state.liteMode, state.theme);
        }
      },
    },
  ),
);
