import type { ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Info, Loader2, XCircle } from 'lucide-react';
import { cn } from '@/lib/cn';

/**
 * The three states every async surface must handle. Shipping only the success
 * path is how a screen ends up silently blank when a request fails.
 */

type Tone = 'info' | 'success' | 'warning' | 'danger';

const TONES: Record<Tone, { wrap: string; icon: ReactNode }> = {
  info: {
    wrap: 'bg-[var(--info-subtle)] text-[var(--info-text)] border-[var(--info)]/25',
    icon: <Info aria-hidden className="size-4 shrink-0" />,
  },
  success: {
    wrap: 'bg-[var(--success-subtle)] text-[var(--success-text)] border-[var(--success)]/25',
    icon: <CheckCircle2 aria-hidden className="size-4 shrink-0" />,
  },
  warning: {
    wrap: 'bg-[var(--warning-subtle)] text-[var(--warning-text)] border-[var(--warning)]/25',
    icon: <AlertTriangle aria-hidden className="size-4 shrink-0" />,
  },
  danger: {
    wrap: 'bg-[var(--danger-subtle)] text-[var(--danger-text)] border-[var(--danger)]/25',
    icon: <XCircle aria-hidden className="size-4 shrink-0" />,
  },
};

interface AlertProps {
  tone?: Tone;
  title?: string;
  children: ReactNode;
  className?: string;
}

export const Alert = ({ tone = 'info', title, children, className }: AlertProps) => (
  <div
    // `alert` interrupts; `status` waits for a pause. Errors warrant the former.
    role={tone === 'danger' ? 'alert' : 'status'}
    className={cn(
      'flex items-start gap-2.5 rounded-[var(--radius-control)] border px-4 py-3 text-sm',
      TONES[tone].wrap,
      className,
    )}
  >
    <span className="mt-0.5">{TONES[tone].icon}</span>
    <div className="min-w-0">
      {title && <p className="font-semibold">{title}</p>}
      <div className={cn(title && 'mt-0.5')}>{children}</div>
    </div>
  </div>
);

export const Spinner = ({ label = 'Loading' }: { label?: string }) => (
  <span role="status" className="inline-flex items-center gap-2 text-sm text-[var(--text-secondary)]">
    <Loader2 aria-hidden className="size-4 animate-spin" />
    <span className="sr-only">{label}</span>
  </span>
);

export const LoadingState = ({ label = 'Loading…' }: { label?: string }) => (
  <div className="flex flex-col items-center justify-center gap-3 py-16 text-[var(--text-secondary)]">
    <Loader2 aria-hidden className="size-6 animate-spin" />
    <p role="status" className="text-sm">
      {label}
    </p>
  </div>
);

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

export const EmptyState = ({ icon, title, description, action }: EmptyStateProps) => (
  <div className="flex flex-col items-center justify-center gap-2 px-6 py-16 text-center">
    {icon && (
      <div className="mb-1 flex size-11 items-center justify-center rounded-full bg-[var(--surface-sunken)] text-[var(--text-muted)]">
        {icon}
      </div>
    )}
    <p className="font-medium text-[var(--text-primary)]">{title}</p>
    {description && (
      <p className="max-w-sm text-sm text-[var(--text-secondary)]">{description}</p>
    )}
    {action && <div className="mt-3">{action}</div>}
  </div>
);

interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
}

export const ErrorState = ({ message, onRetry }: ErrorStateProps) => (
  <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
    <div className="flex size-11 items-center justify-center rounded-full bg-[var(--danger-subtle)] text-[var(--danger-text)]">
      <AlertTriangle aria-hidden className="size-5" />
    </div>
    <p role="alert" className="max-w-sm text-sm text-[var(--text-secondary)]">
      {message}
    </p>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="cursor-pointer text-sm font-medium text-[var(--brand)] underline underline-offset-4 hover:text-[var(--brand-hover)]"
      >
        Try again
      </button>
    )}
  </div>
);

export const Skeleton = ({ className }: { className?: string }) => (
  <div aria-hidden className={cn('skeleton rounded-[var(--radius-control)]', className)} />
);
