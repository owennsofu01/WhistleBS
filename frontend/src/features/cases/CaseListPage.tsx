import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardList, Search } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { DataTable, Pagination, type Column } from '@/components/ui/DataTable';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/Feedback';
import { AnonymityBadge, StatusBadge } from '@/components/ui/StatusBadge';
import { useAsync } from '@/hooks/useAsync';
import { formatRelative } from '@/lib/format';
import { listReports } from '@/services/reportService';
import { REPORT_STATUSES, type Report, type ReportStatus } from '@/types/api';

export const CaseListPage = () => {
  const navigate = useNavigate();

  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<ReportStatus | ''>('');
  const [search, setSearch] = useState('');
  // Kept separate from `search` so typing does not fire a request per keystroke.
  const [appliedSearch, setAppliedSearch] = useState('');

  const reports = useAsync(
    () =>
      listReports({
        page,
        pageSize: 20,
        ...(status ? { status } : {}),
        ...(appliedSearch ? { search: appliedSearch } : {}),
      }),
    [page, status, appliedSearch],
  );

  const columns: Array<Column<Report>> = [
    {
      key: 'code',
      header: 'Case',
      render: (row) => (
        <span>
          <span className="block font-medium">{row.category}</span>
          <span className="block font-mono text-xs text-[var(--text-muted)]">
            ···{row.trackingCodeLast4}
          </span>
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'officer',
      header: 'Assigned to',
      secondary: true,
      render: (row) => (
        <span className="text-[var(--text-secondary)]">
          {row.assignedOfficerName ?? 'Unassigned'}
        </span>
      ),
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
      key: 'anonymity',
      header: 'Reporter',
      secondary: true,
      render: (row) => <AnonymityBadge isAnonymous={row.isAnonymous} />,
    },
    {
      key: 'received',
      header: 'Received',
      align: 'right',
      render: (row) => (
        <span className="whitespace-nowrap text-xs text-[var(--text-muted)]">
          {formatRelative(row.createdAt)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Cases</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Search by category or the last four characters of a tracking code.
        </p>
      </header>

      {/* Filters sit in one row directly above the data they act on. */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <form
          className="relative flex-1"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setAppliedSearch(search.trim());
          }}
        >
          <label htmlFor="case-search" className="sr-only">
            Search cases
          </label>
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--text-muted)]"
          />
          <input
            id="case-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search cases…"
            className="h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] pl-9 pr-3 text-sm transition-colors hover:border-[var(--brand-border)]"
          />
        </form>

        <div>
          <label htmlFor="status-filter" className="sr-only">
            Filter by status
          </label>
          <select
            id="status-filter"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as ReportStatus | '');
              setPage(1);
            }}
            className="h-11 w-full cursor-pointer rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] px-3 text-sm transition-colors hover:border-[var(--brand-border)] sm:w-52"
          >
            <option value="">All statuses</option>
            {REPORT_STATUSES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>
      </div>

      <Card className="overflow-hidden">
        {reports.isLoading ? (
          <LoadingState label="Loading cases…" />
        ) : reports.error ? (
          <ErrorState message={reports.error.message} onRetry={reports.reload} />
        ) : (
          <>
            <DataTable
              caption="Cases you have access to"
              columns={columns}
              rows={reports.data?.items ?? []}
              rowKey={(row) => row.id}
              onRowClick={(row) => navigate(`/app/cases/${row.id}`)}
              emptyState={
                <EmptyState
                  icon={<ClipboardList className="size-5" />}
                  title={appliedSearch || status ? 'No matching cases' : 'No cases yet'}
                  description={
                    appliedSearch || status
                      ? 'Try clearing the filters.'
                      : 'Cases will appear here once reports are submitted.'
                  }
                />
              }
            />
            {reports.data && (
              <Pagination
                page={reports.data.page}
                totalPages={reports.data.totalPages}
                total={reports.data.total}
                onPageChange={setPage}
              />
            )}
          </>
        )}
      </Card>
    </div>
  );
};
