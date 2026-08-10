import { Link } from 'react-router-dom';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Alert } from '@/components/ui/Feedback';
import { useAuth } from '@/features/auth/AuthContext';
import { formatDateTime } from '@/lib/format';

export const AccountPage = () => {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Your account</h1>
      </header>

      <Card>
        <CardHeader as="h2" title="Profile" />
        <CardBody>
          <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
                Username
              </dt>
              <dd className="mt-0.5 font-medium">{user.username}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
                Role
              </dt>
              <dd className="mt-0.5 capitalize">{user.role}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
                Email
              </dt>
              <dd className="mt-0.5 break-all">{user.email}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
                Last sign-in
              </dt>
              <dd className="mt-0.5">{formatDateTime(user.lastLoginAt)}</dd>
            </div>
          </dl>

          {/*
            Username, email and role are deliberately read-only here. Changing
            an identity is an administrative action with an audit entry, not
            something a user does to their own record.
          */}
          <Alert tone="info" className="mt-5">
            Contact an administrator to change your username, email or role.
          </Alert>
        </CardBody>
      </Card>

      <Card>
        <CardHeader as="h2" title="Security" />
        <CardBody className="space-y-4">
          <div className="flex items-start gap-3">
            <span
              aria-hidden
              className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[var(--success-subtle)] text-[var(--success-text)]"
            >
              <ShieldCheck className="size-4.5" />
            </span>
            <div>
              <p className="font-medium">Session protection</p>
              <p className="text-sm text-[var(--text-secondary)]">
                Your sign-in token is held in memory only and refreshed automatically. Changing
                your password signs you out everywhere.
              </p>
            </div>
          </div>

          <Link to="/change-password">
            <Button variant="secondary" leftIcon={<KeyRound className="size-4" />}>
              Change password
            </Button>
          </Link>
        </CardBody>
      </Card>
    </div>
  );
};
