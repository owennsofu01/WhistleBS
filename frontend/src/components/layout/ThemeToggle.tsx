import { useEffect, useState } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { cn } from '@/lib/cn';

type Theme = 'light' | 'dark' | 'system';

const STORAGE_KEY = 'wb-theme';

const readStored = (): Theme => {
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored === 'light' || stored === 'dark' ? stored : 'system';
};

const apply = (theme: Theme): void => {
  const root = document.documentElement;
  if (theme === 'system') {
    // Removing the attribute hands control back to prefers-color-scheme.
    root.removeAttribute('data-theme');
  } else {
    root.setAttribute('data-theme', theme);
  }
};

const OPTIONS: Array<{ value: Theme; label: string; icon: typeof Sun }> = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

export const ThemeToggle = () => {
  const [theme, setTheme] = useState<Theme>(readStored);

  useEffect(() => {
    apply(theme);
    if (theme === 'system') localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  const next = (): Theme => (theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light');

  const current = OPTIONS.find((o) => o.value === theme) ?? OPTIONS[2];
  const Icon = current.icon;

  return (
    <button
      type="button"
      onClick={() => setTheme(next())}
      // The label states the current value, since the icon alone is ambiguous.
      aria-label={`Colour theme: ${current.label}. Activate to switch.`}
      title={`Theme: ${current.label}`}
      className={cn(
        'flex size-10 cursor-pointer items-center justify-center rounded-[var(--radius-control)]',
        'text-[var(--text-secondary)] transition-colors',
        'hover:bg-[var(--surface-sunken)] hover:text-[var(--text-primary)]',
      )}
    >
      <Icon aria-hidden className="size-4.5" />
    </button>
  );
};
