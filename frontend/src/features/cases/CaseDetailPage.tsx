import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download, Paperclip, Send, UserCog } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { SelectField, TextAreaField } from '@/components/ui/Field';
import { Alert, EmptyState, ErrorState, LoadingState } from '@/components/ui/Feedback';
import { AnonymityBadge, StatusBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/Toast';
import { useAsync } from '@/hooks/useAsync';
import { useAuth } from '@/features/auth/AuthContext';
import { toApiError } from '@/lib/apiClient';
import { formatBytes, formatDateTime } from '@/lib/format';
import { listOfficers } from '@/services/adminService';
import {
  downloadEvidence,
  fetchReport,
  transferReport,
  updateReportStatus,
} from '@/services/reportService';
import { REPORT_STATUSES, type ReportDetail, type ReportStatus } from '@/types/api';

export const CaseDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const reportId = Number(id);
  const { user } = useAuth();
  const { notify } = useToast();

  const request = useAsync(() => fetchReport(reportId), [reportId]);
  // Only admins can list all officers, so only they get the transfer control.
  const officers = useAsync(
    () => (user?.role === 'admin' ? listOfficers() : Promise.resolve([])),
    [user?.role],
  );

  const [report, setReport] = useState<ReportDetail | null>(null);
  const [nextStatus, setNextStatus] = useState<ReportStatus | ''>('');
  const [statusNote, setStatusNote] = useState('');
  const [transferTo, setTransferTo] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);

  // Server response is the source of truth; local state only mirrors it after
  // a successful write, so the UI never shows a change that did not persist.
  const current = report ?? request.data;

  if (request.isLoading) return <LoadingState label="Loading case…" />;
  if (request.error) return <ErrorState message={request.error.message} onRetry={request.reload} />;
  if (!current) return <ErrorState message="This case could not be loaded." />;

  const handleStatusChange = async () => {
    if (!nextStatus) return;
    setIsSaving(true);
    try {
      setReport(await updateReportStatus(current.id, nextStatus, statusNote.trim() || undefined));
      setNextStatus('');
      setStatusNote('');
      notify('success', `Case moved to "${nextStatus}".`);
    } catch (error) {
      notify('error', toApiError(error).message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleTransfer = async () => {
    if (!transferTo) return;
    setIsSaving(true);
    try {
      setReport(await transferReport(current.id, Number(transferTo)));
      setTransferTo('');
      notify('success', 'Case transferred.');
    } catch (error) {
      notify('error', toApiError(error).message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDownload = async (fileId: number, fileName: string) => {
    setDownloadingId(fileId);
    try {
      await downloadEvidence(fileId, fileName);
    } catch (error) {
      notify('error', toApiError(error).message);
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <Link
        to="/app/cases"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Back to cases
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{current.category}</h1>
          <p className="mt-1 font-mono text-sm text-[var(--text-muted)]">
            Case ···{current.trackingCodeLast4}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <AnonymityBadge isAnonymous={current.isAnonymous} />
          <StatusBadge status={current.status} />
        </div>
      </header>

      <Card>
        <CardHeader as="h2" title="Case details" />
        <CardBody>
          <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
                Received
              </dt>
              <dd className="mt-0.5">{formatDateTime(current.createdAt)}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
                Last updated
              </dt>
              <dd className="mt-0.5">{formatDateTime(current.updatedAt)}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
                Assigned officer
              </dt>
              <dd className="mt-0.5">{current.assignedOfficerName ?? 'Unassigned'}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
                Department
              </dt>
              <dd className="mt-0.5">{current.departmentName ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
                Person involved
              </dt>
              <dd className="mt-0.5">{current.personInvolved ?? 'Not specified'}</dd>
            </div>

            {/*
              Reporter identity is only ever present for a non-anonymous report,
              and the API only decrypts it for an admin. For an officer these
              fields arrive as null even on an identified case.
            */}
            {!current.isAnonymous && (
              <>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
                    Reporter
                  </dt>
                  <dd className="mt-0.5">{current.reporterName ?? 'Restricted'}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
                    Reporter email
                  </dt>
                  <dd className="mt-0.5 break-all">
                    {current.reporterEmail ? (
                      <a
                        href={`mailto:${current.reporterEmail}`}
                        className="text-[var(--brand)] underline underline-offset-4"
                      >
                        {current.reporterEmail}
                      </a>
                    ) : (
                      'Restricted'
                    )}
                  </dd>
                </div>
              </>
            )}
          </dl>

          <div className="mt-5 border-t border-[var(--border)] pt-5">
            <h3 className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
              Description
            </h3>
            <p className="mt-2 whitespace-pre-wrap leading-relaxed text-[var(--text-primary)]">
              {current.description}
            </p>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          as="h2"
          title="Evidence"
          description={
            current.files.length === 0
              ? undefined
              : 'Files are fetched over an authenticated request and never served publicly.'
          }
        />
        {current.files.length === 0 ? (
          <EmptyState
            icon={<Paperclip className="size-5" />}
            title="No evidence attached"
            description="The reporter did not include any files."
          />
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {current.files.map((file) => (
              <li key={file.id} className="flex items-center gap-3 px-5 py-3">
                <span
                  aria-hidden
                  className="flex size-9 shrink-0 items-center justify-center rounded bg-[var(--surface-sunken)] text-[10px] font-semibold uppercase text-[var(--text-muted)]"
                >
                  {file.originalName.split('.').pop()?.slice(0, 4)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{file.originalName}</span>
                  <span className="block text-xs text-[var(--text-muted)]">
                    {formatBytes(file.sizeBytes)} · {file.mimeType}
                  </span>
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  isLoading={downloadingId === file.id}
                  onClick={() => void handleDownload(file.id, file.originalName)}
                  leftIcon={<Download className="size-3.5" />}
                >
                  Download
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <CardHeader as="h2" title="Update status" />
        <CardBody className="space-y-4">
          <SelectField
            label="New status"
            placeholder="Select a status"
            value={nextStatus}
            onChange={(e) => setNextStatus(e.target.value as ReportStatus)}
            options={REPORT_STATUSES.filter((s) => s !== current.status).map((s) => ({
              value: s,
              label: s,
            }))}
          />
          <TextAreaField
            label="Note"
            rows={3}
            hint="Visible to the reporter when they check their tracking code."
            placeholder="Optional context for this change."
            value={statusNote}
            onChange={(e) => setStatusNote(e.target.value)}
            maxLength={2000}
            currentLength={statusNote.length}
          />
          <Button
            onClick={() => void handleStatusChange()}
            disabled={!nextStatus}
            isLoading={isSaving}
            leftIcon={<Send className="size-4" />}
          >
            Save status
          </Button>
        </CardBody>
      </Card>

      {user?.role === 'admin' && (
        <Card>
          <CardHeader
            as="h2"
            title="Reassign case"
            description="The receiving officer's department becomes the handling department."
          />
          <CardBody className="space-y-4">
            <SelectField
              label="Transfer to"
              placeholder="Select an officer"
              value={transferTo}
              onChange={(e) => setTransferTo(e.target.value)}
              options={(officers.data ?? [])
                .filter((o) => o.isActive && o.id !== current.assignedOfficerId)
                .map((o) => ({
                  value: o.id,
                  label: o.departmentName ? `${o.name} — ${o.departmentName}` : o.name,
                }))}
            />
            <Button
              variant="secondary"
              onClick={() => void handleTransfer()}
              disabled={!transferTo}
              isLoading={isSaving}
              leftIcon={<UserCog className="size-4" />}
            >
              Transfer case
            </Button>
          </CardBody>
        </Card>
      )}

      <Card>
        <CardHeader as="h2" title="History" />
        <CardBody>
          {current.history.length === 0 ? (
            <Alert tone="info">No changes recorded yet.</Alert>
          ) : (
            <ol className="relative space-y-5 border-l border-[var(--border)] pl-6">
              {[...current.history].reverse().map((entry) => (
                <li key={entry.id} className="relative">
                  <span
                    aria-hidden
                    className="absolute -left-[1.9rem] top-1 size-3 rounded-full border-2 border-[var(--surface-raised)] bg-[var(--brand)]"
                  />
                  <p className="font-medium">{entry.status}</p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {formatDateTime(entry.createdAt)}
                    {entry.updatedByName && ` · ${entry.updatedByName}`}
                  </p>
                  {entry.note && (
                    <p className="mt-1 text-sm text-[var(--text-secondary)]">{entry.note}</p>
                  )}
                </li>
              ))}
            </ol>
          )}
        </CardBody>
      </Card>
    </div>
  );
};
