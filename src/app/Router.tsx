import { Suspense, lazy } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AttributionsPage } from '@/features/attributions/AttributionsPage';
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
const LabPage = lazy(() =>
  import('@/features/lab/LabPage').then((m) => ({ default: m.LabPage })),
);
const CalculatorsPage = lazy(() =>
  import('@/features/calculators/CalculatorsPage').then((m) => ({ default: m.CalculatorsPage })),
);
const TroubleshootingPage = lazy(() =>
  import('@/features/troubleshooting/TroubleshootingPage').then((m) => ({
    default: m.TroubleshootingPage,
  })),
);
const CircuitsPage = lazy(() =>
  import('@/features/circuits/CircuitsPage').then((m) => ({ default: m.CircuitsPage })),
);
const Explorer3DPage = lazy(() =>
  import('@/features/explorer3d/Explorer3DPage').then((m) => ({ default: m.Explorer3DPage })),
);
const ProjectsPage = lazy(() =>
  import('@/features/projects/ProjectsPage').then((m) => ({ default: m.ProjectsPage })),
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
            <Route path="lab" element={<LabPage />} />
            <Route path="calculators" element={<CalculatorsPage />} />
            <Route path="troubleshooting" element={<TroubleshootingPage />} />
            <Route path="circuits" element={<CircuitsPage />} />
            <Route path="explorer3d" element={<Explorer3DPage />} />
            <Route path="projects" element={<ProjectsPage />} />
            <Route path="attributions" element={<AttributionsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Suspense>
    </HashRouter>
  );
}
