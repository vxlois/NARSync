import { Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Compass } from 'lucide-react'
import AdminProvider from './contexts/AdminProvider'
import { useAdmin } from './contexts/AdminContext'
import AdminShell from './layouts/AdminShell'
import EmptyState from './components/EmptyState'
import AdminDashboardPage from './pages/AdminDashboardPage'
import AdminStudentsPage from './pages/AdminStudentsPage'
import AdminGroupsPage from './pages/AdminGroupsPage'
import AdminGroupNewPage from './pages/AdminGroupNewPage'
import AdminGroupDetailsPage from './pages/AdminGroupDetailsPage'
import AdminSchedulesPage from './pages/AdminSchedulesPage'
import AdminLocationsPage from './pages/AdminLocationsPage'
import AdminAttendancePage from './pages/AdminAttendancePage'
import AdminReportsPage from './pages/AdminReportsPage'
import AdminSettingsPage from './pages/AdminSettingsPage'
import AdminLoginPage from './pages/AdminLoginPage'

function RequireAdminAuth() {
  const { isAuthenticated } = useAdmin()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  }

  return <Outlet />
}

function AdminLoginRoute() {
  const { isAuthenticated } = useAdmin()
  return isAuthenticated ? <Navigate to="/admin" replace /> : <AdminLoginPage />
}

function AdminNotFoundPage() {
  const navigate = useNavigate()
  return (
    <div className="adm-page">
      <EmptyState
        icon={Compass}
        title="Page not found"
        action={
          <button type="button" className="adm-btn adm-btn--secondary" onClick={() => navigate('/admin')}>
            Back to dashboard
          </button>
        }
      />
    </div>
  )
}

export default function AdminApp() {
  return (
    <AdminProvider>
      <Routes>
        <Route path="login" element={<AdminLoginRoute />} />
        <Route element={<RequireAdminAuth />}>
          <Route path="/" element={<AdminShell />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="students" element={<AdminStudentsPage />} />
            <Route path="groups" element={<AdminGroupsPage />} />
            <Route path="groups/new" element={<AdminGroupNewPage />} />
            <Route path="groups/:groupId" element={<AdminGroupDetailsPage />} />
            <Route path="schedules" element={<AdminSchedulesPage />} />
            <Route path="locations" element={<AdminLocationsPage />} />
            <Route path="attendance" element={<AdminAttendancePage />} />
            <Route path="reports" element={<AdminReportsPage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
            <Route path="*" element={<AdminNotFoundPage />} />
          </Route>
        </Route>
      </Routes>
    </AdminProvider>
  )
}
