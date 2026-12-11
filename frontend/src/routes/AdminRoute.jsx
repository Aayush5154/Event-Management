import { Navigate, useLocation } from 'react-router-dom';

import { useAuth } from '../hooks/useAuth.js';

/**
 * Hides the admin screen from normal users.
 * This is only a user-experience guard. The backend checks the real role on
 * every admin request, so the API stays safe even if this check is bypassed.
 */
export default function AdminRoute({ children }) {
  const { isAuthenticated, isAdmin } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (!isAdmin) {
    return <Navigate to="/events" replace />;
  }

  return children;
}
