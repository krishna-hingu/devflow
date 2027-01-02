import { Redis } from 'ioredis';
import type { DependencyStatus } from '@devflow/contracts';
import type { AppLogger } from '../logging/logger.js';

let redisClient: Redis | null = null;

export function getRedisClient(): Redis | null {
  return redisClient;
}

export async function getRedisStatus(configuredUrl?: string): Promise<DependencyStatus> {
  if (!configuredUrl) {
    return 'disabled';
  }
  if (!redisClient || redisClient.status !== 'ready') {
    return 'down';
  }
  try {
    const reply = await redisClient.ping();
    return reply === 'PONG' ? 'up' : 'down';
  } catch {
    return 'down';
  }
}

export async function connectRedis(url: string, logger: AppLogger): Promise<Redis> {
  const client = new Redis(url, {
    lazyConnect: true,
    maxRetriesPerRequest: 2,
    connectTimeout: 5_000,
  });
  client.on('error', (err: Error) => {
    logger.warn({ err: { message: err.message } }, 'Redis connection error');
  });
  await client.connect();
  redisClient = client;
  logger.info('Connected to Redis');
  return client;
}

export async function disconnectRedis(logger: AppLogger): Promise<void> {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
    logger.info('Disconnected from Redis');
  }
}
