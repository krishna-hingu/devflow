import { useState } from 'react';
import type { StartOfWeek, ThemePreference, UserDto } from '@devflow/contracts';
import { ApiClientError, apiFetch } from '../../shared/api/client';
import { Button, Card, Select, useToast } from '../../shared/ui';
import { useAuth } from '../auth/authContextDef';

export function PreferencesSettingsPage() {
  const { user, refreshSession } = useAuth();
  const [theme, setTheme] = useState<ThemePreference>(user?.preferences.theme ?? 'dark');
  const [startOfWeek, setStartOfWeek] = useState<StartOfWeek>(
    user?.preferences.startOfWeek ?? 'monday',
  );
  const [reducedMotion, setReducedMotion] = useState(user?.preferences.reducedMotion ?? false);
  const [emailEnabled, setEmailEnabled] = useState(
    user?.preferences.notifications.emailEnabled ?? false,
  );
  const [dueReminders, setDueReminders] = useState(
    user?.preferences.notifications.dueReminders ?? true,
  );
  const [focusCompletion, setFocusCompletion] = useState(
    user?.preferences.notifications.focusCompletion ?? true,
  );
  const [automationRuns, setAutomationRuns] = useState(
    user?.preferences.notifications.automationRuns ?? true,
  );
  const [saving, setSaving] = useState(false);
  const { push } = useToast();

  if (!user) return null;

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      await apiFetch<{ data: UserDto }>('/account/preferences', {
        method: 'PATCH',
        body: JSON.stringify({
          theme,
          startOfWeek,
          reducedMotion,
          notifications: { emailEnabled, dueReminders, focusCompletion, automationRuns },
        }),
      });
      await refreshSession();
      push({ tone: 'success', title: 'Preferences saved' });
    } catch (err) {
      push({
        tone: 'error',
        title: 'Save failed',
        description: err instanceof ApiClientError ? err.message : 'Unable to save preferences.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-text-primary">Preferences</h1>
        <p className="mt-1 text-sm text-text-secondary">
          Configure workspace display and notification defaults.
        </p>
      </div>

      <Card className="p-5">
        <form className="flex flex-col gap-5" onSubmit={(e) => void handleSave(e)}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Theme"
              value={theme}
              onChange={(e) => setTheme(e.target.value as ThemePreference)}
              options={[
                { value: 'dark', label: 'Dark' },
                { value: 'system', label: 'System' },
                { value: 'light', label: 'Light (coming later)' },
              ]}
            />
            <Select
              label="Start of week"
              value={startOfWeek}
              onChange={(e) => setStartOfWeek(e.target.value as StartOfWeek)}
              options={[
                { value: 'monday', label: 'Monday' },
                { value: 'sunday', label: 'Sunday' },
              ]}
            />
          </div>

          <div className="flex flex-col gap-3 border-t border-border-default pt-4 text-sm text-text-secondary">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={reducedMotion}
                onChange={(e) => setReducedMotion(e.target.checked)}
                className="h-4 w-4 rounded border-border-strong bg-bg-app accent-accent"
              />
              <span>Prefer reduced motion</span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={emailEnabled}
                onChange={(e) => setEmailEnabled(e.target.checked)}
                className="h-4 w-4 rounded border-border-strong bg-bg-app accent-accent"
              />
              <span>Allow email notifications</span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={dueReminders}
                onChange={(e) => setDueReminders(e.target.checked)}
                className="h-4 w-4 rounded border-border-strong bg-bg-app accent-accent"
              />
              <span>Task due reminders</span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={focusCompletion}
                onChange={(e) => setFocusCompletion(e.target.checked)}
                className="h-4 w-4 rounded border-border-strong bg-bg-app accent-accent"
              />
              <span>Focus session completion alerts</span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={automationRuns}
                onChange={(e) => setAutomationRuns(e.target.checked)}
                className="h-4 w-4 rounded border-border-strong bg-bg-app accent-accent"
              />
              <span>Automation run updates</span>
            </label>
          </div>

          <div>
            <Button type="submit" loading={saving}>
              Save preferences
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
