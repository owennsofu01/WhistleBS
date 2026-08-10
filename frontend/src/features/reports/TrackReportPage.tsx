import { useState, type FormEvent } from 'react';
import { Search, ShieldQuestion } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { TextField } from '@/components/ui/Field';
import { Alert, EmptyState } from '@/components/ui/Feedback';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { toApiError } from '@/lib/apiClient';
import { formatDateTime } from '@/lib/format';
import { trackReport } from '@/services/reportService';
import type { PublicReportStatus } from '@/types/api';

export const TrackReportPage = () => {
  const [code, setCode] = useState('');
  const [report, setReport] = useState<PublicReportStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!code.trim()) return;

    setIsSearching(true);
    setError(null);
    setReport(null);

    try {
      setReport(await trackReport(code.trim()));
    } catch (err) {
      const apiError = toApiError(err);
      // The server rate-limits this endpoint; surface that plainly rather than
      // letting it read as "your code is wrong".
      setError(
        apiError.status === 429
          ? 'Too many lookups. Please wait a few minutes and try again.'
          : apiError.message,
      );
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <header className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight">Track your report</h1>
        <p className="mt-2 text-[var(--text-secondary)]">
          Enter the tracking code you were given when you submitted. No sign-in needed.
        </p>
      </header>

      <Card className="mb-6">
        <CardBody>
          <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <TextField
              label="Tracking code"
              placeholder="WB-XXXXX-XXXXX-XXXXX-XXXXX"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              autoComplete="off"
              spellCheck={false}
              containerClassName="flex-1"
              className="font-mono"
            />
            <Button
              type="submit"
              size="lg"
              isLoading={isSearching}
              leftIcon={<Search className="size-4" />}
              className="sm:mb-0"
            >
              Check status
            </Button>
          </form>
        </CardBody>
      </Card>

      {error && (
        <Alert tone="danger" className="mb-6">
          {error}
        </Alert>
      )}

      {report ? (
        <div className="animate-in space-y-4">
          <Card>
            <CardHeader
              as="h2"
              title={`Case ending ${report.trackingCodeLast4}`}
              action={<StatusBadge status={report.status} />}
            />
            <CardBody>
              <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
                    Category
                  </dt>
                  <dd className="mt-0.5 font-medium">{report.category}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
                    Submitted
                  </dt>
                  <dd className="mt-0.5">{formatDateTime(report.createdAt)}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
                    Handling department
                  </dt>
                  <dd className="mt-0.5">{report.departmentName ?? 'Not yet assigned'}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
                    Last updated
                  </dt>
                  <dd className="mt-0.5">{formatDateTime(report.updatedAt)}</dd>
                </div>
              </dl>
            </CardBody>
          </Card>

          <Card>
            <CardHeader as="h2" title="Progress" />
            <CardBody>
              <ol className="relative space-y-5 border-l border-[var(--border)] pl-6">
                {report.history.map((entry, index) => (
                  <li key={`${entry.status}-${entry.createdAt}-${index}`} className="relative">
                    <span
                      aria-hidden
                      className="absolute -left-[1.9rem] top-1 flex size-3 items-center justify-center rounded-full border-2 border-[var(--surface-raised)] bg-[var(--brand)]"
                    />
                    <p className="font-medium">{entry.status}</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {formatDateTime(entry.createdAt)}
                    </p>
                    {entry.note && (
                      <p className="mt-1 text-sm text-[var(--text-secondary)]">{entry.note}</p>
                    )}
                  </li>
                ))}
              </ol>
            </CardBody>
          </Card>

          <p className="text-center text-xs text-[var(--text-muted)]">
            For your protection, the full report contents are not shown here.
          </p>
        </div>
      ) : (
        !error &&
        !isSearching && (
          <Card>
            <EmptyState
              icon={<ShieldQuestion className="size-5" />}
              title="Nothing to show yet"
              description="Enter your tracking code above to see where your report has got to."
            />
          </Card>
        )
      )}
    </div>
  );
};
