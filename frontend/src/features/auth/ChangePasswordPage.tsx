import { useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { TextField } from '@/components/ui/Field';
import { Alert } from '@/components/ui/Feedback';
import { useToast } from '@/components/ui/Toast';
import { toApiError } from '@/lib/apiClient';
import { changePassword } from '@/services/adminService';
import { useAuth } from './AuthContext';
import { cn } from '@/lib/cn';

/**
 * Mirrors the server's policy in backend/src/utils/password.ts. This is purely
 * to give immediate feedback — the server re-checks every rule and is the one
 * that decides.
 */
const evaluate = (password: string, username: string) => {
  const rules = [
    { label: 'At least 12 characters', met: password.length >= 12 },
    { label: 'An uppercase letter', met: /[A-Z]/.test(password) },
    { label: 'A lowercase letter', met: /[a-z]/.test(password) },
    { label: 'A number', met: /\d/.test(password) },
    {
      label: "Doesn't contain your username",
      met: password.length > 0 && !password.toLowerCase().includes(username.toLowerCase()),
    },
  ];
  return { rules, allMet: rules.every((r) => r.met) };
};

export const ChangePasswordPage = () => {
  const { user, logout } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const policy = useMemo(
    () => evaluate(newPassword, user?.username ?? ''),
    [newPassword, user?.username],
  );

  const mismatch = confirmPassword.length > 0 && confirmPassword !== newPassword;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!policy.allMet) return setError('Your new password does not meet all requirements.');
    if (mismatch) return setError('The two passwords do not match.');

    setIsSubmitting(true);
    try {
      await changePassword(currentPassword, newPassword);
      notify('success', 'Password updated. Please sign in again.');
      // The server revoked every session as part of the change, so the local
      // state is already stale — clear it rather than pretending otherwise.
      await logout();
      navigate('/login', { replace: true });
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-lg items-center p-4">
      <div className="w-full">
        {user?.mustChangePassword && (
          <Alert tone="warning" title="Set a new password to continue" className="mb-5">
            Your account is still using the password an administrator issued. You cannot access
            anything else until it is changed.
          </Alert>
        )}

        <Card>
          <CardHeader
            as="h1"
            title="Change your password"
            description="You will be signed out of all devices."
          />
          <CardBody className="space-y-5">
            {error && <Alert tone="danger">{error}</Alert>}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <TextField
                label="Current password"
                type="password"
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />

              <TextField
                label="New password"
                type="password"
                required
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />

              {newPassword.length > 0 && (
                <ul className="space-y-1.5 rounded-[var(--radius-control)] bg-[var(--surface-sunken)] p-3">
                  {policy.rules.map((rule) => (
                    <li
                      key={rule.label}
                      className={cn(
                        'flex items-center gap-2 text-xs',
                        rule.met ? 'text-[var(--success-text)]' : 'text-[var(--text-secondary)]',
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          'flex size-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold',
                          rule.met
                            ? 'bg-[var(--success)] text-white'
                            : 'border border-[var(--border-strong)]',
                        )}
                      >
                        {rule.met ? '✓' : ''}
                      </span>
                      {rule.label}
                      <span className="sr-only">{rule.met ? ' — met' : ' — not yet met'}</span>
                    </li>
                  ))}
                </ul>
              )}

              <TextField
                label="Confirm new password"
                type="password"
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                error={mismatch ? 'The two passwords do not match' : undefined}
              />

              <Button
                type="submit"
                size="lg"
                fullWidth
                isLoading={isSubmitting}
                leftIcon={<KeyRound className="size-4" />}
              >
                Update password
              </Button>
            </form>
          </CardBody>
        </Card>
      </div>
    </div>
  );
};
