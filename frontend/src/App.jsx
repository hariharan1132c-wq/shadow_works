import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import DashboardLayout from './components/DashboardLayout';
import { AuthProvider, useAuth } from './context/AuthContext';
import ForceChangePasswordPage from './pages/ForceChangePasswordPage';
import LoginPage from './pages/LoginPage';
import SettingsPage from './pages/SettingsPage';
import AdminChangesPage from './pages/admin/AdminChangesPage';
import AdminMembersPage from './pages/admin/AdminMembersPage';
import AdminOverviewPage from './pages/admin/AdminOverviewPage';
import AdminTasksPage from './pages/admin/AdminTasksPage';
import MemberChangesPage from './pages/member/MemberChangesPage';
import MemberDashboardPage from './pages/member/MemberDashboardPage';
import MemberTasksPage from './pages/member/MemberTasksPage';

function FullScreenSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0B1120] text-white">
      <div className="flex flex-col items-center gap-3">
        <div className="h-9 w-9 animate-spin rounded-full border-3 border-violet-500 border-t-transparent" />
        <p className="text-xs font-medium tracking-wider text-slate-300 uppercase">
          Loading Shadow Works...
        </p>
      </div>
    </div>
  );
}

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <FullScreenSpinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.mustChangePassword) return <Navigate to="/force-change-password" replace />;
  return <Navigate to={user.role === 'ADMIN' ? '/admin/overview' : '/dashboard'} replace />;
}

function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <FullScreenSpinner />;
  if (user) {
    if (user.mustChangePassword) return <Navigate to="/force-change-password" replace />;
    return <Navigate to={user.role === 'ADMIN' ? '/admin/overview' : '/dashboard'} replace />;
  }
  return children;
}

function MustChangePasswordRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <FullScreenSpinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (!user.mustChangePassword) {
    return <Navigate to={user.role === 'ADMIN' ? '/admin/overview' : '/dashboard'} replace />;
  }
  return children;
}

function ProtectedRoleRoute({ role, children }) {
  const { user, loading } = useAuth();
  if (loading) return <FullScreenSpinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.mustChangePassword) return <Navigate to="/force-change-password" replace />;
  if (user.role !== role) {
    return <Navigate to={user.role === 'ADMIN' ? '/admin/overview' : '/dashboard'} replace />;
  }
  return children;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<HomeRedirect />} />
            <Route
              path="/login"
              element={
                <PublicOnlyRoute>
                  <LoginPage />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/force-change-password"
              element={
                <MustChangePasswordRoute>
                  <ForceChangePasswordPage />
                </MustChangePasswordRoute>
              }
            />

            {/* Admin Routes */}
            <Route
              path="/admin"
              element={
                <ProtectedRoleRoute role="ADMIN">
                  <DashboardLayout />
                </ProtectedRoleRoute>
              }
            >
              <Route index element={<Navigate to="overview" replace />} />
              <Route path="overview" element={<AdminOverviewPage />} />
              <Route path="members" element={<AdminMembersPage />} />
              <Route path="tasks" element={<AdminTasksPage />} />
              <Route path="changes" element={<AdminChangesPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>

            {/* User / Member Routes */}
            <Route
              element={
                <ProtectedRoleRoute role="USER">
                  <DashboardLayout />
                </ProtectedRoleRoute>
              }
            >
              <Route path="/dashboard" element={<MemberDashboardPage />} />
              <Route path="/tasks" element={<MemberTasksPage />} />
              <Route path="/changes" element={<MemberChangesPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>

            <Route path="*" element={<HomeRedirect />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </MotionConfig>
  );
}
