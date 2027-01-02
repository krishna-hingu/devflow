import mongoose from 'mongoose';
import type { DependencyStatus } from '@devflow/contracts';
import type { AppLogger } from '../logging/logger.js';

export function getMongoStatus(configuredUri?: string): DependencyStatus {
  if (!configuredUri) {
    return 'disabled';
  }
  return mongoose.connection.readyState === 1 ? 'up' : 'down';
}

export async function connectMongo(uri: string, logger: AppLogger): Promise<void> {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10_000,
    maxPoolSize: 10,
  });
  logger.info({ dbName: mongoose.connection.name }, 'Connected to MongoDB');
}

export async function disconnectMongo(logger: AppLogger): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    logger.info('Disconnected from MongoDB');
  }
}
