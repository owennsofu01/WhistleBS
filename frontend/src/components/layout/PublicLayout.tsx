import { Link, NavLink, Outlet } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/cn';
import { ThemeToggle } from './ThemeToggle';

const NAV = [
  { to: '/', label: 'Submit a report', end: true },
  { to: '/track', label: 'Track a report' },
];

export const PublicLayout = () => (
  <div className="flex min-h-screen flex-col bg-[var(--surface-canvas)]">
    {/* First stop for a keyboard user; hidden until focused. */}
    <a href="#main" className="skip-link rounded bg-[var(--brand)] px-4 py-2 text-white">
      Skip to main content
    </a>

    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface-raised)]/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link
          to="/"
          className="flex items-center gap-2.5 font-[var(--font-display)] text-lg font-semibold text-[var(--text-primary)]"
        >
          <span className="flex size-8 items-center justify-center rounded-lg bg-[var(--brand)] text-white">
            <ShieldCheck aria-hidden className="size-4.5" />
          </span>
          WhistleBS
        </Link>

        <div className="flex items-center gap-1">
          <nav aria-label="Main" className="flex items-center gap-1">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-[var(--brand-subtle)] text-[var(--brand)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-sunken)] hover:text-[var(--text-primary)]',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <ThemeToggle />

          <Link
            to="/login"
            className="ml-1 hidden rounded-[var(--radius-control)] border border-[var(--border-strong)] px-3 py-2 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-sunken)] hover:text-[var(--text-primary)] sm:block"
          >
            Staff sign in
          </Link>
        </div>
      </div>
    </header>

    <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:py-12">
      <Outlet />
    </main>

    <footer className="border-t border-[var(--border)] bg-[var(--surface-raised)]">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-[var(--text-secondary)] sm:flex-row sm:items-center sm:justify-between">
        <p>© {new Date().getFullYear()} WhistleBS — confidential reporting</p>
        <p className="text-xs">
          Reports may be submitted anonymously. Identifying details are encrypted at rest.
        </p>
      </div>
    </footer>
  </div>
);
