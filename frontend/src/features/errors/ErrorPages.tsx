import { Link } from 'react-router-dom';
import { FileQuestion, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface ErrorPageProps {
  icon: React.ReactNode;
  code: string;
  title: string;
  description: string;
  action: { to: string; label: string };
}

const ErrorPage = ({ icon, code, title, description, action }: ErrorPageProps) => (
  <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
    <span
      aria-hidden
      className="flex size-14 items-center justify-center rounded-full bg-[var(--surface-sunken)] text-[var(--text-muted)]"
    >
      {icon}
    </span>
    <p className="font-mono text-sm text-[var(--text-muted)]">{code}</p>
    <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
    <p className="max-w-sm text-[var(--text-secondary)]">{description}</p>
    <Link to={action.to} className="mt-2">
      <Button>{action.label}</Button>
    </Link>
  </div>
);

export const NotFoundPage = () => (
  <ErrorPage
    icon={<FileQuestion className="size-7" />}
    code="404"
    title="Page not found"
    description="The page you were looking for does not exist or has moved."
    action={{ to: '/', label: 'Go to reporting' }}
  />
);

export const ForbiddenPage = () => (
  <ErrorPage
    icon={<ShieldAlert className="size-7" />}
    code="403"
    title="You do not have access"
    description="Your account does not have permission to view this area. If you think that is wrong, contact an administrator."
    action={{ to: '/app', label: 'Back to dashboard' }}
  />
);
