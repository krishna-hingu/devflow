import { Router } from 'express';
import type { ApiInfoResponse } from '@devflow/contracts';

export function createApiV1Router(): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    const payload: ApiInfoResponse = {
      data: {
        name: 'DevFlow API',
        version: 'v1',
        phase: 'phase-1-skeleton',
        status: 'operational',
        timestamp: new Date().toISOString(),
      },
    };
    res.status(200).json(payload);
  });

  return router;
}
