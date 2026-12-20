import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Locale = 'ar' | 'en';

let activeLocale: Locale = 'ar';

export function setActiveLocale(locale: Locale): void {
  activeLocale = locale;
  if (typeof document !== 'undefined') {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  }
}

export function getActiveLocale(): Locale {
  return activeLocale;
}

interface LocaleState {
  locale: Locale;
  toggleLocale: () => void;
}

export const useLocaleStore = create<LocaleState>()(
  persist(
    (set, get) => ({
      locale: 'ar',
      toggleLocale: () => {
        const next: Locale = get().locale === 'ar' ? 'en' : 'ar';
        set({ locale: next });
        setActiveLocale(next);
      },
    }),
    {
      name: 'nabda-locale-v1',
      onRehydrateStorage: () => (state) => setActiveLocale(state?.locale ?? 'ar'),
    },
  ),
);
