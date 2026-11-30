import { lazy, Suspense } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { ToastProvider } from './components/ToastProvider';
import { PwaProvider } from './components/PwaProvider';

const TodayPage = lazy(() =>
  import('./pages/TodayPage').then((module) => ({ default: module.TodayPage })),
);
const HabitsPage = lazy(() =>
  import('./pages/HabitsPage').then((module) => ({ default: module.HabitsPage })),
);
const StatsPage = lazy(() =>
  import('./pages/StatsPage').then((module) => ({ default: module.StatsPage })),
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((module) => ({ default: module.SettingsPage })),
);

function PageLoader() {
  return (
    <div className="space-y-4" role="status" aria-label="Memuat halaman">
      <div className="h-12 w-56 animate-pulse rounded-xl bg-surface-container-high" />
      <div className="h-52 animate-pulse rounded-3xl bg-surface-container-high" />
      <div className="h-32 animate-pulse rounded-2xl bg-surface-container-high" />
    </div>
  );
}

export function App() {
  return (
    <HashRouter>
      <PwaProvider>
        <ToastProvider>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route element={<AppShell />}>
                <Route index element={<Navigate to="/today" replace />} />
                <Route path="/today" element={<TodayPage />} />
                <Route path="/habits" element={<HabitsPage />} />
                <Route path="/stats" element={<StatsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="*" element={<Navigate to="/today" replace />} />
              </Route>
            </Routes>
          </Suspense>
        </ToastProvider>
      </PwaProvider>
    </HashRouter>
  );
}

export default App;
