import { Router } from 'express';
import type { DependencyStatus, LivenessResponse, ReadinessResponse } from '@devflow/contracts';

export interface HealthDependencies {
  getMongoStatus: () => DependencyStatus;
  getRedisStatus: () => Promise<DependencyStatus>;
}

export function createHealthRouter(deps: HealthDependencies): Router {
  const router = Router();

  router.get('/live', (_req, res) => {
    const payload: LivenessResponse = {
      status: 'ok',
      service: 'devflow-api',
      timestamp: new Date().toISOString(),
    };
    res.status(200).json(payload);
  });

  router.get('/ready', async (_req, res) => {
    const mongodb = deps.getMongoStatus();
    const redis = await deps.getRedisStatus();
    const isDegraded = mongodb === 'down' || redis === 'down';

    const payload: ReadinessResponse = {
      status: isDegraded ? 'degraded' : 'ready',
      service: 'devflow-api',
      timestamp: new Date().toISOString(),
      dependencies: { mongodb, redis },
    };

    res.status(isDegraded ? 503 : 200).json(payload);
  });

  return router;
}
