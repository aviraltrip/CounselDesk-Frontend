import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './app/AuthContext';
import { ErrorBoundary } from './app/ErrorBoundary';
import { RequireRole } from './app/Guards';
import { ComponentGallery } from './components/ComponentGallery';
import { AppLayout } from './components/Layout';
import { AdminAudit } from './features/admin/AdminAudit';
import { AdminCatalogue } from './features/admin/AdminCatalogue';
import { AdminDashboard } from './features/admin/AdminDashboard';
import { AdminMonitor } from './features/admin/AdminMonitor';
import { AdminResults } from './features/admin/AdminResults';
import { AdminRounds } from './features/admin/AdminRounds';
import { AdminStudents } from './features/admin/AdminStudents';
import { LoginPage } from './features/auth/LoginPage';
import { CollegeDetailPage } from './features/catalogue/CollegeDetailPage';
import {
  CollegesPage,
  ForbiddenPage,
  HomePage,
  SchedulePage,
  SeatMatrixPage,
} from './features/catalogue/PublicPages';
import { AllotmentPage } from './features/student/AllotmentPage';
import { HistoryPage } from './features/student/HistoryPage';
import { PreferenceBuilder } from './features/student/PreferenceBuilder';
import { StudentDashboard } from './features/student/StudentDashboard';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const RouterShell: React.FC = () => {
  const { account, logout } = useAuth();

  return (
    <Routes>
      <Route element={<AppLayout account={account} onLogout={logout} portal="public" />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/schedule" element={<SchedulePage />} />
        <Route path="/colleges" element={<CollegesPage />} />
        <Route path="/colleges/:collegeId" element={<CollegeDetailPage />} />
        <Route path="/seat-matrix" element={<SeatMatrixPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/gallery" element={<ComponentGallery />} />
        <Route path="/forbidden" element={<ForbiddenPage />} />
      </Route>

      <Route element={<RequireRole roles={['STUDENT']} />}>
        <Route element={<AppLayout account={account} onLogout={logout} portal="student" />}>
          <Route path="/candidate" element={<StudentDashboard />} />
          <Route path="/candidate/choices" element={<PreferenceBuilder />} />
          <Route path="/candidate/allotment" element={<AllotmentPage />} />
          <Route path="/candidate/history" element={<HistoryPage />} />
        </Route>
      </Route>

      <Route element={<RequireRole roles={['SUPER_ADMIN', 'COUNSELLING_ADMIN']} />}>
        <Route element={<AppLayout account={account} onLogout={logout} portal="admin" />}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/catalogue" element={<AdminCatalogue />} />
          <Route path="/admin/students" element={<AdminStudents />} />
          <Route path="/admin/rounds" element={<AdminRounds />} />
          <Route path="/admin/monitor/:n" element={<AdminMonitor />} />
          <Route path="/admin/results/:n" element={<AdminResults />} />
          <Route path="/admin/audit" element={<AdminAudit />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export const App: React.FC = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <RouterShell />
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
