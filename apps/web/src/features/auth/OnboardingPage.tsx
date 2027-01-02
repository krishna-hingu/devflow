import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import type { WorkspaceDto } from '@devflow/contracts';
import { ApiClientError, apiFetch } from '../../shared/api/client';
import { Badge, Button, Card, Input, useToast } from '../../shared/ui';
import { useAuth } from './authContextDef';

export function OnboardingPage() {
  const { workspace, refreshSession } = useAuth();
  const [name, setName] = useState(workspace?.name ?? '');
  const [timezone, setTimezone] = useState(
    workspace?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC',
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const { push } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await apiFetch<{ data: WorkspaceDto }>('/workspace', {
        method: 'PATCH',
        body: JSON.stringify({ name, timezone, completeOnboarding: true }),
      });
      await refreshSession();
      push({
        tone: 'success',
        title: 'Workspace ready',
        description: 'Your preferences were saved.',
      });
      navigate('/app/today', { replace: true });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to save workspace settings.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col px-4 py-12 sm:py-20">
      <Card className="flex flex-col gap-5 p-6">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-xl font-semibold text-text-primary">Set up your workspace</h1>
            <Badge tone="accent">Onboarding</Badge>
          </div>
          <p className="text-sm text-text-secondary">
            Name your personal workspace and choose your default timezone.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-danger/35 bg-danger-soft/60 p-3 text-xs text-red-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
            <p>{error}</p>
          </div>
        )}

        <form className="flex flex-col gap-4" onSubmit={(e) => void handleSubmit(e)}>
          <Input
            label="Workspace name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="My Dev Workspace"
          />
          <Input
            label="Timezone (IANA)"
            required
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            placeholder="UTC"
            hint="Used for due dates and daily summaries."
          />
          <Button type="submit" size="lg" loading={submitting} className="w-full">
            Continue to workspace
          </Button>
        </form>
      </Card>
    </div>
  );
}
