import { cn } from '@/lib/cn';
import type { ReportStatus } from '@/types/api';

/**
 * Status is conveyed by a written label as well as colour. Colour alone fails
 * for the ~8% of men with a colour-vision deficiency, and fails entirely in a
 * printed or greyscale export of a case file.
 */
const STYLES: Record<ReportStatus, string> = {
  Submitted: 'bg-[var(--info-subtle)] text-[var(--info-text)] border-[var(--info)]/25',
  'Under Review': 'bg-[var(--warning-subtle)] text-[var(--warning-text)] border-[var(--warning)]/25',
  'Under Investigation':
    'bg-[var(--warning-subtle)] text-[var(--warning-text)] border-[var(--warning)]/35',
  Escalated: 'bg-[var(--danger-subtle)] text-[var(--danger-text)] border-[var(--danger)]/30',
  Resolved: 'bg-[var(--success-subtle)] text-[var(--success-text)] border-[var(--success)]/30',
  Closed: 'bg-[var(--surface-sunken)] text-[var(--text-secondary)] border-[var(--border-strong)]',
};

interface StatusBadgeProps {
  status: ReportStatus;
  className?: string;
}

export const StatusBadge = ({ status, className }: StatusBadgeProps) => (
  <span
    className={cn(
      'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border',
      'px-2.5 py-0.5 text-xs font-semibold',
      STYLES[status] ?? STYLES.Closed,
      className,
    )}
  >
    <span aria-hidden className="size-1.5 rounded-full bg-current" />
    {status}
  </span>
);

export const AnonymityBadge = ({ isAnonymous }: { isAnonymous: boolean }) => (
  <span
    className={cn(
      'inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium',
      isAnonymous
        ? 'border-[var(--brand-border)] bg-[var(--brand-subtle)] text-[var(--brand)]'
        : 'border-[var(--border-strong)] bg-[var(--surface-sunken)] text-[var(--text-secondary)]',
    )}
  >
    {isAnonymous ? 'Anonymous' : 'Identified'}
  </span>
);
