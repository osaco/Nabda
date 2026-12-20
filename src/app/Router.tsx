import { Suspense, lazy } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ar } from '@/core/i18n/ar';
import { AttributionsPage } from '@/features/attributions/AttributionsPage';
import { ModulePlaceholderPage } from '@/features/common/ModulePlaceholderPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { Layout } from './Layout';

const FlashcardsPage = lazy(() =>
  import('@/features/flashcards/FlashcardsPage').then((m) => ({ default: m.FlashcardsPage })),
);
const EnglishPage = lazy(() =>
  import('@/features/english/EnglishPage').then((m) => ({ default: m.EnglishPage })),
);
const DownloadsPage = lazy(() =>
  import('@/features/downloads/DownloadsPage').then((m) => ({ default: m.DownloadsPage })),
);
const DevicesPage = lazy(() =>
  import('@/features/devices/DevicesPage').then((m) => ({ default: m.DevicesPage })),
);
const DeviceDetailPage = lazy(() =>
  import('@/features/devices/DeviceDetailPage').then((m) => ({ default: m.DeviceDetailPage })),
);
const QuestionBankPage = lazy(() =>
  import('@/features/questionbank/QuestionBankPage').then((m) => ({
    default: m.QuestionBankPage,
  })),
);
const CoursesPage = lazy(() =>
  import('@/features/courses/CoursesPage').then((m) => ({ default: m.CoursesPage })),
);

function RouteFallback() {
  return (
    <div className="py-12 text-center text-sm text-ink-muted" role="status">
      ...
    </div>
  );
}

export function AppRouter() {
  return (
    <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<DashboardPage />} />
            <Route path="flashcards" element={<FlashcardsPage />} />
            <Route path="english" element={<EnglishPage />} />
            <Route path="downloads" element={<DownloadsPage />} />
            <Route path="devices" element={<DevicesPage />} />
            <Route path="devices/:deviceId" element={<DeviceDetailPage />} />
            <Route path="questionbank" element={<QuestionBankPage />} />
            <Route path="courses" element={<CoursesPage />} />
            <Route
              path="lab"
              element={
                <ModulePlaceholderPage title={ar.nav.lab} phaseLabel="Phase 3" showDisclaimer />
              }
            />
            <Route
              path="calculators"
              element={<ModulePlaceholderPage title={ar.nav.calculators} phaseLabel="Phase 3" />}
            />
            <Route
              path="troubleshooting"
              element={
                <ModulePlaceholderPage
                  title={ar.nav.troubleshooting}
                  phaseLabel="Phase 3"
                  showDisclaimer
                />
              }
            />
            <Route
              path="circuits"
              element={
                <ModulePlaceholderPage
                  title={ar.nav.circuits}
                  phaseLabel="Phase 4"
                  showDisclaimer
                />
              }
            />
            <Route
              path="explorer3d"
              element={
                <ModulePlaceholderPage
                  title={ar.nav.explorer3d}
                  phaseLabel="Phase 4"
                  showDisclaimer
                />
              }
            />
            <Route
              path="projects"
              element={<ModulePlaceholderPage title={ar.nav.projects} phaseLabel="Phase 4" />}
            />
            <Route path="attributions" element={<AttributionsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Suspense>
    </HashRouter>
  );
}
