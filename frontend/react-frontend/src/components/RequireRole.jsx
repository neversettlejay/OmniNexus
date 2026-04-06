import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * Wraps admin routes. Requires authentication and a specific role.
 * Developers always pass through regardless of role check.
 */
export default function RequireRole({ role, children }) {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.role === 'developer') return children;
  if (user?.role !== role) return <Navigate to="/" replace />;

  return children;
}
