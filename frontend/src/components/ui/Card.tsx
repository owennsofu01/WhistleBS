import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export const Card = ({ className, children, ...rest }: CardProps) => (
  <div
    className={cn(
      'rounded-[var(--radius-card)] border border-[var(--border)]',
      'bg-[var(--surface-raised)] shadow-[var(--shadow-card)]',
      className,
    )}
    {...rest}
  >
    {children}
  </div>
);

interface CardHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  /** Heading level, so a card nested under an h2 does not skip to h3 wrongly. */
  as?: 'h1' | 'h2' | 'h3';
}

export const CardHeader = ({ title, description, action, className, as: Tag = 'h3' }: CardHeaderProps) => (
  <div
    className={cn(
      'flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] px-5 py-4',
      className,
    )}
  >
    <div className="min-w-0">
      <Tag className="text-base font-semibold text-[var(--text-primary)]">{title}</Tag>
      {description && (
        <p className="mt-0.5 text-sm text-[var(--text-secondary)]">{description}</p>
      )}
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </div>
);

export const CardBody = ({ className, children, ...rest }: CardProps) => (
  <div className={cn('p-5', className)} {...rest}>
    {children}
  </div>
);
