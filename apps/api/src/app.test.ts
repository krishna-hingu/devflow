import { randomBytes } from 'node:crypto';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import {
  ApiErrorResponseSchema,
  ApiInfoResponseSchema,
  LivenessResponseSchema,
  ReadinessResponseSchema,
} from '@devflow/contracts';
import { createApp } from './app.js';
import { parseEnv } from './config/env.js';

const TEST_SESSION_SECRET = randomBytes(32).toString('hex');
const TEST_CSRF_SECRET = randomBytes(32).toString('hex');

const testEnv = parseEnv({
  NODE_ENV: 'test',
  PORT: '4000',
  WEB_ORIGIN: 'http://localhost:5173',
  LOG_LEVEL: 'silent',
});

describe('DevFlow API skeleton', () => {
  it('validates environment config and fails on invalid port', () => {
    expect(() => parseEnv({ PORT: 'not-a-number' })).toThrow(/Invalid environment configuration/);
  });

  it('requires MONGODB_URI, REDIS_URL, secrets, and secure cookies in production', () => {
    expect(() => parseEnv({ NODE_ENV: 'production' })).toThrow(/MONGODB_URI/);
    expect(() => parseEnv({ NODE_ENV: 'production' })).toThrow(/REDIS_URL/);
    expect(() => parseEnv({ NODE_ENV: 'production' })).toThrow(/SESSION_SECRET/);
    expect(() => parseEnv({ NODE_ENV: 'production' })).toThrow(/CSRF_SECRET/);
    expect(() => parseEnv({ NODE_ENV: 'production' })).toThrow(/COOKIE_SECURE/);
    expect(() =>
      parseEnv({
        NODE_ENV: 'production',
        MONGODB_URI: 'mongodb://127.0.0.1:27017/devflow',
        REDIS_URL: 'redis://127.0.0.1:6379',
        SESSION_SECRET: TEST_SESSION_SECRET,
        CSRF_SECRET: TEST_CSRF_SECRET,
        COOKIE_SECURE: 'true',
      }),
    ).not.toThrow();
  });

  it('responds 503 degraded in production when required dependencies are disabled', async () => {
    const prodEnv = parseEnv({
      NODE_ENV: 'production',
      PORT: '4000',
      WEB_ORIGIN: 'https://app.example.com',
      LOG_LEVEL: 'silent',
      MONGODB_URI: 'mongodb://127.0.0.1:27017/devflow',
      REDIS_URL: 'redis://127.0.0.1:6379',
      SESSION_SECRET: TEST_SESSION_SECRET,
      CSRF_SECRET: TEST_CSRF_SECRET,
      COOKIE_SECURE: 'true',
    });
    const app = createApp({
      env: prodEnv,
      healthDeps: {
        getMongoStatus: () => 'disabled',
        getRedisStatus: async () => 'up',
      },
    });

    const res = await request(app).get('/health/ready');
    expect(res.status).toBe(503);
    expect(ReadinessResponseSchema.parse(res.body).status).toBe('degraded');
  });

  it('responds to GET /health/live with typed DTO and security headers', async () => {
    const app = createApp({
      env: testEnv,
      healthDeps: {
        getMongoStatus: () => 'disabled',
        getRedisStatus: async () => 'disabled',
      },
    });

    const res = await request(app).get('/health/live');
    expect(res.status).toBe(200);
    expect(res.headers['x-request-id']).toBeTruthy();
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(LivenessResponseSchema.safeParse(res.body).success).toBe(true);
  });

  it('responds 200 ready when dependencies are up or disabled', async () => {
    const app = createApp({
      env: testEnv,
      healthDeps: {
        getMongoStatus: () => 'disabled',
        getRedisStatus: async () => 'up',
      },
    });

    const res = await request(app).get('/health/ready');
    expect(res.status).toBe(200);
    expect(ReadinessResponseSchema.parse(res.body).status).toBe('ready');
  });

  it('responds 503 degraded when a configured dependency is down', async () => {
    const app = createApp({
      env: testEnv,
      healthDeps: {
        getMongoStatus: () => 'down',
        getRedisStatus: async () => 'up',
      },
    });

    const res = await request(app).get('/health/ready');
    expect(res.status).toBe(503);
    expect(ReadinessResponseSchema.parse(res.body).status).toBe('degraded');
  });

  it('responds to GET /api/v1 with API info envelope', async () => {
    const app = createApp({ env: testEnv });
    const res = await request(app).get('/api/v1');
    expect(res.status).toBe(200);
    expect(ApiInfoResponseSchema.safeParse(res.body).success).toBe(true);
  });

  it('returns standard error envelope for unknown routes', async () => {
    const app = createApp({ env: testEnv });
    const res = await request(app).get('/api/v1/does-not-exist');
    expect(res.status).toBe(404);
    const parsed = ApiErrorResponseSchema.safeParse(res.body);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.error.code).toBe('NOT_FOUND');
      expect(parsed.data.error.requestId).toBe(res.headers['x-request-id']);
    }
  });
});
