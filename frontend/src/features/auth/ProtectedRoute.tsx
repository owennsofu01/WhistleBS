import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { LoadingState } from '@/components/ui/Feedback';
import type { Role } from '@/types/api';

interface ProtectedRouteProps {
  children: ReactNode;
  roles?: Role[];
}

/**
 * A client-side guard is a usability feature, not a security boundary — anyone
 * can edit the bundle. The real enforcement is the backend's `authenticate` +
 * `authorize` middleware, which this only mirrors so users are not shown a
 * screen that will fail server-side anyway.
 */
export const ProtectedRoute = ({ children, roles }: ProtectedRouteProps) => {
  const { user, isInitialising } = useAuth();
  const location = useLocation();

  // Rendering the redirect before the silent refresh settles would bounce a
  // signed-in user to /login on every page reload.
  if (isInitialising) {
    return <LoadingState label="Checking your session…" />;
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  // The server refuses everything else until the initial password is rotated,
  // so send the user somewhere that can actually succeed.
  if (user.mustChangePassword && location.pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/forbidden" replace />;
  }

  return <>{children}</>;
};
