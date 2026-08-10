import { useState } from 'react';
import { Link } from 'react-router-dom';
import { UserPlus, Users } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/Feedback';
import { useToast } from '@/components/ui/Toast';
import { useAsync } from '@/hooks/useAsync';
import { useAuth } from '@/features/auth/AuthContext';
import { cn } from '@/lib/cn';
import { toApiError } from '@/lib/apiClient';
import { formatRelative } from '@/lib/format';
import { listUsers, setUserActive } from '@/services/adminService';
import type { ManagedUser } from '@/types/api';

export const UsersPage = () => {
  const { user: currentUser } = useAuth();
  const { notify } = useToast();
  const request = useAsync(listUsers, []);
  const [overrides, setOverrides] = useState<Record<number, boolean>>({});
  const [pendingId, setPendingId] = useState<number | null>(null);

  const toggleActive = async (target: ManagedUser, nextActive: boolean) => {
    setPendingId(target.id);
    try {
      await setUserActive(target.id, nextActive);
      // Patch locally instead of refetching the whole list for one flag.
      setOverrides((prev) => ({ ...prev, [target.id]: nextActive }));
      notify('success', `${target.username} ${nextActive ? 'reactivated' : 'deactivated'}.`);
    } catch (error) {
      notify('error', toApiError(error).message);
    } finally {
      setPendingId(null);
    }
  };

  const isActive = (row: ManagedUser) => overrides[row.id] ?? row.isActive;

  const columns: Array<Column<ManagedUser>> = [
    {
      key: 'user',
      header: 'User',
      render: (row) => (
        <span>
          <span className="block font-medium">{row.officerName ?? row.username}</span>
          <span className="block text-xs text-[var(--text-muted)]">{row.email}</span>
        </span>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (row) => <span className="capitalize">{row.role}</span>,
    },
    {
      key: 'department',
      header: 'Department',
      secondary: true,
      render: (row) => (
        <span className="text-[var(--text-secondary)]">{row.departmentName ?? '—'}</span>
      ),
    },
    {
      key: 'lastLogin',
      header: 'Last sign-in',
      secondary: true,
      render: (row) => (
        <span className="text-xs text-[var(--text-muted)]">
          {row.lastLoginAt ? formatRelative(row.lastLoginAt) : 'Never'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium',
            isActive(row)
              ? 'border-[var(--success)]/30 bg-[var(--success-subtle)] text-[var(--success-text)]'
              : 'border-[var(--border-strong)] bg-[var(--surface-sunken)] text-[var(--text-secondary)]',
          )}
        >
          <span aria-hidden className="size-1.5 rounded-full bg-current" />
          {isActive(row) ? 'Active' : 'Disabled'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <Button
          size="sm"
          variant={isActive(row) ? 'ghost' : 'secondary'}
          isLoading={pendingId === row.id}
          // Blocking self-deactivation in the UI as well as the API keeps an
          // admin from locking themselves out of their own system.
          disabled={row.id === currentUser?.id}
          onClick={() => void toggleActive(row, !isActive(row))}
        >
          {row.id === currentUser?.id ? 'You' : isActive(row) ? 'Disable' : 'Enable'}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Users</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Disabling an account blocks sign-in immediately.
          </p>
        </div>
        <Link to="/app/staff/new">
          <Button leftIcon={<UserPlus className="size-4" />}>Add staff</Button>
        </Link>
      </header>

      <Card className="overflow-hidden">
        {request.isLoading ? (
          <LoadingState label="Loading users…" />
        ) : request.error ? (
          <ErrorState message={request.error.message} onRetry={request.reload} />
        ) : (
          <DataTable
            caption="Staff accounts"
            columns={columns}
            rows={request.data ?? []}
            rowKey={(row) => row.id}
            emptyState={
              <EmptyState
                icon={<Users className="size-5" />}
                title="No users yet"
                description="Create the first officer account to get started."
              />
            }
          />
        )}
      </Card>
    </div>
  );
};
