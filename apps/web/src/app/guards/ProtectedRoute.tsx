import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Skeleton } from '../../shared/ui';
import { useAuth } from '../../features/auth/authContextDef';

export function ProtectedRoute({ requireOnboarded = true }: { requireOnboarded?: boolean }) {
  const { isLoading, isAuthenticated, workspace } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen w-full bg-bg-app p-6">
        <div className="mx-auto flex max-w-4xl flex-col gap-4">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    const next = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/login?next=${next}`} replace />;
  }

  if (requireOnboarded && workspace && !workspace.onboardedAt) {
    return <Navigate to="/onboarding" replace />;
  }

  return <Outlet />;
}
