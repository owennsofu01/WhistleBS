import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { TextField } from '@/components/ui/Field';
import { Alert, LoadingState } from '@/components/ui/Feedback';
import { toApiError } from '@/lib/apiClient';
import { useAuth } from './AuthContext';

export const LoginPage = () => {
  const { login, user, isInitialising } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Sign in — WhistleBS';
  }, []);

  if (isInitialising) return <LoadingState label="Checking your session…" />;

  // Already signed in — go where they were headed, or the dashboard.
  if (user) {
    const from = (location.state as { from?: string } | null)?.from;
    return <Navigate to={user.mustChangePassword ? '/change-password' : from ?? '/app'} replace />;
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const signedIn = await login(identifier.trim(), password);
      navigate(signedIn.mustChangePassword ? '/change-password' : '/app', { replace: true });
    } catch (err) {
      // The server returns one generic message for every credential failure so
      // valid usernames cannot be discovered; pass it through unchanged.
      setError(toApiError(err).message);
      setPassword('');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--surface-canvas)] p-4">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="mb-3 flex size-12 items-center justify-center rounded-xl bg-[var(--brand)] text-white">
            <ShieldCheck aria-hidden className="size-6" />
          </span>
          <h1 className="text-2xl font-bold tracking-tight">Staff sign in</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            For officers and administrators only.
          </p>
        </div>

        <Card>
          <CardBody className="space-y-5">
            {error && (
              <Alert tone="danger" className="text-sm">
                {error}
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <TextField
                label="Username or email"
                required
                autoComplete="username"
                autoFocus
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />

              <div className="relative">
                <TextField
                  label="Password"
                  required
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="absolute bottom-1 right-1 flex size-10 cursor-pointer items-center justify-center rounded text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
                >
                  {showPassword ? (
                    <EyeOff aria-hidden className="size-4.5" />
                  ) : (
                    <Eye aria-hidden className="size-4.5" />
                  )}
                </button>
              </div>

              <Button type="submit" size="lg" fullWidth isLoading={isSubmitting}>
                {isSubmitting ? 'Signing in…' : 'Sign in'}
              </Button>
            </form>

            <p className="text-center text-xs text-[var(--text-muted)]">
              Accounts are created by an administrator. Repeated failed attempts will lock the
              account temporarily.
            </p>
          </CardBody>
        </Card>

        <p className="mt-6 text-center text-sm">
          <Link
            to="/"
            className="text-[var(--text-secondary)] underline underline-offset-4 hover:text-[var(--text-primary)]"
          >
            Back to reporting
          </Link>
        </p>
      </div>
    </div>
  );
};
