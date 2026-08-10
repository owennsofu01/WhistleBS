import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { cn } from '@/lib/cn';

/**
 * Replaces window.alert(), which blocks the main thread, cannot be styled,
 * cannot be dismissed by keyboard convention, and is announced inconsistently
 * by screen readers.
 */

type ToastTone = 'success' | 'error' | 'info';

interface Toast {
  id: number;
  tone: ToastTone;
  message: string;
}

interface ToastContextValue {
  notify: (tone: ToastTone, message: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const TONE_STYLES: Record<ToastTone, { wrap: string; icon: ReactNode }> = {
  success: {
    wrap: 'border-[var(--success)]/30 bg-[var(--success-subtle)] text-[var(--success-text)]',
    icon: <CheckCircle2 aria-hidden className="size-4 shrink-0" />,
  },
  error: {
    wrap: 'border-[var(--danger)]/30 bg-[var(--danger-subtle)] text-[var(--danger-text)]',
    icon: <XCircle aria-hidden className="size-4 shrink-0" />,
  },
  info: {
    wrap: 'border-[var(--info)]/30 bg-[var(--info-subtle)] text-[var(--info-text)]',
    icon: <Info aria-hidden className="size-4 shrink-0" />,
  },
};

let nextId = 0;

export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (tone: ToastTone, message: string) => {
      const id = nextId++;
      setToasts((current) => [...current, { id, tone, message }]);
      // Errors linger: a user who looked away should still be able to read one.
      window.setTimeout(() => dismiss(id), tone === 'error' ? 8000 : 4500);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ notify }), [notify]);

  return (
    <ToastContext.Provider value={value}>
      {children}

      <div
        // `polite` so a toast never cuts across what the user is already reading.
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center gap-2 p-4 sm:inset-x-auto sm:right-0 sm:items-end"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={cn(
              'animate-in pointer-events-auto flex w-full max-w-sm items-start gap-2.5',
              'rounded-[var(--radius-control)] border p-3.5 text-sm shadow-[var(--shadow-overlay)]',
              TONE_STYLES[toast.tone].wrap,
            )}
          >
            <span className="mt-0.5">{TONE_STYLES[toast.tone].icon}</span>
            <p className="min-w-0 flex-1 font-medium">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Dismiss notification"
              className="-m-1 shrink-0 cursor-pointer rounded p-1 opacity-70 transition-opacity hover:opacity-100"
            >
              <X aria-hidden className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useToast = (): ToastContextValue => {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside a ToastProvider');
  return context;
};
