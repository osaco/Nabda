import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ar } from '@/core/i18n/ar';
import { AttributionsPage } from '@/features/attributions/AttributionsPage';
import { ModulePlaceholderPage } from '@/features/common/ModulePlaceholderPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { DownloadsPage } from '@/features/downloads/DownloadsPage';
import { Layout } from './Layout';

export function AppRouter() {
  return (
    <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<DashboardPage />} />
          <Route
            path="flashcards"
            element={<ModulePlaceholderPage title={ar.nav.flashcards} phaseLabel="Phase 1" />}
          />
          <Route
            path="english"
            element={<ModulePlaceholderPage title={ar.nav.english} phaseLabel="Phase 1" />}
          />
          <Route path="downloads" element={<DownloadsPage />} />
          <Route
            path="devices"
            element={
              <ModulePlaceholderPage title={ar.nav.devices} phaseLabel="Phase 2" showDisclaimer />
            }
          />
          <Route
            path="questionbank"
            element={<ModulePlaceholderPage title={ar.nav.questionbank} phaseLabel="Phase 2" />}
          />
          <Route
            path="courses"
            element={<ModulePlaceholderPage title={ar.nav.courses} phaseLabel="Phase 2" />}
          />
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
              <ModulePlaceholderPage title={ar.nav.circuits} phaseLabel="Phase 4" showDisclaimer />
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
    </HashRouter>
  );
}
