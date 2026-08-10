import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { AppLayout } from '@/components/layout/AppLayout';
import { ProtectedRoute } from '@/features/auth/ProtectedRoute';
import { LoadingState } from '@/components/ui/Feedback';
import { SubmitReportPage } from '@/features/reports/SubmitReportPage';
import { TrackReportPage } from '@/features/reports/TrackReportPage';
import { LoginPage } from '@/features/auth/LoginPage';
import { ChangePasswordPage } from '@/features/auth/ChangePasswordPage';
import { ForbiddenPage, NotFoundPage } from '@/features/errors/ErrorPages';

/**
 * Staff screens are code-split. Someone filing a report never downloads the
 * dashboard, the charts, or the admin tooling — which matters because the
 * public form is the one page that has to load fast on a poor connection.
 */
const DashboardPage = lazy(() =>
  import('@/features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const CaseListPage = lazy(() =>
  import('@/features/cases/CaseListPage').then((m) => ({ default: m.CaseListPage })),
);
const CaseDetailPage = lazy(() =>
  import('@/features/cases/CaseDetailPage').then((m) => ({ default: m.CaseDetailPage })),
);
const UsersPage = lazy(() =>
  import('@/features/admin/UsersPage').then((m) => ({ default: m.UsersPage })),
);
const CreateStaffPage = lazy(() =>
  import('@/features/admin/CreateStaffPage').then((m) => ({ default: m.CreateStaffPage })),
);
const CategoriesPage = lazy(() =>
  import('@/features/admin/CategoriesPage').then((m) => ({ default: m.CategoriesPage })),
);
const AuditPage = lazy(() =>
  import('@/features/admin/AuditPage').then((m) => ({ default: m.AuditPage })),
);
const AccountPage = lazy(() =>
  import('@/features/account/AccountPage').then((m) => ({ default: m.AccountPage })),
);

const withSuspense = (element: React.ReactNode) => (
  <Suspense fallback={<LoadingState />}>{element}</Suspense>
);

const routes: RouteObject[] = [
  {
    element: <PublicLayout />,
    children: [
      { path: '/', element: <SubmitReportPage /> },
      { path: '/track', element: <TrackReportPage /> },
    ],
  },

  { path: '/login', element: <LoginPage /> },

  // Reachable while signed in but not yet password-rotated, so it sits outside
  // the AppLayout that ProtectedRoute would otherwise redirect away from.
  {
    path: '/change-password',
    element: (
      <ProtectedRoute>
        <ChangePasswordPage />
      </ProtectedRoute>
    ),
  },

  {
    path: '/app',
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: withSuspense(<DashboardPage />) },
      { path: 'cases', element: withSuspense(<CaseListPage />) },
      { path: 'cases/:id', element: withSuspense(<CaseDetailPage />) },
      { path: 'account', element: withSuspense(<AccountPage />) },
      {
        path: 'users',
        element: (
          <ProtectedRoute roles={['admin']}>{withSuspense(<UsersPage />)}</ProtectedRoute>
        ),
      },
      {
        path: 'staff/new',
        element: (
          <ProtectedRoute roles={['admin']}>{withSuspense(<CreateStaffPage />)}</ProtectedRoute>
        ),
      },
      {
        path: 'categories',
        element: (
          <ProtectedRoute roles={['admin']}>{withSuspense(<CategoriesPage />)}</ProtectedRoute>
        ),
      },
      {
        path: 'audit',
        element: (
          <ProtectedRoute roles={['admin']}>{withSuspense(<AuditPage />)}</ProtectedRoute>
        ),
      },
    ],
  },

  { path: '/forbidden', element: <ForbiddenPage /> },

  // Old paths from v1, kept so existing bookmarks do not 404.
  { path: '/feedback', element: <Navigate to="/track" replace /> },
  { path: '/admin/*', element: <Navigate to="/app" replace /> },
  { path: '/officer/*', element: <Navigate to="/app" replace /> },
  { path: '/reports/*', element: <Navigate to="/app/cases" replace /> },

  { path: '*', element: <NotFoundPage /> },
];

export const router = createBrowserRouter(routes);
