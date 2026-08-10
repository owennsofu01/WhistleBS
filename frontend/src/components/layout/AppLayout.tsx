import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ClipboardList,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  ScrollText,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { useAuth } from '@/features/auth/AuthContext';
import { ThemeToggle } from './ThemeToggle';
import type { Role } from '@/types/api';

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  roles?: Role[];
  end?: boolean;
}

/**
 * One navigation definition for both roles. Items an officer cannot reach are
 * not rendered at all — showing a link that will 403 is worse than hiding it.
 */
const NAV_ITEMS: NavItem[] = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/cases', label: 'Cases', icon: ClipboardList },
  { to: '/app/users', label: 'Users', icon: Users, roles: ['admin'] },
  { to: '/app/staff/new', label: 'Add staff', icon: UserPlus, roles: ['admin'] },
  { to: '/app/categories', label: 'Categories', icon: FolderTree, roles: ['admin'] },
  { to: '/app/audit', label: 'Audit log', icon: ScrollText, roles: ['admin'] },
];

export const AppLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  // A drawer that survives navigation traps the user on mobile.
  useEffect(() => {
    setIsMobileNavOpen(false);
  }, [location.pathname]);

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.roles || (user && item.roles.includes(user.role)),
  );

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex items-center gap-3 rounded-[var(--radius-control)] px-3 py-2.5 text-sm font-medium transition-colors',
      isActive
        ? 'bg-[var(--brand-subtle)] text-[var(--brand)]'
        : 'text-[var(--text-secondary)] hover:bg-[var(--surface-sunken)] hover:text-[var(--text-primary)]',
    );

  const sidebarContent = (
    <>
      <div className="flex h-16 items-center gap-2.5 border-b border-[var(--border)] px-5">
        <span className="flex size-8 items-center justify-center rounded-lg bg-[var(--brand)] text-white">
          <ShieldCheck aria-hidden className="size-4.5" />
        </span>
        <span className="font-[var(--font-display)] text-base font-semibold">WhistleBS</span>
      </div>

      <nav aria-label="Sections" className="flex-1 space-y-1 overflow-y-auto p-3">
        {visibleItems.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end} className={navLinkClass}>
            <item.icon aria-hidden className="size-4.5 shrink-0" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-[var(--border)] p-3">
        <Link
          to="/app/account"
          className="flex items-center gap-3 rounded-[var(--radius-control)] p-2 transition-colors hover:bg-[var(--surface-sunken)]"
        >
          <span
            aria-hidden
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--brand-subtle)] text-sm font-semibold text-[var(--brand)]"
          >
            {user?.username.charAt(0).toUpperCase()}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium text-[var(--text-primary)]">
              {user?.username}
            </span>
            <span className="block text-xs capitalize text-[var(--text-muted)]">{user?.role}</span>
          </span>
        </Link>

        <button
          type="button"
          onClick={() => void handleLogout()}
          className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-[var(--radius-control)] border border-[var(--border-strong)] px-3 py-2.5 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--danger-subtle)] hover:text-[var(--danger-text)]"
        >
          <LogOut aria-hidden className="size-4" />
          Sign out
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-[var(--surface-canvas)]">
      <a href="#main" className="skip-link rounded bg-[var(--brand)] px-4 py-2 text-white">
        Skip to main content
      </a>

      {/* Persistent sidebar from lg up. */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-[var(--border)] bg-[var(--surface-raised)] lg:flex">
        {sidebarContent}
      </aside>

      {/* Drawer below lg, with a click-away scrim. */}
      {isMobileNavOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40 lg:hidden"
            onClick={() => setIsMobileNavOpen(false)}
            aria-hidden
          />
          <aside className="fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-[var(--border)] bg-[var(--surface-raised)] lg:hidden">
            {sidebarContent}
          </aside>
        </>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface-raised)]/95 px-4 backdrop-blur">
          <button
            type="button"
            onClick={() => setIsMobileNavOpen((open) => !open)}
            aria-label={isMobileNavOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={isMobileNavOpen}
            className="flex size-10 cursor-pointer items-center justify-center rounded-[var(--radius-control)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-sunken)] lg:hidden"
          >
            {isMobileNavOpen ? (
              <X aria-hidden className="size-5" />
            ) : (
              <Menu aria-hidden className="size-5" />
            )}
          </button>

          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle />
          </div>
        </header>

        <main id="main" className="p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
