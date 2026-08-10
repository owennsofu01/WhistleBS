import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { AlertCircle } from 'lucide-react';
import { cn } from '@/lib/cn';

/**
 * Every control here carries a visible <label>. Placeholder-as-label is a
 * common shortcut that fails the moment a user starts typing — the field's
 * purpose disappears exactly when it is most needed.
 *
 * Errors sit directly beneath their field and are wired with aria-describedby
 * plus aria-invalid, so they are announced rather than only seen.
 */

interface FieldShellProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}

const FieldShell = ({ id, label, error, hint, required, children, className }: FieldShellProps) => (
  <div className={cn('flex flex-col gap-1.5', className)}>
    <label htmlFor={id} className="text-sm font-medium text-[var(--text-primary)]">
      {label}
      {required && (
        <span className="ml-1 text-[var(--danger)]" aria-hidden>
          *
        </span>
      )}
      {required && <span className="sr-only"> (required)</span>}
    </label>

    {hint && !error && (
      <p id={`${id}-hint`} className="text-xs text-[var(--text-muted)]">
        {hint}
      </p>
    )}

    {children}

    {error && (
      <p
        id={`${id}-error`}
        role="alert"
        className="flex items-start gap-1.5 text-xs font-medium text-[var(--danger-text)]"
      >
        <AlertCircle aria-hidden className="mt-px size-3.5 shrink-0" />
        {error}
      </p>
    )}
  </div>
);

const controlClasses = (hasError: boolean) =>
  cn(
    'w-full rounded-[var(--radius-control)] border bg-[var(--surface-raised)]',
    'px-3 py-2.5 text-[var(--text-primary)] transition-colors duration-150',
    'placeholder:text-[var(--text-muted)]',
    'disabled:cursor-not-allowed disabled:bg-[var(--surface-sunken)] disabled:opacity-70',
    hasError
      ? 'border-[var(--danger)]'
      : 'border-[var(--border-strong)] hover:border-[var(--brand-border)]',
  );

/* ------------------------------------------------------------------ input --- */

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string;
  error?: string;
  hint?: string;
  containerClassName?: string;
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(
  ({ label, error, hint, required, containerClassName, className, ...rest }, ref) => {
    const id = useId();
    return (
      <FieldShell
        id={id}
        label={label}
        error={error}
        hint={hint}
        required={required}
        className={containerClassName}
      >
        <input
          ref={ref}
          id={id}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          className={cn(controlClasses(Boolean(error)), className)}
          {...rest}
        />
      </FieldShell>
    );
  },
);
TextField.displayName = 'TextField';

/* --------------------------------------------------------------- textarea --- */

interface TextAreaFieldProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> {
  label: string;
  error?: string;
  hint?: string;
  /** Renders a live character count; also announced politely as it changes. */
  currentLength?: number;
  maxLength?: number;
}

export const TextAreaField = forwardRef<HTMLTextAreaElement, TextAreaFieldProps>(
  ({ label, error, hint, required, currentLength, maxLength, className, ...rest }, ref) => {
    const id = useId();
    return (
      <FieldShell id={id} label={label} error={error} hint={hint} required={required}>
        <textarea
          ref={ref}
          id={id}
          required={required}
          maxLength={maxLength}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          className={cn(controlClasses(Boolean(error)), 'resize-y min-h-32', className)}
          {...rest}
        />
        {maxLength !== undefined && currentLength !== undefined && (
          <p
            className={cn(
              'self-end text-xs tabular-nums',
              currentLength > maxLength * 0.9
                ? 'text-[var(--warning-text)]'
                : 'text-[var(--text-muted)]',
            )}
            aria-live="polite"
          >
            {currentLength.toLocaleString()} / {maxLength.toLocaleString()}
          </p>
        )}
      </FieldShell>
    );
  },
);
TextAreaField.displayName = 'TextAreaField';

/* ----------------------------------------------------------------- select --- */

interface SelectFieldProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  label: string;
  error?: string;
  hint?: string;
  options: Array<{ value: string | number; label: string }>;
  placeholder?: string;
}

export const SelectField = forwardRef<HTMLSelectElement, SelectFieldProps>(
  ({ label, error, hint, required, options, placeholder, className, ...rest }, ref) => {
    const id = useId();
    return (
      <FieldShell id={id} label={label} error={error} hint={hint} required={required}>
        <select
          ref={ref}
          id={id}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          className={cn(controlClasses(Boolean(error)), 'cursor-pointer pr-8', className)}
          {...rest}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </FieldShell>
    );
  },
);
SelectField.displayName = 'SelectField';

/* --------------------------------------------------------------- checkbox --- */

interface CheckboxFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'type'> {
  label: string;
  description?: string;
}

export const CheckboxField = forwardRef<HTMLInputElement, CheckboxFieldProps>(
  ({ label, description, className, ...rest }, ref) => {
    const id = useId();
    return (
      <div
        className={cn(
          'flex items-start gap-3 rounded-[var(--radius-control)] border border-[var(--border)]',
          'bg-[var(--surface-raised)] p-3.5 transition-colors',
          'hover:border-[var(--brand-border)]',
          className,
        )}
      >
        <input
          ref={ref}
          id={id}
          type="checkbox"
          // 20px box inside a padded row keeps the effective target above 44px.
          className="mt-0.5 size-5 shrink-0 cursor-pointer accent-[var(--brand)]"
          aria-describedby={description ? `${id}-description` : undefined}
          {...rest}
        />
        <div className="min-w-0">
          <label htmlFor={id} className="cursor-pointer text-sm font-medium text-[var(--text-primary)]">
            {label}
          </label>
          {description && (
            <p id={`${id}-description`} className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {description}
            </p>
          )}
        </div>
      </div>
    );
  },
);
CheckboxField.displayName = 'CheckboxField';
