import { useState, type FormEvent } from 'react';
import { FolderTree, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { TextField } from '@/components/ui/Field';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/Feedback';
import { useToast } from '@/components/ui/Toast';
import { useAsync } from '@/hooks/useAsync';
import { toApiError } from '@/lib/apiClient';
import { createCategory, deleteCategory, listCategories } from '@/services/adminService';

export const CategoriesPage = () => {
  const { notify } = useToast();
  const request = useAsync(listCategories, []);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [pendingId, setPendingId] = useState<number | null>(null);

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;

    setIsSaving(true);
    try {
      await createCategory(name.trim(), description.trim() || undefined);
      setName('');
      setDescription('');
      request.reload();
      notify('success', 'Category added.');
    } catch (error) {
      notify('error', toApiError(error).message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemove = async (id: number, label: string) => {
    setPendingId(id);
    try {
      await deleteCategory(id);
      request.reload();
      notify('success', `"${label}" retired.`);
    } catch (error) {
      notify('error', toApiError(error).message);
    } finally {
      setPendingId(null);
    }
  };

  const active = (request.data ?? []).filter((c) => c.isActive);
  const retired = (request.data ?? []).filter((c) => !c.isActive);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Report categories</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          These are the options a reporter chooses from on the public form.
        </p>
      </header>

      <Card>
        <CardHeader as="h2" title="Add a category" />
        <CardBody>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Name"
                required
                placeholder="e.g. Conflict of interest"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <TextField
                label="Description"
                placeholder="Shown as guidance to reporters"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <Button
              type="submit"
              isLoading={isSaving}
              disabled={!name.trim()}
              leftIcon={<Plus className="size-4" />}
            >
              Add category
            </Button>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          as="h2"
          title="Active categories"
          description="Retiring a category hides it from the form but keeps existing cases readable."
        />
        {request.isLoading ? (
          <LoadingState label="Loading categories…" />
        ) : request.error ? (
          <ErrorState message={request.error.message} onRetry={request.reload} />
        ) : active.length === 0 ? (
          <EmptyState
            icon={<FolderTree className="size-5" />}
            title="No active categories"
            description="Reporters cannot submit until at least one exists."
          />
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {active.map((category) => (
              <li key={category.id} className="flex items-center gap-3 px-5 py-3.5">
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{category.name}</span>
                  {category.description && (
                    <span className="block text-xs text-[var(--text-muted)]">
                      {category.description}
                    </span>
                  )}
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  isLoading={pendingId === category.id}
                  onClick={() => void handleRemove(category.id, category.name)}
                  leftIcon={<Trash2 className="size-3.5" />}
                  aria-label={`Retire ${category.name}`}
                >
                  Retire
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {retired.length > 0 && (
        <Card>
          <CardHeader as="h2" title="Retired" description="Kept for historical cases." />
          <CardBody>
            <ul className="flex flex-wrap gap-2">
              {retired.map((category) => (
                <li
                  key={category.id}
                  className="rounded-full border border-[var(--border-strong)] bg-[var(--surface-sunken)] px-3 py-1 text-xs text-[var(--text-secondary)]"
                >
                  {category.name}
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      )}
    </div>
  );
};
