import { useState } from 'react';
import { ScrollText } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { DataTable, Pagination, type Column } from '@/components/ui/DataTable';
import { Alert, EmptyState, ErrorState, LoadingState } from '@/components/ui/Feedback';
import { useAsync } from '@/hooks/useAsync';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/format';
import { listAudit } from '@/services/adminService';
import type { AuditEntry } from '@/types/api';

/** Failure and lockout events are the ones worth spotting at a glance. */
const isSecurityEvent = (action: string) =>
  action.includes('failure') || action.includes('locked');

const ACTION_FILTERS = [
  { value: '', label: 'All activity' },
  { value: 'auth.login.success', label: 'Successful sign-ins' },
  { value: 'auth.login.failure', label: 'Failed sign-ins' },
  { value: 'auth.account.locked', label: 'Account lockouts' },
  { value: 'report.created', label: 'Reports created' },
  { value: 'report.viewed', label: 'Reports viewed' },
  { value: 'report.status.changed', label: 'Status changes' },
  { value: 'report.file.downloaded', label: 'Evidence downloads' },
  { value: 'user.created', label: 'Accounts created' },
];

export const AuditPage = () => {
  const [page, setPage] = useState(1);
  const [action, setAction] = useState('');

  const request = useAsync(
    () => listAudit({ page, pageSize: 25, ...(action ? { action } : {}) }),
    [page, action],
  );

  const columns: Array<Column<AuditEntry>> = [
    {
      key: 'when',
      header: 'When',
      render: (row) => (
        <span className="whitespace-nowrap text-xs text-[var(--text-muted)]">
          {formatDateTime(row.createdAt)}
        </span>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (row) => (
        <span
          className={cn(
            'font-mono text-xs',
            isSecurityEvent(row.action) && 'font-semibold text-[var(--danger-text)]',
          )}
        >
          {row.action}
        </span>
      ),
    },
    {
      key: 'actor',
      header: 'Actor',
      render: (row) => (
        <span className="text-[var(--text-secondary)]">{row.actorLabel ?? 'System / anonymous'}</span>
      ),
    },
    {
      key: 'target',
      header: 'Target',
      secondary: true,
      render: (row) => (
        <span className="text-xs text-[var(--text-muted)]">
          {row.targetType ? `${row.targetType} #${row.targetId}` : '—'}
        </span>
      ),
    },
    {
      key: 'metadata',
      header: 'Detail',
      secondary: true,
      render: (row) => {
        const entries = Object.entries(row.metadata);
        if (entries.length === 0) return <span className="text-[var(--text-muted)]">—</span>;
        return (
          <span className="text-xs text-[var(--text-secondary)]">
            {entries.map(([key, value]) => `${key}: ${String(value)}`).join(', ')}
          </span>
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Audit log</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Every privileged action, in the order it happened.
        </p>
      </header>

      <Alert tone="info">
        This log is append-only — a database trigger blocks updates and deletes, so entries
        cannot be altered even by a compromised application account. It never records report
        contents, complainant identities, or raw IP addresses.
      </Alert>

      <div>
        <label htmlFor="audit-filter" className="sr-only">
          Filter activity
        </label>
        <select
          id="audit-filter"
          value={action}
          onChange={(e) => {
            setAction(e.target.value);
            setPage(1);
          }}
          className="h-11 w-full cursor-pointer rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] px-3 text-sm transition-colors hover:border-[var(--brand-border)] sm:w-72"
        >
          {ACTION_FILTERS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <Card className="overflow-hidden">
        {request.isLoading ? (
          <LoadingState label="Loading audit entries…" />
        ) : request.error ? (
          <ErrorState message={request.error.message} onRetry={request.reload} />
        ) : (
          <>
            <DataTable
              caption="Audit trail"
              columns={columns}
              rows={request.data?.items ?? []}
              rowKey={(row) => row.id}
              emptyState={
                <EmptyState
                  icon={<ScrollText className="size-5" />}
                  title="Nothing recorded yet"
                  description="Actions appear here as staff use the system."
                />
              }
            />
            {request.data && (
              <Pagination
                page={request.data.page}
                totalPages={request.data.totalPages}
                total={request.data.total}
                onPageChange={setPage}
              />
            )}
          </>
        )}
      </Card>
    </div>
  );
};
