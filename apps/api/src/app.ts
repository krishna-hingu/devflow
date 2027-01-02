import { randomBytes } from 'node:crypto';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import type { ApiErrorResponse } from '@devflow/contracts';
import type { AppEnv } from './config/env.js';
import { getMongoStatus } from './infrastructure/database/mongo.js';
import { ConsoleEmailAdapter, type EmailAdapter } from './infrastructure/email/email.js';
import { createLogger, type AppLogger } from './infrastructure/logging/logger.js';
import { getRedisStatus } from './infrastructure/redis/redis.js';
import { createSessionResolver } from './middleware/auth.js';
import { createCsrfMiddleware } from './middleware/csrf.js';
import { createErrorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { requestIdMiddleware } from './middleware/requestId.js';
import type { AuthRepositories } from './modules/auth/repositories.js';
import { createAuthRouters } from './modules/auth/routes.js';
import { createApiV1Router } from './routes/api.js';
import { createHealthRouter, type HealthDependencies } from './routes/health.js';

export interface CreateAppOptions {
  env: AppEnv;
  logger?: AppLogger;
  healthDeps?: HealthDependencies;
  authRepos?: AuthRepositories | null;
  emailAdapter?: EmailAdapter;
}

export function createApp(options: CreateAppOptions): Express {
  const { env } = options;
  const logger = options.logger ?? createLogger(env);
  const healthDeps: HealthDependencies = options.healthDeps ?? {
    getMongoStatus: () => getMongoStatus(env.MONGODB_URI),
    getRedisStatus: () => getRedisStatus(env.REDIS_URL),
  };

  const csrfSecret = env.CSRF_SECRET ?? randomBytes(32).toString('hex');
  const email = options.emailAdapter ?? new ConsoleEmailAdapter(logger, env.EMAIL_FROM);
  const authRepos = options.authRepos ?? null;

  const csrfConfig = {
    cookieName: env.CSRF_COOKIE_NAME,
    secret: csrfSecret,
    webOrigin: env.WEB_ORIGIN,
    cookieSecure: env.COOKIE_SECURE,
    cookieSameSite: env.COOKIE_SAME_SITE,
  };

  const sessionConfig = {
    sessionCookieName: env.SESSION_COOKIE_NAME,
    idleHours: env.SESSION_IDLE_HOURS,
    cookieSecure: env.COOKIE_SECURE,
    cookieSameSite: env.COOKIE_SAME_SITE,
  };

  const app = express();
  app.disable('x-powered-by');

  app.use(requestIdMiddleware);
  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => req.requestId,
      customProps: (req) => ({ requestId: req.requestId }),
    }),
  );
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'none'"],
          frameAncestors: ["'none'"],
        },
      },
      crossOriginResourcePolicy: { policy: 'same-site' },
    }),
  );
  app.use(
    cors({
      origin: env.WEB_ORIGIN,
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'X-CSRF-Token', 'X-Request-Id'],
    }),
  );
  app.use(cookieParser());
  app.use(express.json({ limit: '1mb' }));

  app.use(
    '/api',
    rateLimit({
      windowMs: env.RATE_LIMIT_WINDOW_MS,
      max: env.RATE_LIMIT_MAX,
      standardHeaders: true,
      legacyHeaders: false,
      handler: (req, res) => {
        const body: ApiErrorResponse = {
          error: {
            code: 'RATE_LIMITED',
            message: 'Too many requests. Please try again later.',
            requestId: req.requestId ?? 'unknown',
          },
        };
        res.status(429).json(body);
      },
    }),
  );

  app.use(
    '/health',
    createHealthRouter(healthDeps, { requireDependencies: env.NODE_ENV === 'production' }),
  );

  // Resolve cookie session and validate CSRF/Origin on state-changing API requests
  app.use('/api/v1', createSessionResolver(authRepos, sessionConfig));
  app.use('/api/v1', createCsrfMiddleware(csrfConfig));

  const { authRouter, workspaceRouter, accountRouter } = createAuthRouters({
    env,
    repos: authRepos,
    email,
    csrfConfig,
    sessionConfig,
  });

  app.use('/api/v1', createApiV1Router());
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/workspace', workspaceRouter);
  app.use('/api/v1/account', accountRouter);

  app.use(notFoundHandler);
  app.use(createErrorHandler(logger));

  return app;
}
