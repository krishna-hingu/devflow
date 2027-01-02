import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { SessionsListResponse } from '@devflow/contracts';
import { ApiClientError, apiFetch, setCsrfToken } from '../../shared/api/client';
import { Badge, Button, Card, ErrorState, Input, Skeleton, useToast } from '../../shared/ui';

export function SecuritySettingsPage() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changing, setChanging] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const { push } = useToast();
  const queryClient = useQueryClient();

  const sessionsQuery = useQuery({
    queryKey: ['account', 'sessions'],
    queryFn: () => apiFetch<SessionsListResponse>('/account/sessions'),
  });

  const handleChangePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setChanging(true);
    try {
      const response = await apiFetch<{ data: { message: string; csrfToken: string } }>(
        '/account/change-password',
        {
          method: 'POST',
          body: JSON.stringify({ currentPassword, newPassword }),
        },
      );
      setCsrfToken(response.data.csrfToken);
      setCurrentPassword('');
      setNewPassword('');
      await queryClient.invalidateQueries({ queryKey: ['account', 'sessions'] });
      push({ tone: 'success', title: response.data.message });
    } catch (err) {
      push({
        tone: 'error',
        title: 'Password update failed',
        description: err instanceof ApiClientError ? err.message : 'Unable to update password.',
      });
    } finally {
      setChanging(false);
    }
  };

  const handleRevoke = async (sessionId: string) => {
    setRevokingId(sessionId);
    try {
      await apiFetch(`/account/sessions/${sessionId}`, { method: 'DELETE' });
      await queryClient.invalidateQueries({ queryKey: ['account', 'sessions'] });
      push({ tone: 'success', title: 'Session revoked' });
    } catch (err) {
      push({
        tone: 'error',
        title: 'Revoke failed',
        description: err instanceof ApiClientError ? err.message : 'Unable to revoke session.',
      });
    } finally {
      setRevokingId(null);
    }
  };

  const handleRevokeOthers = async () => {
    try {
      await apiFetch('/account/sessions/revoke-others', { method: 'POST' });
      await queryClient.invalidateQueries({ queryKey: ['account', 'sessions'] });
      push({ tone: 'success', title: 'All other sessions signed out' });
    } catch (err) {
      push({
        tone: 'error',
        title: 'Action failed',
        description: err instanceof ApiClientError ? err.message : 'Unable to revoke sessions.',
      });
    }
  };

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-text-primary">Security</h1>
        <p className="mt-1 text-sm text-text-secondary">
          Update your password and manage active signed-in sessions.
        </p>
      </div>

      <Card className="p-5">
        <h2 className="text-base font-semibold text-text-primary">Change password</h2>
        <form className="mt-4 flex flex-col gap-4" onSubmit={(e) => void handleChangePassword(e)}>
          <Input
            label="Current password"
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            autoComplete="current-password"
          />
          <Input
            label="New password"
            type="password"
            required
            minLength={12}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            autoComplete="new-password"
            hint="Minimum 12 characters. Other active sessions will be signed out."
          />
          <div>
            <Button type="submit" loading={changing}>
              Update password
            </Button>
          </div>
        </form>
      </Card>

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-text-primary">Active sessions</h2>
          <Button variant="secondary" size="sm" onClick={() => void handleRevokeOthers()}>
            Sign out other sessions
          </Button>
        </div>

        <div className="mt-4 flex flex-col gap-2">
          {sessionsQuery.isLoading && <Skeleton className="h-16 w-full" />}
          {sessionsQuery.isError && (
            <ErrorState
              message="Unable to load active sessions."
              onRetry={() => void sessionsQuery.refetch()}
            />
          )}
          {sessionsQuery.data?.data.sessions.map((session) => (
            <div
              key={session.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-default bg-bg-app p-3"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-sm font-medium text-text-primary">
                    {session.userAgentSummary}
                  </p>
                  {session.current && <Badge tone="success">Current</Badge>}
                </div>
                <p className="mt-0.5 text-xs text-text-muted">
                  IP prefix: {session.ipPrefix} · Last active:{' '}
                  {new Date(session.lastSeenAt).toLocaleString()}
                </p>
              </div>
              {!session.current && (
                <Button
                  variant="danger"
                  size="sm"
                  loading={revokingId === session.id}
                  onClick={() => void handleRevoke(session.id)}
                >
                  Revoke
                </Button>
              )}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
