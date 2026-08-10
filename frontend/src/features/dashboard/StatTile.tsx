import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Tone = 'neutral' | 'success' | 'warning' | 'danger';

interface StatTileProps {
  label: string;
  value: number;
  icon: ReactNode;
  tone?: Tone;
  className?: string;
}

/**
 * A single number does not need a plot. The tile keeps the value dominant and
 * the icon recessive; the icon tints, but the number itself stays in text ink
 * so it never becomes low-contrast decoration.
 */
const ICON_TONES: Record<Tone, string> = {
  neutral: 'bg-[var(--brand-subtle)] text-[var(--brand)]',
  success: 'bg-[var(--success-subtle)] text-[var(--success-text)]',
  warning: 'bg-[var(--warning-subtle)] text-[var(--warning-text)]',
  danger: 'bg-[var(--danger-subtle)] text-[var(--danger-text)]',
};

export const StatTile = ({ label, value, icon, tone = 'neutral', className }: StatTileProps) => (
  <div
    className={cn(
      'rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--surface-raised)] p-4',
      'shadow-[var(--shadow-card)]',
      className,
    )}
  >
    <div className="flex items-center justify-between gap-2">
      <p className="text-xs font-medium uppercase tracking-wide text-[var(--text-secondary)]">
        {label}
      </p>
      <span
        aria-hidden
        className={cn('flex size-7 shrink-0 items-center justify-center rounded-lg', ICON_TONES[tone])}
      >
        {icon}
      </span>
    </div>
    <p className="mt-2 font-[var(--font-display)] text-3xl font-bold tabular-nums text-[var(--text-primary)]">
      {value.toLocaleString()}
    </p>
  </div>
);
