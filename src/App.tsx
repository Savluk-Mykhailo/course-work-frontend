import type { ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './auth/AuthContext';
import type { Role } from './types';
import { AdminLayout, ClientLayout } from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import MyMembership from './pages/client/MyMembership';
import Dashboard from './pages/admin/Dashboard';
import Clients from './pages/admin/Clients';
import ClientDetail from './pages/admin/ClientDetail';
import Visits from './pages/admin/Visits';
import Trainers from './pages/admin/Trainers';
import TrainerDetail from './pages/admin/TrainerDetail';
import Schedule from './pages/admin/Schedule';
import Plans from './pages/admin/Plans';
import Halls from './pages/admin/Halls';
import Notifications from './pages/admin/Notifications';
import SettingsPage from './pages/admin/Settings';
import Reports from './pages/admin/Reports';
import ClientSchedule from './pages/client/ClientSchedule';
import MyBookings from './pages/client/MyBookings';
import MyVisits from './pages/client/MyVisits';
import MyNotifications from './pages/client/MyNotifications';

function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const { user, ready } = useAuth();
  const loc = useLocation();
  if (!ready) return <div className="main state">Завантаження…</div>;
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  if (user.role !== role) return <Navigate to={user.role === 'admin' ? '/admin' : '/me'} replace />;
  return <>{children}</>;
}

function Home() {
  const { user, ready } = useAuth();
  if (!ready) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'admin' ? '/admin' : '/me'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route
        path="/admin"
        element={
          <RequireRole role="admin">
            <AdminLayout />
          </RequireRole>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="clients" element={<Clients />} />
        <Route path="clients/:id" element={<ClientDetail />} />
        <Route path="visits" element={<Visits />} />
        <Route path="trainers" element={<Trainers />} />
        <Route path="trainers/:id" element={<TrainerDetail />} />
        <Route path="schedule" element={<Schedule />} />
        <Route path="plans" element={<Plans />} />
        <Route path="halls" element={<Halls />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="reports" element={<Reports />} />
        {/* ADMIN_ROUTES */}
      </Route>
      <Route
        path="/me"
        element={
          <RequireRole role="client">
            <ClientLayout />
          </RequireRole>
        }
      >
        <Route index element={<MyMembership />} />
        <Route path="schedule" element={<ClientSchedule />} />
        <Route path="bookings" element={<MyBookings />} />
        <Route path="visits" element={<MyVisits />} />
        <Route path="notifications" element={<MyNotifications />} />
        {/* CLIENT_ROUTES */}
      </Route>
      <Route path="*" element={<Home />} />
    </Routes>
  );
}
