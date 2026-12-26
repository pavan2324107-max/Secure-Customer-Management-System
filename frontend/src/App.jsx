import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import AuthLayout from './layouts/AuthLayout';
import DashboardLayout from './layouts/DashboardLayout';
import { ProtectedRoute, RoleRoute } from './components/RouteGuards';
import { LoadingSpinner } from './components/UiPrimitives';

// Route-level code splitting keeps the initial login bundle lightweight
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const CustomerListPage = lazy(() => import('./pages/CustomerListPage'));
const CustomerFormPage = lazy(() => import('./pages/CustomerFormPage'));
const CustomerDetailPage = lazy(() => import('./pages/CustomerDetailPage'));
const FollowUpsPage = lazy(() => import('./pages/FollowUpsPage'));
const ReportsPage = lazy(() => import('./pages/ReportsPage'));
const StaffPerformancePage = lazy(() => import('./pages/StaffPerformancePage'));
const UserManagementPage = lazy(() => import('./pages/UserManagementPage'));
const ActivityLogsPage = lazy(() => import('./pages/ActivityLogsPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

function PageFallback() {
  return (
    <div style={{ padding: '2rem', maxWidth: 960, margin: '0 auto' }}>
      <LoadingSpinner label="Loading page..." />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Suspense fallback={<PageFallback />}>
            <Routes>
              {/* Public Auth Routes */}
              <Route element={<AuthLayout />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
              </Route>

              {/* Protected CRM Routes */}
              <Route element={<ProtectedRoute />}>
                <Route element={<DashboardLayout />}>
                  <Route path="/" element={<Navigate to="/dashboard" replace />} />
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/customers" element={<CustomerListPage />} />
                  <Route path="/customers/new" element={<CustomerFormPage />} />
                  <Route path="/customers/:id/edit" element={<CustomerFormPage />} />
                  <Route path="/customers/:id" element={<CustomerDetailPage />} />
                  <Route path="/follow-ups" element={<FollowUpsPage />} />
                  <Route path="/settings" element={<SettingsPage />} />

                  {/* Manager + Admin */}
                  <Route element={<RoleRoute allowedRoles={['admin', 'manager']} />}>
                    <Route path="/staff-performance" element={<StaffPerformancePage />} />
                    <Route path="/reports" element={<ReportsPage />} />
                  </Route>

                  {/* Admin Only */}
                  <Route element={<RoleRoute allowedRoles={['admin']} />}>
                    <Route path="/users" element={<UserManagementPage />} />
                    <Route path="/activity-logs" element={<ActivityLogsPage />} />
                  </Route>
                </Route>
              </Route>

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
