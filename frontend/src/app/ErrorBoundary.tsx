import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

/**
 * A render crash must not leave a blank white page — in this app that could be
 * mistaken for the report never having been submitted. The error message itself
 * is not shown to the user, since it can carry internal detail.
 */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    // Wire this to a monitoring service in production.
    console.error('Unhandled render error', error, info.componentStack);
  }

  override render(): ReactNode {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <span
          aria-hidden
          className="flex size-14 items-center justify-center rounded-full bg-[var(--danger-subtle)] text-[var(--danger-text)]"
        >
          <AlertTriangle className="size-7" />
        </span>
        <h1 className="text-2xl font-bold tracking-tight">Something went wrong</h1>
        <p className="max-w-sm text-[var(--text-secondary)]">
          The page could not be displayed. Reloading usually fixes it.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-2 h-11 cursor-pointer rounded-[var(--radius-control)] bg-[var(--brand)] px-5 font-medium text-white transition-colors hover:bg-[var(--brand-hover)]"
        >
          Reload the page
        </button>
      </div>
    );
  }
}
