import { createApp } from './app.js';
import { parseEnv } from './config/env.js';
import { connectMongo, disconnectMongo } from './infrastructure/database/mongo.js';
import { createLogger } from './infrastructure/logging/logger.js';
import { connectRedis, disconnectRedis } from './infrastructure/redis/redis.js';
import { createMongoAuthRepositories } from './modules/auth/repositories.js';

async function main(): Promise<void> {
  const env = parseEnv();
  const logger = createLogger(env);
  let mongoConnected = false;

  if (env.MONGODB_URI) {
    try {
      await connectMongo(env.MONGODB_URI, logger);
      mongoConnected = true;
    } catch (err) {
      logger.warn(
        { err: err instanceof Error ? err.message : 'Unknown error' },
        'MongoDB unavailable at startup; readiness will report degraded.',
      );
    }
  } else {
    logger.info(
      'MONGODB_URI not configured; auth routes will return 503 until MongoDB is configured.',
    );
  }

  if (env.REDIS_URL) {
    try {
      await connectRedis(env.REDIS_URL, logger);
    } catch (err) {
      logger.warn(
        { err: err instanceof Error ? err.message : 'Unknown error' },
        'Redis unavailable at startup; readiness will report degraded.',
      );
    }
  } else {
    logger.info('REDIS_URL not configured; running with Redis disabled.');
  }

  const authRepos = mongoConnected ? createMongoAuthRepositories() : null;
  const app = createApp({ env, logger, authRepos });
  const server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT, webOrigin: env.WEB_ORIGIN }, 'DevFlow API listening');
  });

  const shutdown = async (signal: string) => {
    logger.info({ signal }, 'Shutting down DevFlow API');
    server.close(async () => {
      await disconnectMongo(logger);
      await disconnectRedis(logger);
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

void main();
