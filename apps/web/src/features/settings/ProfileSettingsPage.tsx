import { useState } from 'react';
import type { AuthMessageResponse, UserDto } from '@devflow/contracts';
import { ApiClientError, apiFetch } from '../../shared/api/client';
import { Badge, Button, Card, Input, useToast } from '../../shared/ui';
import { useAuth } from '../auth/authContextDef';

export function ProfileSettingsPage() {
  const { user, refreshSession } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [timezone, setTimezone] = useState(user?.timezone ?? 'UTC');
  const [saving, setSaving] = useState(false);
  const [resending, setResending] = useState(false);
  const { push } = useToast();

  if (!user) return null;

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      await apiFetch<{ data: UserDto }>('/account/profile', {
        method: 'PATCH',
        body: JSON.stringify({ name, timezone }),
      });
      await refreshSession();
      push({ tone: 'success', title: 'Profile updated' });
    } catch (err) {
      push({
        tone: 'error',
        title: 'Update failed',
        description: err instanceof ApiClientError ? err.message : 'Unable to save profile.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleResendVerification = async () => {
    setResending(true);
    try {
      const response = await apiFetch<AuthMessageResponse>('/auth/resend-verification', {
        method: 'POST',
      });
      push({ tone: 'info', title: response.data.message });
    } catch (err) {
      push({
        tone: 'error',
        title: 'Request failed',
        description: err instanceof ApiClientError ? err.message : 'Unable to send email.',
      });
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-text-primary">Profile</h1>
        <p className="mt-1 text-sm text-text-secondary">
          Manage your account identity and email verification status.
        </p>
      </div>

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-default pb-4">
          <div className="min-w-0">
            <p className="text-xs text-text-muted">Email address</p>
            <p className="truncate text-sm font-medium text-text-primary">{user.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone={user.emailVerified ? 'success' : 'warning'}>
              {user.emailVerified ? 'Verified' : 'Unverified'}
            </Badge>
            {!user.emailVerified && (
              <Button
                variant="secondary"
                size="sm"
                loading={resending}
                onClick={() => void handleResendVerification()}
              >
                Resend link
              </Button>
            )}
          </div>
        </div>

        <form className="mt-5 flex flex-col gap-4" onSubmit={(e) => void handleSave(e)}>
          <Input
            label="Display name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Input
            label="Timezone"
            required
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
          />
          <div>
            <Button type="submit" loading={saving}>
              Save changes
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
