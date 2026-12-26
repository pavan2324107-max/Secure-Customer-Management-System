import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <div className="spinner-wrap">Loading session...</div>;
  return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace />;
}

export function RoleRoute({ allowedRoles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="spinner-wrap">Checking permissions...</div>;
  if (!user || !allowedRoles.includes(user.role)) {
    return (
      <div className="card">
        <h2>Access Denied</h2>
        <p className="muted">You do not have permission to view this page.</p>
      </div>
    );
  }
  return <Outlet />;
}
