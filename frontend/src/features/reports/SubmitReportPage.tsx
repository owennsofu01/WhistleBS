import { useEffect, useMemo, useState } from 'react';
import { FileUp, Lock, ShieldCheck, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import {
  CheckboxField,
  SelectField,
  TextAreaField,
  TextField,
} from '@/components/ui/Field';
import { Alert, LoadingState } from '@/components/ui/Feedback';
import { useToast } from '@/components/ui/Toast';
import { useAsync } from '@/hooks/useAsync';
import { toApiError } from '@/lib/apiClient';
import { formatBytes } from '@/lib/format';
import {
  fetchPublicCategories,
  fetchPublicOfficers,
  submitReport,
} from '@/services/reportService';
import { TrackingCodeReceipt } from './TrackingCodeReceipt';
import type { SubmitReportResult } from '@/types/api';

const MAX_FILES = 5;
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_DESCRIPTION = 10_000;
const MIN_DESCRIPTION = 20;

const ACCEPTED =
  'image/jpeg,image/png,image/gif,image/webp,application/pdf,video/mp4,video/webm,audio/mpeg,audio/wav,audio/ogg';

interface FormErrors {
  category?: string;
  description?: string;
  name?: string;
  email?: string;
  files?: string;
}

export const SubmitReportPage = () => {
  const { notify } = useToast();

  const categories = useAsync(fetchPublicCategories, []);
  const officers = useAsync(fetchPublicOfficers, []);

  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [personInvolved, setPersonInvolved] = useState('');
  const [officerId, setOfficerId] = useState('');
  const [files, setFiles] = useState<File[]>([]);

  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<SubmitReportResult | null>(null);

  /**
   * Object URLs for previews are created lazily and revoked when the file list
   * changes, so a user who swaps attachments repeatedly does not leak memory.
   */
  const previews = useMemo(
    () =>
      files.map((file) => ({
        file,
        url: file.type.startsWith('image/') ? URL.createObjectURL(file) : null,
      })),
    [files],
  );

  useEffect(
    () => () => {
      previews.forEach((p) => p.url && URL.revokeObjectURL(p.url));
    },
    [previews],
  );

  const validate = (): boolean => {
    const next: FormErrors = {};

    if (!category) next.category = 'Choose the category that best fits';
    if (description.trim().length < MIN_DESCRIPTION) {
      next.description = `Please give at least ${MIN_DESCRIPTION} characters so the case can be assessed`;
    }
    if (!isAnonymous && !name.trim()) next.name = 'Enter your name, or switch to anonymous';
    if (!isAnonymous && !email.trim()) {
      next.email = 'Enter an email so you can be contacted, or switch to anonymous';
    } else if (!isAnonymous && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Enter a valid email address';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleFilesSelected = (selected: FileList | null) => {
    if (!selected) return;
    const incoming = Array.from(selected);

    const oversized = incoming.find((f) => f.size > MAX_FILE_BYTES);
    if (oversized) {
      setErrors((prev) => ({
        ...prev,
        files: `"${oversized.name}" is ${formatBytes(oversized.size)} — the limit is 10 MB per file.`,
      }));
      return;
    }
    if (incoming.length > MAX_FILES) {
      setErrors((prev) => ({ ...prev, files: `Attach at most ${MAX_FILES} files.` }));
      return;
    }

    setErrors((prev) => ({ ...prev, files: undefined }));
    setFiles(incoming);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitError(null);

    if (!validate()) {
      // Send focus to the first problem instead of leaving the user to hunt.
      document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await submitReport({
        category,
        description: description.trim(),
        anonymous: isAnonymous,
        name: name.trim(),
        email: email.trim(),
        personInvolved: personInvolved.trim(),
        assignedOfficerId: officerId ? Number(officerId) : null,
        files,
      });
      setReceipt(result);
      notify('success', 'Your report has been received.');
    } catch (error) {
      const apiError = toApiError(error);
      setSubmitError(apiError.message);
      setErrors((prev) => ({ ...prev, ...apiError.fieldErrors }));
      notify('error', apiError.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Once submitted, the tracking code is the only thing that matters — replace
  // the form entirely so it cannot be lost behind a scroll.
  if (receipt) {
    return <TrackingCodeReceipt receipt={receipt} onSubmitAnother={() => window.location.reload()} />;
  }

  if (categories.isLoading) {
    return <LoadingState label="Preparing the reporting form…" />;
  }

  const selectedOfficer = officers.data?.find((o) => o.id === Number(officerId));

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight">Report a concern</h1>
        <p className="mt-2 text-[var(--text-secondary)]">
          Everything you submit is confidential. You will receive a tracking code so you can
          follow the case without giving your name.
        </p>
      </header>

      <Alert tone="info" className="mb-6">
        <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck aria-hidden className="size-3.5" /> Anonymous by default
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Lock aria-hidden className="size-3.5" /> Identifying details encrypted at rest
          </span>
        </span>
      </Alert>

      {submitError && (
        <Alert tone="danger" title="Your report was not submitted" className="mb-6">
          {submitError}
        </Alert>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <Card>
          <CardHeader as="h2" title="What happened" description="The more detail, the better." />
          <CardBody className="space-y-5">
            <SelectField
              label="Category"
              required
              placeholder="Select a category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              error={errors.category}
              options={(categories.data ?? []).map((c) => ({ value: c.name, label: c.name }))}
            />

            <TextAreaField
              label="Description"
              required
              rows={8}
              placeholder="Describe what happened, when, where, and who was involved."
              hint="Avoid including your own name here if you want to stay anonymous."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              error={errors.description}
              currentLength={description.length}
              maxLength={MAX_DESCRIPTION}
            />

            <TextField
              label="Person involved"
              placeholder="Name or role, if known"
              hint="Optional."
              value={personInvolved}
              onChange={(e) => setPersonInvolved(e.target.value)}
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            as="h2"
            title="Evidence"
            description={`Up to ${MAX_FILES} files, 10 MB each. Images, PDF, audio and video.`}
          />
          <CardBody className="space-y-4">
            <label
              htmlFor="evidence"
              className="flex cursor-pointer flex-col items-center gap-2 rounded-[var(--radius-control)] border-2 border-dashed border-[var(--border-strong)] px-6 py-8 text-center transition-colors hover:border-[var(--brand)] hover:bg-[var(--brand-subtle)]"
            >
              <FileUp aria-hidden className="size-6 text-[var(--text-muted)]" />
              <span className="text-sm font-medium text-[var(--text-primary)]">
                Choose files to attach
              </span>
              <span className="text-xs text-[var(--text-muted)]">Optional</span>
            </label>
            <input
              id="evidence"
              type="file"
              multiple
              accept={ACCEPTED}
              onChange={(e) => handleFilesSelected(e.target.files)}
              className="sr-only"
              aria-describedby={errors.files ? 'evidence-error' : undefined}
            />

            {errors.files && (
              <p id="evidence-error" role="alert" className="text-xs font-medium text-[var(--danger-text)]">
                {errors.files}
              </p>
            )}

            {files.length > 0 && (
              <ul className="grid gap-2 sm:grid-cols-2">
                {previews.map(({ file, url }, index) => (
                  <li
                    key={`${file.name}-${index}`}
                    className="flex items-center gap-3 rounded-[var(--radius-control)] border border-[var(--border)] p-2.5"
                  >
                    {url ? (
                      <img
                        src={url}
                        alt=""
                        className="size-10 shrink-0 rounded object-cover"
                      />
                    ) : (
                      <span
                        aria-hidden
                        className="flex size-10 shrink-0 items-center justify-center rounded bg-[var(--surface-sunken)] text-[10px] font-semibold uppercase text-[var(--text-muted)]"
                      >
                        {file.name.split('.').pop()?.slice(0, 4)}
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm">{file.name}</span>
                      <span className="block text-xs text-[var(--text-muted)]">
                        {formatBytes(file.size)}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setFiles((current) => current.filter((_, i) => i !== index))}
                      aria-label={`Remove ${file.name}`}
                      className="shrink-0 cursor-pointer rounded p-2 text-[var(--text-muted)] transition-colors hover:bg-[var(--danger-subtle)] hover:text-[var(--danger-text)]"
                    >
                      <Trash2 aria-hidden className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader as="h2" title="Your identity" />
          <CardBody className="space-y-4">
            <CheckboxField
              label="Submit anonymously"
              description="Your name and email are never collected. You can still follow the case with your tracking code."
              checked={isAnonymous}
              onChange={(e) => {
                setIsAnonymous(e.target.checked);
                if (e.target.checked) {
                  setName('');
                  setEmail('');
                  setErrors((prev) => ({ ...prev, name: undefined, email: undefined }));
                }
              }}
            />

            {/* Progressive disclosure: these fields only exist if they apply. */}
            {!isAnonymous && (
              <div className="animate-in grid gap-4 sm:grid-cols-2">
                <TextField
                  label="Your name"
                  required
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  error={errors.name}
                />
                <TextField
                  label="Your email"
                  type="email"
                  required
                  autoComplete="email"
                  hint="Used only to contact you about this case."
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  error={errors.email}
                />
              </div>
            )}

            <SelectField
              label="Send to a specific officer"
              placeholder="No preference — route automatically"
              hint="Optional. Choose someone you trust to handle this."
              value={officerId}
              onChange={(e) => setOfficerId(e.target.value)}
              options={(officers.data ?? []).map((o) => ({
                value: o.id,
                label: o.department ? `${o.name} — ${o.department}` : o.name,
              }))}
            />

            {selectedOfficer && (
              <p className="text-xs text-[var(--text-muted)]">
                This case will be routed to {selectedOfficer.department ?? 'their department'}.
              </p>
            )}
          </CardBody>
        </Card>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[var(--text-muted)]">
            Your tracking code is shown once after submitting. Save it somewhere safe.
          </p>
          <Button type="submit" size="lg" isLoading={isSubmitting} className="sm:w-auto">
            {isSubmitting ? 'Submitting…' : 'Submit report'}
          </Button>
        </div>
      </form>
    </div>
  );
};
