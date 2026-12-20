import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { ErrorBoundary } from '@/app/ErrorBoundary';
import { AppRouter } from '@/app/Router';
import { ensureStudyStats } from '@/core/db';
import { applyDocumentPreferences, useLiteModeStore } from '@/core/litemode/store';
import { requestPersistentStorage } from '@/core/storage';
import './index.css';

const initial = useLiteModeStore.getState();
applyDocumentPreferences(initial.liteMode, initial.theme);
void requestPersistentStorage();
void ensureStudyStats();

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  registerSW({ immediate: true });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <AppRouter />
    </ErrorBoundary>
  </StrictMode>,
);
