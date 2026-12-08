import { useEffect } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import Layout from './components/Layout';
import { useAuth } from './auth';
import Dashboard from './pages/Dashboard';
import Opportunities from './pages/Opportunities';
import Volunteers from './pages/Volunteers';
import Assignments from './pages/Assignments';
import Platform from './pages/Platform';
import Reports from './pages/Reports';
import VolunteerDashboard from './pages/VolunteerDashboard';
import Login from './pages/Login';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pathname]);
  return null;
}

function AuthSplash() {
  return (
    <div className="auth-splash">
      <span className="brand-mark">
        <img src="/logo.png" alt="Kinetik Code" />
      </span>
      <Loader2 size={20} className="spin" />
      <small>Securing your workspace…</small>
    </div>
  );
}

function ProtectedRoute() {
  const { user, status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <AuthSplash />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

function AdminRoute() {
  const { user } = useAuth();
  if (user?.role !== 'admin') return <Navigate to="/" replace />;
  return <Outlet />;
}

function HomePage() {
  const { user } = useAuth();
  return user?.role === 'admin' ? <Dashboard /> : <VolunteerDashboard />;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="login" element={<Login />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="opportunities" element={<Opportunities />} />
            <Route path="assignments" element={<Assignments />} />
            <Route path="platform" element={<Platform />} />
            <Route element={<AdminRoute />}>
              <Route path="volunteers" element={<Volunteers />} />
              <Route path="reports" element={<Reports />} />
            </Route>
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
