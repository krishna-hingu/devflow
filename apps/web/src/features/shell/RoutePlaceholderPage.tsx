import { useQuery } from '@tanstack/react-query';
import { Layers, Server } from 'lucide-react';
import type { ReadinessResponse } from '@devflow/contracts';
import { apiFetch } from '../../shared/api/client';
import { Badge, Button, Card, EmptyState, Skeleton } from '../../shared/ui';

export interface RoutePlaceholderPageProps {
  title: string;
  description: string;
  phase: string;
  showApiStatus?: boolean;
}

export function RoutePlaceholderPage({
  title,
  description,
  phase,
  showApiStatus = false,
}: RoutePlaceholderPageProps) {
  const healthQuery = useQuery({
    queryKey: ['health', 'ready'],
    queryFn: () => apiFetch<ReadinessResponse>('/health/ready'),
    enabled: showApiStatus,
  });

  return (
    <div className="flex flex-col gap-6 min-w-0">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-text-primary">{title}</h1>
            <Badge tone="accent">{phase}</Badge>
          </div>
          <p className="mt-1 text-sm text-text-secondary">{description}</p>
        </div>
      </div>

      {showApiStatus && (
        <Card className="p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border-default bg-bg-elevated text-accent">
                <Server className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-text-primary">API connection status</h2>
                <p className="text-xs text-text-muted">Live probe of GET /health/ready</p>
              </div>
            </div>
            <Button
              variant="secondary"
              size="sm"
              loading={healthQuery.isFetching}
              onClick={() => void healthQuery.refetch()}
            >
              Recheck
            </Button>
          </div>

          <div className="mt-4">
            {healthQuery.isLoading && <Skeleton className="h-10 w-full" />}
            {healthQuery.isError && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-warning/30 bg-warning-soft/40 px-3 py-2 text-xs text-amber-200">
                <span>API server is not reachable yet (start it with npm run dev:api).</span>
                <Badge tone="warning">Offline</Badge>
              </div>
            )}
            {healthQuery.data && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Badge tone={healthQuery.data.status === 'ready' ? 'success' : 'warning'}>
                  Status: {healthQuery.data.status}
                </Badge>
                <Badge tone="neutral">MongoDB: {healthQuery.data.dependencies.mongodb}</Badge>
                <Badge tone="neutral">Redis: {healthQuery.data.dependencies.redis}</Badge>
              </div>
            )}
          </div>
        </Card>
      )}

      <EmptyState
        icon={<Layers className="h-5 w-5" aria-hidden="true" />}
        title={`${title} shell is ready`}
        description={`No sample or mock records are shown here. Real workspace-scoped data for this view will be implemented in ${phase}.`}
      />
    </div>
  );
}
