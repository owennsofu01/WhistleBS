import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { SelectField, TextField } from '@/components/ui/Field';
import { Alert, LoadingState } from '@/components/ui/Feedback';
import { useToast } from '@/components/ui/Toast';
import { useAsync } from '@/hooks/useAsync';
import { toApiError } from '@/lib/apiClient';
import { createStaff, listDepartments } from '@/services/adminService';
import type { Role } from '@/types/api';

/** Generated in the browser so a weak password is never typed by hand. */
const suggestPassword = (): string => {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  const body = btoa(String.fromCharCode(...bytes)).replace(/[+/=]/g, '');
  return `Wb${body}${Math.floor(Math.random() * 90 + 10)}`;
};

export const CreateStaffPage = () => {
  const navigate = useNavigate();
  const { notify } = useToast();
  const departments = useAsync(listDepartments, []);

  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState(suggestPassword);
  const [role, setRole] = useState<Role>('officer');
  const [departmentId, setDepartmentId] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setErrors({});
    setIsSubmitting(true);

    try {
      await createStaff({
        username: username.trim(),
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        role,
        departmentId: Number(departmentId),
      });
      notify(
        'success',
        `${username} created. Share the temporary password securely — they must change it at first sign-in.`,
      );
      navigate('/app/users');
    } catch (error) {
      const apiError = toApiError(error);
      setFormError(apiError.message);
      setErrors(apiError.fieldErrors);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (departments.isLoading) return <LoadingState label="Loading departments…" />;

  return (
    <div className="mx-auto max-w-2xl">
      <header className="mb-5">
        <h1 className="text-2xl font-bold tracking-tight">Add a staff account</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          There is no self-registration — every account is created here.
        </p>
      </header>

      <Card>
        <CardHeader as="h2" title="Account details" />
        <CardBody className="space-y-5">
          {formError && <Alert tone="danger">{formError}</Alert>}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Full name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                error={errors.fullName}
              />
              <TextField
                label="Username"
                required
                hint="Letters, numbers, dot, dash, underscore."
                autoComplete="off"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                error={errors.username}
              />
            </div>

            <TextField
              label="Email"
              type="email"
              required
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={errors.email}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                label="Role"
                required
                value={role}
                onChange={(e) => setRole(e.target.value as Role)}
                options={[
                  { value: 'officer', label: 'Officer — handles assigned cases' },
                  { value: 'admin', label: 'Administrator — full access' },
                ]}
              />
              <SelectField
                label="Department"
                required
                placeholder="Select a department"
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                error={errors.departmentId}
                options={(departments.data ?? []).map((d) => ({ value: d.id, label: d.name }))}
              />
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <TextField
                label="Temporary password"
                required
                // Deliberately visible: the admin has to read it out or copy it,
                // and masking a value you must transcribe just causes typos.
                type="text"
                hint="The user is forced to change this at first sign-in."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={errors.password}
                containerClassName="flex-1"
                className="font-mono text-sm"
              />
              <Button variant="secondary" onClick={() => setPassword(suggestPassword())}>
                Regenerate
              </Button>
            </div>

            <Alert tone="warning">
              Send this password through a different channel from the username — not in the same
              message.
            </Alert>

            <Button
              type="submit"
              size="lg"
              isLoading={isSubmitting}
              leftIcon={<UserPlus className="size-4" />}
            >
              Create account
            </Button>
          </form>
        </CardBody>
      </Card>
    </div>
  );
};
